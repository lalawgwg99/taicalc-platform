// 缺口時間軸資料層（階段三）：/track 第一區塊的數字來源。
//
// 鐵律：只吃存檔 href 的輸入參數、用既有引擎重算；metrics 是顯示字串，
// 禁止 parse 回數字當計算來源。參數不足就降級引導，不補假數字。
// 使用者在時間軸原地補填／修正的值存 taicalc-timeline-v1，只存這台裝置，
// 永不回寫 savedResults、不上傳、不用註冊。
import { calculateSalaryBreakdown } from './calculators/salary';
import {
  annuityDueMonthlyFactorYears,
  buildRetirementWarnings,
  calculateRetirementCombined,
  type RetirementCombinedInput,
} from './calculators/retirementCombined';
import { monthlyContributionFutureValue } from './calculators/scenarioCompare';
import type { SavedResult } from './savedResults';
import { buildShareUrl, readShareParams } from './shareLink';
import { RETIREMENT_COMBINED_SHARE_SPEC, SALARY_SHARE_SPEC } from './shareSpecs';

export const TIMELINE_OVERRIDES_KEY = 'taicalc-timeline-v1';
export const SALARY_TOOL_PATH = '/tools/salary-calculator';
export const RETIREMENT_TOOL_PATH = '/tools/retirement-combined-calculator';
/** 薪資頁每月支出預設值：存檔分不出是預設還是使用者填的，畫面必須標明。 */
export const SALARY_DEFAULT_EXPENSE = 20000;

export interface TimelineOverrides {
  /** 原地修正的每月支出（元） */
  monthlyExpense?: number;
  /** 原地補填的每月可存（元）；有填就直接用，不再用實拿減支出推 */
  monthlySave?: number;
  /** 補填／修正的目標生活費（元/月） */
  targetMonthly?: number;
  /** 補填的目前年齡（歲） */
  currentAge?: number;
  /** 補填／修正的預計退休年齡（歲） */
  retireAge?: number;
  updatedAt?: string;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const defaultStorage = (): StorageLike | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

const cleanOverride = (v: unknown, min: number, max: number): number | undefined => {
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
};

export function loadTimelineOverrides(
  storage: StorageLike | null = defaultStorage(),
): TimelineOverrides {
  if (!storage) return {};
  try {
    const raw = storage.getItem(TIMELINE_OVERRIDES_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== 'object') return {};
    return {
      monthlyExpense: cleanOverride(data.monthlyExpense, 0, 100000000),
      monthlySave: cleanOverride(data.monthlySave, -100000000, 100000000),
      targetMonthly: cleanOverride(data.targetMonthly, 0, 10000000),
      currentAge: cleanOverride(data.currentAge, 0, 100),
      retireAge: cleanOverride(data.retireAge, 0, 100),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    };
  } catch {
    return {};
  }
}

/** 合併寫入補填值（只存使用者親手填的）；儲存被擋回 false，不假裝成功。 */
export function saveTimelineOverrides(
  patch: TimelineOverrides,
  storage: StorageLike | null = defaultStorage(),
  now: Date = new Date(),
): boolean {
  if (!storage) return false;
  const next: TimelineOverrides = { ...loadTimelineOverrides(storage), ...patch, updatedAt: now.toISOString() };
  for (const key of Object.keys(next) as Array<keyof TimelineOverrides>) {
    if (next[key] === undefined) delete next[key];
  }
  try {
    storage.setItem(TIMELINE_OVERRIDES_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

// ── 存檔比對：href 路徑為主鍵、toolSlug 次之、中文 toolName 為輔 ──
const hrefPath = (href?: string): string => (href || '').split('?')[0].replace(/\/$/, '');
const hrefQuery = (href?: string): string => {
  const i = (href || '').indexOf('?');
  return i >= 0 ? (href || '').slice(i) : '';
};

export function isSalaryRecord(r: SavedResult): boolean {
  return hrefPath(r.href) === SALARY_TOOL_PATH || r.toolSlug === 'salary-calculator' || r.toolName === '薪資實拿試算';
}
export function isRetirementRecord(r: SavedResult): boolean {
  return (
    hrefPath(r.href) === RETIREMENT_TOOL_PATH ||
    r.toolSlug === 'retirement-combined-calculator' ||
    r.toolName === '退休金合併試算'
  );
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export interface SalaryNode {
  source: 'saved' | 'remembered';
  savedDate?: string;
  savedParamVersion?: string;
  href: string;
  salary: number;
  bonusMonths: number;
  pensionRate: number;
  healthDependents: number;
  monthlyNet: number;
  yearlyNet: number;
  /** 每月支出；存檔沒帶 exp 又沒補填時為 null，不塞預設冒充 */
  monthlyExpense: number | null;
  expenseSource: 'saved' | 'remembered' | 'override' | 'unknown';
  /** 支出恰為薪資頁預設 20,000 且非使用者在時間軸親手填的：要標明可能是預設 */
  expenseMayBeDefault: boolean;
  /** 每月可存；支出未知且無補填時為 null */
  monthlySave: number | null;
  monthlySaveIsOverride: boolean;
}

export interface RetirementNode {
  savedDate?: string;
  savedParamVersion?: string;
  /** 有效輸入（已套用時間軸補填的退休年齡／目標生活費） */
  input: RetirementCombinedInput;
  result: ReturnType<typeof calculateRetirementCombined>;
  warnings: string[];
  href: string;
  retireAgeOverridden: boolean;
  targetOverridden: boolean;
}

export interface DegradedRecord {
  href: string;
  savedDate?: string;
}

export interface TimelineModel {
  salary: SalaryNode | null;
  salaryDegraded: DegradedRecord | null;
  retirement: RetirementNode | null;
  retirementDegraded: DegradedRecord | null;
  actions: MinimalAction[];
  overrides: TimelineOverrides;
}

/** 退休合併輸入 → 還原連結參數（與工具頁 restoreHref 同一組 key）。 */
export function retirementHref(input: RetirementCombinedInput): string {
  return buildShareUrl(
    RETIREMENT_TOOL_PATH,
    [
      { key: 'age', value: input.currentAge },
      { key: 'ret', value: input.retirementAge },
      { key: 'liy', value: input.laborInsuranceYears },
      { key: 'avg', value: Math.round(input.averageInsuredSalary) },
      { key: 'claim', value: input.laborPensionClaimAge },
      { key: 'wage', value: Math.round(input.laborSavingsMonthlyWage) },
      { key: 'lsy', value: input.laborSavingsYears },
      { key: 'self', value: input.laborSavingsSelfRate },
      { key: 'bal', value: Math.round(input.laborSavingsCurrentBalance ?? 0) },
      { key: 'npy', value: input.nationalPensionYears },
      { key: 'npa', value: input.nationalPensionAEligible === false ? 0 : 1 },
      { key: 'target', value: Math.round(input.targetMonthlyExpense) },
      { key: 'roi', value: input.annualReturnRate },
      { key: 'work', value: input.continueWorking === false ? 0 : 1 },
    ],
    { origin: '' },
  );
}

const RETIREMENT_REQUIRED_PARAMS = ['age', 'ret', 'liy', 'avg', 'claim', 'wage', 'lsy', 'self', 'npy', 'target', 'roi'];

/** href 參數 → 退休合併輸入；關鍵參數缺一就回 null（降級，不用預設年資偷算）。 */
export function retirementInputFromHref(href?: string): RetirementCombinedInput | null {
  const p = readShareParams(hrefQuery(href), RETIREMENT_COMBINED_SHARE_SPEC);
  if (RETIREMENT_REQUIRED_PARAMS.some((k) => p[k] === undefined)) return null;
  return {
    currentAge: Number(p.age),
    retirementAge: Number(p.ret),
    laborInsuranceYears: Number(p.liy),
    averageInsuredSalary: Number(p.avg),
    laborPensionClaimAge: Number(p.claim),
    laborSavingsMonthlyWage: Number(p.wage),
    laborSavingsYears: Number(p.lsy),
    laborSavingsSelfRate: Number(p.self),
    laborSavingsCurrentBalance: num(p.bal) ?? 0,
    nationalPensionYears: Number(p.npy),
    nationalPensionAEligible: p.npa === undefined ? true : Boolean(p.npa),
    targetMonthlyExpense: Number(p.target),
    annualReturnRate: Number(p.roi),
    continueWorking: p.work === undefined ? true : Boolean(p.work),
  };
}

interface SalaryParams {
  salary: number;
  bonusMonths: number;
  pensionRate: number;
  healthDependents: number;
  expense?: number;
}

function salaryParamsFromHref(href?: string): SalaryParams | null {
  const p = readShareParams(hrefQuery(href), SALARY_SHARE_SPEC);
  const salary = num(p.salary);
  if (salary === undefined || salary <= 0) return null;
  return {
    salary,
    bonusMonths: num(p.bonus) ?? 0,
    pensionRate: num(p.pen) ?? 0,
    healthDependents: num(p.dep) ?? 0,
    expense: num(p.exp),
  };
}

function buildSalaryNode(
  params: SalaryParams,
  source: 'saved' | 'remembered',
  overrides: TimelineOverrides,
  meta: { savedDate?: string; savedParamVersion?: string },
): SalaryNode {
  const res = calculateSalaryBreakdown({
    salary: params.salary,
    bonusMonths: params.bonusMonths,
    pensionRate: params.pensionRate,
    healthDependents: params.healthDependents,
  });
  const expenseOverride = overrides.monthlyExpense;
  const monthlyExpense = expenseOverride ?? params.expense ?? null;
  const expenseSource: SalaryNode['expenseSource'] =
    expenseOverride !== undefined ? 'override' : params.expense !== undefined ? source : 'unknown';
  const monthlySave =
    overrides.monthlySave !== undefined
      ? Math.round(overrides.monthlySave)
      : monthlyExpense !== null
        ? Math.round(res.mNet - monthlyExpense)
        : null;
  return {
    source,
    savedDate: meta.savedDate,
    savedParamVersion: meta.savedParamVersion,
    href: buildShareUrl(
      SALARY_TOOL_PATH,
      [
        { key: 'salary', value: Math.round(params.salary) },
        { key: 'bonus', value: params.bonusMonths },
        { key: 'pen', value: params.pensionRate },
        { key: 'dep', value: params.healthDependents },
        ...(monthlyExpense !== null ? [{ key: 'exp', value: Math.round(monthlyExpense) }] : []),
      ],
      { origin: '' },
    ),
    salary: params.salary,
    bonusMonths: params.bonusMonths,
    pensionRate: params.pensionRate,
    healthDependents: params.healthDependents,
    monthlyNet: res.mNet,
    yearlyNet: res.yNet,
    monthlyExpense,
    expenseSource,
    expenseMayBeDefault: monthlyExpense === SALARY_DEFAULT_EXPENSE && expenseSource !== 'override',
    monthlySave,
    monthlySaveIsOverride: overrides.monthlySave !== undefined,
  };
}

export interface RememberedSalary {
  salary?: number;
  bonus?: number;
  pension?: number;
  healthDependents?: number;
  monthlyExpense?: number;
}

/**
 * 組時間軸模型。records 新的在前（savedResults 慣例）；
 * 取「最新一筆參數完整」的紀錄——通用存檔列／文章內嵌存的參數不足紀錄
 * 不該遮住較舊但完整的紀錄；全部不足才降級引導。
 */
export function buildTimelineModel(args: {
  records: SavedResult[];
  overrides?: TimelineOverrides;
  rememberedSalary?: RememberedSalary | null;
}): TimelineModel {
  const overrides = args.overrides ?? {};
  const records = Array.isArray(args.records) ? args.records : [];

  let salary: SalaryNode | null = null;
  let salaryDegraded: DegradedRecord | null = null;
  for (const r of records.filter(isSalaryRecord)) {
    const params = salaryParamsFromHref(r.href);
    if (params) {
      salary = buildSalaryNode(params, 'saved', overrides, { savedDate: r.date, savedParamVersion: r.paramVersion });
      break;
    }
    salaryDegraded ??= { href: SALARY_TOOL_PATH, savedDate: r.date };
  }
  if (!salary && args.rememberedSalary && (args.rememberedSalary.salary ?? 0) > 0) {
    const m = args.rememberedSalary;
    salary = buildSalaryNode(
      {
        salary: m.salary as number,
        bonusMonths: m.bonus ?? 0,
        pensionRate: m.pension ?? 0,
        healthDependents: m.healthDependents ?? 0,
        expense: m.monthlyExpense,
      },
      'remembered',
      overrides,
      {},
    );
    salaryDegraded = null;
  }

  let retirement: RetirementNode | null = null;
  let retirementDegraded: DegradedRecord | null = null;
  for (const r of records.filter(isRetirementRecord)) {
    const baseInput = retirementInputFromHref(r.href);
    if (baseInput) {
      const input: RetirementCombinedInput = {
        ...baseInput,
        ...(overrides.retireAge !== undefined ? { retirementAge: overrides.retireAge } : {}),
        ...(overrides.targetMonthly !== undefined ? { targetMonthlyExpense: overrides.targetMonthly } : {}),
      };
      const result = calculateRetirementCombined(input);
      retirement = {
        savedDate: r.date,
        savedParamVersion: r.paramVersion,
        input,
        result,
        warnings: buildRetirementWarnings(result),
        href: retirementHref(input),
        retireAgeOverridden: overrides.retireAge !== undefined && overrides.retireAge !== baseInput.retirementAge,
        targetOverridden: overrides.targetMonthly !== undefined && overrides.targetMonthly !== baseInput.targetMonthlyExpense,
      };
      break;
    }
    retirementDegraded ??= { href: RETIREMENT_TOOL_PATH, savedDate: r.date };
  }

  return {
    salary,
    salaryDegraded: salary ? null : salaryDegraded,
    retirement,
    retirementDegraded: retirement ? null : retirementDegraded,
    actions: retirement ? computeMinimalActions(retirement.input, retirement.result) : [],
    overrides,
  };
}

// ── 最小動作：固定順序、不排序、不標推薦；每列寫代價 ──────────────────
export type MinimalActionId = 'late-claim' | 'target-down' | 'save-more' | 'self-up';

export interface MinimalAction {
  id: MinimalActionId;
  title: string;
  applicable: boolean;
  /** 不適用原因（applicable=false 時必有） */
  reason?: string;
  gapBefore: number;
  /** 動作後的每月缺口；不適用時等於 gapBefore */
  gapAfter: number;
  /** 缺口縮小多少（元/月）；已達目標時為 0，改看 buffer */
  shrink: number;
  /** 已達目標（缺口 0）時，緩衝再多多少（元/月） */
  buffer: number;
  /** 做法細節一句（數字變化） */
  detailLine: string;
  /** 代價一句（必寫） */
  costLine: string;
  /** 帶變體參數回退休合併頁核對 */
  href: string;
}

const fmt = (v: number) => `$${Math.round(v).toLocaleString('zh-TW')}`;

/**
 * 每月多存一筆錢，退休後每月可支應多少：與引擎同口徑——
 * 先以報酬率假設累積到退休，再除以期初年金現值因子換算成每月金額。
 */
export function extraMonthlySavingEquivalent(
  monthly: number,
  months: number,
  annualReturnRate: number,
  fundingYears: number,
): { futureValue: number; monthlyEquivalent: number } {
  const futureValue = monthlyContributionFutureValue(monthly, months, annualReturnRate);
  const factor = annuityDueMonthlyFactorYears(fundingYears, annualReturnRate) * 12;
  return {
    futureValue,
    monthlyEquivalent: factor > 0 ? Math.round(futureValue / factor) : 0,
  };
}

export function computeMinimalActions(
  input: RetirementCombinedInput,
  baseResult?: ReturnType<typeof calculateRetirementCombined>,
): MinimalAction[] {
  const base = baseResult ?? calculateRetirementCombined(input);
  const gapBefore = base.monthlyGap;
  const reached = gapBefore <= 0;

  const finish = (
    partial: Omit<MinimalAction, 'gapBefore' | 'gapAfter' | 'shrink' | 'buffer'> & { gapAfter?: number; bufferGain?: number },
  ): MinimalAction => {
    const gapAfter = partial.applicable ? Math.max(0, partial.gapAfter ?? gapBefore) : gapBefore;
    const shrink = reached ? 0 : Math.max(0, gapBefore - gapAfter);
    const buffer = reached && partial.applicable ? Math.max(0, Math.round(partial.bufferGain ?? 0)) : 0;
    const { bufferGain: _ignored, ...rest } = partial;
    return { ...rest, gapBefore, gapAfter, shrink, buffer };
  };

  // 1) 晚一年領勞保年金
  const labor = base.laborInsurance;
  let lateClaim: MinimalAction;
  if (!labor.eligible) {
    lateClaim = finish({
      id: 'late-claim',
      title: '晚一年領勞保年金',
      applicable: false,
      reason: '勞保年資未達年金資格（改領一次金），沒有延後增給可用。',
      detailLine: '不適用',
      costLine: '—',
      href: retirementHref(input),
    });
  } else if (labor.combinedEligible) {
    lateClaim = finish({
      id: 'late-claim',
      title: '晚一年領勞保年金',
      applicable: false,
      reason: '勞保併計國保才滿 15 年，須 65 歲請領，不適用延後增給。',
      detailLine: '不適用',
      costLine: '—',
      href: retirementHref(input),
    });
  } else if (labor.appliedClaimAge >= 70) {
    lateClaim = finish({
      id: 'late-claim',
      title: '晚一年領勞保年金',
      applicable: false,
      reason: '請領年齡已是上限 70 歲（延後增給最多 +20%），不能再延。',
      detailLine: '不適用',
      costLine: '—',
      href: retirementHref(input),
    });
  } else {
    const variantInput = { ...input, laborPensionClaimAge: labor.appliedClaimAge + 1 };
    const variant = calculateRetirementCombined(variantInput);
    lateClaim = finish({
      id: 'late-claim',
      title: `晚一年領勞保年金（${labor.appliedClaimAge} → ${labor.appliedClaimAge + 1} 歲請領）`,
      applicable: true,
      gapAfter: variant.monthlyGap,
      bufferGain: variant.totalMonthly - base.totalMonthly,
      detailLine: `勞保月領 ${fmt(labor.monthly)} → ${fmt(variant.laborInsurance.monthly)}（延後一年增給 +4%，上限 +20%）。`,
      costLine: `晚領的這一年沒有勞保年金，約 ${fmt(labor.monthly * 12)} 要靠存款支應。`,
      href: retirementHref(variantInput),
    });
  }

  // 2) 目標生活費少 2,000
  const targetDownInput = { ...input, targetMonthlyExpense: Math.max(0, input.targetMonthlyExpense - 2000) };
  const targetDown = calculateRetirementCombined(targetDownInput);
  const targetAction = finish({
    id: 'target-down',
    title: '目標生活費少 2,000 元',
    applicable: input.targetMonthlyExpense > 0,
    reason: input.targetMonthlyExpense > 0 ? undefined : '目標生活費填 0，先填一個目標再看這列。',
    gapAfter: targetDown.monthlyGap,
    bufferGain: 2000,
    detailLine:
      !reached && targetDown.monthlyGap === 0
        ? `目標 ${fmt(input.targetMonthlyExpense)} → ${fmt(targetDownInput.targetMonthlyExpense)}，缺口歸零，還多 ${fmt(targetDown.totalMonthly - targetDownInput.targetMonthlyExpense)}/月。每月需再存 ${fmt(base.requiredMonthlySaving)} → ${fmt(targetDown.requiredMonthlySaving)}。`
        : `目標 ${fmt(input.targetMonthlyExpense)} → ${fmt(targetDownInput.targetMonthlyExpense)}。每月需再存 ${fmt(base.requiredMonthlySaving)} → ${fmt(targetDown.requiredMonthlySaving)}。`,
    costLine: '退休後每個月少花 2,000 元。',
    href: retirementHref(targetDownInput),
  });

  // 3) 每月多存 1,000
  let saveMore: MinimalAction;
  if (base.monthsToRetirement <= 0) {
    saveMore = finish({
      id: 'save-more',
      title: '每月多存 1,000 元',
      applicable: false,
      reason: `已達預計退休年齡，沒有累積期；缺口需一次準備約 ${fmt(base.requiredCapital)} 資本。`,
      detailLine: '不適用',
      costLine: '—',
      href: '/tools/long-term-investing-calculator',
    });
  } else {
    const { futureValue, monthlyEquivalent } = extraMonthlySavingEquivalent(
      1000,
      base.monthsToRetirement,
      base.annualReturnRate,
      base.fundingYears,
    );
    const gapAfter = Math.max(0, gapBefore - monthlyEquivalent);
    saveMore = finish({
      id: 'save-more',
      title: '每月多存 1,000 元',
      applicable: true,
      gapAfter,
      bufferGain: monthlyEquivalent,
      detailLine: `到退休約累積 ${fmt(futureValue)}，換算退休後每月約可支應 ${fmt(monthlyEquivalent)}（支應約 ${base.fundingYears} 年）。`,
      costLine: `從現在起每個月少花 1,000 元，報酬率假設 ${base.annualReturnRate}%（假設，不是保證）。`,
      href: '/tools/long-term-investing-calculator',
    });
  }

  // 4) 勞退自提 +1%
  const selfRate = base.laborSavings.selfRate;
  let selfUp: MinimalAction;
  if (selfRate >= 6) {
    selfUp = finish({
      id: 'self-up',
      title: '勞退自提 +1%',
      applicable: false,
      reason: '自提已達上限 6%。',
      detailLine: '不適用',
      costLine: '—',
      href: retirementHref(input),
    });
  } else {
    const newRate = Math.min(6, Math.round((selfRate + 1) * 10) / 10);
    const variantInput = { ...input, laborSavingsSelfRate: newRate };
    const variant = calculateRetirementCombined(variantInput);
    const extraMonthly = Math.round((base.laborSavings.grade * (newRate - selfRate)) / 100);
    selfUp = finish({
      id: 'self-up',
      title: `勞退自提 ${selfRate}% → ${newRate}%`,
      applicable: true,
      gapAfter: variant.monthlyGap,
      bufferGain: variant.totalMonthly - base.totalMonthly,
      detailLine: `勞退月領 ${fmt(base.laborSavings.monthly)} → ${fmt(variant.laborSavings.monthly)}。`,
      costLine: `每月實拿少約 ${fmt(extraMonthly)}（自提當年免稅，實際少繳稅額依你的稅率）。`,
      href: retirementHref(variantInput),
    });
  }

  return [lateClaim, targetAction, saveMore, selfUp];
}
