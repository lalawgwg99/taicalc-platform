import { calculatePersonalLoan } from './personalLoan';
import { fin, money } from './decisionTools';

// 車貸試算：貸款金額＝車價−頭期款，月付／總利息／APR 複用信貸試算的
// calculatePersonalLoan（本息攤還＋淨撥付 IRR 年化），不重寫公式。
// 買車總支出＝頭期款＋全部還款（月付×期數）＋費用；與全額現金買的差額＝總利息＋費用。

export interface CarLoanInput {
  carPrice: number;
  downPayment: number;
  annualRate: number;
  months: number;
  originationFee?: number;
}

// 「頭期多付一筆」的對照金額（元）
export const EXTRA_DOWN_PAYMENT = 100000;

export function calculateCarLoan(input: CarLoanInput) {
  const carPrice = fin(input.carPrice);
  // 頭期款不得超過車價；等於車價＝全額現金，不需貸款
  const downPayment = Math.min(carPrice, fin(input.downPayment));
  const loanAmount = Math.max(0, carPrice - downPayment);
  const downPaymentPercent = carPrice > 0 ? Math.round((downPayment / carPrice) * 1000) / 10 : 0;

  const loan = calculatePersonalLoan({
    amount: loanAmount,
    annualRate: input.annualRate,
    months: input.months,
    originationFee: input.originationFee ?? 0,
  });

  // 區分「全額現金」（貸款金額 0）與「期數未填」（有貸款金額但期數 0）：
  // 後者不得誤走全額現金分支，頭期多付對照亦不成立。
  const isCash = loanAmount === 0;
  const monthsInvalid = loanAmount > 0 && loan.months === 0;

  // 頭期多付 10 萬對照：貸款少 10 萬（不足 10 萬時以全額現金為對照）
  const extra = Math.min(EXTRA_DOWN_PAYMENT, loanAmount);
  const altLoan = extra > 0 && loan.hasLoan
    ? calculatePersonalLoan({
        amount: loanAmount - extra,
        annualRate: input.annualRate,
        months: input.months,
        originationFee: input.originationFee ?? 0,
      })
    : null;

  return {
    hasLoan: loan.hasLoan,
    isCash,
    monthsInvalid,
    aprInvalid: loan.aprInvalid,
    carPrice: money(carPrice),
    downPayment: money(downPayment),
    downPaymentPercent,
    loanAmount: money(loanAmount),
    months: loan.months,
    annualRate: loan.annualRate,
    payment: loan.payment,
    totalInterest: loan.totalInterest,
    originationFee: loan.originationFee,
    totalFees: loan.totalFees,
    // 與全額現金買相比多付的金額（利息＋費用）
    extraVsCash: loan.totalCost,
    // 買車總支出＝頭期款＋全部還款＋費用
    totalExpenditure: money(downPayment + loan.totalPaid),
    netProceeds: loan.netProceeds,
    apr: loan.apr,
    // 頭期多付對照（extra=0 時為 null）
    extraDown: altLoan
      ? {
          extra: money(extra),
          payment: altLoan.payment,
          monthlySaving: money(loan.payment - altLoan.payment),
          interestSaving: money(loan.totalInterest - altLoan.totalInterest),
        }
      : null,
  };
}
