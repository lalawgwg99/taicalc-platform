// 租金特別扣除額試算邏輯（自 RentDeductionCalculator.vue 抽出，公式與箝制逐字保留，行為零改變）。

import { TAX_BRACKETS, RENT_DEDUCTION_MAX } from '../../data/calculators/taiwanIncomeTax';

export type RentDeductionRateMode = 'direct' | 'income';

export interface RentDeductionInputs {
  monthlyRent: number;
  months: number;
  subsidyMonthly: number;
  rateMode: RentDeductionRateMode;
  directRate: number;
  netIncome: number;
  raisePct: number;
}

export interface RentDeductionResult {
  marginalRate: number;
  excluded: boolean;
  clampedMonths: number;
  annualRent: number;
  annualSubsidy: number;
  deductibleBase: number;
  deduction: number;
  taxSaved: number;
  extraRentYear: number;
  netBenefit: number;
  breakevenPct: number;
}

export function calculateRentDeduction(input: RentDeductionInputs): RentDeductionResult {
  let marginalRate: number;
  if (input.rateMode === 'direct') {
    marginalRate = input.directRate;
  } else {
    const income = Math.max(Number(input.netIncome) || 0, 0);
    const bracket = TAX_BRACKETS.find((b) => income <= b.max) ?? TAX_BRACKETS[TAX_BRACKETS.length - 1];
    marginalRate = bracket.rate;
  }

  const excluded = marginalRate >= 0.2;
  // 逐欄箝制：雙負相乘不得變正；承租月數一年最多 12 個月；月數取整（2.5 個月不應照算，2026-11-16 稽核）
  const clampedMonths = Math.min(Math.max(Math.round(Number(input.months) || 0), 0), 12);
  const annualRent = Math.max(Number(input.monthlyRent) || 0, 0) * clampedMonths;
  const annualSubsidy = Math.max(Number(input.subsidyMonthly) || 0, 0) * clampedMonths;
  const deductibleBase = Math.max(annualRent - annualSubsidy, 0);
  const deduction = Math.min(deductibleBase, RENT_DEDUCTION_MAX);
  const taxSaved = excluded ? 0 : Math.round(deduction * marginalRate);
  const extraRentYear = Math.round(annualRent * (Math.max(Number(input.raisePct) || 0, 0) / 100));
  const netBenefit = taxSaved - extraRentYear;
  const breakevenPct = annualRent > 0 ? (taxSaved / annualRent) * 100 : 0;

  return {
    marginalRate, excluded, clampedMonths, annualRent, annualSubsidy,
    deductibleBase, deduction, taxSaved, extraRentYear, netBenefit, breakevenPct,
  };
}
