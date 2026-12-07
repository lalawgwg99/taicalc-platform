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
        // 台電計費：各級距金額計至角（小數 1 位），總金額才四捨五入至元
        cost: Math.round(use * tier.rate * 10) / 10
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
