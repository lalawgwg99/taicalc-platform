import { describe, expect, it } from 'vitest';
import {
  calculateEarlyVsLate,
  calculateJobChangeCompare,
  calculateSelfContributionCompare,
  statutoryAgeByRocBirthYear,
} from './scenarioCompare';

// 手算案例來自 stage2-scenario-spec-2026-12-18.md §2/3/4，金額容差 ±1 元、兩平容差 ±0.2 歲
const near = (actual: number, expected: number, tol = 1) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);

describe('法定請領年齡（出生年次）', () => {
  it('46 年以前 60、47–50 逐年、51 以後 65', () => {
    expect(statutoryAgeByRocBirthYear(46)).toBe(60);
    expect(statutoryAgeByRocBirthYear(47)).toBe(61);
    expect(statutoryAgeByRocBirthYear(48)).toBe(62);
    expect(statutoryAgeByRocBirthYear(49)).toBe(63);
    expect(statutoryAgeByRocBirthYear(50)).toBe(64);
    expect(statutoryAgeByRocBirthYear(51)).toBe(65);
    expect(statutoryAgeByRocBirthYear(70)).toBe(65);
  });
});

describe('情境 a 提早領 vs 延後領', () => {
  it('A1 繼續工作：51 年次、平均 45,800、法定時年資 35', () => {
    const r = calculateEarlyVsLate({
      rocBirthYear: 51, averageInsuredSalary: 45800, yearsAtStatutoryAge: 35,
      earlyYears: 5, lateYears: 5, continueWorking: true,
    });
    expect(r.statutoryAge).toBe(65);
    expect(r.early.claimAge).toBe(60);
    expect(r.early.years).toBe(30);
    expect(r.early.adjustmentPercent).toBe(-20);
    near(r.early.monthly, 17038);
    near(r.statutory.monthly, 24847);
    expect(r.late.years).toBe(40);
    expect(r.late.adjustmentPercent).toBe(20);
    near(r.late.monthly, 34075);
    near(r.early.cumulativeTo85, 5111400);
    near(r.statutory.cumulativeTo85, 5963280);
    near(r.late.cumulativeTo85, 6133500);
    expect(r.breakEvenAge).not.toBeNull();
    near(r.breakEvenAge as number, 80.0, 0.2);
    expect(r.breakEvenBefore85).toBe(true);
  });

  it('A2 已停工年資固定：平均 30,300、年資 20，延後累計反而少領照實顯示', () => {
    const r = calculateEarlyVsLate({
      rocBirthYear: 51, averageInsuredSalary: 30300, yearsAtStatutoryAge: 20,
      earlyYears: 5, lateYears: 5, continueWorking: false,
    });
    near(r.early.monthly, 7514);
    near(r.statutory.monthly, 9393);
    near(r.late.monthly, 11272);
    near(r.early.cumulativeTo85, 2254200);
    near(r.statutory.cumulativeTo85, 2254320);
    near(r.late.cumulativeTo85, 2028960);
    expect(r.cumulativeDiffLateMinusEarly).toBeLessThan(0);
  });

  it('邊界：提前欄年資未滿 15 年顯示一次金、不硬湊月領；薪資箝制 45,800', () => {
    const r = calculateEarlyVsLate({
      rocBirthYear: 51, averageInsuredSalary: 80000, yearsAtStatutoryAge: 18,
      earlyYears: 5, lateYears: 0, continueWorking: true,
    });
    expect(r.salaryCapped).toBe(true);
    expect(r.avgSalary).toBe(45800);
    expect(r.early.years).toBe(13);
    expect(r.early.eligible).toBe(false);
    expect(r.early.monthly).toBe(0);
    near(r.early.lumpSum, 45800 * 13);
  });

  it('邊界：非法定 65 歲者（49 年次法定 63）增減給以法定年齡為基準', () => {
    const r = calculateEarlyVsLate({
      rocBirthYear: 49, averageInsuredSalary: 45800, yearsAtStatutoryAge: 35,
      earlyYears: 3, lateYears: 5, continueWorking: false,
    });
    expect(r.statutoryAge).toBe(63);
    expect(r.early.claimAge).toBe(60);
    expect(r.early.adjustmentPercent).toBe(-12);
    expect(r.late.claimAge).toBe(68);
    expect(r.late.adjustmentPercent).toBe(20);
  });
});

describe('情境 b 勞退自提 0% vs 6%', () => {
  it('B1：月薪 45,000、年所得 120 萬、40 歲提繳 20 年、報酬 4%', () => {
    const r = calculateSelfContributionCompare({
      monthlySalary: 45000, annualSalaryIncome: 1200000, currentAge: 40, annualReturnRate: 4,
    });
    expect(r.grade).toBe(45800);
    expect(r.selfMonthly).toBe(2748);
    near(r.taxSavingPerYear, 3957);
    expect(r.marginalRatePercent).toBe(12);
    near(r.accountDiffAt60, 1007897, 2);
    expect(r.principalTotal).toBe(659520);
    expect(r.monthlyEligible).toBe(true);
    near(r.monthlyDiff, 4150, 2);
  });

  it('B2：年所得 54 萬、50 歲提繳 10 年，年資未滿 15 年只顯示一次領差額', () => {
    const r = calculateSelfContributionCompare({
      monthlySalary: 45000, annualSalaryIncome: 540000, currentAge: 50, annualReturnRate: 4,
    });
    near(r.taxSavingPerYear, 1649);
    expect(r.marginalRatePercent).toBe(5);
    near(r.accountDiffAt60, 404642, 2);
    expect(r.principalTotal).toBe(329760);
    expect(r.monthlyEligible).toBe(false);
    expect(r.monthlyDiff).toBe(0);
  });

  it('邊界：0 成長切換專戶差＝本金；年齡 60 已可請領；月薪逾 15 萬箝制自提 9,000', () => {
    const zero = calculateSelfContributionCompare({
      monthlySalary: 45000, annualSalaryIncome: 540000, currentAge: 40, annualReturnRate: 0,
    });
    expect(zero.accountDiffAt60).toBe(zero.principalTotal);
    const old = calculateSelfContributionCompare({
      monthlySalary: 45000, annualSalaryIncome: 540000, currentAge: 62, annualReturnRate: 4,
    });
    expect(old.alreadyClaimable).toBe(true);
    expect(old.accountDiffAt60).toBe(0);
    const capped = calculateSelfContributionCompare({
      monthlySalary: 200000, annualSalaryIncome: 2400000, currentAge: 40, annualReturnRate: 4,
    });
    expect(capped.gradeCapped).toBe(true);
    expect(capped.selfMonthly).toBe(9000);
  });

  it('邊界：所得不需繳稅時節稅為 0', () => {
    const r = calculateSelfContributionCompare({
      monthlySalary: 30000, annualSalaryIncome: 360000, currentAge: 40, annualReturnRate: 4,
    });
    expect(r.noTaxToSave).toBe(true);
    expect(r.taxSavingPerYear).toBe(0);
  });
});

describe('情境 c 換工作 vs 留任', () => {
  it('C1 降薪＋中斷 12 個月：合計月差約 -1,733、國保保費 15,948', () => {
    const r = calculateJobChangeCompare({
      currentAge: 45, currentLaborYears: 20, currentMonthlySalary: 45000,
      newMonthlySalary: 35000, gapMonths: 12, annualReturnRate: 4,
    });
    expect(r.stay.laborYears).toBe(40);
    near(r.stay.laborMonthly, 28396);
    near(r.stay.pensionAccountAt65, 1007897, 2);
    expect(r.change.laborYears).toBe(39);
    expect(r.change.avgInsuredSalary).toBe(45800); // 最高 60 個月保護
    near(r.change.laborMonthly, 27686);
    near(r.change.nationalMonthly, 274);
    near(r.change.pensionAccountAt65, 741985, 2);
    near(r.accountDiff, -265912, 2);
    near(r.pensionMonthlyDiff, -1297, 2);
    near(r.totalMonthlyDiff, -1733, 2);
    expect(r.nationalPremiumTotal).toBe(15948);
  });

  it('C2 升薪＋短中斷 6 個月：合計月差約 +5,994、國保保費 7,974', () => {
    const r = calculateJobChangeCompare({
      currentAge: 55, currentLaborYears: 12, currentMonthlySalary: 30300,
      newMonthlySalary: 60000, gapMonths: 6, annualReturnRate: 4,
    });
    expect(r.stay.laborYears).toBe(22);
    near(r.stay.laborMonthly, 10537); // 現職月薪30,300對2027級距30,900
    near(r.stay.pensionAccountAt65, 273001, 5);
    expect(r.change.laborYears).toBe(21.5);
    expect(r.change.avgInsuredSalary).toBe(45800);
    near(r.change.laborMonthly, 15263);
    near(r.change.nationalMonthly, 137);
    near(r.change.pensionAccountAt65, 504913, 5);
    near(r.accountDiff, 231912, 5);
    near(r.totalMonthlyDiff, 5994, 3);
    expect(r.nationalPremiumTotal).toBe(7974);
  });

  it('邊界：勞保年資未滿 15 年併計國保滿 15 年，65 歲仍領勞保年金＋國保 B 式', () => {
    const r = calculateJobChangeCompare({
      currentAge: 60, currentLaborYears: 8, currentMonthlySalary: 45000,
      newMonthlySalary: 45000, gapMonths: 24, annualReturnRate: 4,
    });
    // 留任年資 13（未滿 15、無國保）→ 一次金；換工作勞保 11＋國保 2＝13 仍未滿
    expect(r.stay.eligible).toBe(false);
    expect(r.stay.lumpSum).toBeGreaterThan(0);
    const r2 = calculateJobChangeCompare({
      currentAge: 55, currentLaborYears: 3, currentMonthlySalary: 45000,
      newMonthlySalary: 45000, gapMonths: 36, annualReturnRate: 4,
    });
    // 換工作勞保 10 年＋國保 3 年＝13，未滿；再拉長留任年資驗證併計路徑
    expect(r2.change.combinedEligible).toBe(false);
    const r3 = calculateJobChangeCompare({
      currentAge: 50, currentLaborYears: 2, currentMonthlySalary: 45000,
      newMonthlySalary: 45000, gapMonths: 36, annualReturnRate: 4,
    });
    // 換工作勞保 14 年＋國保 3 年＝17，併計滿 15 → 領勞保年金
    expect(r3.change.laborYears).toBe(14);
    expect(r3.change.combinedEligible).toBe(true);
    expect(r3.change.laborMonthly).toBeGreaterThan(0);
    expect(r3.change.nationalMonthly).toBeGreaterThan(0);
  });
});
