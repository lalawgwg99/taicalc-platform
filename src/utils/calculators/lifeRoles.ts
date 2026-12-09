// 職業範例（主試算器與逐年模組共用）。薪資基準的來源等級寫在 note 裡，
// 頁面靜態表格與 FAQ 用同一組說法；職級跳階數字查無官方統計，一律標範例假設。
import { parseLifeParams, type LifeUrlParams } from './lifeHeadline';

export interface LifeRolePreset {
  id: string;
  label: string;
  age: number;
  income: number;
  save: number;
  spend: number;
  growth: number;
  note: string;
}

export const LIFE_ROLE_PRESETS: LifeRolePreset[] = [
  {
    id: 'general', label: '一般上班族', age: 35, income: 50000, save: 15000, spend: 40000, growth: 2,
    note: '月薪 5 萬是主計總處 114 年本國籍全時受僱員工全年總薪資中位數 60.2 萬 ÷ 12 換算（官方統計）；經常性薪資中位數是 39,890 元。數字都可改，改成你自己的最準。',
  },
  {
    id: 'accounting-firm', label: '會計・事務所', age: 24, income: 42000, save: 10000, spend: 35000, growth: 3,
    note: '產業調查：2026 年 5 月四大同步調薪後，新人起薪學士 42,000 元。28 歲通常已有 3–5 年資歷，這個數字只是起步參考；差距在證照、年資與轉任。',
  },
  {
    id: 'accounting-corp', label: '會計・企業財會', age: 28, income: 45000, save: 12000, spend: 35000, growth: 3,
    note: '範例假設：轉任上市櫃財會或主辦會計的起點。企業規模差很多，月薪與分紅都只是假設，換成你的數字才準。',
  },
  {
    id: 'civil', label: '公務員', age: 30, income: 44970, save: 12000, spend: 40000, growth: 2,
    note: '官方公告：普考起薪 44,970 元（2026 年 7 月專業加給調增 2,000 元後）；高考三級 57,160 元。職等不同差很多，這裡只算自己另外存的部分。',
  },
  {
    id: 'tech', label: '科技業／工程師', age: 30, income: 60000, save: 18000, spend: 40000, growth: 3,
    note: '範例假設：分紅佔比高、大小年差很多，這裡只算固定月薪，沒把分紅算進去。',
  },
  {
    id: 'delivery', label: '外送／接案', age: 30, income: 55000, save: 15000, spend: 35000, growth: 1,
    note: '範例假設：月收 5.5 萬是旺淡季平均。沒有雇主勞退提撥、勞健保全額自付，查無官方全職淨所得中位數；先留 6 個月生活費再談投資。',
  },
];

/**
 * 解析 URL 參數：先套職業範例，再用網址明確帶的參數覆蓋。
 * 沒有 role 時回預設值（35 歲／月薪 5 萬／月存 1.5 萬）。
 */
export function resolveLifeParams(search: string): LifeUrlParams {
  const query = new URLSearchParams(search);
  const parsed = parseLifeParams(search);
  const preset = LIFE_ROLE_PRESETS.find((p) => p.id === parsed.role);
  const values: LifeUrlParams = {
    role: parsed.role,
    age: preset ? preset.age : parsed.age,
    retireAge: parsed.retireAge,
    monthlyIncome: preset ? preset.income : parsed.monthlyIncome,
    monthlySave: preset ? preset.save : parsed.monthlySave,
    currentAssets: parsed.currentAssets,
    targetSpend: preset ? preset.spend : parsed.targetSpend,
    annualReturn: parsed.annualReturn,
    incomeGrowth: preset ? preset.growth : parsed.incomeGrowth,
    inflation: parsed.inflation,
    pensionMonthly: parsed.pensionMonthly,
  };
  if (query.has('age')) values.age = parsed.age;
  if (query.has('retire')) values.retireAge = parsed.retireAge;
  if (query.has('income')) values.monthlyIncome = parsed.monthlyIncome;
  if (query.has('save')) values.monthlySave = parsed.monthlySave;
  if (query.has('assets')) values.currentAssets = parsed.currentAssets;
  if (query.has('spend')) values.targetSpend = parsed.targetSpend;
  if (query.has('ret')) values.annualReturn = parsed.annualReturn;
  if (query.has('growth')) values.incomeGrowth = parsed.incomeGrowth;
  if (query.has('infl')) values.inflation = parsed.inflation;
  if (query.has('pension')) values.pensionMonthly = parsed.pensionMonthly;
  return values;
}
