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
      rate1: 1.775,
      rate2: 2.275,
      twoStageMode: false,
      stage1Months: 12,
      rateSteps: [
        { fromMonth: 1, rate: 1.775 },
        { fromMonth: 37, rate: 1.9 },
        { fromMonth: 49, rate: 2.025 },
        { fromMonth: 61, rate: 2.15 },
        { fromMonth: 73, rate: 2.275 }
      ],
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.segments.map((s) => s.pay)).toEqual([14792, 15833, 16875, 33901, 34539]);
    expect(result.segments.map((s) => s.grace)).toEqual([true, true, true, false, false]);
    expect(result.segments[4].toMonth).toBe(480);
    // 分段利率實算總利息約 542 萬（全期 1.775% 估算僅約 432 萬）
    expect(Math.abs(result.totalInterest - 5423642)).toBeLessThan(1000);
  });

  it('step rates without grace period raise later payments', () => {
    const result = calculateMortgageResults({
      amountWan: 1000,
      years: 30,
      graceYears: 0,
      rate1: 1.775,
      rate2: 2.275,
      twoStageMode: false,
      stage1Months: 12,
      rateSteps: [
        { fromMonth: 1, rate: 1.775 },
        { fromMonth: 37, rate: 1.9 },
        { fromMonth: 49, rate: 2.025 },
        { fromMonth: 61, rate: 2.15 },
        { fromMonth: 73, rate: 2.275 }
      ],
      prepaymentMode: false,
      extraMonthly: 0,
      extraLump: 0,
      lumpYear: 3
    });

    expect(result.segments.map((s) => s.pay)).toEqual([35847, 36407, 36954, 37486, 38004]);
    expect(Math.abs(result.totalInterest - 3565736)).toBeLessThan(1000);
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
});
