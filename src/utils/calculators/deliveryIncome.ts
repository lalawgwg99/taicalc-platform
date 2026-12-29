// 外送收入試算邏輯（自 DeliveryIncomeCalculator.vue 抽出，公式、箝制與顯示字串逐字保留，行為零改變）。

export interface DeliveryIncomeInputs {
  baseIncome: number;
  incentive: number;
  kilometers: number;
  workHours: number;
  gasPrice: number;
  kmPerLiter: number;
  maintenancePerKm: number;
  insuranceMonthly: number;
}

export interface DeliveryIncomeResult {
  cBaseIncome: number;
  cIncentive: number;
  cKilometers: number;
  cWorkHours: number;
  cGasPrice: number;
  cKmPerLiter: number;
  cMaintenancePerKm: number;
  cInsuranceMonthly: number;
  grossIncome: number;
  gasCostRaw: number;
  maintenanceTotalRaw: number;
  grossIncomeDisplay: string;
  gasCost: string;
  maintenanceTotal: string;
  insuranceMonthlyDisplay: string;
  totalCostRaw: number;
  totalCost: string;
  netIncomeRaw: number;
  netIncome: string;
  netIncomeDisplay: string;
  annualNetDisplay: string;
  hourlyRate: number;
  perKm: number;
  fuelCostRatio: number;
  profitMargin: number;
  hourlyDisplay: string;
  perKmDisplay: string;
  fuelCostRatioDisplay: string;
  profitMarginDisplay: string;
}

export function calculateDeliveryIncome(input: DeliveryIncomeInputs): DeliveryIncomeResult {
  // 所有輸入箝制為非負有限值：負里程會讓油錢變負成本、淨收入反而墊高（2026-12-07 稽核）
  const nn = (v: number) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
  const cBaseIncome = nn(input.baseIncome);
  const cIncentive = nn(input.incentive);
  const cKilometers = nn(input.kilometers);
  const cWorkHours = nn(input.workHours);
  const cGasPrice = nn(input.gasPrice);
  const cKmPerLiter = nn(input.kmPerLiter);
  const cMaintenancePerKm = nn(input.maintenancePerKm);
  const cInsuranceMonthly = nn(input.insuranceMonthly);
  const grossIncome = cBaseIncome + cIncentive;

  const gasCostRaw = !cKmPerLiter ? 0 : (cKilometers / cKmPerLiter) * cGasPrice;
  const maintenanceTotalRaw = cKilometers * cMaintenancePerKm;

  const grossIncomeDisplay = Math.round(grossIncome).toLocaleString();
  const gasCost = Math.round(gasCostRaw).toLocaleString();
  const maintenanceTotal = Math.round(maintenanceTotalRaw).toLocaleString();
  const insuranceMonthlyDisplay = Math.round(cInsuranceMonthly).toLocaleString();

  // 總成本以「各項先四捨五入再加總」計算，確保支出明細逐項加總與總成本、入袋金額完全一致
  // （舊算法先加總未四捨五入值再四捨五入，明細加總會與總成本差 1 元，2026-12-03 實測發現）
  const totalCostRaw =
    Math.round(gasCostRaw) + Math.round(maintenanceTotalRaw) + Math.round(cInsuranceMonthly);
  const totalCost = Math.round(totalCostRaw).toLocaleString();

  const netIncomeRaw = Math.round(grossIncome) - totalCostRaw;
  const netIncome = Math.round(netIncomeRaw).toLocaleString();
  // 大字顯示用：負數時「−$」前綴，避免出現「$-3,314」這種 $ 在負號前的寫法
  const netIncomeDisplay = Math.round(Math.abs(netIncomeRaw)).toLocaleString();
  // 年入袋估算：月入袋 × 12（未計淡旺季與獎勵波動）
  const annualNetDisplay = Math.round(Math.abs(netIncomeRaw * 12)).toLocaleString();

  const hourlyRate = cWorkHours > 0 ? Math.round(netIncomeRaw / cWorkHours) + 0 : 0; // +0 把 -0 歸 0，避免顯示 $-0
  const perKm = cKilometers > 0 ? Math.round((netIncomeRaw / cKilometers) * 10) / 10 + 0 : 0;

  const fuelCostRatio = grossIncome > 0 ? Math.round((gasCostRaw / grossIncome) * 100) : 0;
  const profitMargin = grossIncome > 0 ? Math.round((netIncomeRaw / grossIncome) * 100) : 0;

  // 負數顯示統一「−$」前綴與「−」負號，與月入袋/年入袋一致（2026-12-07 實測發現 $-15、-29% 混用）
  const hourlyDisplay =
    // 工時 0 時時薪未定義，顯示「—」而非 $0（與每公里賺一致，2026-12-17 巡檢第7組實測）
    cWorkHours <= 0 ? '—' : hourlyRate < 0 ? `−$${Math.abs(hourlyRate).toLocaleString()}` : `$${hourlyRate.toLocaleString()}`;
  const perKmDisplay =
    cKilometers <= 0 ? '—' : perKm < 0 ? `−$${Math.abs(perKm).toLocaleString()}` : `$${perKm.toLocaleString()}`;
  // 收入為 0 時百分比未定義，顯示「—」而非 0%（2026-12-09 實測修正）
  const fuelCostRatioDisplay = grossIncome > 0 ? `${fuelCostRatio}%` : '—';
  const profitMarginDisplay =
    grossIncome <= 0 ? '—' : profitMargin < 0 ? `−${Math.abs(profitMargin)}%` : `${profitMargin}%`;

  return {
    cBaseIncome, cIncentive, cKilometers, cWorkHours, cGasPrice, cKmPerLiter,
    cMaintenancePerKm, cInsuranceMonthly, grossIncome, gasCostRaw, maintenanceTotalRaw,
    grossIncomeDisplay, gasCost, maintenanceTotal, insuranceMonthlyDisplay,
    totalCostRaw, totalCost, netIncomeRaw, netIncome, netIncomeDisplay, annualNetDisplay,
    hourlyRate, perKm, fuelCostRatio, profitMargin,
    hourlyDisplay, perKmDisplay, fuelCostRatioDisplay, profitMarginDisplay,
  };
}
