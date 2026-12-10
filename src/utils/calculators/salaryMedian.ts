/**
 * 同齡薪資中位數對照（薪資實拿頁結果區一行）
 *
 * 資料來源：行政院主計總處〈114 年工業及服務業受僱員工全年總薪資中位數及分布統計結果〉
 * 表 6「工業及服務業全年總薪資中位數－全體受僱員工按特性別分」（2026-11-30 發布）。
 * 口徑：全體受僱員工（含本國籍、外國籍之全時員工及部分工時員工），不分行業。
 * 本國籍全時受僱員工另有一套數字（例如 30–39 歲 62.5 萬元），兩套不可混用，本模組只用全體口徑。
 * 全年總薪資含經常性薪資與獎金等非經常性薪資（年終獎金、紅利、加班費等），月均＝年薪÷12。
 * 年齡組為主計總處公布的級距（未滿 25 歲、25–29 歲、30–39 歲、40–49 歲、50–64 歲、65 歲以上），
 * 不可自行細拆（例如沒有「35 歲中位數」）。
 */

/** 主計總處公布的年齡組 id */
export type SalaryMedianAgeGroupId =
  | 'under25'
  | 'age25-29'
  | 'age30-39'
  | 'age40-49'
  | 'age50-64'
  | 'age65plus';

export interface SalaryMedianAgeGroup {
  id: SalaryMedianAgeGroupId;
  /** 顯示用標籤 */
  label: string;
  /** 114 年全年總薪資中位數（萬元） */
  medianAnnualWan: number;
}

/** 資料年度（主計總處發布年度，民國） */
export const SALARY_MEDIAN_YEAR = 114;

export const SALARY_MEDIAN_AGE_GROUPS: SalaryMedianAgeGroup[] = [
  { id: 'under25', label: '未滿 25 歲', medianAnnualWan: 38.7 },
  { id: 'age25-29', label: '25–29 歲', medianAnnualWan: 53.8 },
  { id: 'age30-39', label: '30–39 歲', medianAnnualWan: 60.0 },
  { id: 'age40-49', label: '40–49 歲', medianAnnualWan: 63.4 },
  { id: 'age50-64', label: '50–64 歲', medianAnnualWan: 59.7 },
  { id: 'age65plus', label: '65 歲以上', medianAnnualWan: 45.3 },
];

export const getSalaryMedianAgeGroup = (
  id: SalaryMedianAgeGroupId | null | undefined,
): SalaryMedianAgeGroup | null => {
  if (!id) return null;
  return SALARY_MEDIAN_AGE_GROUPS.find((g) => g.id === id) ?? null;
};

/** 月均（萬元，一位小數）：年薪÷12。60.0 萬→5.0 萬、38.7 萬→3.2 萬、53.8 萬→4.5 萬、63.4 萬→5.3 萬、59.7 萬→5.0 萬、45.3 萬→3.8 萬 */
export const medianMonthlyWan = (medianAnnualWan: number): string =>
  (medianAnnualWan / 12).toFixed(1);

/** 金額（元）換算成萬元字串，一位小數 */
export const toWan = (amount: number): string => {
  const v = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return (v / 10000).toFixed(1);
};

/**
 * 對照行文案（只給中位數一個錨，不給排名、百分比、「贏過幾%的人」，
 * 也不寫「你低於／高於中位數」這類判決句，只並列兩個數字）。
 * annualGross 為使用者稅前年薪總額（月薪×12＋年終），與全年總薪資同口徑；
 * annualGross <= 0 時只寫中位數那句。
 */
export const formatSalaryMedianLine = (
  group: SalaryMedianAgeGroup,
  annualGross: number,
): string => {
  const median = `${group.label}受僱員工全年總薪資中位數約 ${group.medianAnnualWan.toFixed(1)} 萬元（月均約 ${medianMonthlyWan(group.medianAnnualWan)} 萬）`;
  if (!Number.isFinite(annualGross) || annualGross <= 0) return `${median}。`;
  return `${median}，你的月薪加年終換算成年薪約 ${toWan(annualGross)} 萬元（稅前）。`;
};
