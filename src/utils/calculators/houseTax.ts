// 房屋稅 2.0 試算邏輯（自 HouseTaxCalculator.vue 抽出，稅率級距與箝制逐字保留，行為零改變）。

export type HouseTaxCityGroup = 'metro' | 'tainan' | 'nonmetro';
export type HouseTaxUsage = 'self' | 'single' | 'rental' | 'nonowner';

export const HOUSE_TAX_ASSESSED_CAP = 1000000000;

export interface HouseTaxInputs {
  assessedValue: number | null;
  group: HouseTaxCityGroup;
  usage: HouseTaxUsage;
  households: number;
}

export interface HouseTaxResult {
  assessedError: string;
  assessedInvalid: boolean;
  safeAssessed: number;
  safeCount: number;
  needsCount: boolean;
  rate: number;
  tax: number;
  selfTax: number;
  singleTax: number;
  extraVsSelf: number;
}

// 其他住家用差別稅率：臺北、新北、桃園、臺中、高雄依財政部直轄市組基準
// （2 戶內 3.2%、3～4 戶 3.8%、5～6 戶 4.2%、7 戶以上 4.8%）；
// 臺南市依臺南市房屋稅徵收率自治條例（114/7/1 施行）第 3 條：
// 2 戶以內 2.6%、3～4 戶 3.8%、5～6 戶 4.2%、7 戶以上 4.8%，與其他五都不同，須分開計算。
// 其他縣市（含新竹縣、新竹市）依財政部非直轄市組基準：1 戶 2.6%、2～4 戶 3.2%、5～6 戶 3.8%、7 戶以上 4.8%。
export function nonownerRate(g: HouseTaxCityGroup, count: number): number {
  if (g === 'metro' || g === 'tainan') {
    if (count <= 2) return g === 'tainan' ? 2.6 : 3.2;
    if (count <= 4) return 3.8;
    if (count <= 6) return 4.2;
    return 4.8;
  }
  if (count <= 1) return 2.6;
  if (count <= 4) return 3.2;
  if (count <= 6) return 3.8;
  return 4.8;
}

// 出租申報達標／繼承共有：全國同類戶數級距（不分縣市組）。
export function rentalRate(count: number): number {
  if (count <= 4) return 1.5;
  if (count <= 6) return 2.0;
  return 2.4;
}

export const houseTaxAmount = (assessed: number, rate: number): number =>
  Math.round(assessed * rate / 100);

export function calculateHouseTax(input: HouseTaxInputs): HouseTaxResult {
  const v = input.assessedValue;
  // 評定現值防呆：0／留空／負數為無效（結果區隱藏、不靜默算 $0）；
  // 超過 10 億只警告、按上限計算、結果照常顯示
  let assessedError = '';
  if (v === null || v === undefined || v === 0) assessedError = '請輸入房屋評定現值';
  else if (v < 0) assessedError = '評定現值不可為負數';
  else if (v > HOUSE_TAX_ASSESSED_CAP) assessedError = '評定現值上限 10 億元，請確認數字';
  const assessedInvalid = v === null || v === undefined || v <= 0;

  // 輸入欄的 min/max 只是 HTML 屬性，打字可越過：計算一律用箝制值（現值 ≥0 且 ≤10 億、戶數 ≥1 且取整）；
  // 無效現值時內部算 0，但結果區已隱藏、不會把 $0 當成試算結果顯示
  const safeAssessed = (v === null || v === undefined || v <= 0)
    ? 0
    : Math.min(v, HOUSE_TAX_ASSESSED_CAP);
  const safeCount = Math.max(1, Math.round(Number(input.households) || 1));

  const needsCount = input.usage === 'rental' || input.usage === 'nonowner';

  let rate: number;
  if (input.usage === 'self') rate = 1.2;
  else if (input.usage === 'single') rate = 1.0;
  else if (input.usage === 'rental') rate = rentalRate(safeCount);
  else rate = nonownerRate(input.group, safeCount);

  const tax = houseTaxAmount(safeAssessed, rate);
  const selfTax = houseTaxAmount(safeAssessed, 1.2);
  const singleTax = houseTaxAmount(safeAssessed, 1.0);
  const extraVsSelf = tax - selfTax;

  return { assessedError, assessedInvalid, safeAssessed, safeCount, needsCount, rate, tax, selfTax, singleTax, extraVsSelf };
}
