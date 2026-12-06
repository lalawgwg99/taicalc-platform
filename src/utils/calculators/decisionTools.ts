export const money = (value: number) => Math.round(Number.isFinite(value) ? value : 0);

export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const rate = annualRate / 100 / 12;
  if (rate === 0) return principal / months;
  return principal * rate * (1 + rate) ** months / ((1 + rate) ** months - 1);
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
  if (fuel === 'electric') return { licenseTax: 0, fuelFee: 0 };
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
  const principal = Math.max(0, input.price - input.downPayment);
  const loanMonths = Math.max(1, input.loanYears * 12);
  const payment = monthlyPayment(principal, input.annualRate, loanMonths);
  const loanInterest = amortizationInterest(principal, input.annualRate, payment, Math.min(loanMonths, input.years * 12));
  const taxes = vehicleTaxes(input.cc, input.fuel);
  const energyAnnual = input.efficiency > 0 ? input.annualKm / input.efficiency * input.energyPrice : 0;
  const runningAnnual = taxes.licenseTax + taxes.fuelFee + energyAnnual +
    input.insuranceAnnual + input.maintenanceAnnual + input.parkingMonthly * 12;
  const depreciation = input.price * (1 - input.resaleRate / 100);
  const total = depreciation + loanInterest + runningAnnual * input.years;
  return {
    ...taxes, payment: money(payment), loanInterest: money(loanInterest),
    energyAnnual: money(energyAnnual), runningAnnual: money(runningAnnual),
    depreciation: money(depreciation), total: money(total),
    monthlyTrueCost: money(total / Math.max(1, input.years * 12)),
  };
}

export function calculateSeparation(input: {
  averageMonthlyWage: number; regularMonthlyWage: number; serviceYears: number;
  noticeDaysGiven: number; unusedLeaveDays: number; workedDays: number;
}) {
  // 負數輸入一律歸零，避免算出負資遣費（2026-12-07 實測：年資填 -1 顯示 -$22,500）
  const averageMonthlyWage = Math.max(0, input.averageMonthlyWage || 0);
  const regularMonthlyWage = Math.max(0, input.regularMonthlyWage || 0);
  const serviceYears = Math.max(0, input.serviceYears || 0);
  const noticeDaysGiven = Math.max(0, input.noticeDaysGiven || 0);
  const unusedLeaveDays = Math.max(0, input.unusedLeaveDays || 0);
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
  if (!(balance > 0) || !(payment > 0) || !(months > 0)) return 0;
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
  const valid = debts.filter(d => d.balance > 0 && d.months > 0 && d.payment > 0);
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

  const newMonths = Math.max(1, Math.round(newYears * 12));
  const newPayment = monthlyPayment(balance, newRate, newMonths);
  const newInterest = Math.max(0, newPayment * newMonths - balance);
  // 沒有有效債務（本金為 0）時不應計入開辦費／違約金，否則清空欄位後仍顯示 $5,000
  const newCosts = balance > 0 ? newInterest + Math.max(0, fee) + Math.max(0, penalty) : 0;
  const monthlySavings = currentPayment - newPayment; // 每月少付（正=輕鬆）
  const totalCostDiff = newCosts - currentInterest; // 總成本差（正=整合後總共多付）

  const extraPlan = simulateDebt(balance, newRate, newPayment, Math.max(0, extra));
  return {
    balance: money(balance), currentPayment: money(currentPayment),
    currentInterest: money(currentInterest), currentMonths,
    impliedRates: good.map(d => d.rate),
    hasBroken: broken > 0,
    newPayment: money(newPayment), newInterest: money(newInterest),
    newCosts: money(newCosts),
    monthlySavings: money(monthlySavings),
    totalCostDiff: money(totalCostDiff),
    extraMonths: extraPlan.months, extraInterest: money(extraPlan.interest),
    extraSavings: money(newInterest - extraPlan.interest),
  };
}

export function calculateLaborPension(
  averageInsuredSalary: number, insuredYears: number, claimAge: number, lumpSumEligible: boolean
) {
  // 薪資或年資為 0（或被清空成 NaN／負數）時，不應套用 A 式的 3,000 元固定加給，
  // 否則會顯示「0 年資月領 3,000 元」。0 年資本來就沒有年金可領，直接全歸零。
  if (!(averageInsuredSalary > 0) || !(insuredYears > 0)) {
    return { formula: '—', ageAdjustment: 0, monthly: 0, annual: 0, lumpSum: 0, breakEvenYears: 0 };
  }
  const formulaA = averageInsuredSalary * insuredYears * 0.00775 + 3000;
  const formulaB = averageInsuredSalary * insuredYears * 0.0155;
  const ageAdjustment = claimAge < 65
    ? Math.max(-0.2, (claimAge - 65) * 0.04)
    : Math.min(0.2, (claimAge - 65) * 0.04);
  const monthly = Math.max(formulaA, formulaB) * (1 + ageAdjustment);
  const monthlyRounded = money(monthly);
  const monthsOfSalary = insuredYears <= 15 ? insuredYears : 15 + (insuredYears - 15) * 2;
  const lumpSum = lumpSumEligible ? averageInsuredSalary * Math.min(45, monthsOfSalary) : 0;
  return {
    formula: formulaA >= formulaB ? 'A 式' : 'B 式',
    // 年領以「四捨五入後的月領 × 12」計，與畫面月領金額一致（實際入帳即按月領金額發給）
    ageAdjustment, monthly: monthlyRounded, annual: monthlyRounded * 12,
    lumpSum: money(lumpSum),
    breakEvenYears: lumpSum > 0 && monthly > 0 ? lumpSum / monthly / 12 : 0,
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
  // 116 年（2027）起免稅額調高：遺產稅 1,492 萬、贈與稅 273 萬（財政部 2026-12-01 公告，台財稅字第 11504670220 號）；
  // 課稅級距與各項扣除額 CPI 未達調整門檻，維持不變。
  year?: 115 | 116;
}) {
  const is116 = input.year === 116;
  if (input.type === 'gift') {
    const exemption = is116 ? 2_730_000 : 2_440_000;
    const net = Math.max(0, input.gross - input.debts - exemption - input.otherDeductions);
    return { exemption, deductions: input.debts + input.otherDeductions, net, tax: progressiveTax(net, 28_110_000, 56_210_000) };
  }
  const clampCount = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  // 未成年直系卑親屬加扣：人數 × 距成年年數（上限 18 年）× 56 萬；
  // 受扶養兄弟姊妹及祖父母：每人 56 萬。未傳入時皆為 0，舊行為不變。
  const minorExtra = clampCount(input.minorChildren) * Math.min(18, clampCount(input.minorYears)) * 560_000;
  const siblingDed = clampCount(input.siblings) * 560_000;
  const exemption = is116 ? 14_920_000 : 13_330_000;
  const deductions = input.debts + (input.spouse ? 5_530_000 : 0) + input.children * 560_000 +
    input.parents * 1_380_000 + input.disabled * 6_930_000 + 1_380_000 + minorExtra + siblingDed + input.otherDeductions;
  const net = Math.max(0, input.gross - exemption - deductions);
  return { exemption, deductions, net, tax: progressiveTax(net, 56_210_000, 112_420_000), minorExtra, siblingDed };
}

// 分年贈與對比：一次給 vs 平分兩年給。
// 第一年用所選年度免稅額、第二年用次年免稅額（115 年選項＝今年 244 萬＋明年 273 萬跨年拆分；
// 116 年選項＝273 萬＋273 萬，117 年未公告暫以 273 萬估）。
// 以可扣除後金額（總額－負擔－其他扣除額）平分兩年試算。
export function calculateGiftSplit(input: { gross: number; debts: number; otherDeductions: number }, year: 115 | 116 = 115) {
  const firstExemption = year === 116 ? 2_730_000 : 2_440_000;
  const secondExemption = 2_730_000;
  const base = Math.max(0, (Number(input.gross) || 0) - (Number(input.debts) || 0) - (Number(input.otherDeductions) || 0));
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
  const insuredSalary = Math.max(0, input.insuredSalary || 0);
  const p1 = Math.min(6, Math.max(0, input.parent1Months || 0));
  const p2 = Math.min(6, Math.max(0, input.parent2Months || 0));
  // 育兒津貼只發到未滿 2 歲，最多 24 個月（2026-12-07 實測發現月數未設上限）
  const allowanceMonths = Math.min(24, Math.max(0, input.allowanceMonths || 0));
  const childOrder = Math.max(1, Math.floor(input.childOrder || 1));
  const leaveBenefit = insuredSalary * 0.8 * (p1 + p2);
  const allowanceMonthly = input.publicCare ? 0 : childOrder <= 1 ? 5000 : childOrder === 2 ? 6000 : 7000;
  return {
    leaveBenefit: money(leaveBenefit), allowanceMonthly,
    allowanceTotal: money(allowanceMonthly * allowanceMonths),
    total: money(leaveBenefit + allowanceMonthly * allowanceMonths),
    incomeGap: money(insuredSalary * 0.2 * (p1 + p2)),
  };
}

export function calculateHomeCost(input: {
  assessedHouseValue: number; houseTaxRate: number; declaredLandValue: number; landTaxRate: number;
  mortgageBalance: number; mortgageRate: number; mortgageYears: number;
  managementMonthly: number; repairAnnual: number; insuranceAnnual: number;
}) {
  const houseTax = input.assessedHouseValue * input.houseTaxRate / 100;
  const landTax = input.declaredLandValue * input.landTaxRate / 100;
  const mortgagePayment = monthlyPayment(input.mortgageBalance, input.mortgageRate, input.mortgageYears * 12);
  const firstYearInterest = amortizationInterest(input.mortgageBalance, input.mortgageRate, mortgagePayment, 12);
  const annualCost = houseTax + landTax + input.managementMonthly * 12 + input.repairAnnual + input.insuranceAnnual + firstYearInterest;
  const annualCashOutflow = houseTax + landTax + input.managementMonthly * 12 + input.repairAnnual + input.insuranceAnnual + mortgagePayment * 12;
  return {
    houseTax: money(houseTax), landTax: money(landTax), mortgagePayment: money(mortgagePayment),
    firstYearInterest: money(firstYearInterest), annualCost: money(annualCost),
    monthlyCost: money(annualCost / 12), annualCashOutflow: money(annualCashOutflow),
  };
}

function amortizationInterest(principal: number, annualRate: number, payment: number, months: number) {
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

export interface ReturnScenario { name: string; nominalRate: number; feeRate: number; taxDrag: number }

export function calculateRealReturns(
  principal: number, years: number, inflation: number, monthlyContribution: number, scenarios: ReturnScenario[]
) {
  return scenarios.map(scenario => {
    const netNominalRate = (scenario.nominalRate - scenario.feeRate - scenario.taxDrag) / 100;
    const monthlyRate = netNominalRate / 12;
    const months = years * 12;
    const principalFuture = principal * (1 + monthlyRate) ** months;
    const contributionFuture = monthlyRate === 0
      ? monthlyContribution * months
      : monthlyContribution * (((1 + monthlyRate) ** months - 1) / monthlyRate);
    const nominalValue = principalFuture + contributionFuture;
    const realValue = nominalValue / (1 + inflation / 100) ** years;
    const realAnnualRate = (1 + netNominalRate) / (1 + inflation / 100) - 1;
    return { ...scenario, nominalValue: money(nominalValue), realValue: money(realValue), realAnnualRate };
  });
}
