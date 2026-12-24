// 股利所得課稅選擇試算（合併計稅 vs 分離課稅 28%）
// 數字來源（2026-12-10 逐筆對財政部／國稅局原文核實）：
// - 合併計稅：股利併入綜合所得總額，按股利 × 8.5% 計算可抵減稅額，
//   每一申報戶每年抵減上限 80,000 元；抵減有餘可退稅。
//   分離課稅：股利不計入綜合所得總額，按股利 × 28% 單一稅率計稅，
//   再與其他所得應納稅額加總。——所得稅法第 15 條第 4、5 項；
//   財政部稅務入口網「依企業併購法第 44 條之 1 規定的緩繳股利所得，
//   應如何申報綜合所得稅？」（更新 115-04-10）。
// - 115 年度級距（2026 年所得，2027 年 5 月申報）：財政部 114-11-27 公告
//   台財稅字第 11404664070 號——61 萬／138 萬／277 萬／519 萬，
//   累進差額 0／42,700／153,100／430,100／949,100。
// - 114 年度級距（2025 年所得，2026 年 5 月申報）：財政部 113-11-28 公告
//   台財稅字第 11304670610 號——59 萬／133 萬／266 萬／498 萬，
//   累進差額 0／41,300／147,700／413,700／911,700（財政部稅務入口網
//   「累進稅率速算公式」，更新 115-04-27）。
// - 抵減上限 8 萬元 ÷ 8.5% ＝ 941,176 元：股利超過約 94 萬元才「抵滿」8 萬元，
//   不是「超過 94 萬就要選分離」——94 萬是抵減封頂點，不是切換點。
//   選哪個划算，看股利在合併下實際多繳的稅（邊際稅率 × 股利 − 抵減）
//   跟 28% 比，不是看股利總額。
// - 只算 54C（國內股利或盈餘所得）。ETF 配息通知書上的 76（個人）／76W
//   （營利事業）是已實現資本利得、國內財產交易所得，個人依所得稅法
//   第 4-1 條停徵所得稅，不可跟 54C 混在一起填；71 海外營利所得
//   不併入綜合所得稅。——投信收益分配公告組成表（證交所公開資訊觀測站）。
// - 本工具輸入「股利以外的綜合所得淨額」：免稅額、標準／列舉扣除額、
//   薪資特別扣除額等已在算淨額時扣完，所以 114／115 年的免稅額、
//   標扣、薪扣數字不影響本工具結果；兩年度只差級距表。
// - 試算結果不是申報金額：實際應納稅額以國稅局核定為準。
import {
  DIVIDEND_CREDIT_MAX,
  DIVIDEND_CREDIT_RATE,
  SEPARATE_DIVIDEND_TAX_RATE,
} from '../../data/calculators/taiwanIncomeTax';
import { fin } from './decisionTools';
// 捨入明文：綜合所得稅結算申報書「應納稅額請計算至元為止，不足元者無條件捨去」，
// 本工具稅額與抵減一律無條件捨去（2026-12-24 審核員擋下四捨五入後修正）。
const floorMoney = (value: number) => Math.floor(Number.isFinite(value) ? value : 0);

export type DividendTaxYear = '115' | '114';

/** 股利抵減封頂點：80,000 ÷ 8.5% ＝ 941,176.47…，股利到這個金額抵減就滿 8 萬元。 */
export const DIVIDEND_CREDIT_CAP_DIVIDEND = Math.ceil(
  DIVIDEND_CREDIT_MAX / DIVIDEND_CREDIT_RATE,
);

export interface DividendTaxBracket {
  max: number;
  rate: number;
  subtract: number;
}

// 各年度課稅級距（速算公式：應納稅額＝綜合所得淨額 × 稅率 − 累進差額）。
export const DIVIDEND_TAX_BRACKETS: Record<DividendTaxYear, readonly DividendTaxBracket[]> = {
  '115': [
    { max: 610_000, rate: 0.05, subtract: 0 },
    { max: 1_380_000, rate: 0.12, subtract: 42_700 },
    { max: 2_770_000, rate: 0.2, subtract: 153_100 },
    { max: 5_190_000, rate: 0.3, subtract: 430_100 },
    { max: Number.POSITIVE_INFINITY, rate: 0.4, subtract: 949_100 },
  ],
  '114': [
    { max: 590_000, rate: 0.05, subtract: 0 },
    { max: 1_330_000, rate: 0.12, subtract: 41_300 },
    { max: 2_660_000, rate: 0.2, subtract: 147_700 },
    { max: 4_980_000, rate: 0.3, subtract: 413_700 },
    { max: Number.POSITIVE_INFINITY, rate: 0.4, subtract: 911_700 },
  ],
};

export const getDividendTaxBracket = (
  taxableIncome: number,
  taxYear: DividendTaxYear,
): DividendTaxBracket => {
  const income = Math.max(0, taxableIncome);
  return DIVIDEND_TAX_BRACKETS[taxYear].find((bracket) => income <= bracket.max)
    ?? DIVIDEND_TAX_BRACKETS[taxYear][DIVIDEND_TAX_BRACKETS[taxYear].length - 1];
};

export const calculateDividendProgressiveTax = (
  taxableIncome: number,
  taxYear: DividendTaxYear,
): number => {
  if (!(taxableIncome > 0)) {
    return 0;
  }
  const bracket = getDividendTaxBracket(taxableIncome, taxYear);
  return Math.max(0, floorMoney(taxableIncome * bracket.rate - bracket.subtract));
};

/** 股利可抵減稅額：股利 × 8.5%，上限 8 萬元。 */
export const calculateDividendCredit = (dividendIncome: number): number =>
  Math.min(DIVIDEND_CREDIT_MAX, floorMoney(fin(dividendIncome) * DIVIDEND_CREDIT_RATE));

export type DividendRecommendation = 'combined' | 'separate' | 'tie';

export interface DividendTaxResult {
  taxYear: DividendTaxYear;
  dividendIncome: number;
  otherNetIncome: number;
  /** 合併計稅：綜合所得淨額（含股利） */
  combinedTaxableIncome: number;
  /** 合併計稅：級距算出的稅額（未扣抵減） */
  combinedBaseTax: number;
  /** 股利可抵減稅額（8.5%，上限 8 萬元） */
  dividendCredit: number;
  /** 抵減是否封頂（股利已超過約 94 萬元） */
  creditCapped: boolean;
  /** 合併計稅總稅額 */
  combinedTotalTax: number;
  /** 分離課稅：股利以外部分的稅額 */
  separateOtherTax: number;
  /** 分離課稅：股利 × 28% */
  separateDividendTax: number;
  /** 分離課稅總稅額 */
  separateTotalTax: number;
  /** 正數＝合併省多少；負數＝分離省多少；0＝兩種一樣 */
  saving: number;
  recommendation: DividendRecommendation;
  /** 股利在合併下實際多繳的稅（合併總稅 − 不含股利的稅，可為負數＝退稅效果） */
  combinedDividendTax: number;
  /** 股利在合併下的實質稅率（combinedDividendTax ÷ 股利） */
  combinedDividendRate: number;
  /** 不含股利時的邊際稅率 */
  marginalRateBefore: number;
  /** 併入股利後的邊際稅率 */
  marginalRateAfter: number;
  /** 併入股利後是否跳到更高級距 */
  bracketJumped: boolean;
}

/** 翻盤門檻：其他淨額固定時，股利超過多少元分開 28% 開始贏（saving 轉負的最小股利）。
 * 邊際稅率已 40% 時第一元股利合併實質稅率 31.5%＞28%，門檻回 0。
 * 二分搜尋 saving 單調遞減（邊際稅率只升不降、抵減封頂），上限 1 億。 */
export function dividendFlipThreshold(otherNetIncome: number, taxYear: DividendTaxYear = '115'): number {
  const other = fin(otherNetIncome);
  if (getDividendTaxBracket(other, taxYear).rate >= 0.4) return 0;
  let lo = 0, hi = 100_000_000;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (calculateDividendTax(mid, other, taxYear).saving >= 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** 年薪快速換算其他淨額（115 年度參數，財政部台財稅字第 11404664070 號）：
 * 免稅額每人 101,000、標扣單身 136,000／夫妻 272,000、薪扣每位薪資所得者上限 227,000。
 * 只估標準扣除、未含列舉與其他特別扣除，結果下限 0。 */
export function estimateOtherNetFromSalary(input: {
  annualSalary: number; married: boolean; dependents: number; salaryEarners: number;
}, taxYear: DividendTaxYear = '115'): number {
  // 114 年度：免稅 97,000、標扣 131,000／262,000、薪扣上限 218,000（台財稅字第 11304670610 號）
  const p = taxYear === '114'
    ? { exemption: 97_000, single: 131_000, married: 262_000, salaryCap: 218_000 }
    : { exemption: 101_000, single: 136_000, married: 272_000, salaryCap: 227_000 };
  const people = 1 + (input.married ? 1 : 0) + Math.max(0, Math.floor(fin(input.dependents)));
  const earners = Math.min(input.married ? 2 : 1, Math.max(1, Math.floor(fin(input.salaryEarners)) || 1));
  const deduction = people * p.exemption + (input.married ? p.married : p.single) + earners * p.salaryCap;
  return Math.max(0, fin(input.annualSalary) - deduction);
}

export function calculateDividendTax(
  dividendIncome: number,
  otherNetIncome: number,
  taxYear: DividendTaxYear = '115',
): DividendTaxResult {
  const dividend = fin(dividendIncome);
  const otherNet = fin(otherNetIncome);
  const year: DividendTaxYear = taxYear === '114' ? '114' : '115';

  const dividendCredit = calculateDividendCredit(dividend);
  const creditCapped = dividend * DIVIDEND_CREDIT_RATE > DIVIDEND_CREDIT_MAX;

  const combinedTaxableIncome = otherNet + dividend;
  const combinedBaseTax = calculateDividendProgressiveTax(combinedTaxableIncome, year);
  // 抵減有餘可退稅（所得稅法第 15 條第 4 項、財政部稅務入口網）：
  // 合併總稅額可為負數，負數即退稅金額，不可歸零（2026-12-16 巡檢修復）。
  const combinedTotalTax = combinedBaseTax - dividendCredit;

  const separateOtherTax = calculateDividendProgressiveTax(otherNet, year);
  const separateDividendTax = floorMoney(dividend * SEPARATE_DIVIDEND_TAX_RATE);
  const separateTotalTax = separateOtherTax + separateDividendTax;

  const saving = separateTotalTax - combinedTotalTax;
  const recommendation: DividendRecommendation =
    saving > 0 ? 'combined' : saving < 0 ? 'separate' : 'tie';

  const combinedDividendTax = combinedTotalTax - separateOtherTax;
  const combinedDividendRate = dividend > 0 ? combinedDividendTax / dividend : 0;

  const marginalRateBefore = getDividendTaxBracket(otherNet, year).rate;
  const marginalRateAfter = getDividendTaxBracket(combinedTaxableIncome, year).rate;

  return {
    taxYear: year,
    dividendIncome: dividend,
    otherNetIncome: otherNet,
    combinedTaxableIncome,
    combinedBaseTax,
    dividendCredit,
    creditCapped,
    combinedTotalTax,
    separateOtherTax,
    separateDividendTax,
    separateTotalTax,
    saving,
    recommendation,
    combinedDividendTax,
    combinedDividendRate,
    marginalRateBefore,
    marginalRateAfter,
    bracketJumped: marginalRateAfter > marginalRateBefore,
  };
}
