// 租金負擔試算邏輯（2026-12-07 自 RentCostCalculator.vue 抽出，公式逐字保留；
// 租金解析頁已合併進租金扣除額頁「租金負擔」模式）。

export interface RentCostInputs {
  monthlyRent: number;
  depositMonths: number;
  leaseMonths: number;
  managementFee: number;
  electricityFee: number;
}

export interface RentCostResult {
  actualMonthly: number;
  depositTotal: number;
  depositCostAnnual: number; // 押金少賺的利息（年化 1.7%）
  totalCost: number;
  firstMonthTotal: number;
}

export function calculateRentCost(input: RentCostInputs): RentCostResult {
  const monthly = (input.monthlyRent || 0) + (input.managementFee || 0) + (input.electricityFee || 0);
  const deposit = (input.monthlyRent || 0) * (input.depositMonths || 0);
  return {
    actualMonthly: monthly,
    depositTotal: deposit,
    depositCostAnnual: Math.round(deposit * 0.017),
    totalCost: monthly * (input.leaseMonths || 0),
    firstMonthTotal: monthly + deposit,
  };
}

// 租金補貼估算（300 億專案第 3 級上限 × 身分加碼倍數；核實補貼原則：不超過實際租金）
export const RENT_SUBSIDY_BASE: Record<string, number> = {
  Taipei: 3000,
  NewTaipei: 2400,
  Taoyuan: 2400,
  Taichung: 2400,
  Tainan: 2200,
  Kaohsiung: 2200,
  Hsinchu: 2400,
  Other: 2000,
};

export const RENT_SUBSIDY_MULTIPLIER: Record<string, number> = {
  SingleL40: 1.2,
  Single: 1,
  Newlywed: 1.3,
  Newlywed2026: 1.5,
  Child1: 1.4,
  Child2: 1.6,
  Child3: 1.8,
  Baby2026_1: 2,
  Baby2026_2: 2.5,
  Baby2026_3: 3,
  LowIncome: 1.4,
};

export function estimateRentSubsidy(location: string, status: string, monthlyRent: number): number {
  const base = RENT_SUBSIDY_BASE[location] || 2000;
  const multi = RENT_SUBSIDY_MULTIPLIER[status] || 1;
  const raw = Math.round(base * multi);
  const rent = Number(monthlyRent);
  return Number.isFinite(rent) && rent > 0 ? Math.min(raw, rent) : raw;
}

// 月租未填／0／非數字時，補貼分頁不顯示幽靈投影
export function hasValidRent(monthlyRent: number): boolean {
  const rent = Number(monthlyRent);
  return Number.isFinite(rent) && rent > 0;
}
