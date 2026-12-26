import { LABOR_INSURANCE_MAX } from '../../data/calculators/taiwanInsurance';

export const money = (value: number) => Math.round(Number.isFinite(value) ? value : 0);

// 有限值守衛：Infinity／NaN／負數一律歸零（1e999 這類輸入不可穿透計算）
export const fin = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0);

// 勞保投保薪資上限以 taiwanInsurance.ts 的 LABOR_INSURANCE_MAX 為單一來源
// （115 年分級表最高級 45,800 元）：育嬰留停、勞保年金、失業給付皆以此為上限。

// 期數上限 600 期（50 年）：超過視為輸入異常，避免 (1+r)^n 溢位成 Infinity/Infinity=NaN
export const MAX_LOAN_MONTHS = 600;

export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  if (!Number.isFinite(principal) || !Number.isFinite(months) || !(principal > 0) || !(months > 0)) return 0;
  const term = Math.min(MAX_LOAN_MONTHS, Math.round(months));
  const rate = Math.max(0, Number.isFinite(annualRate) ? annualRate : 0) / 100 / 12;
  if (rate === 0) return principal / term;
  // 數值穩定式：1-(1+r)^-n 在 n 很大時趨近 1，不會溢位（舊式 (1+r)^n/((1+r)^n-1) 會 NaN）
  return principal * rate / (1 - Math.pow(1 + rate, -term));
}

const LICENSE_TAX = [
  [500, 1620], [600, 2160], [1200, 4320], [1800, 7120], [2400, 11230],
  [3000, 15210], [4200, 28220], [5400, 46170], [6600, 69690],
  [7800, 117000], [Infinity, 151200],
] as const;

const FUEL_FEE = [
  [500, 2160, 1296], [600, 2880, 1728], [1200, 4320, 2592], [1800, 4800, 2880],
  [2400, 6180, 3708], [3000, 7200, 4320], [3600, 8640, 5184],
  [4200, 9810, 5886], [4800, 11220, 6732], [5400, 12180, 7308],
  [6000, 13080, 7848], [6600, 13950, 8370], [7200, 14910, 8946],
  [Infinity, 15720, 9432],
] as const;

export function vehicleTaxes(cc: number, fuel: 'gasoline' | 'hybrid' | 'diesel' | 'electric') {
  // 排氣量 0／負數／非有限值視為未填，不套最低級距收稅
  if (fuel === 'electric' || !(cc > 0) || !Number.isFinite(cc)) return { licenseTax: 0, fuelFee: 0 };
  const licenseTax = LICENSE_TAX.find(([max]) => cc <= max)?.[1] ?? 0;
  const row = FUEL_FEE.find(([max]) => cc <= max);
  return { licenseTax, fuelFee: row ? row[fuel === 'diesel' ? 2 : 1] : 0 };
}

// 殘值估算：新車落地約剩 88%，之後每年折舊約 10.4%（指數遞減），貼近台灣二手行情。
// 開 1 年約 79%、3 年約 63%、5 年約 51%、8 年約 37%、10 年約 29%。
export function estimateResaleRate(years: number): number {
  const y = Math.max(0, years || 0);
  return Math.round(Math.min(88, Math.max(5, 88 * Math.exp(-0.11 * y))));
}

export function calculateCarCost(input: {  price: number; downPayment: number; annualRate: number; loanYears: number;
  years: number; cc: number; fuel: 'gasoline' | 'hybrid' | 'diesel' | 'electric';
  annualKm: number; efficiency: number; energyPrice: number; insuranceAnnual: number;
  maintenanceAnnual: number; parkingMonthly: number; resaleRate: number;
}) {
  // 負數／空值／Infinity 一律歸零（fin），持有年限至少以 1 年攤提、上限 50 年：
  // 否則持有 -5 年會算出負的每月成本、0 年會把折舊全擠進一個月（2026-12-15 巡檢實測）。
  const price = fin(input.price);
  const years = Math.min(50, Math.max(1, fin(input.years)));
  const annualRate = fin(input.annualRate);
  const principal = Math.max(0, price - fin(input.downPayment));
  const loanMonths = Math.max(1, Math.min(MAX_LOAN_MONTHS, Math.round(fin(input.loanYears) * 12)));
  const payment = monthlyPayment(principal, annualRate, loanMonths);
  const loanInterest = amortizationInterest(principal, annualRate, payment, Math.min(loanMonths, years * 12));
  const taxes = vehicleTaxes(fin(input.cc), input.fuel);
  const efficiency = fin(input.efficiency);
  const energyAnnual = efficiency > 0 ? fin(input.annualKm) / efficiency * fin(input.energyPrice) : 0;
  const runningAnnual = taxes.licenseTax + taxes.fuelFee + energyAnnual +
    fin(input.insuranceAnnual) + fin(input.maintenanceAnnual) + fin(input.parkingMonthly) * 12;
  const resaleRate = Math.min(100, fin(input.resaleRate));
  const depreciation = price * (1 - resaleRate / 100);
  const total = depreciation + loanInterest + runningAnnual * years;
  return {
    ...taxes, payment: money(payment), loanInterest: money(loanInterest),
    energyAnnual: money(energyAnnual), runningAnnual: money(runningAnnual),
    depreciation: money(depreciation), total: money(total),
    monthlyTrueCost: money(total / (years * 12)),
  };
}

export function calculateSeparation(input: {
  averageMonthlyWage: number; regularMonthlyWage: number; serviceYears: number;
  noticeDaysGiven: number; unusedLeaveDays: number; workedDays: number;
}) {
  // 負數輸入一律歸零，避免算出負資遣費（2026-12-07 實測：年資填 -1 顯示 -$22,500）
  const averageMonthlyWage = fin(input.averageMonthlyWage);
  const regularMonthlyWage = fin(input.regularMonthlyWage);
  const serviceYears = fin(input.serviceYears);
  const noticeDaysGiven = fin(input.noticeDaysGiven);
  // 未休特休天數上限 365 天，避免填 10,000 天算出天文數字
  const unusedLeaveDays = Math.min(365, fin(input.unusedLeaveDays));
  const workedDays = Math.min(31, Math.max(0, input.workedDays || 0));
  const severance = Math.min(averageMonthlyWage * serviceYears * 0.5, averageMonthlyWage * 6);
  const statutoryNoticeDays = serviceYears < 0.25 ? 0 : serviceYears < 1 ? 10 : serviceYears < 3 ? 20 : 30;
  const noticeDailyWage = Math.max(regularMonthlyWage / 30, averageMonthlyWage / 30);
  const noticePay = noticeDailyWage * Math.max(0, statutoryNoticeDays - noticeDaysGiven);
  const unusedLeavePay = regularMonthlyWage / 30 * unusedLeaveDays;
  const finalSalary = regularMonthlyWage / 30 * workedDays;
  return {
    severance: money(severance), statutoryNoticeDays, noticePay: money(noticePay),
    unusedLeavePay: money(unusedLeavePay), finalSalary: money(finalSalary),
    total: money(severance + noticePay + unusedLeavePay + finalSalary),
  };
}

function simulateDebt(balance: number, annualRate: number, payment: number, extra = 0) {
  let remaining = Math.max(0, balance);
  let interest = 0;
  let months = 0;
  const monthlyRate = annualRate / 100 / 12;
  const monthlyOutflow = payment + extra;
  while (remaining > 0.01 && months < 1200) {
    const monthInterest = remaining * monthlyRate;
    if (monthlyOutflow <= monthInterest) return { months: Infinity, interest: Infinity };
    interest += monthInterest;
    remaining -= Math.min(remaining, monthlyOutflow - monthInterest);
    months++;
  }
  return { months, interest };
}

export interface DebtInput { balance: number; months: number; payment: number }

// 由餘額、月付、剩餘期數反推年利率（二分法解本息攤還公式）
export function impliedAnnualRate(balance: number, payment: number, months: number): number {
  if (!Number.isFinite(balance) || !Number.isFinite(payment) || !Number.isFinite(months)) return 0;
  if (!(balance > 0) || !(payment > 0) || !(months > 0)) return 0;
  months = Math.min(MAX_LOAN_MONTHS, months);
  const minPayment = balance / months;
  if (payment <= minPayment) return 0;
  const pmt = (r: number) => (r <= 0 ? minPayment : balance * r / (1 - Math.pow(1 + r, -months)));
  let lo = 0, hi = 0.05;
  while (pmt(hi) < payment && hi < 2) hi *= 2;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    if (pmt(mid) < payment) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2 * 12 * 100;
}

export function calculateDebtConsolidation(
  debts: DebtInput[], newRate: number, newYears: number, fee: number, penalty: number, extra: number
) {
  // 保留原始編號：壞帳被排除後，推算利率的「第 N 筆」標示才不會錯位
  const valid = debts
    .map((d, index) => ({
      balance: fin(d.balance),
      // 期數取整並封頂 600：小數期數／天文期數不可穿透總利息計算
      months: Math.min(MAX_LOAN_MONTHS, Math.round(fin(d.months))),
      payment: fin(d.payment),
      index,
    }))
    .filter(d => d.balance > 0 && d.months > 0 && d.payment > 0);
  // 每筆：推算年利率；剩餘總利息 = 月付×期數 − 本金（精確，不用模擬）
  const per = valid.map(d => {
    const rate = impliedAnnualRate(d.balance, d.payment, d.months);
    const totalInterest = d.payment * d.months - d.balance;
    return { ...d, rate, totalInterest };
  });
  const broken = per.filter(d => d.totalInterest < 0).length;
  const good = per.filter(d => d.totalInterest >= 0);
  const balance = good.reduce((sum, d) => sum + d.balance, 0);
  const currentPayment = good.reduce((sum, d) => sum + d.payment, 0);
  const currentInterest = good.reduce((sum, d) => sum + d.totalInterest, 0);
  const currentMonths = good.length ? Math.max(...good.map(d => d.months)) : 0;

  // 新貸款年利率上限 16%（民法第 205 條，超過部分約定無效），與信貸試算同口徑
  const safeNewRate = Math.min(16, fin(newRate));
  const newTermValid = Number.isFinite(newYears) && newYears > 0;
  const newMonths = newTermValid ? Math.max(1, Math.min(MAX_LOAN_MONTHS, Math.round(newYears * 12))) : 0;
  const newPayment = newTermValid ? monthlyPayment(balance, safeNewRate, newMonths) : 0;
  const newInterest = newTermValid ? Math.max(0, newPayment * newMonths - balance) : 0;
  // 沒有有效債務（本金為 0）時不應計入開辦費／違約金，否則清空欄位後仍顯示 $5,000
  const newCosts = newTermValid && balance > 0 ? newInterest + fin(fee) + fin(penalty) : 0;
  const monthlySavings = newTermValid ? currentPayment - newPayment : 0; // 每月少付（正=輕鬆）
  const totalCostDiff = newTermValid ? newCosts - currentInterest : 0; // 總成本差（正=整合後總共多付）

  const extraPlan = newTermValid
    ? simulateDebt(balance, safeNewRate, newPayment, fin(extra))
    : { months: 0, interest: 0 };
  return {
    balance: money(balance), currentPayment: money(currentPayment),
    currentInterest: money(currentInterest), currentMonths,
    impliedRates: good.map(d => ({ index: d.index, rate: d.rate })),
    hasBroken: broken > 0,
    newPayment: money(newPayment), newInterest: money(newInterest),
    newCosts: money(newCosts),
    monthlySavings: money(monthlySavings),
    totalCostDiff: money(totalCostDiff),
    extraMonths: extraPlan.months, extraInterest: money(extraPlan.interest),
    extraSavings: money(newInterest - extraPlan.interest), newTermValid,
  };
}

/** 勞保老年年金法定請領年齡依出生年次（民國）：46 年以前 60 歲，之後每晚一年加 1 歲，51 年以後 65 歲。 */
export function laborPensionStatutoryAge(rocBirthYear: number): number {
  const y = Number(rocBirthYear);
  if (!Number.isFinite(y) || y <= 0) return 65;
  if (y <= 46) return 60;
  return Math.min(65, 60 + (y - 46));
}

export function calculateLaborPension(
  averageInsuredSalary: number, insuredYears: number, claimAge: number, lumpSumEligible: boolean,
  statutoryAge = 65
) {
  // 薪資或年資為 0（或被清空成 NaN／負數）時，不應套用 A 式的 3,000 元固定加給，
  // 否則會顯示「0 年資月領 3,000 元」。0 年資本來就沒有年金可領，直接全歸零。
  if (!(averageInsuredSalary > 0) || !(insuredYears > 0)) {
    return { formula: '—', formulaA: 0, formulaB: 0, ageAdjustment: 0, monthly: 0, annual: 0, lumpSum: 0, breakEvenYears: 0, appliedInsuredSalary: 0, insuredSalaryCapped: false };
  }
  // 平均月投保薪資上限 45,800 元：填月薪 10 萬直接試算會高估一倍以上
  const appliedInsuredSalary = Math.min(fin(averageInsuredSalary), LABOR_INSURANCE_MAX);
  const insuredSalaryCapped = fin(averageInsuredSalary) > LABOR_INSURANCE_MAX;
  const years = Math.min(60, fin(insuredYears));
  // Infinity 等非有限輸入經 fin() 歸零後，A 式仍會剩 3,000 元加給，須整體歸零
  if (!(appliedInsuredSalary > 0) || !(years > 0)) {
    return { formula: '—', formulaA: 0, formulaB: 0, ageAdjustment: 0, monthly: 0, annual: 0, lumpSum: 0, breakEvenYears: 0, appliedInsuredSalary: 0, insuredSalaryCapped };
  }
  const age = Number.isFinite(claimAge) ? claimAge : 65;
  const formulaA = appliedInsuredSalary * years * 0.00775 + 3000;
  const formulaB = appliedInsuredSalary * years * 0.0155;
  const baseAge = Number.isFinite(statutoryAge) ? Math.min(65, Math.max(60, statutoryAge)) : 65;
  const ageAdjustment = Math.min(0.2, Math.max(-0.2, (age - baseAge) * 0.04));
  const monthly = Math.max(formulaA, formulaB) * (1 + ageAdjustment);
  const monthlyRounded = money(monthly);
  const monthsOfSalary = years <= 15 ? years : 15 + (years - 15) * 2;
  const lumpSum = lumpSumEligible ? appliedInsuredSalary * Math.min(45, monthsOfSalary) : 0;
  return {
    formula: formulaA >= formulaB ? 'A 式' : 'B 式',
    // A／B 兩式金額（含提前／延後增減給），供合併試算並列顯示擇優過程
    formulaA: money(formulaA * (1 + ageAdjustment)),
    formulaB: money(formulaB * (1 + ageAdjustment)),
    // 年領以「四捨五入後的月領 × 12」計，與畫面月領金額一致（實際入帳即按月領金額發給）
    ageAdjustment, monthly: monthlyRounded, annual: monthlyRounded * 12,
    lumpSum: money(lumpSum),
    breakEvenYears: lumpSum > 0 && monthly > 0 ? lumpSum / monthly / 12 : 0,
    appliedInsuredSalary, insuredSalaryCapped,
  };
}

function progressiveTax(net: number, first: number, second: number) {
  const taxable = Math.max(0, net);
  return money(Math.min(taxable, first) * 0.1 +
    Math.min(Math.max(taxable - first, 0), second - first) * 0.15 +
    Math.max(taxable - second, 0) * 0.2);
}

export function calculateEstateTax(input: {
  type: 'estate' | 'gift'; gross: number; debts: number; spouse: boolean;
  children: number; parents: number; disabled: number; otherDeductions: number;
  minorChildren?: number; minorYears?: number; siblings?: number;
  minorSiblings?: number; minorSiblingYears?: number;
  // 軍警公教人員因執行職務死亡者，遺產稅免稅額加倍（遺產及贈與稅法第 18 條）
  dutyDeath?: boolean;
  // 116 年（2027）起免稅額調高：遺產稅 1,492 萬、贈與稅 273 萬（財政部 2026-12-01 公告，台財稅字第 11504670220 號）；
  // 課稅級距與各項扣除額 CPI 未達調整門檻，維持不變。
  year?: 115 | 116;
}) {
  const is116 = input.year === 116;
  const gross = fin(input.gross);
  const debts = fin(input.debts);
  const otherDeductions = fin(input.otherDeductions);
  if (input.type === 'gift') {
    const exemption = is116 ? 2_730_000 : 2_440_000;
    const net = Math.max(0, gross - debts - exemption - otherDeductions);
    return { exemption, deductions: debts + otherDeductions, net, tax: progressiveTax(net, 28_110_000, 56_210_000) };
  }
  const clampCount = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  // 距成年年數：不滿一年以一年計算（遺產及贈與稅法施行細則第 10 條之 1），上限 18 年
  const yearsToAdult = (v: unknown) => Math.min(18, Math.ceil(fin(Number(v) || 0)));
  // 未成年直系卑親屬是直系卑親屬的子集：人數取兩者較大值，基本扣除與加扣一併計
  const minorChildren = clampCount(input.minorChildren);
  const children = Math.max(clampCount(input.children), minorChildren);
  const minorExtra = minorChildren * yearsToAdult(input.minorYears) * 560_000;
  // 受扶養兄弟姊妹及祖父母每人 56 萬；未成年兄弟姊妹另按距成年年數每年加扣 56 萬
  const minorSiblings = clampCount(input.minorSiblings);
  const siblings = Math.max(clampCount(input.siblings), minorSiblings);
  const siblingDed = siblings * 560_000 + minorSiblings * yearsToAdult(input.minorSiblingYears) * 560_000;
  const baseExemption = is116 ? 14_920_000 : 13_330_000;
  const exemption = input.dutyDeath ? baseExemption * 2 : baseExemption;
  const deductions = debts + (input.spouse ? 5_530_000 : 0) + children * 560_000 +
    clampCount(input.parents) * 1_380_000 + clampCount(input.disabled) * 6_930_000 + 1_380_000 + minorExtra + siblingDed + otherDeductions;
  const net = Math.max(0, gross - exemption - deductions);
  return { exemption, deductions, net, tax: progressiveTax(net, 56_210_000, 112_420_000), minorExtra, siblingDed };
}

// 分年贈與對比：一次給 vs 平分兩年給。
// 第一年用所選年度免稅額、第二年用次年免稅額（115 年選項＝今年 244 萬＋明年 273 萬跨年拆分；
// 116 年選項＝273 萬＋273 萬，117 年未公告暫以 273 萬估）。
// 以可扣除後金額（總額－負擔－其他扣除額）平分兩年試算。
export function calculateGiftSplit(input: { gross: number; debts: number; otherDeductions: number }, year: 115 | 116 = 115) {
  const firstExemption = year === 116 ? 2_730_000 : 2_440_000;
  const secondExemption = 2_730_000;
  const base = Math.max(0, fin(Number(input.gross) || 0) - fin(Number(input.debts) || 0) - fin(Number(input.otherDeductions) || 0));
  const onceNet = Math.max(0, base - firstExemption);
  const once = progressiveTax(onceNet, 28_110_000, 56_210_000);
  const half = base / 2;
  const split = progressiveTax(Math.max(0, half - firstExemption), 28_110_000, 56_210_000)
    + progressiveTax(Math.max(0, half - secondExemption), 28_110_000, 56_210_000);
  return { once, split, saved: Math.max(0, once - split), firstExemption, secondExemption };
}

export function calculateParentalBenefits(input: {
  insuredSalary: number; parent1Months: number; parent2Months: number;
  childOrder: number; allowanceMonths: number; publicCare: boolean;
}) {
  // 平均月投保薪資上限 45,800 元（勞保分級表最高級），填月薪會高估給付；
  // 平均值先四捨五入至元（勞保條例第 19 條），與育嬰留停津貼工具同口徑
  const insuredSalary = Math.min(Math.round(fin(input.insuredSalary)), LABOR_INSURANCE_MAX);
  const insuredSalaryCapped = fin(input.insuredSalary) > LABOR_INSURANCE_MAX;
  const p1 = Math.min(6, fin(input.parent1Months));
  const p2 = Math.min(6, fin(input.parent2Months));
  // 育兒津貼發放至滿 2 歲當月止、溯自出生月份，出生當月即申請最多 25 個月
  const allowanceMonths = Math.min(25, fin(input.allowanceMonths));
  const allowanceCapped = fin(input.allowanceMonths) > 25;
  const childOrder = Math.max(1, Math.floor(input.childOrder || 1));
  // 津貼 60% 與政府補助 20% 分別算到元再相加（勞保條例施行細則第 55 條
  // 角以下四捨五入），不可用 80% 一次算：投保 29,503 時每月 23,603 元，
  // 80% 直算會少 1 元，與育嬰留停津貼工具對不起來（2026-12-25 巡檢第 8 組）
  const leaveMonthly = Math.round(insuredSalary * 0.6) + Math.round(insuredSalary * 0.2);
  const leaveBenefit = leaveMonthly * (p1 + p2);
  const allowanceMonthly = input.publicCare ? 0 : childOrder <= 1 ? 5000 : childOrder === 2 ? 6000 : 7000;
  // 留停期間同時領育兒津貼，收入缺口須扣掉重疊月份的津貼，否則高估（預設例：96,000→36,000）
  const leaveMonths = p1 + p2;
  const allowanceDuringLeave = allowanceMonthly * Math.min(leaveMonths, allowanceMonths);
  return {
    leaveBenefit: money(leaveBenefit), allowanceMonthly,
    allowanceTotal: money(allowanceMonthly * allowanceMonths),
    total: money(leaveBenefit + allowanceMonthly * allowanceMonths),
    incomeGap: money(Math.max(0, (insuredSalary - leaveMonthly) * leaveMonths - allowanceDuringLeave)),
    appliedInsuredSalary: insuredSalary, insuredSalaryCapped, allowanceCapped,
    appliedAllowanceMonths: allowanceMonths,
  };
}

export function calculateHomeCost(input: {
  assessedHouseValue: number; houseTaxRate: number; declaredLandValue: number; landTaxRate: number;
  mortgageBalance: number; mortgageRate: number; mortgageYears: number;
  managementMonthly: number; repairAnnual: number; insuranceAnnual: number;
}) {
  const houseTax = fin(input.assessedHouseValue) * fin(input.houseTaxRate) / 100;
  const landTax = fin(input.declaredLandValue) * fin(input.landTaxRate) / 100;
  const mortgageYears = fin(input.mortgageYears);
  const mortgagePayment = mortgageYears > 0
    ? monthlyPayment(fin(input.mortgageBalance), fin(input.mortgageRate), Math.min(MAX_LOAN_MONTHS, mortgageYears * 12))
    : 0;
  const firstYearInterest = mortgageYears > 0
    ? amortizationInterest(fin(input.mortgageBalance), fin(input.mortgageRate), mortgagePayment, 12)
    : 0;
  const annualCost = houseTax + landTax + fin(input.managementMonthly) * 12 + fin(input.repairAnnual) + fin(input.insuranceAnnual) + firstYearInterest;
  const annualCashOutflow = houseTax + landTax + fin(input.managementMonthly) * 12 + fin(input.repairAnnual) + fin(input.insuranceAnnual) + mortgagePayment * 12;
  return {
    houseTax: money(houseTax), landTax: money(landTax), mortgagePayment: money(mortgagePayment),
    firstYearInterest: money(firstYearInterest), annualCost: money(annualCost),
    monthlyCost: money(annualCost / 12), annualCashOutflow: money(annualCashOutflow),
  };
}

function amortizationInterest(principal: number, annualRate: number, payment: number, months: number) {
  if (!(payment > 0) || !(principal > 0)) return 0;
  let remaining = Math.max(0, principal);
  let interest = 0;
  const rate = annualRate / 100 / 12;
  for (let month = 0; month < months && remaining > 0.01; month++) {
    const charge = remaining * rate;
    interest += charge;
    remaining -= Math.min(remaining, Math.max(0, payment - charge));
  }
  return interest;
}
