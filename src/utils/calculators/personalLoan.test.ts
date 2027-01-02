import { describe, expect, it } from 'vitest';
import { calculateConsolidationComparison, calculatePersonalLoan, solveMonthlyIrr } from './personalLoan';

describe('calculatePersonalLoan', () => {
  it('30 萬／6%／36 期：月付 9,127、總利息 28,557', () => {
    // 本息攤還：300000×0.005×1.005^36/(1.005^36−1)＝9,126.58 → 四捨五入 9,127
    const result = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36 });
    expect(result.payment).toBe(9127);
    expect(result.totalInterest).toBe(28557);
    expect(result.totalPaid).toBe(328557);
    expect(result.netProceeds).toBe(300000);
  });

  it('無費用時 APR 等於名目年利率（容差 0.01pp）', () => {
    const result = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36 });
    expect(Math.abs(result.apr - 6)).toBeLessThanOrEqual(0.01);
    const zeroRate = calculatePersonalLoan({ amount: 120000, annualRate: 0, months: 12 });
    expect(zeroRate.payment).toBe(10000);
    expect(zeroRate.apr).toBe(0);
  });

  it('開辦費 3,000（貸 30 萬／36 期）：APR 6.68%，高於名目 6%', () => {
    // 淨撥付 297,000、每期還款 9,126.58，求月 IRR×12＝6.6761% → 6.68%
    const result = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36, originationFee: 3000 });
    expect(result.apr).toBe(6.68);
    expect(result.apr).toBeGreaterThan(6);
    expect(result.netProceeds).toBe(297000);
    expect(result.totalFees).toBe(3000);
    expect(result.totalCost).toBe(31557);
  });

  it('帳管費每月 100 元再推高 APR 至 7.41%', () => {
    const result = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36, originationFee: 3000, monthlyFee: 100 });
    expect(result.apr).toBe(7.41);
    expect(result.monthlyOutflow).toBe(9227);
    expect(result.totalFees).toBe(6600);
  });

  it('期數 1 邊界：1 萬／12%／1 期、開辦費 100 → APR 24.24%', () => {
    // 月付 10,100；淨撥付 9,900；月 IRR＝10100/9900−1＝2.0202% → 年化 24.24%
    const result = calculatePersonalLoan({ amount: 10000, annualRate: 12, months: 1, originationFee: 100 });
    expect(result.payment).toBe(10100);
    expect(result.apr).toBe(24.24);
  });

  it('金額 0／負數／期數 0 防呆：不產生 NaN 與負值', () => {
    const zero = calculatePersonalLoan({ amount: 0, annualRate: 6, months: 36 });
    expect(zero.hasLoan).toBe(false);
    expect(zero.payment).toBe(0);
    expect(zero.apr).toBe(0);
    const negative = calculatePersonalLoan({ amount: -50000, annualRate: -3, months: -12, originationFee: -100 });
    expect(negative.hasLoan).toBe(false);
    expect(negative.totalPaid).toBe(0);
    const noMonths = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 0 });
    expect(noMonths.hasLoan).toBe(false);
    expect(noMonths.payment).toBe(0);
  });

  it('開辦費超過貸款金額時箝制為貸款金額，淨撥付不為負', () => {
    const result = calculatePersonalLoan({ amount: 10000, annualRate: 6, months: 12, originationFee: 50000 });
    expect(result.originationFee).toBe(10000);
    expect(result.netProceeds).toBe(0);
    expect(Number.isFinite(result.apr)).toBe(true);
  });
});

describe('solveMonthlyIrr', () => {
  it('還款總額等於淨撥付時回傳 0', () => {
    expect(solveMonthlyIrr(120000, 10000, 12)).toBe(0);
    expect(solveMonthlyIrr(0, 10000, 12)).toBe(0);
    expect(solveMonthlyIrr(120000, 0, 12)).toBe(0);
  });
});

describe('calculateConsolidationComparison', () => {
  it('卡債 10 萬（月付 3,000、剩 40 期）整合 6%／36 期：月付微升、總利息大降', () => {
    // 原總利息＝3,000×40−100,000＝20,000；推算年利率約 11.05%
    // 整合後月付 3,042、總利息 9,519 → 總成本省 10,481，但每月多付 42 元
    const result = calculateConsolidationComparison(
      [{ balance: 100000, payment: 3000, months: 40 }],
      6,
      36,
      0,
    );
    expect(result.currentInterest).toBe(20000);
    expect(result.newPayment).toBe(3042);
    expect(result.newInterest).toBe(9519);
    expect(result.totalCostDiff).toBe(-10481);
    expect(result.monthlySavings).toBe(-42);
    expect(result.savesTotal).toBe(true);
    expect(result.monthlyDownButCostUp).toBe(false);
    expect(result.newApr).toBe(6);
    expect(result.impliedRates[0].rate).toBeCloseTo(11.05, 1);
    expect(result.impliedRates[0].index).toBe(0);
  });

  it('拉長期數讓月付變低但總成本更高時標記假象', () => {
    // 原：10 萬／月付 3,000／剩 40 期（總利息 20,000）
    // 整合 6% 拉到 84 期：月付降至約 1,460，但總利息約 22,669 > 20,000
    const result = calculateConsolidationComparison(
      [{ balance: 100000, payment: 3000, months: 40 }],
      6,
      84,
      0,
    );
    expect(result.monthlySavings).toBeGreaterThan(0);
    expect(result.totalCostDiff).toBeGreaterThan(0);
    expect(result.monthlyDownButCostUp).toBe(true);
    expect(result.savesTotal).toBe(false);
  });

  it('多筆負債加總正確，開辦費計入整合後總成本', () => {
    const result = calculateConsolidationComparison(
      [
        { balance: 100000, payment: 3000, months: 40 },
        { balance: 50000, payment: 2000, months: 30 },
      ],
      6,
      36,
      3000,
    );
    expect(result.balance).toBe(150000);
    expect(result.currentPayment).toBe(5000);
    // 原總利息：(3,000×40−100,000)＋(2,000×30−50,000)＝20,000＋10,000
    expect(result.currentInterest).toBe(30000);
    expect(result.newCosts).toBe(result.newInterest + 3000);
    expect(result.newApr).toBeGreaterThan(6);
  });

  it('無有效負債時不計開辦費、結果為零', () => {
    const result = calculateConsolidationComparison([], 6, 36, 3000);
    expect(result.balance).toBe(0);
    expect(result.newCosts).toBe(0);
    expect(result.newApr).toBe(0);
  });

  it('開辦費等於或超過本金：aprInvalid，不誤報 0.00%', () => {
    const eq = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36, originationFee: 300000 });
    expect(eq.hasLoan).toBe(true);
    expect(eq.netProceeds).toBe(0);
    expect(eq.aprInvalid).toBe(true);
    const over = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36, originationFee: 999999 });
    expect(over.aprInvalid).toBe(true);
    const normal = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36, originationFee: 3000 });
    expect(normal.aprInvalid).toBe(false);
    expect(normal.apr).toBeCloseTo(6.68, 2);
  });

  it('期數上限 600：60000 期不 NaN 且以 600 期計', () => {
    const r = calculatePersonalLoan({ amount: 300000, annualRate: 16, months: 60000 });
    expect(r.months).toBe(600);
    expect(Number.isFinite(r.payment)).toBe(true);
    expect(r.payment).toBeGreaterThan(0);
    const inf = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: Infinity });
    expect(inf.hasLoan).toBe(false);
    expect(Number.isFinite(inf.payment)).toBe(true);
  });

  it('整合新利率 150%：月付與 APR 同以 16% 法定上限為基準（2026-12-20 巡檢由 100% 改 16%，與頁面 input max=16 一致）', () => {
    const debts = [{ balance: 100000, payment: 3000, months: 40 }];
    const capped = calculateConsolidationComparison(debts, 150, 36, 0);
    const at16 = calculateConsolidationComparison(debts, 16, 36, 0);
    expect(capped.newPayment).toBe(at16.newPayment);
    expect(capped.newApr).toBe(at16.newApr);
    expect(capped.newApr).toBeCloseTo(16, 1);
  });

  it('整合期數清空：newTermValid 為 false', () => {
    const r = calculateConsolidationComparison([{ balance: 100000, payment: 3000, months: 40 }], 6, 0, 0);
    expect(r.newTermValid).toBe(false);
    expect(r.newPayment).toBe(0);
  });

  it('壞帳排除後推算利率編號不錯位', () => {
    const r = calculateConsolidationComparison(
      [
        { balance: 100000, payment: 1000, months: 40 }, // 月付×期數 < 餘額，壞帳排除
        { balance: 100000, payment: 3000, months: 40 },
      ],
      6, 36, 0,
    );
    expect(r.hasBroken).toBe(true);
    expect(r.impliedRates).toHaveLength(1);
    expect(r.impliedRates[0].index).toBe(1);
  });
});

describe('巡檢回歸 2026-12-16', () => {
  it('期數為 0 時實際撥付歸零，不殘留扣費後金額', () => {
    const r = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 0, originationFee: 3000 });
    expect(r.hasLoan).toBe(false);
    expect(r.netProceeds).toBe(0);
    expect(r.payment).toBe(0);
  });
});

describe('巡檢回歸 2026-12-20 第6組', () => {
  it('年利率手打超過法定上限 16% 時 clamp 到 16（民法第 205 條）', () => {
    const r = calculatePersonalLoan({ amount: 100000, annualRate: 99, months: 36 });
    expect(r.annualRate).toBe(16);
    const at16 = calculatePersonalLoan({ amount: 100000, annualRate: 16, months: 36 });
    expect(r.payment).toBe(at16.payment);
    expect(r.apr).toBe(16);
  });

  it('整合對照新利率同樣 clamp 到 16', () => {
    const debts = [{ balance: 100000, payment: 3000, months: 40 }];
    const over = calculateConsolidationComparison(debts, 99, 36, 0);
    const at16 = calculateConsolidationComparison(debts, 16, 36, 0);
    expect(over.newPayment).toBe(at16.newPayment);
    expect(over.newApr).toBe(at16.newApr);
  });
});

describe('巡檢 2027-01-02 第6組：前幾個月只繳息（寬限期選項）', () => {
  it('勞工紓困範例：10 萬／2.335%／36 期／前 6 月只繳息 → 195 元、第 7 月起 3,435 元、總利息 4,212 元', () => {
    const r = calculatePersonalLoan({ amount: 100000, annualRate: 2.335, months: 36, graceMonths: 6 });
    expect(r.graceMonths).toBe(6);
    expect(r.gracePayment).toBe(195);
    expect(r.payment).toBe(3435);
    expect(r.totalInterest).toBe(4212);
    expect(r.apr).toBe(2.34);
  });

  it('預設不填只繳息＝原行為：一開始就本息攤還', () => {
    const r = calculatePersonalLoan({ amount: 100000, annualRate: 2.335, months: 36 });
    expect(r.graceMonths).toBe(0);
    expect(r.gracePayment).toBe(0);
    expect(r.payment).toBe(2879);
    expect(r.totalInterest).toBe(3641);
  });

  it('只繳息月數封頂期數-1、負數歸零，不出現永遠還不完', () => {
    const over = calculatePersonalLoan({ amount: 100000, annualRate: 6, months: 12, graceMonths: 99 });
    expect(over.graceMonths).toBe(11);
    expect(Number.isFinite(over.payment)).toBe(true);
    const neg = calculatePersonalLoan({ amount: 100000, annualRate: 6, months: 12, graceMonths: -3 });
    expect(neg.graceMonths).toBe(0);
  });
});
