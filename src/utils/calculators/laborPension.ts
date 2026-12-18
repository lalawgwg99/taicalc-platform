import Decimal from 'decimal.js';
import { getPensionGrade } from './pensionGrade';

export interface LaborPensionTaxSavingInput {
  salary: number;
  currentAge: number;
  retireAge: number;
  /** 已提繳年資（與「自己總共提撥」同口徑拆出過去估計與未來年數） */
  pastYears?: number;
  selfRate: number;
  taxRate: number;
}

export interface LaborPensionTaxSavingResult {
  monthlyWageGrade: number;
  selfMonthlyContribution: number;
  selfYearlyContribution: number;
  pastYears: number;
  futureYears: number;
  totalYears: number;
  pastSelfContributionEstimate: number;
  futureSelfContribution: number;
  totalSelfContribution: number;
  taxSavingYearly: number;
  pastTaxSavingEstimate: number;
  futureTaxSaving: number;
  /** 與「自己總共提撥」同口徑（過去估計＋未來），並可由呼叫端拆開顯示過去估計／未來 */
  totalTaxSaving: number;
}

/**
 * 計算勞退自提金額與節稅效果（與「自己總共提撥」同口徑，並拆出過去估計／未來）。
 * 過去已提繳年資以目前提繳工資、自提比例與稅率同口徑概算，供畫面清楚標示假設與拆項。
 */
export function calculateLaborPensionTaxSaving(
  input: LaborPensionTaxSavingInput,
): LaborPensionTaxSavingResult {
  const pastYears = Math.min(60, Math.max(0, Number(input.pastYears) || 0));
  const futureYears = Math.min(
    50,
    Math.max(1, (Number(input.retireAge) || 0) - (Number(input.currentAge) || 0)),
  );
  const totalYears = pastYears + futureYears;
  const clampedSelfRate = Math.min(6, Math.max(0, Number(input.selfRate) || 0));
  const clampedTaxRate = Math.min(40, Math.max(0, Number(input.taxRate) || 0));
  const monthlyWageGrade = getPensionGrade(input.salary);
  const selfMonthlyContribution = new Decimal(monthlyWageGrade)
    .mul(new Decimal(clampedSelfRate).div(100))
    .round()
    .toNumber();
  const selfYearlyContribution = selfMonthlyContribution * 12;
  const pastSelfContributionEstimate = selfYearlyContribution * pastYears;
  const futureSelfContribution = selfYearlyContribution * futureYears;
  const totalSelfContribution = selfYearlyContribution * totalYears;

  const taxSavingYearly = new Decimal(selfMonthlyContribution)
    .mul(12)
    .mul(new Decimal(clampedTaxRate).div(100))
    .round()
    .toNumber();
  const pastTaxSavingEstimate = taxSavingYearly * pastYears;
  const futureTaxSaving = taxSavingYearly * futureYears;
  const totalTaxSaving = pastTaxSavingEstimate + futureTaxSaving;

  return {
    monthlyWageGrade,
    selfMonthlyContribution,
    selfYearlyContribution,
    pastYears,
    futureYears,
    totalYears,
    pastSelfContributionEstimate,
    futureSelfContribution,
    totalSelfContribution,
    taxSavingYearly,
    pastTaxSavingEstimate,
    futureTaxSaving,
    totalTaxSaving,
  };
}
