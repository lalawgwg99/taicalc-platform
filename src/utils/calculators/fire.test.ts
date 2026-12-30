import { describe, expect, it } from 'vitest';
import { calculateFire, fireNumber, fireProjection, yearsToFireTarget } from './fire';

// 預設值與合併前 FIRECalculator.vue 預設輸入（年齡 30、淨資產 100 萬、
// 月支出 4 萬、每月投入 2 萬、報酬 6%、通膨 2%、提領 4%）逐一對照，
// 2026-12-07 合併驗算基準。
const defaults = {
  currentNetWorth: 1_000_000,
  monthlyExpense: 40_000,
  monthlySavings: 20_000,
  annualReturn: 6,
  inflationRate: 2.0,
  withdrawalRate: 4.0,
  coffeeMode: false,
};

describe('FIRE 目標試算（合併自 FIRE 頁）', () => {
  it('預設輸入結果與合併前一致', () => {
    const r = calculateFire(defaults);
    expect(r.fireNumber).toBe(12_000_000);
    expect(r.progressPercent).toBe(8);
    expect(r.yearsToFreedom).toBe(23.9);
    expect(r.monthlyPassiveIncome).toBe(3333);
    expect(r.coffeeSavedYears).toBe('2.6');
    expect(r.saveMoreImpact).toBe('5.1');
  });

  it('提領率 0 時目標為 0、進度 100', () => {
    expect(fireNumber(40_000, 0)).toBe(0);
    expect(calculateFire({ ...defaults, withdrawalRate: 0 }).progressPercent).toBe(100);
  });

  it('已達目標回 0 年；無儲蓄無資產回 999', () => {
    const rate = calculateFire(defaults).realReturnRate;
    expect(yearsToFireTarget(12_000_000, 12_000_000, 20_000, rate)).toBe(0);
    expect(yearsToFireTarget(0, 12_000_000, 0, rate)).toBe(999);
  });

  it('拿鐵因子開啟時每月多存 4,500，年數縮短', () => {
    const on = calculateFire({ ...defaults, coffeeMode: true });
    expect(on.realSavings).toBe(24_500);
    expect(on.yearsToFreedom).toBeLessThan(calculateFire(defaults).yearsToFreedom);
  });

  it('成長圖資料：起點為現有淨資產、目標線恆定', () => {
    const p = fireProjection({ ...defaults, currentAge: 30 });
    expect(p.balances[0]).toBe(1_000_000);
    expect(p.labels[0]).toBe(30);
    expect(p.targets.every((v) => v === 12_000_000)).toBe(true);
    expect(p.balances.length).toBe(p.labels.length);
  });
});

describe('FIRE 邊界（2026-12-30 巡檢）', () => {
  it('月存 0 且實質報酬為負：永遠達不到回 999，不可回負年數', () => {
    expect(yearsToFireTarget(1_000_000, 12_000_000, 0, -0.02)).toBe(999);
    const r = calculateFire({ ...defaults, monthlySavings: 0, annualReturn: 0, inflationRate: 2 });
    expect(r.yearsToFreedom).toBe(999);
  });
  it('月存 0 但資產成長：以複利成長估年數（600萬→1200萬、實質約3.92%約18年）', () => {
    const rate = calculateFire(defaults).realReturnRate;
    const y = yearsToFireTarget(6_000_000, 12_000_000, 0, rate);
    expect(y).toBeGreaterThan(17); expect(y).toBeLessThan(19);
  });
  it('超大金額箝制後結果有限', () => {
    const r = calculateFire({ ...defaults, currentNetWorth: 1e15, monthlyExpense: 1e12, monthlySavings: 1e12 });
    expect(Number.isFinite(r.fireNumber)).toBe(true);
    expect(Number.isFinite(r.monthlyPassiveIncome)).toBe(true);
  });
});
