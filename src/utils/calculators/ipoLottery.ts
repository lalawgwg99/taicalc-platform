// 新股抽籤期望值試算（公開申購）
// 申購機制（證交所公開申購作業，2026-12-24 巡檢對官方頁核實）：
// 預扣金額＝承銷價×申購股數＋20 元處理費＋50 元郵寄工本費；
// 未中籤退回認購價款＋50 元郵寄工本費，僅 20 元處理費不退；
// 同種股票每人僅能向一家券商申購，重複申購即不合格；申購後不得撤回或更改；
// 中籤後不能放棄認購；交割戶餘額不足會變不合格件。
// 期望值定義：資金凍結不論中籤與否都會發生，所以機會成本兩種結果都要扣；
// 中籤損益＝價差 − 70 元申購費用 − 賣出手續費 − 證交稅 − 機會成本；
// 未中籤損失＝20 元處理費 ＋ 機會成本（50 元郵寄工本費會退回）；
// 期望值＝中籤率×中籤損益 − (1−中籤率)×未中籤損失。
// 賣出費稅：手續費牌告 0.1425%×折扣（元以下捨去、最低 20 元），
// 證交稅一般股票 0.3%（元以下捨去）；折扣預設 6 折，與股票損益頁一致。

export const IPO_PROCESSING_FEE = 20;
export const IPO_MAILING_FEE = 50;
export const IPO_FIXED_FEE = IPO_PROCESSING_FEE + IPO_MAILING_FEE; // 70 元（中籤時全付）
export const IPO_DAYS_PER_YEAR = 365;
export const IPO_SELL_FEE_RATE = 0.001425; // 賣出手續費牌告費率
export const IPO_SELL_TAX_RATE = 0.003; // 證交稅（一般股票）
export const IPO_MIN_SELL_FEE = 20;
export const IPO_DEFAULT_FEE_DISCOUNT = 6; // 折（6 折）

const normalize = (n: number): number =>
  Number.isFinite(n) ? Math.max(0, n) : 0;

/** 折扣正規化：0 或未填視為無折扣（10 折），上限 10 折。 */
const normalizeDiscount = (discount?: number): number => {
  const d = discount === undefined ? IPO_DEFAULT_FEE_DISCOUNT : normalize(discount);
  return d === 0 ? 10 : Math.min(10, d);
};

/** 預扣總金額：承銷價×申購股數＋70 元（20 元處理費＋50 元郵寄工本費）。 */
export const calculatePrepaidAmount = (issuePrice: number, shares: number): number =>
  Math.round(normalize(issuePrice) * normalize(shares)) + IPO_FIXED_FEE;

/** 價差：(預期賣出價 − 承銷價)×申購股數，可為負（破發）。 */
export const calculateSpread = (
  issuePrice: number,
  sellPrice: number,
  shares: number,
): number =>
  Math.round((normalize(sellPrice) - normalize(issuePrice)) * normalize(shares));

/** 資金機會成本：預扣金額×年利率×凍結天數／365，四捨五入至元。 */
export const calculateOpportunityCost = (
  prepaidAmount: number,
  frozenDays: number,
  annualRatePct: number,
): number =>
  Math.round(
    (normalize(prepaidAmount) * normalize(annualRatePct)) / 100
      * normalize(frozenDays)
      / IPO_DAYS_PER_YEAR,
  );

/** 賣出手續費：賣出金額×0.1425%×折扣，元以下捨去、最低 20 元（金額 0 時為 0）。 */
export const calculateSellFee = (
  sellPrice: number,
  shares: number,
  feeDiscount?: number,
): number => {
  const amount = normalize(sellPrice) * normalize(shares);
  if (amount === 0) return 0;
  return Math.max(
    IPO_MIN_SELL_FEE,
    Math.floor(amount * IPO_SELL_FEE_RATE * (normalizeDiscount(feeDiscount) / 10)),
  );
};

/** 賣出證交稅：賣出金額×0.3%，元以下捨去。 */
export const calculateSellTax = (sellPrice: number, shares: number): number =>
  Math.floor(normalize(sellPrice) * normalize(shares) * IPO_SELL_TAX_RATE);

/** 中籤時損益：價差 − 70 元申購費用 − 賣出手續費 − 證交稅 − 機會成本（可為負）。 */
export const calculateWinProfit = (
  spread: number,
  opportunityCost: number,
  sellFee = 0,
  sellTax = 0,
): number =>
  spread - IPO_FIXED_FEE - normalize(sellFee) - normalize(sellTax) - normalize(opportunityCost);

/** 損益平衡賣出價（元／股）：中籤損益剛好為 0 的賣出價。
 * 中籤損益＝(賣出價−承銷價)×股數 − 70 − 賣出費稅 − 機會成本，
 * 賣出費稅約為賣出金額的固定比例 r，解得賣出價＝(承銷價＋(70＋機會成本)÷股數)÷(1−r)，
 * 無條件進位到分，確保賣在這個價錢不虧（費稅捨去與最低手續費的零頭忽略）。 */
export const calculateBreakEvenSellPrice = (
  issuePrice: number,
  shares: number,
  opportunityCost: number,
  feeDiscount?: number,
): number => {
  const s = normalize(shares);
  if (s === 0) return Math.round(normalize(issuePrice) * 100) / 100;
  const r = IPO_SELL_FEE_RATE * (normalizeDiscount(feeDiscount) / 10) + IPO_SELL_TAX_RATE;
  const raw = (normalize(issuePrice) + (IPO_FIXED_FEE + normalize(opportunityCost)) / s) / (1 - r);
  return Math.ceil(raw * 100) / 100;
};

/** 未中籤損失：20 元處理費 ＋ 機會成本（50 元郵寄工本費與認購價款會退回）。 */
export const calculateLoseLoss = (opportunityCost: number): number =>
  IPO_PROCESSING_FEE + normalize(opportunityCost);

/** 期望值：中籤率×中籤損益 − (1−中籤率)×未中籤損失。 */
export const calculateExpectedValue = (
  winRatePct: number,
  winProfit: number,
  loseLoss: number,
): number => {
  const p = Math.min(1, Math.max(0, normalize(winRatePct) / 100));
  return Math.round(p * winProfit - (1 - p) * loseLoss);
};

export type IpoVerdict = 'worth' | 'marginal' | 'not-worth';

/** 結論：期望值 > 0 值得抽；= 0 邊際；< 0 不值得抽。 */
export const getVerdict = (expectedValue: number): IpoVerdict =>
  expectedValue > 0 ? 'worth' : expectedValue < 0 ? 'not-worth' : 'marginal';

export interface IpoLotteryInput {
  issuePrice: number; // 承銷價（元）
  shares: number; // 申購股數（通常 1,000 股＝1 張）
  sellPrice: number; // 預期賣出價（元）
  winRatePct: number; // 中籤率（%）
  frozenDays: number; // 資金凍結天數
  annualRatePct: number; // 資金年利率（%，機會成本假設）
  feeDiscount?: number; // 賣出手續費折扣（折，預設 6）
}

export interface IpoLotteryResult {
  prepaid: number; // 預扣總金額
  spread: number; // 價差
  opportunityCost: number; // 資金機會成本
  sellFee: number; // 賣出手續費
  sellTax: number; // 賣出證交稅
  winProfit: number; // 中籤時損益
  loseLoss: number; // 未中籤損失
  expectedValue: number; // 期望值
  breakEvenSellPrice: number; // 損益平衡賣出價（元／股）
  verdict: IpoVerdict;
}

/** 一次算出全部輸出。 */
export const calculateIpoLottery = (input: IpoLotteryInput): IpoLotteryResult => {
  const prepaid = calculatePrepaidAmount(input.issuePrice, input.shares);
  const spread = calculateSpread(input.issuePrice, input.sellPrice, input.shares);
  const opportunityCost = calculateOpportunityCost(
    prepaid,
    input.frozenDays,
    input.annualRatePct,
  );
  const sellFee = calculateSellFee(input.sellPrice, input.shares, input.feeDiscount);
  const sellTax = calculateSellTax(input.sellPrice, input.shares);
  const winProfit = calculateWinProfit(spread, opportunityCost, sellFee, sellTax);
  const loseLoss = calculateLoseLoss(opportunityCost);
  const expectedValue = calculateExpectedValue(input.winRatePct, winProfit, loseLoss);
  const breakEvenSellPrice = calculateBreakEvenSellPrice(
    input.issuePrice, input.shares, opportunityCost, input.feeDiscount,
  );
  return {
    prepaid,
    spread,
    opportunityCost,
    sellFee,
    sellTax,
    winProfit,
    loseLoss,
    expectedValue,
    breakEvenSellPrice,
    verdict: getVerdict(expectedValue),
  };
};
