// FIRE 目標試算邏輯（2026-12-07 自 FIRECalculator.vue 抽出，公式逐字保留；
// FIRE 頁已合併進長期投資頁「FIRE 目標」模式）。

export interface FireInputs {
  currentNetWorth: number;
  monthlyExpense: number;
  monthlySavings: number;
  annualReturn: number; // 名目年化報酬 %
  inflationRate: number; // 通膨 %
  withdrawalRate: number; // 提領率 %
  coffeeMode: boolean; // 拿鐵因子：每月多存 4,500
}

export const COFFEE_MONTHLY_EXTRA = 4500;

// 實質報酬率（扣通膨）
export function fireRealReturnRate(annualReturn: number, inflationRate: number): number {
  return (1 + annualReturn / 100) / (1 + inflationRate / 100) - 1;
}

export function fireNumber(monthlyExpense: number, withdrawalRate: number): number {
  if (withdrawalRate <= 0) return 0;
  return Math.round((monthlyExpense * 12) / (withdrawalRate / 100));
}

export function fireProgressPercent(currentNetWorth: number, target: number): number {
  if (target <= 0) return 100;
  return Math.min(100, Math.round((currentNetWorth / target) * 100));
}

// 核心計算：距離目標的年數（實質報酬率月複利）
export function yearsToFireTarget(
  start: number,
  target: number,
  monthlySave: number,
  realReturnRate: number,
): number {
  if (start >= target) return 0;
  if (monthlySave <= 0 && start <= 0) return 999;
  const r = realReturnRate / 12;
  if (Math.abs(r) < 1e-9) {
    if (monthlySave <= 0) return 999;
    return (target - start) / (monthlySave * 12);
  }
  const num = target * r + monthlySave;
  const den = start * r + monthlySave;
  if (den <= 0) return 999;
  const nMonths = Math.log(num / den) / Math.log(1 + r);
  const years = nMonths / 12;
  return years > 100 ? 100 : Math.ceil(years * 10) / 10;
}

export interface FireResult {
  fireNumber: number;
  progressPercent: number;
  realReturnRate: number;
  realSavings: number;
  yearsToFreedom: number;
  coffeeSavedYears: string;
  saveMoreImpact: string;
  monthlyPassiveIncome: number;
}

export function calculateFire(input: FireInputs): FireResult {
  const target = fireNumber(input.monthlyExpense, input.withdrawalRate);
  const realRate = fireRealReturnRate(input.annualReturn, input.inflationRate);
  const realSavings = input.monthlySavings + (input.coffeeMode ? COFFEE_MONTHLY_EXTRA : 0);
  const years = yearsToFireTarget(input.currentNetWorth, target, realSavings, realRate);

  const coffeeBase = yearsToFireTarget(input.currentNetWorth, target, input.monthlySavings, realRate);
  const coffeeBoosted = yearsToFireTarget(
    input.currentNetWorth,
    target,
    input.monthlySavings + COFFEE_MONTHLY_EXTRA,
    realRate,
  );
  const coffeeSavedYears =
    coffeeBase >= 999 || coffeeBoosted >= 999
      ? '—'
      : String(Math.max(0, Number((coffeeBase - coffeeBoosted).toFixed(1))));

  const boosted = yearsToFireTarget(input.currentNetWorth, target, realSavings + 10000, realRate);
  const saveMoreImpact =
    years >= 999 || boosted >= 999
      ? '—'
      : String(Math.max(0, Number((years - boosted).toFixed(1))));

  return {
    fireNumber: target,
    progressPercent: fireProgressPercent(input.currentNetWorth, target),
    realReturnRate: realRate,
    realSavings,
    yearsToFreedom: years,
    coffeeSavedYears,
    saveMoreImpact,
    monthlyPassiveIncome: Math.floor((input.currentNetWorth * 0.04) / 12),
  };
}

// 資產成長圖資料（逐月複利、逐年取樣；與舊圖表迴圈一致）
export function fireProjection(
  input: FireInputs & { currentAge: number },
): { labels: number[]; balances: number[]; targets: number[] } {
  const result = calculateFire(input);
  const labels: number[] = [];
  const balances: number[] = [];
  const targets: number[] = [];
  const totalYears = Math.min(60, Math.ceil(result.yearsToFreedom) + 5);
  let balance = input.currentNetWorth;
  const r = result.realReturnRate / 12;
  const save = result.realSavings;

  for (let y = 0; y <= totalYears; y++) {
    labels.push(input.currentAge + y);
    targets.push(result.fireNumber);
    if (y === 0) {
      balances.push(balance);
      continue;
    }
    for (let m = 0; m < 12; m++) balance = balance * (1 + r) + save;
    balances.push(Math.round(balance));
  }
  return { labels, balances, targets };
}
