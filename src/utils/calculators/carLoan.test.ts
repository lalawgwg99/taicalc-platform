import { describe, expect, it } from 'vitest';
import { calculateCarLoan } from './carLoan';

// 驗證案例以本息攤還公式精算：月付＝P×r×(1+r)^n÷[(1+r)^n−1]，r＝年利率÷12。
// 64 萬／4.5%／60 期：r=0.375%，月付 11,931.53→11,932，總利息 75,892。

describe('calculateCarLoan', () => {
  it('預設案例：車價 80 萬、頭期 16 萬、4.5%、60 期', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60 });
    expect(r.hasLoan).toBe(true);
    expect(r.loanAmount).toBe(640000);
    expect(r.downPaymentPercent).toBe(20);
    expect(r.payment).toBe(11932);
    expect(r.totalInterest).toBe(75892);
    expect(r.totalExpenditure).toBe(875892); // 頭期 160,000＋還款 715,892
    expect(r.extraVsCash).toBe(75892); // 無費用時＝總利息
  });

  it('無費用時 APR 等於名目利率', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60 });
    expect(r.apr).toBeCloseTo(4.5, 2);
  });

  it('開辦費 2,600 元時 APR 高於名目利率（精算 4.67%）', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60, originationFee: 2600 });
    expect(r.apr).toBeCloseTo(4.67, 2);
    expect(r.extraVsCash).toBe(75892 + 2600);
    expect(r.totalExpenditure).toBe(875892 + 2600);
  });

  it('頭期多付 10 萬：月付少 1,865、省利息 11,858', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60 });
    expect(r.extraDown).not.toBeNull();
    expect(r.extraDown!.extra).toBe(100000);
    expect(r.extraDown!.payment).toBe(10067);
    // 月付差以顯示值相減（11,932−10,067），與畫面數字一致
    expect(r.extraDown!.monthlySaving).toBe(1865);
    expect(r.extraDown!.interestSaving).toBe(11858);
  });

  it('頭期＝車價：不需貸款，總支出＝車價', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 800000, annualRate: 4.5, months: 60 });
    expect(r.hasLoan).toBe(false);
    expect(r.loanAmount).toBe(0);
    expect(r.payment).toBe(0);
    expect(r.totalInterest).toBe(0);
    expect(r.apr).toBe(0);
    expect(r.totalExpenditure).toBe(800000);
    expect(r.extraDown).toBeNull();
  });

  it('頭期超過車價時箝制為車價', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 900000, annualRate: 4.5, months: 60 });
    expect(r.downPayment).toBe(800000);
    expect(r.loanAmount).toBe(0);
    expect(r.hasLoan).toBe(false);
  });

  it('期數邊界：12 期月付 54,642；84 期月付 8,896、總利息 107,273', () => {
    const r12 = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 12 });
    expect(r12.payment).toBe(54642);
    const r84 = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 84 });
    expect(r84.payment).toBe(8896);
    expect(r84.totalInterest).toBe(107273);
  });

  it('零頭期：全額貸款，成數 0%', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 0, annualRate: 4.5, months: 60 });
    expect(r.loanAmount).toBe(800000);
    expect(r.downPaymentPercent).toBe(0);
    expect(r.payment).toBe(14914); // 80 萬／4.5%／60 期精算 14,914.42
  });

  it('車價 0／負數防呆：無貸款、無 NaN', () => {
    const r = calculateCarLoan({ carPrice: 0, downPayment: 0, annualRate: 4.5, months: 60 });
    expect(r.hasLoan).toBe(false);
    expect(r.totalExpenditure).toBe(0);
    const neg = calculateCarLoan({ carPrice: -100, downPayment: -50, annualRate: -1, months: -3 });
    expect(neg.hasLoan).toBe(false);
    expect(Number.isFinite(neg.totalExpenditure)).toBe(true);
    expect(Number.isFinite(neg.apr)).toBe(true);
  });

  it('貸款金額不足 10 萬時，多付對照以全額現金為準', () => {
    const r = calculateCarLoan({ carPrice: 300000, downPayment: 240000, annualRate: 4.5, months: 60 });
    expect(r.loanAmount).toBe(60000);
    expect(r.extraDown!.extra).toBe(60000);
    expect(r.extraDown!.payment).toBe(0);
    expect(r.extraDown!.interestSaving).toBe(r.totalInterest);
  });

  it('期數為 0 但有貸款金額：monthsInvalid，非全額現金', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 0 });
    expect(r.loanAmount).toBe(640000);
    expect(r.hasLoan).toBe(false);
    expect(r.isCash).toBe(false);
    expect(r.monthsInvalid).toBe(true);
    expect(r.extraDown).toBeNull();
  });

  it('頭期等於車價：isCash 全額現金', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 800000, annualRate: 4.5, months: 60 });
    expect(r.isCash).toBe(true);
    expect(r.monthsInvalid).toBe(false);
  });

  it('開辦費等於貸款金額：aprInvalid', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60, originationFee: 640000 });
    expect(r.aprInvalid).toBe(true);
    expect(r.netProceeds).toBe(0);
  });
});
