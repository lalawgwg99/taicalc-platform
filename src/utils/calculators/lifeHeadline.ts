// 人生模擬器首屏試算（實質購買力口徑）——Astro 靜態段落與 Vue 試算器共用。
// 公式沿用舊版 LifeSimulator.vue（已驗證：35 歲月存 1.5 萬、報酬 5%、通膨 2%
// → 65 歲實質資產 8,482,434、每月可花 28,275；見 REVIEW.md 第 1 節）。
// 實質報酬率 = (1+報酬)/(1+通膨)-1；存入的錢跟著薪資成長（實質）；
// 目標 = 退休月花 × 12 × 25（4% 法則）；每月可花 = 資產 × 4% ÷ 12。
// 逐年引擎 lifeSimulator.ts 是全名目模型，呈現時須換算成實質值或標明口徑（REVIEW F1/P5）。

export interface HeadlineInput {
  age: number;
  retireAge: number;
  monthlyIncome: number;
  monthlySave: number;
  currentAssets?: number;
  targetSpend?: number;
  annualReturn?: number;
  incomeGrowth?: number;
  inflation?: number;
  /** 預估每月法定退休金（勞保＋勞退，選填）：從目標自存月花扣除（P4）。 */
  pensionMonthly?: number;
}

export interface HeadlinePoint {
  age: number;
  /** 實質資產（今天的物價）。 */
  assets: number;
}

export interface HeadlineResult {
  assetsReal: number;
  assetsNominal: number;
  monthlySpendable: number;
  /** 目標資產（以有效目標月花計）。 */
  target: number;
  /** 扣除法定退休金後的每月自存目標。 */
  effectiveTargetSpend: number;
  /** 每月可花 − 有效目標月花（正數為多、負數為少）。 */
  gap: number;
  enoughAge: number | null;
  path: HeadlinePoint[];
}

const finite = (value: number, fallback = 0): number =>
  Number.isFinite(value) ? value : fallback;
const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, finite(value)));

export function computeHeadline(input: HeadlineInput): HeadlineResult {
  const startAge = clamp(Math.round(input.age || 35), 18, 80);
  const endAge = clamp(
    Math.round(input.retireAge || 65),
    startAge + 1,
    90,
  );
  const years = endAge - startAge;
  const r = (input.annualReturn ?? 5) / 100;
  const g = (input.incomeGrowth ?? 2) / 100;
  const i = (input.inflation ?? 2) / 100;
  const realReturn = (1 + r) / (1 + i) - 1;
  const realSaveGrowth = (1 + g) / (1 + i) - 1;
  const targetSpend = Math.max(0, input.targetSpend ?? 40000);
  const pensionMonthly = Math.max(0, input.pensionMonthly ?? 0);
  const effectiveTargetSpend = Math.max(0, targetSpend - pensionMonthly);
  const target = Math.round(effectiveTargetSpend * 12 * 25);

  let assets = Math.max(0, input.currentAssets ?? 0);
  let yearlySave = Math.max(0, (input.monthlySave || 0) * 12);
  const path: HeadlinePoint[] = [{ age: startAge, assets: Math.round(assets) }];
  let enoughAge: number | null =
    assets >= target && target > 0 ? startAge : null;
  for (let y = 1; y <= years; y += 1) {
    assets = assets * (1 + realReturn) + yearlySave;
    yearlySave *= 1 + realSaveGrowth;
    path.push({ age: startAge + y, assets: Math.round(assets) });
    if (enoughAge === null && target > 0 && assets >= target) {
      enoughAge = startAge + y;
    }
  }
  const assetsReal = Math.round(assets);
  const assetsNominal = Math.round(assets * Math.pow(1 + i, years));
  const monthlySpendable = Math.round((assetsReal * 0.04) / 12);
  return {
    assetsReal,
    assetsNominal,
    monthlySpendable,
    target,
    effectiveTargetSpend,
    gap: monthlySpendable - effectiveTargetSpend,
    enoughAge,
    path,
  };
}

export interface DepletionInput {
  /** 退休時實質資產（今天的物價）。 */
  assetsReal: number;
  retireAge: number;
  /** 每月自付想花（已扣法定退休金，即 effectiveTargetSpend）。 */
  monthlySpend: number;
  annualReturn?: number;
  inflation?: number;
}

/**
 * 退休資產撐到幾歲（實質口徑）：退休後每年提領 monthlySpend×12，
 * 資產以實質報酬成長。回傳資產能完整付滿的最後年齡；
 * 不耗盡（想花為 0，或年提領 ≤ 資產×實質報酬）回 null，迭代上限 120 歲。
 */
export function depletionAge(input: DepletionInput): number | null {
  const spend = Math.max(0, finite(input.monthlySpend));
  if (spend <= 0) return null;
  const r = (input.annualReturn ?? 5) / 100;
  const i = (input.inflation ?? 2) / 100;
  const realReturn = (1 + r) / (1 + i) - 1;
  let assets = Math.max(0, finite(input.assetsReal));
  const yearlySpend = spend * 12;
  if (realReturn > 0 && yearlySpend <= assets * realReturn) return null;
  let age = Math.round(input.retireAge || 65);
  while (age < 120) {
    assets = assets * (1 + realReturn) - yearlySpend;
    if (assets < 0) return age;
    age += 1;
  }
  return null;
}

/** 名目金額換算成實質金額（今天的物價）。years 為經過年數。 */
export function toRealValue(
  nominal: number,
  years: number,
  inflationPercent: number,
): number {
  const i = (inflationPercent ?? 2) / 100;
  return Math.round(finite(nominal) / Math.pow(1 + i, Math.max(0, years)));
}

export type ScenarioVariant = 'none' | 'save3000' | 'retire3';

/** URL 參數解析（P1）：主試算器與逐年模組共用，全部經 clamp 驗證。 */
export interface LifeUrlParams {
  role?: string;
  age: number;
  retireAge: number;
  monthlyIncome: number;
  monthlySave: number;
  currentAssets: number;
  targetSpend: number;
  annualReturn: number;
  incomeGrowth: number;
  inflation: number;
  pensionMonthly: number;
}

const numParam = (
  params: URLSearchParams,
  key: string,
  fallback: number,
): number => {
  const raw = params.get(key);
  if (raw === null || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
};

export function parseLifeParams(search: string): LifeUrlParams {
  const params = new URLSearchParams(search);
  return {
    role: params.get('role') ?? undefined,
    age: clamp(numParam(params, 'age', 35), 18, 80),
    retireAge: clamp(numParam(params, 'retire', 65), 19, 90),
    monthlyIncome: Math.max(0, numParam(params, 'income', 50000)),
    monthlySave: Math.max(0, numParam(params, 'save', 15000)),
    currentAssets: Math.max(0, numParam(params, 'assets', 0)),
    targetSpend: Math.max(0, numParam(params, 'spend', 40000)),
    annualReturn: clamp(numParam(params, 'ret', 5), 0, 12),
    incomeGrowth: clamp(numParam(params, 'growth', 2), 0, 8),
    inflation: clamp(numParam(params, 'infl', 2), 0, 6),
    pensionMonthly: Math.max(0, numParam(params, 'pension', 0)),
  };
}

const DEFAULTS: LifeUrlParams = {
  age: 35,
  retireAge: 65,
  monthlyIncome: 50000,
  monthlySave: 15000,
  currentAssets: 0,
  targetSpend: 40000,
  annualReturn: 5,
  incomeGrowth: 2,
  inflation: 2,
  pensionMonthly: 0,
};

/** 組裝分享用 URL 參數：核心 4 項常駐，其餘只在與預設不同時帶入。 */
export function buildLifeSearch(
  role: string | undefined,
  values: LifeUrlParams,
): string {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  params.set('age', String(Math.round(values.age)));
  params.set('retire', String(Math.round(values.retireAge)));
  params.set('income', String(Math.round(values.monthlyIncome)));
  params.set('save', String(Math.round(values.monthlySave)));
  if (values.currentAssets !== DEFAULTS.currentAssets) {
    params.set('assets', String(Math.round(values.currentAssets)));
  }
  if (values.targetSpend !== DEFAULTS.targetSpend) {
    params.set('spend', String(Math.round(values.targetSpend)));
  }
  if (values.annualReturn !== DEFAULTS.annualReturn) {
    params.set('ret', String(values.annualReturn));
  }
  if (values.incomeGrowth !== DEFAULTS.incomeGrowth) {
    params.set('growth', String(values.incomeGrowth));
  }
  if (values.inflation !== DEFAULTS.inflation) {
    params.set('infl', String(values.inflation));
  }
  if (values.pensionMonthly !== DEFAULTS.pensionMonthly) {
    params.set('pension', String(Math.round(values.pensionMonthly)));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** A/B 情境對照：每月多存 3,000，或延退 3 年（P2 第二層）。 */
export function computeScenario(
  input: HeadlineInput,
  variant: ScenarioVariant,
): HeadlineResult {
  if (variant === 'save3000') {
    return computeHeadline({
      ...input,
      monthlySave: (input.monthlySave || 0) + 3000,
    });
  }
  if (variant === 'retire3') {
    return computeHeadline({
      ...input,
      retireAge: (input.retireAge || 65) + 3,
    });
  }
  return computeHeadline(input);
}
