// 海外刷卡淨回饋試算純函式：淨回饋＝回饋 − 海外交易手續費，依淨回饋排序。
// 自 OverseasCardCalculator.vue 抽出，計算口徑與原元件逐行一致（行為零改變）：
// - 回饋與手續費各自四捨五入到元後相減。
// - 金額與費率一律箝制 ≥0（輸入框 min/max 只是 HTML 屬性，打字可越過，
//   負費率不可灌水淨回饋）；非數字視為 0。
// - 目的地為「其他國家」時只列不限國家（global）的卡。

export type OverseasScope = 'global' | 'jp' | 'kr' | 'th';
export type OverseasDestination = OverseasScope | 'other';

export interface OverseasCardInfo {
  name: string;
  bank: string;
  scopes: OverseasScope[]; // 適用目的地；global 代表不限國家
  rate: number; // 標題回饋率（%，達成備註條件時）
  note: string;
}

// 回饋率資料日期：2026-10-22。取各卡「常態可達」回饋率，限時登錄加碼、新戶加碼不計入。
export const OVERSEAS_CARDS: OverseasCardInfo[] = [
  { name: 'Richart 卡（玩旅刷）', bank: '台新銀行', scopes: ['global'], rate: 3.3, note: '最高 3.3%：切換「玩旅刷」＋台新帳戶自動扣繳；未扣繳 1.3%' },
  { name: 'CUBE 卡（趣旅行）', bank: '國泰世華', scopes: ['global'], rate: 3.0, note: 'Level 2（帳戶自扣或 App 繳費）3%；未達 2%' },
  { name: '賴點卡', bank: '聯邦銀行', scopes: ['global'], rate: 3.0, note: '國外消費 3% 回饋無上限' },
  { name: 'M 卡（商務卡）', bank: '聯邦銀行', scopes: ['global'], rate: 3.0, note: '國外實體商店 3% 無上限，需電子帳單；歐洲實體不適用' },
  { name: 'LINE Pay 卡', bank: '中國信託', scopes: ['global'], rate: 2.8, note: '國外實體消費 2.8% 無上限' },
  { name: '幣倍卡', bank: '永豐銀行', scopes: ['global'], rate: 2.0, note: '國外消費 2% 回饋無上限' },
  { name: '一卡通聯名卡', bank: '第一銀行', scopes: ['jp', 'kr'], rate: 3.5, note: '日韓實體 3.5% 無上限，需電子帳單＋一銀帳戶自扣' },
  { name: 'J 卡', bank: '台北富邦', scopes: ['jp', 'kr', 'th'], rate: 3.0, note: '日韓泰一般消費 3% 無上限，需電子帳單或富邦帳戶自扣；其他國家 1%' },
  { name: '吉鶴卡', bank: '聯邦銀行', scopes: ['jp'], rate: 2.5, note: '日幣消費 2.5% 回饋無上限；綁 QUIC Pay 另加 1.5%，最高 4%' },
  { name: '熊本熊日圓雙幣卡', bank: '玉山銀行', scopes: ['jp'], rate: 2.5, note: '日本消費 2.5% 回饋無上限' },
];

export interface OverseasCardRow extends OverseasCardInfo {
  rebate: number;
  fee: number;
  net: number;
  netRate: number;
}

export interface OverseasCardInput {
  /** 海外消費金額（新台幣）。 */
  amount: number | string | null;
  destination: OverseasDestination;
  /** 海外交易手續費率（%），多數銀行 1.5%。 */
  feeRate: number | string | null;
  cards?: OverseasCardInfo[];
}

export function calculateOverseasCardRows(input: OverseasCardInput): OverseasCardRow[] {
  const cards = input.cards ?? OVERSEAS_CARDS;
  return cards
    .filter(
      (c) =>
        c.scopes.includes('global') ||
        (input.destination !== 'other' && c.scopes.includes(input.destination as OverseasScope)),
    )
    .map((c) => {
      // 非有限值（1e999）歸零，避免回饋變 Infinity（2026-12-25 巡檢第7組邊界測試）
      const amt = Number.isFinite(Number(input.amount)) ? Math.max(Number(input.amount), 0) : 0;
      const fr = Number.isFinite(Number(input.feeRate)) ? Math.max(Number(input.feeRate), 0) : 0;
      const rebate = Math.round((amt * c.rate) / 100);
      const fee = Math.round((amt * fr) / 100);
      return { ...c, rebate, fee, net: rebate - fee, netRate: c.rate - fr };
    })
    .sort((a, b) => b.net - a.net);
}
