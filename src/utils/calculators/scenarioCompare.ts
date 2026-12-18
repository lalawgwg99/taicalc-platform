// 情境對照（階段二）：提早領 vs 延後領／勞退自提 0% vs 6%／換工作 vs 留任。
// 規格與手算案例：goals/taicalc/hidden_files/stage2-scenario-spec-2026-12-18.md
// 公式來源：勞工保險條例第 19、58、58-1、58-2、74-2 條、施行細則第 45、55、79 條；
// 勞工退休金條例第 14、23、24 條；國民年金法第 7、17、29、30 條；
// 財政部 115 年度綜所稅公告（台財稅字第 11404664070 號）。
// 未核實項（不寫死、畫面明標）：115 年度退職所得定額免稅金額（只寫定性警語）；
// 國保給付／勞退提繳／綜所稅稅額捨入明文未查到，暫用 money() 四捨五入至元；
// 情境 c 以勞退提繳級距近似勞保投保薪資歸級，實際以勞保局分級表為準；
// 國保月投保金額 21,103／自付 1,329／加計 4,049 沿用 retirementCombined 2026-12-07 查證。
import { calculateLaborPension, fin, money } from './decisionTools';
import { getPensionGrade } from './pensionGrade';
import { calculateIncomeTax } from './incomeTax';
import {
  annuityDueMonthlyFactorYears,
  calculateNationalPension,
  LABOR_PENSION_ANNUITY_INTEREST_RATE,
  NATIONAL_PENSION_GENERAL_SELF_PAY_MONTHLY,
} from './retirementCombined';

export const LABOR_INSURANCE_SALARY_CAP = 45_800;
// 累計比較終點（明示為比較終點，非壽命預測）
export const COMPARE_END_AGE = 85;

const round2 = (v: number) => Math.round(v * 100) / 100;

// 法定請領年齡依出生年次（民國）：46 年以前 60、47→61、48→62、49→63、50→64、51 以後 65
export function statutoryAgeByRocBirthYear(rocBirthYear: number): number {
  const y = Math.floor(fin(rocBirthYear));
  if (y <= 46) return 60;
  if (y === 47) return 61;
  if (y === 48) return 62;
  if (y === 49) return 63;
  if (y === 50) return 64;
  return 65;
}

// 每月月底提繳、月複利 r/12 的未來值（報酬率為情境假設，非保證）
export function monthlyContributionFutureValue(monthly: number, months: number, annualReturnRate: number): number {
  const m = Math.max(0, Math.round(fin(months)));
  const r = fin(annualReturnRate) / 100 / 12;
  if (m === 0 || !(fin(monthly) > 0)) return 0;
  if (r === 0) return money(fin(monthly) * m);
  return money(fin(monthly) * ((Math.pow(1 + r, m) - 1) / r));
}

// ── 情境 a：勞保老年年金提早領 vs 延後領 ──────────────────────────────
export interface EarlyLateInput {
  rocBirthYear: number; // 民國出生年，預設 51（法定 65 歲）
  averageInsuredSalary: number; // 平均月投保薪資（最高 60 個月），上限 45,800
  yearsAtStatutoryAge: number; // 法定年齡時的保險年資
  earlyYears: number; // 提前年數 0–5（整年）
  lateYears: number; // 延後年數 0–5（整年）
  continueWorking: boolean; // true 繼續工作至請領（年資隨請領年齡增減）；false 已停工年資固定
}

export interface EarlyLateColumn {
  claimAge: number;
  years: number;
  adjustmentPercent: number; // 增減給 %（-20 ~ +20），標在金額旁
  formula: string;
  eligible: boolean; // 年資滿 15 年才可領年金
  monthly: number;
  lumpSum: number; // 年資未滿 15 年的老年一次金估算（平均薪資 × 年資）
  cumulativeTo85: number; // 累計領到 85 歲（未折現、未計物價調整）
}

export function calculateEarlyVsLate(input: EarlyLateInput) {
  const statutoryAge = statutoryAgeByRocBirthYear(input.rocBirthYear);
  const avgSalary = Math.min(fin(input.averageInsuredSalary), LABOR_INSURANCE_SALARY_CAP);
  const salaryCapped = fin(input.averageInsuredSalary) > LABOR_INSURANCE_SALARY_CAP;
  const baseYears = Math.min(60, fin(input.yearsAtStatutoryAge));
  const earlyYears = Math.min(5, Math.max(0, Math.round(fin(input.earlyYears))));
  const lateYears = Math.min(5, Math.max(0, Math.round(fin(input.lateYears))));

  const column = (offset: number): EarlyLateColumn => {
    const claimAge = statutoryAge + offset;
    const years = round2(input.continueWorking ? Math.max(0, baseYears + offset) : baseYears);
    // calculateLaborPension 以 65 歲為增減給基準，傳偽年齡 65+offset 得到正確 ±4%/年
    const calc = calculateLaborPension(avgSalary, years, 65 + offset, false);
    const eligible = years >= 15 && avgSalary > 0;
    const monthly = eligible ? calc.monthly : 0;
    const monthsTo85 = Math.max(0, (COMPARE_END_AGE - claimAge) * 12);
    return {
      claimAge,
      years,
      adjustmentPercent: offset * 4,
      formula: calc.formula,
      eligible,
      monthly,
      lumpSum: eligible ? 0 : money(avgSalary * years),
      cumulativeTo85: monthly * monthsTo85,
    };
  };

  const early = column(-earlyYears);
  const statutory = column(0);
  const late = column(lateYears);

  // 損益兩平：延後欄累計追上提前欄的年齡（用四捨五入後月領，與畫面一致）
  let breakEvenAge: number | null = null;
  if (early.eligible && late.eligible && late.monthly > early.monthly && late.claimAge > early.claimAge) {
    const headStart = early.monthly * (late.claimAge - early.claimAge) * 12;
    const months = headStart / (late.monthly - early.monthly);
    breakEvenAge = Math.round((late.claimAge + months / 12) * 10) / 10;
  }

  return {
    statutoryAge,
    avgSalary,
    salaryCapped,
    continueWorking: input.continueWorking,
    early,
    statutory,
    late,
    monthlyDiffLateMinusEarly: late.monthly - early.monthly,
    cumulativeDiffLateMinusEarly: late.cumulativeTo85 - early.cumulativeTo85,
    breakEvenAge,
    breakEvenBefore85: breakEvenAge !== null && breakEvenAge <= COMPARE_END_AGE,
  };
}

// ── 情境 b：勞退自提 0% vs 6% ────────────────────────────────────────
export interface SelfContributionInput {
  monthlySalary: number;
  annualSalaryIncome: number; // 年薪資所得（節稅用，含獎金）
  currentAge: number;
  currentBalance?: number; // 專戶現有餘額（兩欄共用，只影響月領總額）
  annualReturnRate: number; // 情境假設，可改，含 0 成長
}

export function calculateSelfContributionCompare(input: SelfContributionInput) {
  const monthlySalary = fin(input.monthlySalary);
  const grade = monthlySalary > 0 ? getPensionGrade(monthlySalary) : 0;
  const gradeCapped = monthlySalary > 150_000;
  const selfMonthly = money(grade * 0.06); // 自提 6%（上限 9,000/月）
  const annualSelf = selfMonthly * 12;
  const currentAge = Math.floor(fin(input.currentAge));
  const alreadyClaimable = currentAge >= 60;
  const contributionYears = Math.max(0, 60 - currentAge);
  const months = contributionYears * 12;
  const annualReturnRate = Math.min(20, fin(input.annualReturnRate));

  // 節稅：稅額差額法（完整稅額函式相減，自動處理跨級距；115 年度單身標準扣除假設）
  const annualIncome = fin(input.annualSalaryIncome);
  const taxBefore = calculateIncomeTax({ salaryIncome: annualIncome });
  const taxAfter = calculateIncomeTax({ salaryIncome: Math.max(0, annualIncome - annualSelf) });
  const taxSavingPerYear = Math.max(0, taxBefore.totalTax - taxAfter.totalTax);
  const marginalRatePercent = Math.round(taxBefore.currentBracket.rate * 100);

  // 專戶差異只看自提那份（雇主 6% 兩欄相同）；現有餘額兩欄共用成長至 60 歲
  const accountDiffAt60 = monthlyContributionFutureValue(selfMonthly, months, annualReturnRate);
  const principalTotal = selfMonthly * months;
  const balanceGrowth = money(fin(input.currentBalance ?? 0) * Math.pow(1 + annualReturnRate / 100 / 12, months));
  const monthlyEligible = contributionYears >= 15;
  const annuityFactor = annuityDueMonthlyFactorYears(23, LABOR_PENSION_ANNUITY_INTEREST_RATE);
  const monthlyDiff = monthlyEligible && annuityFactor > 0
    ? money(accountDiffAt60 / annuityFactor / 12)
    : 0;

  return {
    grade,
    gradeCapped,
    selfMonthly,
    annualSelf,
    currentAge,
    alreadyClaimable,
    contributionYears,
    annualReturnRate,
    taxSavingPerYear,
    taxSavingPerMonth: money(taxSavingPerYear / 12),
    marginalRatePercent,
    noTaxToSave: taxBefore.totalTax === 0,
    accountDiffAt60,
    principalTotal,
    balanceAt60Shared: balanceGrowth,
    monthlyEligible,
    monthlyDiff,
    // 每月實拿差：自提 6% 後每月少拿 selfMonthly，節稅攤回每月約 taxSavingPerMonth
    takeHomeDiffPerMonth: -selfMonthly + money(taxSavingPerYear / 12),
  };
}

// ── 情境 c：換工作（中斷＋薪資變動）vs 留任（簡化版） ──────────────────
export interface JobChangeInput {
  currentAge: number;
  currentLaborYears: number; // 目前勞保年資
  currentMonthlySalary: number;
  newMonthlySalary: number;
  gapMonths: number; // 中斷月數（期間轉國保、保費按時繳）
  annualReturnRate: number;
}

// 投保薪資近似：以勞退提繳級距歸級後箝制 45,800（明示假設，實際以勞保局分級表為準）
const insuredSalaryApprox = (monthlySalary: number) =>
  monthlySalary > 0 ? Math.min(getPensionGrade(monthlySalary), LABOR_INSURANCE_SALARY_CAP) : 0;

export function calculateJobChangeCompare(input: JobChangeInput) {
  const currentAge = Math.min(65, Math.floor(fin(input.currentAge)));
  const yearsTo65 = Math.max(0, 65 - currentAge);
  const gapMonths = Math.min(yearsTo65 * 12, Math.round(fin(input.gapMonths)));
  const gapYears = round2(gapMonths / 12);
  const currentYears = Math.min(60, fin(input.currentLaborYears));
  const annualReturnRate = Math.min(20, fin(input.annualReturnRate));

  const currentInsured = insuredSalaryApprox(fin(input.currentMonthlySalary));
  const newInsured = insuredSalaryApprox(fin(input.newMonthlySalary));
  const currentGrade = fin(input.currentMonthlySalary) > 0 ? getPensionGrade(fin(input.currentMonthlySalary)) : 0;
  const newGrade = fin(input.newMonthlySalary) > 0 ? getPensionGrade(fin(input.newMonthlySalary)) : 0;

  // 留任
  const stayYears = round2(currentYears + yearsTo65);
  const stayCalc = calculateLaborPension(currentInsured, stayYears, 65, false);
  const stayEligible = stayYears >= 15;
  const stayLaborMonthly = stayEligible ? stayCalc.monthly : 0;
  const stayAccount = monthlyContributionFutureValue(money(currentGrade * 0.06), yearsTo65 * 12, annualReturnRate);

  // 換工作：年資扣中斷、國保年資增加、最高 60 個月保護平均投保薪資
  const changeYears = round2(Math.max(0, stayYears - gapYears));
  const futureMonths = Math.max(0, yearsTo65 * 12 - gapMonths);
  let changeAvgInsured = currentInsured;
  if (newInsured > currentInsured) {
    changeAvgInsured = futureMonths >= 60
      ? newInsured
      : money((futureMonths * newInsured + (60 - futureMonths) * currentInsured) / 60);
  }
  const changeCalc = calculateLaborPension(changeAvgInsured, changeYears, 65, false);
  // 勞保年資未滿 15 年但併計國保滿 15 年：65 歲仍領勞保年金（只用勞保年資算）
  const combinedEligible = changeYears < 15 && changeYears > 0 && changeYears + gapYears >= 15;
  const changeEligible = changeYears >= 15 || combinedEligible;
  const changeLaborMonthly = changeEligible ? changeCalc.monthly : 0;
  // 領勞保年金者國保一律 B 式（國民年金法第 30 條第 2 項）
  const national = calculateNationalPension(gapYears, { laborPensionClaimed: changeLaborMonthly > 0 });
  const changeAccount = monthlyContributionFutureValue(money(newGrade * 0.06), futureMonths, annualReturnRate);

  // 勞退 65 歲月領差：平均餘命 19 年因子
  const factor65 = annuityDueMonthlyFactorYears(19, LABOR_PENSION_ANNUITY_INTEREST_RATE);
  const accountDiff = changeAccount - stayAccount;
  const pensionMonthlyDiff = factor65 > 0 ? money(accountDiff / factor65 / 12) : 0;
  const stayPensionMonthly = factor65 > 0 ? money(stayAccount / factor65 / 12) : 0;
  const changePensionMonthly = factor65 > 0 ? money(changeAccount / factor65 / 12) : 0;

  const stayTotalMonthly = stayLaborMonthly + stayPensionMonthly;
  const changeTotalMonthly = changeLaborMonthly + national.monthly + changePensionMonthly;

  return {
    currentAge,
    yearsTo65,
    gapMonths,
    gapYears,
    annualReturnRate,
    stay: {
      laborYears: stayYears,
      avgInsuredSalary: currentInsured,
      laborMonthly: stayLaborMonthly,
      eligible: stayEligible,
      lumpSum: stayEligible ? 0 : money(currentInsured * stayYears),
      nationalYears: 0,
      nationalMonthly: 0,
      pensionAccountAt65: stayAccount,
      pensionMonthly: stayPensionMonthly,
      totalMonthly: stayTotalMonthly,
    },
    change: {
      laborYears: changeYears,
      avgInsuredSalary: changeAvgInsured,
      laborMonthly: changeLaborMonthly,
      eligible: changeEligible,
      combinedEligible,
      lumpSum: changeEligible ? 0 : money(changeAvgInsured * changeYears),
      nationalYears: gapYears,
      nationalMonthly: national.monthly,
      pensionAccountAt65: changeAccount,
      pensionMonthly: changePensionMonthly,
      totalMonthly: changeTotalMonthly,
    },
    totalMonthlyDiff: changeTotalMonthly - stayTotalMonthly,
    accountDiff,
    pensionMonthlyDiff,
    nationalPremiumTotal: NATIONAL_PENSION_GENERAL_SELF_PAY_MONTHLY * gapMonths,
  };
}
