import { describe, expect, it } from 'vitest';
import { annuityDueMonthlyFactorYears, type RetirementCombinedInput } from './calculators/retirementCombined';
import { addSavedResult, loadSavedResults, toolSlugFromHref, type SavedResult } from './savedResults';
import {
  buildTimelineModel,
  computeMinimalActions,
  extraMonthlySavingEquivalent,
  loadTimelineOverrides,
  retirementHref,
  saveTimelineOverrides,
} from './timeline';

const baseInput: RetirementCombinedInput = {
  currentAge: 45,
  retirementAge: 65,
  laborInsuranceYears: 10,
  averageInsuredSalary: 45800,
  laborPensionClaimAge: 65,
  laborSavingsMonthlyWage: 50000,
  laborSavingsYears: 10,
  laborSavingsSelfRate: 0,
  laborSavingsCurrentBalance: 0,
  nationalPensionYears: 5,
  nationalPensionAEligible: true,
  targetMonthlyExpense: 50000,
  annualReturnRate: 4,
  continueWorking: true,
};

const salaryRecord = (href = '/tools/salary-calculator?salary=50000&bonus=2&pen=0&dep=0&exp=20000'): SavedResult => ({
  toolName: '薪資實拿試算',
  href,
  date: '2026-12-18T00:00:00.000Z',
  metrics: [{ label: '每月實拿', value: '$48,070' }],
});

const retirementRecord = (input: RetirementCombinedInput = baseInput): SavedResult => ({
  toolName: '退休金合併試算',
  href: retirementHref(input),
  date: '2026-12-18T00:00:00.000Z',
  metrics: [{ label: '合計月領', value: '$1' }],
});

describe('buildTimelineModel', () => {
  it('吃 href 參數重算，不解析 metrics 字串', () => {
    const model = buildTimelineModel({ records: [retirementRecord(), salaryRecord()] });
    expect(model.salary?.monthlyNet).toBeGreaterThan(40000);
    expect(model.salary?.monthlySave).toBe((model.salary?.monthlyNet ?? 0) - 20000);
    expect(model.retirement?.result.totalMonthly).toBeGreaterThan(10000);
    expect(model.retirement?.result.monthlyGap).toBeGreaterThan(0);
    expect(model.actions).toHaveLength(4);
  });

  it('支出恰為預設 20,000 時標明可能是預設；原地修正後清除標記', () => {
    const model = buildTimelineModel({ records: [salaryRecord()] });
    expect(model.salary?.expenseMayBeDefault).toBe(true);
    const fixed = buildTimelineModel({ records: [salaryRecord()], overrides: { monthlyExpense: 20000 } });
    expect(fixed.salary?.expenseMayBeDefault).toBe(false);
    expect(fixed.salary?.expenseSource).toBe('override');
  });

  it('每月可存補填值優先於實拿減支出', () => {
    const model = buildTimelineModel({ records: [salaryRecord()], overrides: { monthlySave: 12345 } });
    expect(model.salary?.monthlySave).toBe(12345);
    expect(model.salary?.monthlySaveIsOverride).toBe(true);
  });

  it('參數不足的存檔降級，不補假數字', () => {
    const generic: SavedResult = {
      toolName: '退休金合併試算',
      href: '/tools/retirement-combined-calculator',
      date: '2026-12-18T00:00:00.000Z',
      metrics: [{ label: '合計月領', value: '$28,000' }],
    };
    const model = buildTimelineModel({ records: [generic] });
    expect(model.retirement).toBeNull();
    expect(model.retirementDegraded?.href).toBe('/tools/retirement-combined-calculator');
    expect(model.actions).toHaveLength(0);
  });

  it('參數不足的新紀錄不遮住較舊的完整紀錄', () => {
    const generic: SavedResult = {
      toolName: '薪資實拿試算',
      href: '/tools/salary-calculator',
      date: '2026-12-18T01:00:00.000Z',
      metrics: [],
    };
    const model = buildTimelineModel({ records: [generic, salaryRecord()] });
    expect(model.salary).not.toBeNull();
    expect(model.salaryDegraded).toBeNull();
  });

  it('只有薪資／只有退休合併各自成立', () => {
    const salaryOnly = buildTimelineModel({ records: [salaryRecord()] });
    expect(salaryOnly.salary).not.toBeNull();
    expect(salaryOnly.retirement).toBeNull();
    const retirementOnly = buildTimelineModel({ records: [retirementRecord()] });
    expect(retirementOnly.salary).toBeNull();
    expect(retirementOnly.retirement).not.toBeNull();
  });

  it('沒存檔時吃上次輸入並標明來源', () => {
    const model = buildTimelineModel({
      records: [],
      rememberedSalary: { salary: 60000, bonus: 1, pension: 3, healthDependents: 0, monthlyExpense: 30000 },
    });
    expect(model.salary?.source).toBe('remembered');
    expect(model.salary?.monthlySave).toBe((model.salary?.monthlyNet ?? 0) - 30000);
  });

  it('竄改參數被箝制或忽略，不當掉', () => {
    const tampered = salaryRecord('/tools/salary-calculator?salary=50000&pen=99&exp=-5');
    const model = buildTimelineModel({ records: [tampered] });
    expect(model.salary?.pensionRate).toBe(6);
    expect(model.salary?.monthlyExpense).toBe(0);
    const broken = buildTimelineModel({ records: [salaryRecord('/tools/salary-calculator?salary=abc')] });
    expect(broken.salary).toBeNull();
    expect(broken.salaryDegraded).not.toBeNull();
  });

  it('時間軸改退休年齡與目標生活費會重算', () => {
    const model = buildTimelineModel({
      records: [retirementRecord()],
      overrides: { retireAge: 60, targetMonthly: 40000 },
    });
    expect(model.retirement?.input.retirementAge).toBe(60);
    expect(model.retirement?.result.yearsToRetirement).toBe(15);
    expect(model.retirement?.result.targetMonthlyExpense).toBe(40000);
    expect(model.retirement?.retireAgeOverridden).toBe(true);
    expect(model.retirement?.targetOverridden).toBe(true);
  });

  it('全空回空模型', () => {
    const model = buildTimelineModel({ records: [] });
    expect(model.salary).toBeNull();
    expect(model.retirement).toBeNull();
    expect(model.actions).toHaveLength(0);
  });
});

describe('computeMinimalActions', () => {
  it('固定順序四列、每列有代價、缺口縮小不為負', () => {
    const actions = computeMinimalActions(baseInput);
    expect(actions.map((a) => a.id)).toEqual(['late-claim', 'target-down', 'save-more', 'self-up']);
    for (const a of actions) {
      expect(a.applicable).toBe(true);
      expect(a.shrink).toBeGreaterThan(0);
      expect(a.gapAfter).toBeLessThan(a.gapBefore);
      expect(a.costLine.length).toBeGreaterThan(5);
      expect(a.href.startsWith('/tools/')).toBe(true);
    }
  });

  it('示範錨點：每月多存 1,000、20 年、報酬 4%（規格 §3）', () => {
    const { futureValue, monthlyEquivalent } = extraMonthlySavingEquivalent(1000, 240, 4, 19);
    expect(Math.abs(futureValue - 366775)).toBeLessThanOrEqual(2);
    expect(Math.abs(monthlyEquivalent - 2278)).toBeLessThanOrEqual(2);
    // 缺口 12,000 支應 19 年的所需資本錨點
    const requiredCapital = Math.round(12000 * annuityDueMonthlyFactorYears(19, 4) * 12);
    expect(Math.abs(requiredCapital - 1932020)).toBeLessThanOrEqual(5);
  });

  it('claim 已 70 歲顯示不適用，不顯示 0', () => {
    const actions = computeMinimalActions({ ...baseInput, laborPensionClaimAge: 70 });
    expect(actions[0].applicable).toBe(false);
    expect(actions[0].reason).toContain('70');
  });

  it('併計國保不適用延後增給', () => {
    const actions = computeMinimalActions({
      ...baseInput,
      currentAge: 60,
      retirementAge: 65,
      laborInsuranceYears: 5,
      nationalPensionYears: 10,
    });
    expect(actions[0].applicable).toBe(false);
    expect(actions[0].reason).toContain('併計國保');
  });

  it('自提已 6% 顯示已達上限', () => {
    const actions = computeMinimalActions({ ...baseInput, laborSavingsSelfRate: 6 });
    expect(actions[3].applicable).toBe(false);
    expect(actions[3].reason).toContain('上限');
  });

  it('已達退休年齡：多存不適用，提示一次補足', () => {
    const actions = computeMinimalActions({ ...baseInput, currentAge: 65, retirementAge: 65 });
    expect(actions[2].applicable).toBe(false);
    expect(actions[2].reason).toContain('一次準備');
  });

  it('缺口已為 0 時改述緩衝，不消失', () => {
    const actions = computeMinimalActions({ ...baseInput, targetMonthlyExpense: 10000 });
    for (const a of actions) {
      expect(a.gapBefore).toBe(0);
      expect(a.shrink).toBe(0);
      if (a.applicable) expect(a.buffer).toBeGreaterThan(0);
    }
  });

  it('目標少 2,000 且缺口小於 2,000 時缺口歸零', () => {
    // 先算出合計，再把目標設成合計 + 1,000
    const probe = buildTimelineModel({ records: [retirementRecord()] });
    const total = probe.retirement?.result.totalMonthly ?? 0;
    const actions = computeMinimalActions({ ...baseInput, targetMonthlyExpense: total + 1000 });
    expect(actions[1].gapAfter).toBe(0);
    expect(actions[1].detailLine).toContain('缺口歸零');
  });
});

describe('timeline overrides storage', () => {
  const fakeStorage = () => {
    const map = new Map<string, string>();
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
    };
  };

  it('補填值存讀 roundtrip、合併不互蓋', () => {
    const storage = fakeStorage();
    expect(saveTimelineOverrides({ currentAge: 45, retireAge: 65 }, storage)).toBe(true);
    expect(saveTimelineOverrides({ targetMonthly: 40000 }, storage)).toBe(true);
    const loaded = loadTimelineOverrides(storage);
    expect(loaded.currentAge).toBe(45);
    expect(loaded.retireAge).toBe(65);
    expect(loaded.targetMonthly).toBe(40000);
  });

  it('壞資料回空物件', () => {
    const storage = { getItem: () => '{broken', setItem: () => undefined };
    expect(loadTimelineOverrides(storage)).toEqual({});
  });
});

describe('savedResults toolSlug/paramVersion', () => {
  it('slug 從 href 取、存檔帶版本且舊格式相容', () => {
    expect(toolSlugFromHref('/tools/salary-calculator?salary=1')).toBe('salary-calculator');
    expect(toolSlugFromHref(undefined)).toBeUndefined();
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
    };
    const result = addSavedResult(
      {
        toolName: '薪資實拿試算',
        toolSlug: 'salary-calculator',
        paramVersion: 'TW-2026.12',
        href: '/tools/salary-calculator?salary=50000',
        metrics: [{ label: '每月實拿', value: '$48,070' }],
      },
      storage,
    );
    expect(result).toBe('saved');
    const list = loadSavedResults(storage);
    expect(list[0].toolSlug).toBe('salary-calculator');
    expect(list[0].paramVersion).toBe('TW-2026.12');
  });
});
