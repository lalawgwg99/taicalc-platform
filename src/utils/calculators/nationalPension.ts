// 國民年金老年年金（國保）試算
// 數字來源：勞動部勞工保險局「國民年金給付金額試算—老年年金給付」
// https://www.bli.gov.tw/0100410.html（最後更新 2026-01-06，2026-12-10 核實）
// - 月投保金額 21,103 元（自 115 年 1 月起；112–114 年為 19,761 元）
// - A 式加計金額 4,049 元（自 113 年 1 月起；以後每 4 年參照 CPI 調整）
// - A 式＝月投保金額 × 保險年資 × 0.65% ＋ 加計金額
// - B 式＝月投保金額 × 保險年資 × 1.3%
// - 年資只算國保年資，不含勞保或其他社會保險年資；欠費期間不計入年資。
// 注意：立法院 2026-10-14 初審通過的國民年金法修正草案（加計金額擬調至 5,000 元）
// 截至 2026-11-13 協商仍無共識、未三讀，現行仍為 4,049 元，本工具不先寫 5,000 元。
import { fin, money } from './decisionTools';

export const NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT = 21_103;
export const NATIONAL_PENSION_FORMULA_A_ADDITION = 4_049;
export const NATIONAL_PENSION_FORMULA_A_RATE = 0.0065;
export const NATIONAL_PENSION_FORMULA_B_RATE = 0.013;
export const NATIONAL_PENSION_ELIGIBLE_AGE = 65;
// A、B 兩式打平的年資：4,049 ÷ (21,103 × 0.65%) ≈ 29.52 年；不到約 29.5 年通常 A 式較高。
export const NATIONAL_PENSION_CROSSOVER_YEARS =
  NATIONAL_PENSION_FORMULA_A_ADDITION /
  (NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT * NATIONAL_PENSION_FORMULA_A_RATE);

export interface NationalPensionResult {
  /** 國保年資（年＋月換算，年） */
  years: number;
  formulaA: number;
  formulaB: number;
  /** 擇優結果：'A 式'、'B 式'，年資為 0 時為 '—' */
  formula: string;
  monthly: number;
  annual: number;
  /** 同時領勞保老年年金／公保養老年金，只能用 B 式 */
  aFormulaBlocked: boolean;
}

export function calculateNationalPension(
  insuredYears: number,
  insuredMonths = 0,
  receivesLaborAnnuity = false,
): NationalPensionResult {
  // 年資上限 60 年：超過視為輸入異常，避免溢位
  const years = Math.min(60, fin(insuredYears) + fin(insuredMonths) / 12);
  const aFormulaBlocked = receivesLaborAnnuity;
  if (!(years > 0)) {
    return { years: 0, formulaA: 0, formulaB: 0, formula: '—', monthly: 0, annual: 0, aFormulaBlocked };
  }
  const formulaA = money(
    NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT * years * NATIONAL_PENSION_FORMULA_A_RATE +
      NATIONAL_PENSION_FORMULA_A_ADDITION,
  );
  const formulaB = money(
    NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT * years * NATIONAL_PENSION_FORMULA_B_RATE,
  );
  const useFormulaA = !aFormulaBlocked && formulaA >= formulaB;
  const monthly = useFormulaA ? formulaA : formulaB;
  return {
    years,
    formulaA,
    formulaB,
    formula: useFormulaA ? 'A 式' : 'B 式',
    monthly,
    // 年領以「四捨五入後的月領 × 12」計，與畫面月領金額一致
    annual: monthly * 12,
    aFormulaBlocked,
  };
}
