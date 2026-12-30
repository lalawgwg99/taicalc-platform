import { describe, expect, it } from 'vitest';

import { calculateMortgageResults, calculatePayment } from './mortgage';

describe('mortgage calculator rules', () => {
  it('calculates standard amortized monthly payment', () => {
    const payment = calculatePayment(2, 360, 10000000).toNumber();

    expect(Math.round(payment)).toBe(36962);
  });

  it('returns straight-line payment when yearly rate is zero', () => {
    const payment = calculatePayment(0, 120, 1200000).toNumber();

    expect(payment).toBe(10000);
  });

  it('reduces interest and loan term when prepayment is enabled', () => {
    const base = calculateMortgageResults({
      amountWan: 1000,
      years: 30,
      graceYears: 0,
      rate1: 2,
      rate2: 2,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    const prepaid = calculateMortgageResults({
      amountWan: 1000,
      years: 30,
      graceYears: 0,
      rate1: 2,
      rate2: 2,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: true,
      extraMonthly: 5000,
      extraLump: 100,
      lumpYear: 3
    });

    expect(Math.round(base.basePay)).toBe(36962);
    expect(prepaid.interestSaved).toBeGreaterThan(0);
    expect(prepaid.monthsSaved).toBeGreaterThan(0);
    expect(prepaid.finalMonths).toBeLessThan(base.finalMonths);
  });

  it('applies youth-loan step rates and recalculates payment at each step', () => {
    const result = calculateMortgageResults({
      amountWan: 1000,
      years: 40,
      graceYears: 5,
      rate1: 1.9,
      rate2: 2.4,
      twoStageMode: false,
      stage1Months: 12,
      rateSteps: [
        { fromMonth: 1, rate: 1.9 },
        { fromMonth: 37, rate: 2.025 },
        { fromMonth: 49, rate: 2.15 },
        { fromMonth: 61, rate: 2.275 },
        { fromMonth: 73, rate: 2.4 }
      ],
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.segments.map((s) => s.pay)).toEqual([15833, 16875, 17917, 34555, 35200]);
    expect(result.segments.map((s) => s.grace)).toEqual([true, true, true, false, false]);
    expect(result.segments[4].toMonth).toBe(480);
    // 分段利率實算總利息約 576 萬（財政部 2026-12-23 新階梯 1.9%→2.4%；全期 1.9% 估算僅約 465 萬）
    expect(Math.abs(result.totalInterest - 5763594)).toBeLessThan(1000);
  });

  it('step rates without grace period raise later payments', () => {
    const result = calculateMortgageResults({
      amountWan: 1000,
      years: 30,
      graceYears: 0,
      rate1: 1.9,
      rate2: 2.4,
      twoStageMode: false,
      stage1Months: 12,
      rateSteps: [
        { fromMonth: 1, rate: 1.9 },
        { fromMonth: 37, rate: 2.025 },
        { fromMonth: 49, rate: 2.15 },
        { fromMonth: 61, rate: 2.275 },
        { fromMonth: 73, rate: 2.4 }
      ],
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.segments.map((s) => s.pay)).toEqual([36464, 37030, 37583, 38121, 38645]);
    expect(Math.abs(result.totalInterest - 3795173)).toBeLessThan(1000);
  });

  it('single-rate loans keep one segment per payment phase', () => {
    const noGrace = calculateMortgageResults({
      amountWan: 800,
      years: 30,
      graceYears: 0,
      rate1: 2.5,
      rate2: 2.5,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });
    expect(noGrace.segments).toHaveLength(1);
    expect(noGrace.segments[0].pay).toBe(31610);

    const withGrace = calculateMortgageResults({
      amountWan: 800,
      years: 30,
      graceYears: 3,
      rate1: 2.5,
      rate2: 2.5,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });
    expect(withGrace.segments.map((s) => s.pay)).toEqual([16667, 33980]);
  });

  it('grace period expiry: interest-only months, jump after expiry, extra interest vs no grace', () => {
    // 任務範例手算對照：1,000 萬、2.5%、30 年、寬限 3 年
    // 寬限期內月付＝10,000,000 × 2.5% ÷ 12 ＝ 20,833；
    // 期滿後以剩 27 年重算＝約 42,475；總利息比不寬限多約 287,510。
    const result = calculateMortgageResults({
      amountWan: 1000,
      years: 30,
      graceYears: 3,
      rate1: 2.5,
      rate2: 2.5,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.gracePay).toBe(20833);
    expect(result.lastGracePay).toBe(20833);
    expect(result.afterGracePay).toBe(42475);
    expect(result.graceIncrease).toBe(21642);
    expect(result.graceIncreaseRatio).toBeCloseTo(2.04, 2);
    expect(Math.abs(result.noGraceTotalInterest - 4224352)).toBeLessThan(2000);
    expect(Math.abs(result.graceExtraInterest - 287510)).toBeLessThan(2000);
  });

  it('youth-loan grace expiry jump uses last grace month, not first', () => {
    // 青安3.0 分段利率（2026-12-23 新階梯）：寬限期內月付逐年上升（15,833 → 16,875 → 17,917），
    // 到期跳升須以寬限期最後一個月（17,917）為基準，而非首月（15,833）。
    const result = calculateMortgageResults({
      amountWan: 1000,
      years: 40,
      graceYears: 5,
      rate1: 1.9,
      rate2: 2.4,
      twoStageMode: false,
      stage1Months: 12,
      rateSteps: [
        { fromMonth: 1, rate: 1.9 },
        { fromMonth: 37, rate: 2.025 },
        { fromMonth: 49, rate: 2.15 },
        { fromMonth: 61, rate: 2.275 },
        { fromMonth: 73, rate: 2.4 }
      ],
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.lastGracePay).toBe(17917);
    expect(result.afterGracePay).toBe(34555);
    expect(result.graceIncrease).toBe(16638);
    expect(result.graceIncreaseRatio).toBeCloseTo(1.93, 2);
    expect(result.graceExtraInterest).toBeGreaterThan(0);
    expect(result.noGraceTotalInterest).toBeLessThan(result.totalInterest);
  });

  it('no grace period reports zero expiry impact', () => {
    const result = calculateMortgageResults({
      amountWan: 800,
      years: 30,
      graceYears: 0,
      rate1: 2.5,
      rate2: 2.5,
      twoStageMode: false,
      stage1Months: 12,
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.graceIncrease).toBe(0);
    expect(result.graceIncreaseRatio).toBe(0);
    expect(result.graceExtraInterest).toBe(0);
    expect(result.noGraceTotalInterest).toBe(result.totalInterest);
  });
});

describe('mortgage 金額上限（2026-12-30 巡檢）', () => {
  const base = { amountWan: 1000, years: 30, graceYears: 0, rate1: 2, rate2: 2, twoStageMode: false, stage1Months: 12, prepaymentMode: false, extraMonthly: 0, extraLump: 0, lumpYear: 3 };
  it('貸款總額超過 10,000 萬按上限計算（與 1 億元同結果）', () => {
    const over = calculateMortgageResults({ ...base, amountWan: 999999 });
    const cap = calculateMortgageResults({ ...base, amountWan: 10000 });
    expect(over.basePay).toBe(cap.basePay);
    expect(Number.isFinite(over.totalPayment)).toBe(true);
  });
  it('負金額／負利率不產生負月付', () => {
    const r = calculateMortgageResults({ ...base, amountWan: -1000, rate1: -5 });
    expect(r.basePay).toBeGreaterThanOrEqual(0);
    expect(r.totalInterest).toBeGreaterThanOrEqual(0);
  });
  it('年限超過 50 年按 50 年計算', () => {
    expect(calculateMortgageResults({ ...base, years: 999 }).finalMonths).toBe(600);
  });
});
