export interface ElectricityRateTier {
  limit: number;
  rate: number;
}

export interface ElectricityBreakdownTier {
  label: string;
  kwh: number;
  rate: number;
  cost: number;
}

export interface ElectricityCostSummary {
  tiers: ElectricityBreakdownTier[];
  energyCharge: number;
  minimumChargeApplied: number;
  totalCost: number;
}

export type AcInputMode = 'kw' | 'btu' | 'capacity';
export type AcEfficiencyType = 'cop' | 'cspf';

export const MINIMUM_MONTHLY_CHARGE = 100;
export const BTU_PER_KW = 3412.142;

export const SUMMER_ELECTRICITY_RATES: ElectricityRateTier[] = [
  { limit: 120, rate: 1.78 },
  { limit: 330, rate: 2.55 },
  { limit: 500, rate: 3.8 },
  { limit: 700, rate: 5.14 },
  { limit: 1000, rate: 6.44 },
  { limit: Infinity, rate: 8.86 }
];

export const NON_SUMMER_ELECTRICITY_RATES: ElectricityRateTier[] = [
  { limit: 120, rate: 1.78 },
  { limit: 330, rate: 2.26 },
  { limit: 500, rate: 3.13 },
  { limit: 700, rate: 4.24 },
  { limit: 1000, rate: 5.27 },
  { limit: Infinity, rate: 7.03 }
];

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const calcElectricityBreakdown = (
  rawKwh: number,
  rates: ElectricityRateTier[]
): ElectricityBreakdownTier[] => {
  // 度數守衛：Infinity（1e999）會讓總電費變 ∞、平均電價 NaN；上限 100 萬度
  let remain = Number.isFinite(rawKwh) ? Math.min(1_000_000, Math.max(0, rawKwh)) : 0;
  let previousLimit = 0;
  const result: ElectricityBreakdownTier[] = [];

  rates.forEach((tier) => {
    if (remain <= 0) return;
    const use = Math.min(remain, tier.limit - previousLimit);
    if (use > 0) {
      result.push({
        label: `${previousLimit + 1}~${tier.limit === Infinity ? '以上' : tier.limit}度`,
        kwh: use,
        rate: tier.rate,
        // 台電計費（營業規章施行細則）：各級距金額計至角位、分位以下捨棄，
        // 總金額才四捨五入至元。不可四捨五入至角：夏月 127 度第二級 17.85
        // 捨去為 17.8（總額 231），四捨五入會變 17.9（總額 232）。
        // +1e-6 抵銷浮點誤差（如 210×2.26=474.5999… 應為 474.6）。
        cost: Math.floor(use * tier.rate * 10 + 1e-6) / 10
      });
    }
    remain -= use;
    previousLimit = tier.limit;
  });

  return result;
};

export const calcElectricityCostSummary = (
  rawKwh: number,
  rates: ElectricityRateTier[]
): ElectricityCostSummary => {
  const tiers = calcElectricityBreakdown(rawKwh, rates);
  const energyCharge = Math.round(tiers.reduce((sum, tier) => sum + tier.cost, 0));
  // 台電表燈非時間電價有每月最低用電量（單相每電表 20 度）與每月最低收費 100 元：
  // 用電 0 度仍以最低收費計收，不能顯示 0 元（2026-12-03 每日優化實測發現）。
  const minimumChargeApplied = energyCharge < MINIMUM_MONTHLY_CHARGE
    ? MINIMUM_MONTHLY_CHARGE - energyCharge
    : 0;

  return {
    tiers,
    energyCharge,
    minimumChargeApplied,
    totalCost: energyCharge + minimumChargeApplied
  };
};

export const convertBtuToKw = (btuPerHour: number): number => Math.max(0, btuPerHour) / BTU_PER_KW;

export const convertKwToBtu = (coolingCapacityKw: number): number => Math.round(Math.max(0, coolingCapacityKw) * BTU_PER_KW);

export const estimateAcInputKw = (options: {
  mode: AcInputMode;
  powerKw?: number;
  btuPerHour?: number;
  coolingCapacityKw?: number;
  efficiencyValue?: number;
}): number => {
  if (options.mode === 'kw') {
    return clamp(Number(options.powerKw) || 0, 0.1, 20);
  }

  const efficiencyValue = clamp(Number(options.efficiencyValue) || 0, 1, 8);
  const coolingCapacityKw = options.mode === 'btu'
    ? convertBtuToKw(Number(options.btuPerHour) || 0)
    : clamp(Number(options.coolingCapacityKw) || 0, 0.8, 35);

  return clamp(coolingCapacityKw / efficiencyValue, 0.1, 20);
};

export const estimateAcMonthlyKwh = (inputKw: number, hoursPerDay: number): number => {
  const normalizedHours = clamp(Number(hoursPerDay) || 0, 0, 24);
  return Math.round(Math.max(0, inputKw) * normalizedHours * 30);
};

// ── 換機省多少（2026-12-07 新增） ──
// 住宅家電汰舊換新節能補助（經濟部能源署）：1 級能效冷氣/冰箱每台 3,000 元，
// 購買與舊機回收須在 2026/12/31 前、2027/1/31 前申請，經費用罄提前截止。
export const APPLIANCE_TRADE_IN_SUBSIDY = 3000;
// 節能電器貨物稅退稅（財政部）：1/2 級冷氣、冰箱、除濕機每台 500–2,000 元（依規格），至 2029/12/31。
export const APPLIANCE_TAX_REFUND_MAX = 2000;

export interface ApplianceReplacementSavings {
  oldMonthlyKwh: number;
  newMonthlyKwh: number;
  savedKwhPerYear: number;
  savedCostPerYear: number;
  savedCost10Years: number;
  isSaving: boolean;
}

const sanitizeYearKwh = (value: number): number =>
  Number.isFinite(value) ? Math.min(100_000, Math.max(0, value)) : 0;

/**
 * 換機省電試算：年耗電平均分攤到 12 個月，舊/新機月電費分別以站上費率函式實算後相減，
 * 年省電費 = 非夏月月省 × 8 + 夏月（6～9 月）月省 × 4。
 * 以單台月均度數單獨計價（energyCharge，不含每月最低收費——最低收費以電表計、非單台家電）；
 * 家中總用電級距越高，實際省下的金額會比試算更高。
 */
export const calcApplianceReplacementSavings = (
  oldYearKwh: number,
  newYearKwh: number
): ApplianceReplacementSavings => {
  const oldYear = sanitizeYearKwh(oldYearKwh);
  const newYear = sanitizeYearKwh(newYearKwh);
  const oldMonthlyKwh = oldYear / 12;
  const newMonthlyKwh = newYear / 12;

  const monthlySaving = (rates: ElectricityRateTier[]): number =>
    calcElectricityCostSummary(oldMonthlyKwh, rates).energyCharge -
    calcElectricityCostSummary(newMonthlyKwh, rates).energyCharge;

  const savedKwhPerYear = oldYear - newYear;
  const savedCostPerYear = Math.max(
    0,
    monthlySaving(NON_SUMMER_ELECTRICITY_RATES) * 8 +
      monthlySaving(SUMMER_ELECTRICITY_RATES) * 4
  );

  return {
    oldMonthlyKwh,
    newMonthlyKwh,
    savedKwhPerYear,
    savedCostPerYear,
    savedCost10Years: savedCostPerYear * 10,
    isSaving: savedKwhPerYear > 0
  };
};
