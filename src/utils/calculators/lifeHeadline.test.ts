import { describe, expect, it } from 'vitest';
import {
  computeHeadline,
  computeScenario,
  depletionAge,
  toRealValue,
} from './lifeHeadline';

// 舊版 FAQ 數字回歸：35 歲、月薪 5 萬、月存 1.5 萬、報酬 5%、通膨 2%
// → 65 歲約存 848 萬、每月可花 28,275 元（REVIEW.md 第 1 節，已獨立重算屬實）。
const base = {
  age: 35,
  retireAge: 65,
  monthlyIncome: 50000,
  monthlySave: 15000,
  currentAssets: 0,
  targetSpend: 40000,
  annualReturn: 5,
  incomeGrowth: 2,
  inflation: 2,
};

describe('life headline', () => {
  it('matches the verified FAQ numbers', () => {
    const result = computeHeadline(base);
    expect(result.assetsReal).toBe(8482434);
    expect(result.monthlySpendable).toBe(28275);
    expect(result.target).toBe(12000000);
    // 目標 1,200 萬，還差約 352 萬
    expect(result.target - result.assetsReal).toBe(3517566);
    expect(result.gap).toBe(28275 - 40000);
    expect(result.enoughAge).toBeNull();
  });

  it('saving about 21,200 a month closes the gap (FAQ: 約 21,200 元)', () => {
    const result = computeHeadline({ ...base, monthlySave: 21200 });
    // 11,999,816：與 1,200 萬目標差 184 元（0.002%），「約」成立
    expect(result.assetsReal).toBeGreaterThan(11900000);
    expect(result.assetsReal).toBeLessThan(12000000);
    const more = computeHeadline({ ...base, monthlySave: 22000 });
    expect(more.assetsReal).toBeGreaterThanOrEqual(12000000);
    expect(more.enoughAge).toBe(65);
  });

  it('delaying retirement to 70 grows real assets to about 1,076 萬', () => {
    const result = computeHeadline({ ...base, retireAge: 70 });
    expect(result.assetsReal).toBe(10759939);
  });

  it('deducts the statutory pension from the self-saving target', () => {
    const result = computeHeadline({ ...base, pensionMonthly: 20000 });
    expect(result.effectiveTargetSpend).toBe(20000);
    expect(result.target).toBe(6000000);
    expect(result.gap).toBe(28275 - 20000);
  });

  it('converts nominal to real value', () => {
    // 逐年引擎同條件名目累積約 1,506 萬，實質約 848 萬（REVIEW F1）
    expect(toRealValue(15060000, 30, 2)).toBeGreaterThan(8200000);
    expect(toRealValue(15060000, 30, 2)).toBeLessThan(8600000);
    expect(toRealValue(100000, 0, 2)).toBe(100000);
  });

  it('depletion age: default plan lasts to about 90', () => {
    // 資產 848 萬、年提領 48 萬、實質報酬約 2.941% → 付滿 25 年，約到 90 歲
    expect(
      depletionAge({
        assetsReal: 8482434,
        retireAge: 65,
        monthlySpend: 40000,
        annualReturn: 5,
        inflation: 2,
      }),
    ).toBe(90);
  });

  it('depletion age: zero self-paid spend never depletes', () => {
    expect(
      depletionAge({ assetsReal: 8482434, retireAge: 65, monthlySpend: 0 }),
    ).toBeNull();
  });

  it('depletion age: withdrawal below real return never depletes', () => {
    // 資產 2,000 萬實質收益約 58.8 萬/年 > 年提領 48 萬
    expect(
      depletionAge({
        assetsReal: 20000000,
        retireAge: 65,
        monthlySpend: 40000,
        annualReturn: 5,
        inflation: 2,
      }),
    ).toBeNull();
  });

  it('depletion age: no assets means it does not cover the first year', () => {
    expect(
      depletionAge({ assetsReal: 0, retireAge: 65, monthlySpend: 40000 }),
    ).toBe(65);
  });

  it('return scenarios: low and high bracket the headline', () => {
    const low = computeHeadline({ ...base, annualReturn: 3 });
    const high = computeHeadline({ ...base, annualReturn: 7 });
    expect(low.assetsReal).toBeLessThan(8482434);
    expect(high.assetsReal).toBeGreaterThan(8482434);
    expect(low.monthlySpendable).toBeLessThan(28275);
    expect(high.monthlySpendable).toBeGreaterThan(28275);
  });

  it('scenario variants improve the outcome', () => {
    const saveMore = computeScenario(base, 'save3000');
    expect(saveMore.assetsReal).toBeGreaterThan(8482434);
    const retireLater = computeScenario(base, 'retire3');
    expect(retireLater.assetsReal).toBeGreaterThan(8482434);
    expect(retireLater.path.at(-1)?.age).toBe(68);
  });
});
