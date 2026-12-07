import { fin, money } from './decisionTools';
import {
  APPLIANCE_TRADE_IN_SUBSIDY,
  calcElectricityCostSummary,
  NON_SUMMER_ELECTRICITY_RATES,
  SUMMER_ELECTRICITY_RATES,
} from './electricity';

// 冷氣選購試算：坪數→建議冷氣能力區間、1 級機型年耗電與年電費、補助後淨價。
//
// 數字來源（2026-12-07 查證）：
// - 每坪冷房能力 0.5–0.6 kW：台灣選購彙整的常見經驗值（非官方標準），
//   臥室取下緣、客廳與開放空間再乘房間係數；西曬、頂樓各加 20%
//   （選購指南彙整的 10–20% 加成區間取上緣，兩者可疊加）。
// - 1 冷凍噸（RT）＝12,000 BTU/h ÷ 3,412.14 ≈ 3.517 kW；台灣通路口語噸數
//   未必嚴格換算，選購以額定冷氣能力 kW 為準。
// - CSPF 分級基準（經濟部 2022-07-22 修正公告、2025-01-01 生效，
//   分離式氣冷）：1 級門檻與 3 級下限依額定冷氣能力分帶，見 CSPF_BANDS。
// - 年耗電量＝額定冷氣能力 ÷ CSPF × 年運轉時數；能源效率標示的標準
//   年運轉時數為 1,200 小時，本工具以使用者填的每日時數×使用月數×30 估計。
// - 貨物稅退稅（財政部「電冰箱冷（暖）氣機除濕機減徵貨物稅稅額表」）：
//   冷（暖）氣機額定冷氣能力未達 3.6 kW 退 1,600 元、3.6 kW 以上退 2,000 元；
//   1/2 級適用，購買後 6 個月內申請，至 2029/12/31。
// - 住宅家電汰舊換新節能補助（能源署）：1 級冷氣每台 3,000 元，須回收同品項
//   舊機，2026/12/31 前購買並回收、2027/1/31 前申請，經費用罄提前截止。
//   金額與電費頁 ApplianceReplacementSavings 共用同一常數，兩頁不各寫一份。

export const KW_PER_PING_MIN = 0.5;
export const KW_PER_PING_MAX = 0.6;
export const KW_PER_RT = 3.517;
export const WEST_SUN_FACTOR = 1.2;
export const TOP_FLOOR_FACTOR = 1.2;
export const LABEL_ANNUAL_HOURS = 1200;

// 市場常見額定冷氣能力級距（kW）
export const STANDARD_SIZES_KW = [2.2, 2.8, 3.6, 4.1, 5.0, 6.3, 7.2, 9.0, 10.0];

// CSPF 分級基準（分離式氣冷，2025 新基準）：[能力上限 kW, 1 級門檻, 3 級下限]
const CSPF_BANDS: Array<[number, number, number]> = [
  [4.0, 6.23, 5.16],
  [7.1, 5.60, 4.68],
  [10.0, 5.37, 4.49],
  [14.0, 5.18, 4.35],
  [Infinity, 5.18, 4.35],
];

export type AirconRoomType = 'bedroom' | 'living' | 'open';

export const ROOM_TYPE_FACTORS: Record<AirconRoomType, number> = {
  bedroom: 1.0,
  living: 1.1,
  open: 1.2,
};

export const ROOM_TYPE_LABELS: Record<AirconRoomType, string> = {
  bedroom: '臥室',
  living: '客廳',
  open: '開放式空間',
};

// 貨物稅退稅（冷暖氣機）：額定冷氣能力未達 3.6 kW → 1,600 元；3.6 kW 以上 → 2,000 元
export const AC_TAX_REFUND_THRESHOLD_KW = 3.6;
export const AC_TAX_REFUND_BELOW = 1600;
export const AC_TAX_REFUND_ABOVE = 2000;

export function acTaxRefund(capacityKw: number): number {
  const kw = fin(capacityKw);
  if (kw <= 0) return 0;
  return kw < AC_TAX_REFUND_THRESHOLD_KW ? AC_TAX_REFUND_BELOW : AC_TAX_REFUND_ABOVE;
}

export function cspfThresholds(capacityKw: number): { grade1: number; grade3: number } {
  const kw = fin(capacityKw);
  const band = CSPF_BANDS.find(([limit]) => kw <= limit) ?? CSPF_BANDS[CSPF_BANDS.length - 1];
  return { grade1: band[1], grade3: band[2] };
}

// 年電費：年耗電集中在使用月份計價（夏月 6～9 月最多 4 個月用夏月費率，
// 其餘使用月用非夏月費率），以單台月均度數單獨計價（energyCharge，
// 不含每月最低收費——最低收費以電表計、非單台家電），比照電費頁換機試算口徑。
// 與電費頁差異：換機試算把年耗電平均攤到 12 個月，本工具集中在使用月份，
// 兩者假設不同、數字不會完全相同。
function annualAcCost(yearKwh: number, monthsPerYear: number): number {
  const months = Math.min(12, Math.max(0, Math.round(monthsPerYear)));
  if (months <= 0 || yearKwh <= 0) return 0;
  const monthlyKwh = yearKwh / months;
  const summerMonths = Math.min(months, 4);
  const nonSummerMonths = months - summerMonths;
  return (
    calcElectricityCostSummary(monthlyKwh, SUMMER_ELECTRICITY_RATES).energyCharge * summerMonths +
    calcElectricityCostSummary(monthlyKwh, NON_SUMMER_ELECTRICITY_RATES).energyCharge * nonSummerMonths
  );
}

export interface AirconSizingInput {
  ping: number;
  roomType?: AirconRoomType;
  westSun?: boolean;
  topFloor?: boolean;
  hoursPerDay?: number;
  monthsPerYear?: number;
  modelPrice?: number;
  tradeIn?: boolean;
}

const round1 = (value: number) => Math.round(value * 10) / 10;
const round2 = (value: number) => Math.round(value * 100) / 100;

export function calculateAirconSizing(input: AirconSizingInput) {
  const ping = Math.min(100, fin(input.ping));
  const roomType: AirconRoomType = input.roomType && input.roomType in ROOM_TYPE_FACTORS
    ? input.roomType
    : 'bedroom';
  const hoursPerDay = Math.min(24, fin(input.hoursPerDay ?? 8));
  const monthsPerYear = Math.min(12, Math.max(0, Math.round(fin(input.monthsPerYear ?? 5))));
  const modelPrice = fin(input.modelPrice ?? 0);
  const tradeIn = input.tradeIn ?? true;

  const factor =
    ROOM_TYPE_FACTORS[roomType] *
    (input.westSun ? WEST_SUN_FACTOR : 1) *
    (input.topFloor ? TOP_FLOOR_FACTOR : 1);

  const rangeLowKw = ping * KW_PER_PING_MIN * factor;
  const rangeHighKw = ping * KW_PER_PING_MAX * factor;
  const rangeMidKw = (rangeLowKw + rangeHighKw) / 2;

  // 建議級距：市場常見級距中，第一個不小於區間中點者；超過最大級距時
  // 不硬湊單台，標記 oversize（建議兩台或多聯式、請技師現勘）。
  // 坪數 0 時不給建議級距（中點 0 會誤抓最小級距、耗電跟著算出假數字）。
  const suggestedSizeKw = ping > 0
    ? STANDARD_SIZES_KW.find((size) => size >= rangeMidKw) ?? null
    : null;
  const oversize = ping > 0 && suggestedSizeKw === null;
  const energyCapacityKw = suggestedSizeKw ?? round1(rangeMidKw);

  const annualHours = hoursPerDay * monthsPerYear * 30;
  const { grade1: cspfGrade1, grade3: cspfGrade3 } = cspfThresholds(energyCapacityKw);
  const grade1YearKwh = energyCapacityKw > 0 && cspfGrade1 > 0
    ? (energyCapacityKw / cspfGrade1) * annualHours
    : 0;
  const grade3YearKwh = energyCapacityKw > 0 && cspfGrade3 > 0
    ? (energyCapacityKw / cspfGrade3) * annualHours
    : 0;

  const grade1YearCost = annualAcCost(grade1YearKwh, monthsPerYear);
  const grade3YearCost = annualAcCost(grade3YearKwh, monthsPerYear);

  const taxRefund = acTaxRefund(energyCapacityKw);
  const subsidy = tradeIn && ping > 0 ? APPLIANCE_TRADE_IN_SUBSIDY : 0;
  const totalSavings = subsidy + taxRefund;
  const netPrice = modelPrice > 0 ? Math.max(0, modelPrice - totalSavings) : null;

  return {
    hasInput: ping > 0,
    ping: round1(ping),
    roomType,
    factor: round2(factor),
    rangeLowKw: round1(rangeLowKw),
    rangeHighKw: round1(rangeHighKw),
    rangeLowRt: round2(rangeLowKw / KW_PER_RT),
    rangeHighRt: round2(rangeHighKw / KW_PER_RT),
    suggestedSizeKw,
    suggestedSizeRt: suggestedSizeKw ? round2(suggestedSizeKw / KW_PER_RT) : null,
    oversize,
    energyCapacityKw,
    annualHours,
    cspfGrade1,
    cspfGrade3,
    grade1YearKwh: money(grade1YearKwh),
    grade3YearKwh: money(grade3YearKwh),
    grade1YearCost: money(grade1YearCost),
    grade3YearCost: money(grade3YearCost),
    savedKwhPerYear: money(Math.max(0, grade3YearKwh - grade1YearKwh)),
    savedCostPerYear: money(Math.max(0, grade3YearCost - grade1YearCost)),
    savedCost10Years: money(Math.max(0, grade3YearCost - grade1YearCost) * 10),
    taxRefund,
    subsidy,
    totalSavings,
    modelPrice: money(modelPrice),
    netPrice: netPrice === null ? null : money(netPrice),
    tradeIn,
    hoursPerDay,
    monthsPerYear,
  };
}
