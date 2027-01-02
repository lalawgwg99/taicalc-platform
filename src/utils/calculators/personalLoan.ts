import { calculateDebtConsolidation, fin, MAX_LOAN_MONTHS, money, monthlyPayment, type DebtInput } from './decisionTools';

// 信貸試算：本息攤還月付、總利息、總費用年百分率（APR）與整合對照。
// APR 定義（比照金管會揭露口徑）：以「淨撥付＝貸款金額−開辦費」為現值，
// 每期還款＝月付＋帳管費，求月 IRR 後 ×12 年化。無費用時 APR 等於名目年利率。

export interface PersonalLoanInput {
  amount: number;
  annualRate: number;
  months: number;
  originationFee?: number;
  monthlyFee?: number;
  /** 前幾個月只繳息不還本（寬限期）；預設 0＝一開始就本息攤還。
   *  例：勞工紓困貸款前 6 個月只繳息。一般信貸多半沒有，不要當預設。 */
  graceMonths?: number;
}

// 二分法求月 IRR：PV(r)＝outflow×(1−(1+r)^−n)/r 隨 r 遞減，解 PV＝淨撥付。
// 總還款不超過淨撥付（零成本）時回傳 0。
export function solveMonthlyIrr(netProceeds: number, monthlyOutflow: number, months: number): number {
  if (!(netProceeds > 0) || !(monthlyOutflow > 0) || !(months >= 1)) return 0;
  if (monthlyOutflow * months <= netProceeds) return 0;
  const pv = (r: number) => (r === 0 ? monthlyOutflow * months : monthlyOutflow * (1 - Math.pow(1 + r, -months)) / r);
  let lo = 0, hi = 0.01;
  while (pv(hi) > netProceeds && hi < 10) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > netProceeds) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// 兩段現金流的月 IRR：前 grace 期每月 graceOutflow、之後 amort 期每月 outflow。
function solveGraceMonthlyIrr(netProceeds: number, graceOutflow: number, grace: number, outflow: number, amort: number): number {
  if (!(netProceeds > 0)) return 0;
  if (graceOutflow * grace + outflow * amort <= netProceeds) return 0;
  const annuity = (r: number, n: number) => (n <= 0 ? 0 : r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r);
  const pv = (r: number) => graceOutflow * annuity(r, grace) + outflow * annuity(r, amort) * Math.pow(1 + r, -grace);
  let lo = 0, hi = 0.01;
  while (pv(hi) > netProceeds && hi < 10) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > netProceeds) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export function calculatePersonalLoan(input: PersonalLoanInput) {
  const amount = fin(input.amount);
  const months = Math.min(MAX_LOAN_MONTHS, Math.max(0, Math.round(fin(input.months))));
  // 年利率上限 16%（民法第 205 條，超過部分約定無效）；input max=16 手打可繞過，引擎端再 clamp
  const annualRate = Math.min(16, fin(input.annualRate));
  // 開辦費內扣時不得超過貸款金額，否則淨撥付為負、IRR 無解
  const originationFee = Math.min(amount, fin(input.originationFee ?? 0));
  const monthlyFee = fin(input.monthlyFee ?? 0);
  const hasLoan = amount > 0 && months > 0;

  // 只繳息月數封頂 months-1：至少留 1 期攤還本金，否則永遠還不完
  const graceMonths = hasLoan ? Math.min(months - 1, Math.max(0, Math.round(fin(input.graceMonths ?? 0)))) : 0;
  const amortMonths = months - graceMonths;
  const gracePayment = hasLoan && graceMonths > 0 ? (amount * annualRate) / 100 / 12 : 0;
  const payment = hasLoan ? monthlyPayment(amount, annualRate, amortMonths) : 0;
  const totalInterest = hasLoan ? Math.max(0, gracePayment * graceMonths + payment * amortMonths - amount) : 0;
  const totalFees = hasLoan ? originationFee + monthlyFee * months : 0;
  const totalCost = totalInterest + totalFees;
  // 總支出＝全部還款（月付×期數）＋全部費用；開辦費不論內扣或另付都計入成本
  const totalPaid = hasLoan ? gracePayment * graceMonths + payment * amortMonths + totalFees : 0;
  // 無有效貸款（金額或期數為 0）時實際撥付歸零，不顯示扣費後的假數字
  const netProceeds = hasLoan ? amount - originationFee : 0;
  // 無有效貸款時每月支出歸零，不顯示只剩帳管費的假支出
  const monthlyOutflow = hasLoan ? payment + monthlyFee : 0;
  // 開辦費等於或超過貸款金額時淨撥付為 0，IRR 無解：不得誤報 APR 0.00%
  const aprInvalid = hasLoan && netProceeds <= 0;
  const apr = hasLoan && !aprInvalid
    ? (graceMonths > 0
        ? solveGraceMonthlyIrr(netProceeds, gracePayment + monthlyFee, graceMonths, monthlyOutflow, amortMonths)
        : solveMonthlyIrr(netProceeds, monthlyOutflow, months)) * 12 * 100
    : 0;

  return {
    hasLoan,
    amount: money(amount),
    months,
    annualRate,
    payment: money(payment),
    graceMonths,
    gracePayment: money(gracePayment),
    monthlyFee: money(monthlyFee),
    monthlyOutflow: money(monthlyOutflow),
    totalInterest: money(totalInterest),
    originationFee: money(originationFee),
    totalFees: money(totalFees),
    totalCost: money(totalCost),
    totalPaid: money(totalPaid),
    netProceeds: money(netProceeds),
    apr: Math.round(apr * 100) / 100,
    aprInvalid,
  };
}

// 整合對照：複用 calculateDebtConsolidation（逐筆反推利率、原總利息精確計算），
// 再以新信貸參數算整合後 APR。newCosts 含新利息＋開辦費（違約金固定 0，本頁不建模）。
export function calculateConsolidationComparison(
  debts: DebtInput[],
  newRate: number,
  newMonths: number,
  originationFee: number,
) {
  // 統一 sanitize 後再分派兩邊：利率上限 16%（民法第 205 條）、期數上限 600、費用 fin，
  // 避免月付（債務整合引擎）與 APR（信貸引擎）用不同基準。
  const months = Math.min(MAX_LOAN_MONTHS, Math.max(0, Math.round(fin(newMonths))));
  const safeRate = Math.min(16, fin(newRate));
  const safeFee = fin(originationFee);
  const result = calculateDebtConsolidation(debts, safeRate, months / 12, safeFee, 0, 0);
  const newLoan = calculatePersonalLoan({
    amount: result.balance,
    annualRate: safeRate,
    months,
    originationFee: safeFee,
  });
  return {
    ...result,
    newMonths: months,
    newApr: newLoan.apr,
    newAprInvalid: newLoan.aprInvalid,
    // 整合後總成本（利息＋開辦費）與原總利息的差：負＝整合後較省
    savesTotal: result.totalCostDiff < 0,
    // 月付變低但總成本反而更高＝只是拉長期數的假象
    monthlyDownButCostUp: result.monthlySavings > 0 && result.totalCostDiff > 0,
  };
}
