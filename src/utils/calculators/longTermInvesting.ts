// 長期投資試算純函式：複利期末值（名目／實質）、單利對照、大跌情境、費用 A/B 比較。
// 自 LongTermInvesting.vue 抽出，計算口徑與原元件逐行一致（行為零改變）：
// - 年化報酬是有效年利率：月利率用 (1+rate)^(1/12)-1 換算，不可用 rate/12
//   （那是名目利率，實際年成長會比標示的年化報酬高；2026-12-20 巡檢統一，
//   主流程與費用 A/B 比較同一口徑）。
// - 每月投入在每月成長後加入（期末投入）。
// - 上限箝制（2026-12-16 巡檢）：本金 1e12、月投 1e9、費率 100%、
//   主流程年數 0–60 年取整、費用比較年數 0–50 年取整，超過按上限計算，
//   避免 $∞／凍結分頁；負數／非數字視為 0。

export const safe = (n: number): number => Math.max(0, Number.isFinite(n) ? n : 0);
export const capped = (n: number, max: number): number => Math.min(max, safe(n));

// 上限（2026-12-30 巡檢下修）：本金 100 億、月投 1,000 萬，結果千分位不溢出版面
const capPrincipal = (principal: number) => capped(principal, 1e10);
const capMonthly = (monthly: number) => capped(monthly, 1e7);
const capRate = (n: number) => capped(n, 100);
// 年化報酬可填負數（2027-01-02 巡檢第 5 組分派：模擬長期虧損情境）：
// 下限 -99%（-100% 以下不合理、資產歸零後無法再複利），上限 100%。
// 輸入中間狀態（只打了負號 "-"）Number() 為 NaN，視為 0 不爆版。
export const clampReturnRate = (n: number): number => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(100, Math.max(-99, v)) : 0;
};

export interface LongTermInvestingInput {
  principal: number;
  monthly: number;
  years: number;
  /** 年化報酬假設（%）。 */
  returnRate: number;
  /** 每年總費用率（%）。 */
  feeRate: number;
  /** 年通膨率（%）。 */
  inflation: number;
  /** 大跌情境：第幾年跌。 */
  shockYear?: number;
  /** 大跌情境：跌多少 %。 */
  drawdown?: number;
  /** 費用 A/B 比較：方案 A 費用率（%）。 */
  feeA?: number;
  /** 費用 A/B 比較：方案 B 費用率（%）。 */
  feeB?: number;
}

export interface LongTermInvestingResult {
  netRate: number;
  nominalValue: number;
  contributions: number;
  simpleValue: number;
  compoundGain: number;
  realValue: number;
  feeImpact: number;
}

export interface LongTermInvestingOutput {
  calcYears: number;
  compareYears: number;
  result: LongTermInvestingResult;
  /** 大跌後照樣每月投，期末換算成今天的錢。 */
  shockResult: number;
  feeGross: number;
  feeAValue: number;
  feeBValue: number;
  feeDiffAB: number;
  feeDiffAbs: number;
  feeHorizonRows: { y: number; diff: number }[];
}

interface FutureValueParams {
  principal: number;
  monthly: number;
  years: number;
  /** 淨年化報酬（小數，例 0.057）。 */
  rate: number;
  shockYear?: number;
  drawdown?: number;
}

function futureValue({ principal, monthly, years, rate, shockYear, drawdown }: FutureValueParams): number {
  let value = capPrincipal(principal);
  const months = years * 12;
  const monthlyRate = Math.pow(1 + Math.max(-1, rate), 1 / 12) - 1;
  const includeShock = shockYear !== undefined;
  for (let month = 1; month <= months; month++) {
    value = value * (1 + monthlyRate) + capMonthly(monthly);
    if (
      includeShock &&
      month === Math.min(months, Math.max(1, Math.round(safe(shockYear) * 12)))
    ) {
      value *= 1 - Math.min(1, safe(drawdown ?? 0) / 100);
    }
  }
  return value;
}

/**
 * 費用 A/B 比較期末值：年化報酬為有效年利率，每月投入用月利率
 * (1+r)^(1/12)-1 累積（與主流程同一口徑）。
 * 驗證數字（2026-12-20 巡檢）：本金 100 萬、月投 1 萬、報酬 7%、30 年、
 * 費率 1.5%／0.25% → A 13,893,208、B 18,265,719、差額 4,372,511。
 */
export function feeCompareFutureValue(params: {
  principal: number;
  monthly: number;
  /** 淨年化報酬（%，例 5.5）。 */
  ratePct: number;
  years: number;
}): number {
  const r = params.ratePct / 100;
  const p = capPrincipal(params.principal);
  const m = capMonthly(params.monthly);
  const lump = p * Math.pow(1 + r, params.years);
  if (m <= 0) return lump;
  const rm = Math.pow(1 + Math.max(-1, r), 1 / 12) - 1;
  const n = Math.round(params.years * 12);
  const annuity = rm === 0 ? m * n : m * ((Math.pow(1 + rm, n) - 1) / rm);
  return lump + annuity;
}

export function calculateLongTermInvesting(input: LongTermInvestingInput): LongTermInvestingOutput {
  const { principal, monthly } = input;
  // 主流程年數箝制 0–60 年並取整（未箝制時 100,000 年會顯示 $∞、1e9 年凍結分頁）
  const calcYears = Math.min(60, Math.max(0, Math.round(Number(input.years) || 0)));
  const compareYears = Math.min(50, Math.max(0, Math.round(Number(input.years) || 0)));

  const gross = clampReturnRate(input.returnRate) / 100;
  const net = gross - capRate(input.feeRate) / 100;
  const nominalValue = futureValue({ principal, monthly, years: calcYears, rate: net });
  const noFeeValue = futureValue({ principal, monthly, years: calcYears, rate: gross });
  const contributions = capPrincipal(principal) + capMonthly(monthly) * calcYears * 12;
  const monthlyAmount = capMonthly(monthly);
  const months = Math.round(calcYears * 12);
  const simpleContributions = Array.from({ length: months }, (_, index) =>
    monthlyAmount * (1 + net * ((months - index - 1) / 12)),
  ).reduce((total, value) => total + value, 0);
  // 單利在淨報酬為負且年數長時會算出負資產（費用率 100% 時 -$2,340 萬），帳戶最低是 0
  const simpleValue = Math.max(
    0,
    capPrincipal(principal) * (1 + net * calcYears) + simpleContributions,
  );
  const result: LongTermInvestingResult = {
    netRate: net,
    nominalValue,
    contributions,
    simpleValue,
    compoundGain: nominalValue - simpleValue,
    realValue: nominalValue / Math.pow(1 + capRate(input.inflation) / 100, calcYears),
    feeImpact: Math.max(0, noFeeValue - nominalValue),
  };

  const shockResult =
    futureValue({
      principal,
      monthly,
      years: calcYears,
      rate: net,
      shockYear: input.shockYear ?? 0,
      drawdown: input.drawdown ?? 0,
    }) / Math.pow(1 + capRate(input.inflation) / 100, calcYears);

  const feeCompare = (ratePct: number, yrs: number) =>
    feeCompareFutureValue({ principal, monthly, ratePct, years: yrs });
  const feeGross = feeCompare(clampReturnRate(input.returnRate), compareYears);
  const feeAValue = feeCompare(clampReturnRate(input.returnRate) - capRate(input.feeA ?? 0), compareYears);
  const feeBValue = feeCompare(clampReturnRate(input.returnRate) - capRate(input.feeB ?? 0), compareYears);
  const feeDiffAB = feeBValue - feeAValue;
  const feeHorizonRows = [10, 20, 30].map((y) => ({
    y,
    diff:
      feeCompare(clampReturnRate(input.returnRate) - capRate(input.feeB ?? 0), y) -
      feeCompare(clampReturnRate(input.returnRate) - capRate(input.feeA ?? 0), y),
  }));

  return {
    calcYears,
    compareYears,
    result,
    shockResult,
    feeGross,
    feeAValue,
    feeBValue,
    feeDiffAB,
    feeDiffAbs: Math.abs(feeDiffAB),
    feeHorizonRows,
  };
}
