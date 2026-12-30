// ETF 配息試算純函式：配息總額、二代健保補充保費與實拿金額。
// 自 EtfDividendCalculator.vue 抽出，計算口徑與原元件逐行一致（行為零改變）：
// - 單次配息滿 2 萬元，扣 2.11% 補充保費（費率取自 taiwanInsurance 年度參數）；
//   單次給付計費上限 1,000 萬元，超過的部分不扣，單次最高 211,000 元
//   （全民健康保險扣取及繳納補充保險費辦法；2026-12-16 巡檢補上上限）。
// - 補充保費只扣配息裡股利所得（54C）那一塊的簡化口徑：本工具以配息總額
//   逐次判斷門檻（與原元件相同），已實現資本利得與收益平準金未拆分。
// - 非數字／負數輸入一律視為 0，不可穿透計算（會出現 NaN%）。
import { SUPPLEMENTARY_HEALTH_RATE } from '../../data/calculators/taiwanInsurance';

export const SUPP_THRESHOLD = 20000;
export const SUPP_CAP = 10000000;

const num = (v: number | string | null | undefined): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0;

export interface EtfDividendInput {
  shares: number;
  dividendPerShare: number;
  /** 每年配息次數（1 年配／2 半年配／4 季配／12 月配）；0 或未填視為 1。 */
  frequency?: number;
  /** 目前股價（元，選填，用於算配息率與總市值）。 */
  price?: number;
}

export interface EtfDividendResult {
  totalDividend: number;
  suppFee: number;
  netDividend: number;
  annualDividend: number;
  annualSuppFee: number;
  annualNet: number;
  /** 一年配息率（%），小數 2 位字串；未填股價為 null。 */
  annualYield: string | null;
  totalValue: number;
}

export function calculateEtfDividend(input: EtfDividendInput): EtfDividendResult {
  // 輸入上限箝制（2026-12-30 巡檢，與分享連結/存檔上限一致）：配息次數只准 1/2/4/12，
  // 異常次數舊版會逐次迴圈放大年配息甚至凍結分頁。
  input = { ...input,
    shares: Math.min(100_000_000, num(input.shares)),
    dividendPerShare: Math.min(1000, num(input.dividendPerShare)),
    price: Math.min(100_000, num(input.price)),
  };
  const frequency = [1, 2, 4, 12].includes(input.frequency ?? 1) ? (input.frequency as number) : 1;
  const totalDividend = Math.round(num(input.shares) * num(input.dividendPerShare));
  const suppFee =
    totalDividend >= SUPP_THRESHOLD
      ? Math.round(Math.min(totalDividend, SUPP_CAP) * SUPPLEMENTARY_HEALTH_RATE)
      : 0;
  const netDividend = totalDividend - suppFee;

  const annualDividend = totalDividend * frequency;
  // 簡化：以單次門檻逐次判斷
  let annualSuppFee = 0;
  for (let i = 0; i < frequency; i++) {
    if (totalDividend >= SUPP_THRESHOLD) {
      annualSuppFee += Math.round(Math.min(totalDividend, SUPP_CAP) * SUPPLEMENTARY_HEALTH_RATE);
    }
  }
  const annualNet = annualDividend - annualSuppFee;

  const p = num(input.price);
  const annualYield =
    p <= 0 ? null : ((num(input.dividendPerShare) * frequency) / p * 100).toFixed(2);
  const totalValue = Math.round(num(input.shares) * num(input.price));

  return {
    totalDividend,
    suppFee,
    netDividend,
    annualDividend,
    annualSuppFee,
    annualNet,
    annualYield,
    totalValue,
  };
}
