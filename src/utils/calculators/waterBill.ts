// 水費計算：台水（台灣自來水公司）四段費率、北水（臺北自來水事業處）五級費率。
//
// 費率來源（2026-12-10 對官網公告原文核實，現行費率未變）：
// - 台水基本費＋四段單價：自來水全球資訊網「歷次水價調整經過」
//   https://www.water.gov.tw/ch/Subject/Detail/3768?nodeId=4889（發布 2026/01/19）
//   基本費 13mm 17.85 元/月；分段 1-10 度 7.35、11-30 度 9.45、31-50 度 11.55、51 度以上 12.075 元/度（皆內含 5% 營業稅）。
// - 台水計費公式：自來水全球資訊網「抄表計費」
//   https://www.water.gov.tw/ch/Subject/Detail/1288?nodeId=813（發布 2026/03/04）
//   用水費＝各段實用度數×各段單價加總（官方例：隔月抄表 110 度＝1107.75 元）；
//   水源保育與回饋費＝用水費（未稅價）×5%（角以下四捨五入）；
//   清除處理費、污水下水道使用費＝各縣市公告每度費率×用水度數（角以下四捨五入）。
//   一般用戶隔月抄表：級距與基本費皆按兩個月計（月級距×2、月基本費×2）。
// - 北水五級單價＋基本費＋回饋費＋污水費：臺北自來水事業處「常見問答」
//   https://www.water.gov.taipei/News_Content.aspx?n=30E4EDA27F6D9953&sms=87415A8B9CE81B16&s=451916B5DE7ECE31
//   （自 105 年 3 月 1 日起實施；舊版 5.2 元單價／回饋費 10% 已失效，不可混用）
//   分段 1-20 度 5.0、21-60 度 6.7、61-200 度 8.5、201-1,000 度 14.0、1,001 度以上 20.0 元/度；
//   基本費 13mm 17、20mm 68 元/月；水源保育與回饋費 0.5 元/度；
//   污水下水道使用費 5 元/度；水費金額計至元為止，元以下四捨五入。
//   官方例：25 度、20mm、有污水下水道＝用水費 134＋基本費 68＋回饋費 13＋污水 125＝340 元。
// - 水價研議：中央社 2026/12/9，台水水價 32 年未調，檢討報告 2025 年已交水利署、
//   靜待最佳時機，現行費率未變。本計算機用現行費率，調價公告後再更新。
//   https://www.cna.com.tw/news/afe/202612090232.aspx
//
// 捨入規則：台水代徵費（回饋／清除／污水）角以下四捨五入（官網明文），
// 用水費保留至分；北水各項計至元、元以下四捨五入（官網明文）；總計四捨五入至元。
// 總計為本站顯示約定，實際以帳單為準。

export type WaterSupplier = 'taiwan' | 'taipei';
export type BillingCycle = 'monthly' | 'bimonthly';

export interface WaterRateTier {
  limit: number;
  rate: number;
}

export interface WaterBreakdownTier {
  label: string;
  m3: number;
  rate: number;
  cost: number;
}

export interface WaterTierStatus {
  /** 落在第幾段（1 起算） */
  index: number;
  label: string;
  /** 本段上限度數（本期計費區間內）；最高段為 null */
  upperLimit: number | null;
  /** 再多用幾度就跳下一段；最高段為 null */
  degreesToNext: number | null;
  /** 下一段每度單價；最高段為 null */
  nextRate: number | null;
}

export interface WaterBillSummary {
  supplier: WaterSupplier;
  cycle: BillingCycle;
  usageM3: number;
  tiers: WaterBreakdownTier[];
  usageCharge: number;
  basicFee: number;
  rebateFee: number;
  sewerFee: number;
  cleaningFee: number;
  total: number;
  /** 隔月抄表時為總計 ÷ 2，否則等於總計 */
  monthlyAverage: number;
  tierStatus: WaterTierStatus;
  /** 每多用 1 度，帳單約多多少（含回饋費與已填的代徵費） */
  marginalPerM3: number;
}

export interface WaterBillInput {
  supplier: WaterSupplier;
  cycle: BillingCycle;
  /** 本期實用度數（每月抄表填月度數，隔月抄表填兩個月合計度數） */
  usageM3: number;
  /** 水表口徑（公厘 mm） */
  meterMm: number;
  sewerConnected: boolean;
  /** 污水下水道使用費每度單價（台北市 5 元；各縣市公告不同，可改） */
  sewerRatePerM3: number;
  /** 代徵清除處理費每度單價（台北市隨袋徵收 0 元；新北部分地區 3.7 元；各縣市不同） */
  cleaningRatePerM3: number;
}

// 台水四段（每月）：1-10 度 7.35、11-30 度 9.45、31-50 度 11.55、51 度以上 12.075
export const TAIWAN_WATER_RATES_MONTHLY: WaterRateTier[] = [
  { limit: 10, rate: 7.35 },
  { limit: 30, rate: 9.45 },
  { limit: 50, rate: 11.55 },
  { limit: Infinity, rate: 12.075 }
];

// 北水五級（每月）：1-20 度 5.0、21-60 度 6.7、61-200 度 8.5、201-1,000 度 14.0、1,001 度以上 20.0
export const TAIPEI_WATER_RATES_MONTHLY: WaterRateTier[] = [
  { limit: 20, rate: 5 },
  { limit: 60, rate: 6.7 },
  { limit: 200, rate: 8.5 },
  { limit: 1000, rate: 14 },
  { limit: Infinity, rate: 20 }
];

// 台水月基本費（元/月，內含稅）：口徑越大越高，不用水也要繳
export const TAIWAN_BASIC_FEE_MONTHLY: Record<number, number> = {
  13: 17.85,
  20: 35.7,
  25: 66.15,
  40: 196.35,
  50: 357,
  75: 963.9,
  100: 1909.95,
  150: 5301.45,
  200: 10531.5,
  250: 18599.7,
  300: 29184.75,
  350: 41626.2,
  400: 58119.6
};

// 北水月基本費（元/月，內含稅）
export const TAIPEI_BASIC_FEE_MONTHLY: Record<number, number> = {
  13: 17,
  20: 68,
  25: 126,
  40: 374,
  50: 680,
  75: 1836,
  100: 3638,
  150: 10098,
  200: 20060,
  250: 35428,
  300: 55590
};

export const TAIWAN_REBATE_RATE = 0.05;
export const TAIPEI_REBATE_PER_M3 = 0.5;
export const DEFAULT_SEWER_RATE_PER_M3 = 5;

export const TAIWAN_METER_OPTIONS = [13, 20, 25, 40, 50, 75, 100, 150, 200, 250, 300, 350, 400];
export const TAIPEI_METER_OPTIONS = [13, 20, 25, 40, 50, 75, 100, 150, 200, 250, 300];

const roundThousandth = (value: number): number => Math.round(value * 1000 + 1e-6) / 1000;
const roundTenth = (value: number): number => Math.round(value * 10 + 1e-6) / 10;
const roundYuan = (value: number): number => Math.round(value + 1e-9);

const getTiers = (supplier: WaterSupplier, cycle: BillingCycle): WaterRateTier[] => {
  const monthly = supplier === 'taipei' ? TAIPEI_WATER_RATES_MONTHLY : TAIWAN_WATER_RATES_MONTHLY;
  if (cycle === 'monthly') return monthly;
  // 隔月抄表：級距上限加倍（台水官方例：隔月 110 度＝20×7.35＋40×9.45＋40×11.55＋10×12.075）
  return monthly.map((tier) => ({
    limit: tier.limit === Infinity ? Infinity : tier.limit * 2,
    rate: tier.rate
  }));
};

export const getBasicFee = (supplier: WaterSupplier, meterMm: number, cycle: BillingCycle): number => {
  const table = supplier === 'taipei' ? TAIPEI_BASIC_FEE_MONTHLY : TAIWAN_BASIC_FEE_MONTHLY;
  const monthly = table[meterMm] ?? table[20];
  return cycle === 'bimonthly' ? monthly * 2 : monthly;
};

const sanitizeUsage = (value: number): number =>
  Number.isFinite(value) ? Math.min(1_000_000, Math.max(0, value)) : 0;

const sanitizeRate = (value: number): number =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;

export const calcWaterBill = (input: WaterBillInput): WaterBillSummary => {
  const supplier: WaterSupplier = input.supplier === 'taipei' ? 'taipei' : 'taiwan';
  const cycle: BillingCycle = input.cycle === 'monthly' ? 'monthly' : 'bimonthly';
  const usageM3 = sanitizeUsage(Number(input.usageM3) || 0);
  const sewerRate = sanitizeRate(Number(input.sewerRatePerM3) || 0);
  const cleaningRate = sanitizeRate(Number(input.cleaningRatePerM3) || 0);
  const sewerConnected = Boolean(input.sewerConnected);

  const tiers = getTiers(supplier, cycle);
  let remain = usageM3;
  let previousLimit = 0;
  const breakdown: WaterBreakdownTier[] = [];
  tiers.forEach((tier) => {
    if (remain <= 0) return;
    const use = Math.min(remain, tier.limit - previousLimit);
    if (use > 0) {
      breakdown.push({
        label:
          tier.limit === Infinity
            ? `${previousLimit + 1} 度以上`
            : `${previousLimit + 1}~${tier.limit} 度`,
        m3: use,
        rate: tier.rate,
        // 單價最多 3 位小數（12.075），度數為整數：先計至千分位再加總，
        // 避免浮點誤差讓 1107.75 變 1107.7499…（電費工具同款做法）
        cost: roundThousandth(use * tier.rate)
      });
    }
    remain -= use;
    previousLimit = tier.limit;
  });

  const rawUsageCharge = breakdown.reduce((sum, tier) => sum + tier.cost, 0);
  // 台水用水費保留至分（官方例 1107.75）；北水計至元、元以下四捨五入（官網明文）
  const usageCharge =
    supplier === 'taiwan' ? roundThousandth(rawUsageCharge) : roundYuan(rawUsageCharge);

  const basicFee = getBasicFee(supplier, Number(input.meterMm) || 20, cycle);

  // 水源保育與回饋費：台水＝用水費（未稅價）×5%，角以下四捨五入；
  // 北水＝0.5 元/度，計至元（自 105/3/1 起；舊制 10% 已失效）
  const rebateFee =
    supplier === 'taiwan'
      ? roundTenth((usageCharge / 1.05) * TAIWAN_REBATE_RATE)
      : roundYuan(usageM3 * TAIPEI_REBATE_PER_M3);

  // 代徵費：台水角以下四捨五入；北水計至元
  const roundLevy = supplier === 'taiwan' ? roundTenth : roundYuan;
  const sewerFee = sewerConnected ? roundLevy(sewerRate * usageM3) : 0;
  const cleaningFee = cleaningRate > 0 ? roundLevy(cleaningRate * usageM3) : 0;

  const total = roundYuan(usageCharge + basicFee + rebateFee + sewerFee + cleaningFee);

  // 落在哪一段、再多用幾度跳下一段：本段上限 − 已用度數 ＋ 1
  //（30 度落在第二段 11-30 度，再多 1 度＝31 度就進第三段）
  const tierIndex = tiers.findIndex((tier) => usageM3 <= tier.limit);
  const currentTier = tiers[tierIndex === -1 ? tiers.length - 1 : tierIndex];
  const currentIndex = tierIndex === -1 ? tiers.length - 1 : tierIndex;
  const nextTier = tiers[currentIndex + 1];
  const tierStatus: WaterTierStatus = {
    index: currentIndex + 1,
    label: `第${['一', '二', '三', '四', '五'][currentIndex]}段`,
    upperLimit: currentTier.limit === Infinity ? null : currentTier.limit,
    degreesToNext:
      currentTier.limit === Infinity ? null : currentTier.limit - usageM3 + 1,
    nextRate: nextTier ? nextTier.rate : null
  };

  // 邊際單價：下一度落在哪一段的單價＋回饋＋代徵（每多用 1 度的真實帳單增量）
  const marginalTier = tiers.find((tier) => usageM3 + 1 <= tier.limit) ?? tiers[tiers.length - 1];
  const marginalRate = marginalTier.rate;
  const marginalRebate =
    supplier === 'taiwan' ? marginalRate / 1.05 * TAIWAN_REBATE_RATE : TAIPEI_REBATE_PER_M3;
  const marginalPerM3 = roundThousandth(
    marginalRate + marginalRebate + (sewerConnected ? sewerRate : 0) + cleaningRate
  );

  return {
    supplier,
    cycle,
    usageM3,
    tiers: breakdown,
    usageCharge,
    basicFee,
    rebateFee,
    sewerFee,
    cleaningFee,
    total,
    monthlyAverage: cycle === 'bimonthly' ? roundYuan(total / 2) : total,
    tierStatus,
    marginalPerM3
  };
};
