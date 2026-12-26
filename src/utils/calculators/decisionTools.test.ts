import { describe, expect, it } from 'vitest';
import {
  calculateDebtConsolidation, calculateEstateTax, calculateGiftSplit, calculateHomeCost, calculateLaborPension, laborPensionStatutoryAge, calculateParentalBenefits,
  calculateCarCost, calculateSeparation, estimateResaleRate, impliedAnnualRate, monthlyPayment, vehicleTaxes,
} from './decisionTools';

describe('decision calculators', () => {
  it('calculates standard amortized payments', () => {
    expect(Math.round(monthlyPayment(1_000_000, 2, 360))).toBe(3696);
    expect(monthlyPayment(120_000, 0, 12)).toBe(10_000);
    // 數值穩定式：常規案例不變（30 萬/6%/36 期＝9,126.58）
    expect(monthlyPayment(300_000, 6, 36)).toBeCloseTo(9126.58, 2);
    // 極端期數不溢位 NaN（舊式 (1+r)^n 會 Infinity/Infinity）
    expect(Number.isFinite(monthlyPayment(300_000, 16, 60_000))).toBe(true);
    expect(monthlyPayment(300_000, 16, 60_000)).toBe(monthlyPayment(300_000, 16, 600));
    expect(monthlyPayment(300_000, 6, Infinity)).toBe(0);
    expect(monthlyPayment(Infinity, 6, 36)).toBe(0);
  });

  it('uses Taiwan vehicle tax tables and EV exemption', () => {
    expect(vehicleTaxes(500, 'gasoline')).toEqual({ licenseTax: 1620, fuelFee: 2160 });
    expect(vehicleTaxes(1800, 'gasoline')).toEqual({ licenseTax: 7120, fuelFee: 4800 });
    expect(vehicleTaxes(1800, 'hybrid')).toEqual({ licenseTax: 7120, fuelFee: 4800 });
    expect(vehicleTaxes(2000, 'diesel')).toEqual({ licenseTax: 11230, fuelFee: 3708 });
    expect(vehicleTaxes(0, 'electric')).toEqual({ licenseTax: 0, fuelFee: 0 });
    expect(vehicleTaxes(0, 'gasoline')).toEqual({ licenseTax: 0, fuelFee: 0 });
    expect(vehicleTaxes(-1800, 'gasoline')).toEqual({ licenseTax: 0, fuelFee: 0 });
  });

  it('guards car cost against negative and zero-year inputs', () => {
    const base = { price: 1_000_000, downPayment: 200_000, annualRate: 3, loanYears: 5, years: 8, cc: 1800, fuel: 'gasoline' as const, annualKm: 15_000, efficiency: 14, energyPrice: 31, insuranceAnnual: 25_000, maintenanceAnnual: 15_000, parkingMonthly: 3_000, resaleRate: 37 };
    expect(calculateCarCost(base).monthlyTrueCost).toBe(17_308);
    expect(calculateCarCost({ ...base, years: -5 }).monthlyTrueCost).toBeGreaterThan(0);
    expect(calculateCarCost({ ...base, years: 0 }).monthlyTrueCost).toBe(calculateCarCost({ ...base, years: 1 }).monthlyTrueCost);
    const neg = calculateCarCost({ ...base, price: -1_000_000, insuranceAnnual: -25_000, annualKm: -15_000, cc: -1800 });
    expect(neg.total).toBeGreaterThanOrEqual(0);
    expect(neg.energyAnnual).toBe(0);
    expect(neg.licenseTax + neg.fuelFee).toBe(0);
  });

  it('caps new-system severance at six months and applies notice days', () => {
    const result = calculateSeparation({
      averageMonthlyWage: 60_000, regularMonthlyWage: 60_000, serviceYears: 15,
      noticeDaysGiven: 10, unusedLeaveDays: 5, workedDays: 15,
    });
    expect(result.severance).toBe(360_000);
    expect(result.noticePay).toBe(40_000);
    expect(result.total).toBe(440_000);
  });

  it('selects the higher labor insurance pension formula and early reduction', () => {
    const result = calculateLaborPension(45_800, 30, 60, true);
    expect(result.formula).toBe('B 式');
    expect(result.ageAdjustment).toBeCloseTo(-0.2);
    expect(result.monthly).toBe(17_038);
    // 年領須與畫面月領一致（17,038 × 12），不可用未四捨五入的月領推算
    expect(result.annual).toBe(204_456);
    expect(calculateLaborPension(45_800, 30, 70, true).annual).toBe(306_672);
  });

  it('法定請領年齡依出生年次：50 年次 64 歲請領不減給、51 年以後 65 歲', () => {
    expect(laborPensionStatutoryAge(46)).toBe(60);
    expect(laborPensionStatutoryAge(50)).toBe(64);
    expect(laborPensionStatutoryAge(51)).toBe(65);
    expect(laborPensionStatutoryAge(70)).toBe(65);
    const r = calculateLaborPension(45_800, 30, 64, true, laborPensionStatutoryAge(50));
    expect(r.ageAdjustment).toBe(0);
    expect(r.monthly).toBe(21_297);
  });

  it('caps the insured salary at 45,800 and picks formula A when it is higher', () => {
    // 勞保老年年金比較器曾以 150,000（勞退上限）箝制並只算 B 式：月薪 10 萬、30 年高估 118%，29,500 元、10 年低估 13.5%
    expect(calculateLaborPension(100_000, 30, 65, true).monthly).toBe(21_297);
    const low = calculateLaborPension(29_500, 10, 65, true);
    expect(low.formula).toBe('A 式');
    expect(low.monthly).toBe(5_286);
  });

  it('caps the old-age lump sum at 45 months of salary', () => {
    // 45,800 元 × 30 年：前 15 年 15 個月＋後 15 年 30 個月＝45 個月
    const r30 = calculateLaborPension(45_800, 30, 65, true);
    expect(r30.lumpSum).toBe(2_061_000);
    expect(r30.breakEvenYears).toBeCloseTo(8.06, 1);
    // 35 年資仍以 45 個月為上限（非 50 個月）
    expect(calculateLaborPension(45_800, 35, 65, true).lumpSum).toBe(2_061_000);
  });

  it('returns zero when labor pension salary or years is empty/zero/negative', () => {
    // 0 年資或 0 薪資不應顯示 A 式的 3,000 元加給（曾經誤顯示月領 3,000）
    expect(calculateLaborPension(0, 0, 65, true).monthly).toBe(0);
    expect(calculateLaborPension(0, 30, 65, false).monthly).toBe(0);
    expect(calculateLaborPension(45_800, 0, 65, false).monthly).toBe(0);
    expect(calculateLaborPension(NaN, NaN, 65, true).monthly).toBe(0);
    expect(calculateLaborPension(-1000, -5, 65, false).monthly).toBe(0);
    expect(calculateLaborPension(0, 0, 65, true).annual).toBe(0);
  });

  it('applies 2026 estate and gift exemptions progressively', () => {
    expect(calculateEstateTax({
      type: 'gift', gross: 3_000_000, debts: 0, spouse: false,
      children: 0, parents: 0, disabled: 0, otherDeductions: 0,
    }).tax).toBe(56_000);
    expect(calculateEstateTax({
      type: 'estate', gross: 20_000_000, debts: 0, spouse: false,
      children: 0, parents: 0, disabled: 0, otherDeductions: 0,
    }).tax).toBe(529_000);
  });

  it('adds minor-child extra deduction and sibling deduction to estate tax', () => {
    // 扣除額＝2,000,000＋5,530,000＋1,120,000＋1,380,000＋5,600,000＝15,630,000
    // 淨額＝30,000,000－13,330,000－15,630,000＝1,040,000；稅額＝104,000
    const minor = calculateEstateTax({
      type: 'estate', gross: 30_000_000, debts: 2_000_000, spouse: true,
      children: 2, parents: 0, disabled: 0, otherDeductions: 0,
      minorChildren: 1, minorYears: 10, siblings: 0,
    });
    expect(minor.minorExtra).toBe(5_600_000);
    expect(minor.net).toBe(1_040_000);
    expect(minor.tax).toBe(104_000);
    // 扣除額＝1,380,000（喪葬費）＋1,120,000（兄弟姊妹 2 人）＝2,500,000
    // 淨額＝20,000,000－13,330,000－2,500,000＝4,170,000；稅額＝417,000
    const sib = calculateEstateTax({
      type: 'estate', gross: 20_000_000, debts: 0, spouse: false,
      children: 0, parents: 0, disabled: 0, otherDeductions: 0,
      minorChildren: 0, minorYears: 0, siblings: 2,
    });
    expect(sib.siblingDed).toBe(1_120_000);
    expect(sib.net).toBe(4_170_000);
    expect(sib.tax).toBe(417_000);
  });

  it('compares one-time gift vs split over two years', () => {
    // 115 年選項：一次給淨額＝10,000,000－2,440,000＝7,560,000，稅＝756,000
    // 跨年平分：第一年淨額 2,560,000 稅 256,000，第二年（273 萬額度）淨額 2,270,000 稅 227,000，合計 483,000，省 273,000
    const split = calculateGiftSplit({ gross: 10_000_000, debts: 0, otherDeductions: 0 });
    expect(split.once).toBe(756_000);
    expect(split.split).toBe(483_000);
    expect(split.saved).toBe(273_000);
    // 4,880,000 跨年平分：每年 2,440,000 皆在免稅額內（244 萬／273 萬），合計 0
    const edge = calculateGiftSplit({ gross: 4_880_000, debts: 0, otherDeductions: 0 });
    expect(edge.once).toBe(244_000);
    expect(edge.split).toBe(0);
    expect(edge.saved).toBe(244_000);
    // 116 年選項：一次給淨額＝10,000,000－2,730,000＝7,270,000，稅＝727,000；平分兩年各 227,000，合計 454,000
    const split116 = calculateGiftSplit({ gross: 10_000_000, debts: 0, otherDeductions: 0 }, 116);
    expect(split116.once).toBe(727_000);
    expect(split116.split).toBe(454_000);
    expect(split116.saved).toBe(273_000);
  });

  it('applies 116-year estate and gift exemptions', () => {
    // 116 年遺產稅：遺產 3,000 萬、配偶＋2 子女、債務 200 萬
    // 扣除額＝200 萬＋553 萬＋112 萬＋138 萬＝1,003 萬；淨額＝3,000－1,492－1,003＝505 萬，稅＝50.5 萬
    const estate116 = calculateEstateTax({
      type: 'estate', gross: 30_000_000, debts: 2_000_000, spouse: true,
      children: 2, parents: 0, disabled: 0, otherDeductions: 0, year: 116,
    });
    expect(estate116.exemption).toBe(14_920_000);
    expect(estate116.net).toBe(5_050_000);
    expect(estate116.tax).toBe(505_000);
    // 同條件 115 年：淨額＝3,000－1,333－1,003＝664 萬，稅＝66.4 萬
    const estate115 = calculateEstateTax({
      type: 'estate', gross: 30_000_000, debts: 2_000_000, spouse: true,
      children: 2, parents: 0, disabled: 0, otherDeductions: 0,
    });
    expect(estate115.exemption).toBe(13_330_000);
    expect(estate115.tax).toBe(664_000);
    // 116 年贈與稅：贈與 500 萬，淨額＝500－273＝227 萬，稅＝22.7 萬
    const gift116 = calculateEstateTax({
      type: 'gift', gross: 5_000_000, debts: 0, spouse: false,
      children: 0, parents: 0, disabled: 0, otherDeductions: 0, year: 116,
    });
    expect(gift116.exemption).toBe(2_730_000);
    expect(gift116.tax).toBe(227_000);
  });

  it('limits parental leave benefit to six months per parent', () => {
    const result = calculateParentalBenefits({
      insuredSalary: 40_000, parent1Months: 8, parent2Months: 6,
      childOrder: 2, allowanceMonths: 12, publicCare: false,
    });
    expect(result.leaveBenefit).toBe(384_000);
    expect(result.allowanceMonthly).toBe(6000);
  });

  it('clamps negative separation inputs instead of producing negative severance', () => {
    const result = calculateSeparation({
      averageMonthlyWage: 45_000, regularMonthlyWage: 45_000, serviceYears: -1,
      noticeDaysGiven: 0, unusedLeaveDays: 5, workedDays: 15,
    });
    expect(result.severance).toBe(0);
    expect(result.statutoryNoticeDays).toBe(0);
    expect(result.total).toBe(30_000);
  });

  it('caps childcare allowance at 25 months and floors child order', () => {
    const result = calculateParentalBenefits({
      insuredSalary: 45_800, parent1Months: 6, parent2Months: 6,
      childOrder: 2.9, allowanceMonths: 30, publicCare: false,
    });
    expect(result.allowanceMonthly).toBe(6000);
    expect(result.allowanceTotal).toBe(150_000);
    expect(result.total).toBe(589_680);
  });

  it('estimates car resale rate on a declining curve', () => {
    expect(estimateResaleRate(0)).toBe(88);
    expect(estimateResaleRate(1)).toBe(79);
    expect(estimateResaleRate(5)).toBe(51);
    expect(estimateResaleRate(8)).toBe(37);
    expect(estimateResaleRate(10)).toBe(29);
    expect(estimateResaleRate(-3)).toBe(88);
    expect(estimateResaleRate(30)).toBeGreaterThanOrEqual(5);
    expect(estimateResaleRate(3)).toBeGreaterThan(estimateResaleRate(8));
  });

  it('derives annual rate from balance, payment and months', () => {
    // 餘額 828,931、月付 17,385、剩 62 期 → 約 10.5%
    const r = impliedAnnualRate(828_931, 17_385, 62);
    expect(r).toBeGreaterThan(9);
    expect(r).toBeLessThan(12);
    expect(impliedAnnualRate(0, 100, 12)).toBe(0);
    expect(impliedAnnualRate(100_000, 1_000, 12)).toBe(0); // 月付連本金都不夠
  });

  it('compares debt consolidation with monthly and total view', () => {
    const res = calculateDebtConsolidation(
      [{ balance: 828_931, months: 62, payment: 17_385 }],
      6, 7, 0, 0, 0,
    );
    // 繼續繳總利息 = 17,385×62 − 828,931
    expect(res.currentInterest).toBe(17_385 * 62 - 828_931);
    expect(res.currentPayment).toBe(17_385);
    // 轉 7 年 6%：月付下降、總成本也變少（利率 10.5%→6% 的效果大過期限拉長）
    expect(res.monthlySavings).toBeGreaterThan(0);
    expect(res.totalCostDiff).toBeLessThan(0);
    expect(res.impliedRates[0].rate).toBeGreaterThan(9);
    // 同利率只拉長期限：月付降、總成本增
    const res2 = calculateDebtConsolidation(
      [{ balance: 828_931, months: 62, payment: 17_385 }],
      10.5, 7, 0, 0, 0,
    );
    expect(res2.monthlySavings).toBeGreaterThan(0);
    expect(res2.totalCostDiff).toBeGreaterThan(0);
  });

  it('zeroes all outputs when debts are cleared (fee must not linger)', () => {
    const res = calculateDebtConsolidation(
      [{ balance: 0, months: 0, payment: 0 }],
      5, 5, 5_000, 0, 2_000,
    );
    expect(res.balance).toBe(0);
    expect(res.currentPayment).toBe(0);
    expect(res.currentInterest).toBe(0);
    expect(res.newPayment).toBe(0);
    expect(res.newInterest).toBe(0);
    expect(res.newCosts).toBe(0); // 開辦費不可在沒有債務時殘留
    expect(res.monthlySavings).toBe(0);
  });
});

describe('2026-12-07 稽核回歸', () => {
  it('育兒：投保薪資箝制 45,800、津貼上限 25 個月', () => {
    const r = calculateParentalBenefits({ insuredSalary: 100_000, parent1Months: 6, parent2Months: 6, childOrder: 1, allowanceMonths: 30, publicCare: false });
    expect(r.appliedInsuredSalary).toBe(45_800);
    expect(r.insuredSalaryCapped).toBe(true);
    expect(r.leaveBenefit).toBe(439_680);
    expect(r.appliedAllowanceMonths).toBe(25);
    expect(r.allowanceCapped).toBe(true);
    expect(r.allowanceTotal).toBe(125_000);
    expect(r.total).toBe(564_680);
    // 留停期間同時領育兒津貼，收入缺口須扣掉重疊 12 個月的津貼：45,800×20%×12 − 5,000×12＝49,920
    expect(r.incomeGap).toBe(49_920);
  });

  it('育兒：津貼 60% 與補助 20% 分別算到元，與育嬰留停工具同口徑', () => {
    // 投保 29,503：每月 round(17,701.8)+round(5,900.6)=17,702+5,901=23,603，
    // 80% 一次算只有 23,602（2026-12-25 巡檢第 8 組抓到兩工具差 4 元/6 個月）
    const r = calculateParentalBenefits({ insuredSalary: 29_503, parent1Months: 6, parent2Months: 0, childOrder: 3, allowanceMonths: 25, publicCare: false });
    expect(r.leaveBenefit).toBe(141_618);
    expect(r.allowanceTotal).toBe(175_000);
    expect(r.total).toBe(316_618);
    expect(r.incomeGap).toBe(0);
  });

  it('育兒：收入缺口扣掉留停期間的育兒津貼，公托則不扣', () => {
    const r = calculateParentalBenefits({ insuredSalary: 40_000, parent1Months: 6, parent2Months: 6, childOrder: 1, allowanceMonths: 24, publicCare: false });
    expect(r.incomeGap).toBe(36_000);
    const pub = calculateParentalBenefits({ insuredSalary: 40_000, parent1Months: 6, parent2Months: 6, childOrder: 1, allowanceMonths: 24, publicCare: true });
    expect(pub.incomeGap).toBe(96_000);
  });

  it('勞保年金：投保薪資箝制 45,800、claimAge 非有限值以 65 計', () => {
    const capped = calculateLaborPension(100_000, 30, 65, false);
    expect(capped.appliedInsuredSalary).toBe(45_800);
    expect(capped.insuredSalaryCapped).toBe(true);
    expect(capped.monthly).toBe(21_297);
    expect(capped.annual).toBe(255_564);
    expect(calculateLaborPension(45_800, 30, NaN, false).monthly).toBe(21_297);
  });

  it('遺贈稅：負數箝制、人數取整、未成年年數進位、子女交叉箝制、未成年兄弟姊妹加扣', () => {
    const r = calculateEstateTax({
      type: 'estate', gross: 20_000_000, debts: -1_000_000, spouse: false,
      children: 1.9, parents: 0, disabled: 0, otherDeductions: -500_000,
      minorChildren: 2, minorYears: 0.2, siblings: 0, minorSiblings: 1, minorSiblingYears: 2.2,
    });
    expect(r.minorExtra).toBe(1_120_000);
    expect(r.siblingDed).toBe(2_240_000);
    expect(r.deductions).toBe(5_860_000);
    expect(r.net).toBe(810_000);
    expect(r.tax).toBe(81_000);
    const duty = calculateEstateTax({
      type: 'estate', gross: 20_000_000, debts: 0, spouse: false,
      children: 0, parents: 0, disabled: 0, otherDeductions: 0, dutyDeath: true,
    });
    expect(duty.exemption).toBe(26_660_000);
    expect(duty.tax).toBe(0);
    expect(calculateEstateTax({ type: 'gift', gross: 3_000_000, debts: -1_000_000, spouse: false, children: 0, parents: 0, disabled: 0, otherDeductions: -500_000 }).tax).toBe(56_000);
  });

  it('債務整合：新期限 0 不產生假方案、負利率箝制為 0', () => {
    const invalid = calculateDebtConsolidation([{ balance: 120_000, months: 12, payment: 10_000 }], 5, 0, 5_000, 0, 0);
    expect(invalid.newTermValid).toBe(false);
    expect(invalid.newPayment).toBe(0);
    expect(invalid.newCosts).toBe(0);
    expect(invalid.monthlySavings).toBe(0);
    expect(calculateDebtConsolidation([{ balance: 120_000, months: 12, payment: 10_000 }], -5, 1, 0, 0, 0).newPayment).toBe(10_000);
  });

  it('資遣：未休特休天數上限 365 天', () => {
    const base = { averageMonthlyWage: 60_000, regularMonthlyWage: 60_000, serviceYears: 3, noticeDaysGiven: 30, workedDays: 0 };
    expect(calculateSeparation({ ...base, unusedLeaveDays: 1000 }).total)
      .toBe(calculateSeparation({ ...base, unusedLeaveDays: 365 }).total);
  });

  it('持有成本：年期 0 不計利息、負現值歸零', () => {
    const r = calculateHomeCost({
      assessedHouseValue: 10_000_000, houseTaxRate: 1.2, declaredLandValue: 5_000_000, landTaxRate: 0.2,
      mortgageBalance: 5_000_000, mortgageRate: 2, mortgageYears: 0,
      managementMonthly: 3_000, repairAnnual: 12_000, insuranceAnnual: 6_000,
    });
    expect(r.houseTax).toBe(120_000);
    expect(r.landTax).toBe(10_000);
    expect(r.mortgagePayment).toBe(0);
    expect(r.firstYearInterest).toBe(0);
    expect(r.annualCost).toBe(184_000);
    expect(calculateHomeCost({ assessedHouseValue: -10_000_000, houseTaxRate: 1.2, declaredLandValue: 0, landTaxRate: 0, mortgageBalance: 0, mortgageRate: 0, mortgageYears: 0, managementMonthly: 0, repairAnnual: 0, insuranceAnnual: 0 }).houseTax).toBe(0);
  });

  it('持有成本：合併前預設輸入結果（2026-12-07 合併驗算基準）', () => {
    const r = calculateHomeCost({
      assessedHouseValue: 2_000_000, houseTaxRate: 1.2, declaredLandValue: 1_500_000, landTaxRate: 0.2,
      mortgageBalance: 10_000_000, mortgageRate: 2.3, mortgageYears: 30,
      managementMonthly: 3_000, repairAnnual: 50_000, insuranceAnnual: 5_000,
    });
    expect(r.houseTax).toBe(24_000);
    expect(r.landTax).toBe(3_000);
    expect(r.mortgagePayment).toBe(38_480);
    expect(r.firstYearInterest).toBe(227_541);
    expect(r.annualCost).toBe(345_541);
    expect(r.monthlyCost).toBe(28_795);
    expect(r.annualCashOutflow).toBe(579_762);
  });
});

describe('巡檢回歸 2026-12-16 債務整合輸入守衛', () => {
  it('Infinity／小數期數／天文期數不穿透總利息', () => {
    const inf = calculateDebtConsolidation(
      [{ balance: Number.POSITIVE_INFINITY, months: 36, payment: 9500 }],
      5, 5, 5000, 0, 0,
    );
    expect(inf.balance).toBe(0);
    expect(Number.isFinite(inf.currentInterest)).toBe(true);
    const frac = calculateDebtConsolidation(
      [{ balance: 300000, months: 36.5, payment: 9500 }],
      5, 5, 0, 0, 0,
    );
    // 期數取整 37（Math.round(36.5)=37）：總利息＝9,500×37−300,000
    expect(frac.currentInterest).toBe(9500 * 37 - 300000);
    expect(frac.currentMonths).toBe(37);
    const huge = calculateDebtConsolidation(
      [{ balance: 300000, months: 100000, payment: 9500 }],
      5, 5, 0, 0, 0,
    );
    expect(huge.currentMonths).toBe(600);
    expect(huge.currentInterest).toBe(9500 * 600 - 300000);
  });

  it('新貸款年利率封頂 16%（民法第 205 條），填 99% 與填 16% 結果相同', () => {
    const debts = [{ balance: 500000, months: 36, payment: 16000 }];
    const over = calculateDebtConsolidation(debts, 99, 5, 0, 0, 0);
    const cap = calculateDebtConsolidation(debts, 16, 5, 0, 0, 0);
    expect(over.newPayment).toBe(cap.newPayment);
    expect(over.newInterest).toBe(cap.newInterest);
  });

  it('月付微升但總成本大降：monthlySavings 為負、totalCostDiff 為負（判斷句不可誤判不用考慮）', () => {
    // 卡債 10 萬、月付 3,000、剩 40 期（總利息 20,000）；6%、36 期整合月付 3,042、總利息 9,519
    const res = calculateDebtConsolidation(
      [{ balance: 100000, months: 40, payment: 3000 }],
      6, 3, 0, 0, 0,
    );
    expect(res.newPayment).toBe(3042);
    expect(res.monthlySavings).toBeLessThan(0);
    expect(res.totalCostDiff).toBeLessThan(0);
  });
});
