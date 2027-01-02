// 股票買賣損益／賣價（損益兩平）／均價（分次買進）純函式。
// 自 StockCalculator.vue 抽出，計算口徑與原元件逐行一致（行為零改變）：
// - 手續費 0.1425% × 折扣，無條件捨去到元，低於最低手續費以最低計；
//   沒成交（金額 ≤ 0）不收最低手續費。
// - 交易稅：一般 0.3%、當沖 0.15%、ETF 0.1%，賣出金額 × 稅率無條件捨去。
//   債券 ETF（被動式＋主動式，槓桿／反向型除外）停徵證交稅至 2036-12-31
//   （證券交易稅條例第 2 條之 1，2026-12-30 總統公布修正、2027-01-01 生效，
//   財政部 2026-12-30 新聞稿），稅率 0。
// - 股票股利：配股率（元/股）÷ 10 ＝ 每股新增股數，併入賣出股數；
//   現金股利直接加回損益。
// - 負數／非數字輸入一律視為 0（2026-12-16 巡檢守衛，原元件 num()）。

export type StockTypeId = 'common' | 'daytrade' | 'etf' | 'bond-etf';

export interface StockType {
  id: StockTypeId;
  label: string;
  tax: number;
}

export const STOCK_TYPES: StockType[] = [
  { id: 'common', label: '一般', tax: 0.003 },
  { id: 'daytrade', label: '當沖', tax: 0.0015 },
  { id: 'etf', label: 'ETF', tax: 0.001 },
  { id: 'bond-etf', label: '債券ETF', tax: 0 },
];

export function stockTaxRate(stockType: StockTypeId): number {
  return (STOCK_TYPES.find((t) => t.id === stockType) ?? STOCK_TYPES[0]).tax;
}

export interface StockSettingsInput {
  /** 券商折扣（折），例 2.8 折填 2.8；預設 6 折（原元件預設值）。 */
  discount?: number | string | null;
  /** 最低手續費（元）；預設 20（原元件預設值）。 */
  minFee?: number | string | null;
}

export interface ResolvedStockSettings {
  discountFactor: number;
  minFee: number;
}

/** 折扣只接受 0<折<=10（10 折＝無折扣）；空值／0／負數／非數字視為無折扣。 */
export function resolveStockSettings(settings: StockSettingsInput = {}): ResolvedStockSettings {
  const d = parseFloat(String(settings.discount === undefined ? 6 : settings.discount));
  return {
    discountFactor: d > 0 ? Math.min(d, 10) / 10 : 1,
    minFee: Math.max(0, parseInt(String(settings.minFee === undefined ? 20 : settings.minFee)) || 0),
  };
}

const num = (v: number | string | null | undefined): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0;

export function calculateStockFee(amount: number, settings: ResolvedStockSettings): number {
  if (!(amount > 0)) return 0; // 沒成交（0 股／0 元）不收最低手續費
  const rawFee = amount * 0.001425;
  const discountedFee = Math.floor(rawFee * settings.discountFactor);
  return Math.max(settings.minFee, discountedFee);
}

export interface StockTradeInput extends StockSettingsInput {
  buyPrice: number;
  sellPrice: number;
  qty: number;
  stockType?: StockTypeId;
  cashDividend?: number;
  stockDividend?: number;
}

export interface StockTradeResult {
  profit: number;
  /** 報酬率（%），已格式化為小數 2 位字串，與原元件顯示一致。 */
  roi: string;
  totalBuyCost: number;
  totalSellRevenue: number;
  totalFee: number;
  tax: number;
  totalDividend: number;
}

export function calculateStockTrade(input: StockTradeInput): StockTradeResult {
  const settings = resolveStockSettings(input);
  const bp = num(input.buyPrice);
  const sp = num(input.sellPrice);
  const q = num(input.qty);
  const taxRate = stockTaxRate(input.stockType ?? 'common');

  const buyAmt = bp * q;
  const buyFee = calculateStockFee(buyAmt, settings);
  const totalBuyCost = buyAmt + buyFee;

  const totalCashDiv = num(input.cashDividend) * q;
  const newShares = q * (num(input.stockDividend) / 10);

  const totalQtySold = q + newShares;
  const realSellAmt = sp * totalQtySold;
  const realSellFee = calculateStockFee(realSellAmt, settings);
  const realSellTax = Math.floor(realSellAmt * taxRate);
  const realTotalSellRevenue = realSellAmt - realSellFee - realSellTax;

  const realProfit = realTotalSellRevenue - totalBuyCost + totalCashDiv;
  const realRoi = totalBuyCost > 0 ? (realProfit / totalBuyCost) * 100 : 0;

  return {
    profit: realProfit,
    roi: realRoi.toFixed(2),
    totalBuyCost,
    totalSellRevenue: realTotalSellRevenue,
    totalFee: buyFee + realSellFee,
    tax: realSellTax,
    totalDividend: totalCashDiv + newShares * sp,
  };
}

// 賣多少才不賠：賣出手續費有最低手續費門檻，小額交易用百分比近似會低估，
// 固定點迭代把 calculateStockFee（含最低手續費與無條件捨去）算進去。
export function stockBreakevenForCost(
  totalBuyCost: number,
  qty: number,
  taxRate: number,
  settings: ResolvedStockSettings,
): number {
  if (!(qty > 0)) return 0;
  const factor = 0.001425 * settings.discountFactor + taxRate;
  let price = totalBuyCost / (qty * (1 - factor));
  for (let i = 0; i < 5; i++) {
    price = (totalBuyCost + calculateStockFee(price * qty, settings)) / (qty * (1 - taxRate));
  }
  return Math.ceil(price * 100) / 100;
}

export interface StockBreakevenInput extends StockSettingsInput {
  buyPrice: number;
  qty: number;
  stockType?: StockTypeId;
}

export function calculateStockBreakeven(input: StockBreakevenInput): number {
  const settings = resolveStockSettings(input);
  const bp = num(input.buyPrice);
  const q = num(input.qty);
  if (q === 0) return 0;
  const buyAmt = bp * q;
  const totalBuyCost = buyAmt + calculateStockFee(buyAmt, settings);
  return stockBreakevenForCost(totalBuyCost, q, stockTaxRate(input.stockType ?? 'common'), settings);
}

export interface StockDcaRecord {
  price: number | string;
  qty: number | string;
}

export interface StockDcaResult {
  totalQty: number;
  totalCost: number;
  avgPrice: number;
  breakeven: number;
}

export function calculateStockDca(
  records: StockDcaRecord[],
  options: StockSettingsInput & { stockType?: StockTypeId } = {},
): StockDcaResult {
  const settings = resolveStockSettings(options);
  let totalQ = 0;
  let totalC = 0;

  records.forEach((r) => {
    const p = num(Number(r.price));
    const q = num(Number(r.qty));
    if (q > 0) {
      const amt = p * q;
      const fee = calculateStockFee(amt, settings);
      totalQ += q;
      totalC += amt + fee;
    }
  });

  const avg = totalQ > 0 ? totalC / totalQ : 0;

  return {
    totalQty: totalQ,
    totalCost: totalC,
    avgPrice: avg,
    breakeven: stockBreakevenForCost(totalC, totalQ, stockTaxRate(options.stockType ?? 'common'), settings),
  };
}
