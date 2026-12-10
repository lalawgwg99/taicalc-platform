import { describe, expect, it } from 'vitest';
import { buildShareUrl } from '../shareLink';
import { resolveLifeParams } from './lifeRoles';

describe('life role params', () => {
  it('applies the role preset when only role is given', () => {
    const params = resolveLifeParams('?role=accounting-firm');
    expect(params.age).toBe(24);
    expect(params.monthlyIncome).toBe(42000);
    expect(params.monthlySave).toBe(10000);
    expect(params.incomeGrowth).toBe(3);
  });

  it('explicit params override the preset', () => {
    const params = resolveLifeParams('?role=accounting-firm&age=28');
    expect(params.age).toBe(28);
    expect(params.monthlyIncome).toBe(42000);
    const stage = resolveLifeParams('?role=tech&age=35');
    expect(stage.age).toBe(35);
    expect(stage.monthlyIncome).toBe(60000);
  });

  it('falls back to defaults without a role', () => {
    const params = resolveLifeParams('');
    expect(params.age).toBe(35);
    expect(params.monthlyIncome).toBe(50000);
    expect(params.monthlySave).toBe(15000);
  });

  it('分享連結來回：ResultShare 的鍵名點開重現同一組輸入（第 7 項補漏）', () => {
    // 鍵名與 LifeSimulator.vue 的 shareUrl 完全一致，不帶 role、
    // 避免職業範例預設覆蓋使用者改過的數字
    const url = buildShareUrl('/tools/life-simulator', [
      { key: 'age', value: 35 },
      { key: 'retire', value: 65 },
      { key: 'income', value: 50000 },
      { key: 'save', value: 15000 },
      { key: 'ret', value: 5 },
      { key: 'infl', value: 2 },
      { key: 'growth', value: 2 },
      { key: 'spend', value: 40000 },
      { key: 'assets', value: 100000 },
      { key: 'pension', value: 20000 },
    ], { origin: 'https://taicalc.com' });
    expect(url).not.toContain('role=');
    const back = resolveLifeParams(new URL(url).search);
    expect(back.age).toBe(35);
    expect(back.retireAge).toBe(65);
    expect(back.monthlyIncome).toBe(50000);
    expect(back.monthlySave).toBe(15000);
    expect(back.annualReturn).toBe(5);
    expect(back.inflation).toBe(2);
    expect(back.incomeGrowth).toBe(2);
    expect(back.targetSpend).toBe(40000);
    expect(back.currentAssets).toBe(100000);
    expect(back.pensionMonthly).toBe(20000);
  });

  it('竄改的分享參數被箝制，不當掉', () => {
    const params = resolveLifeParams('?age=999&income=-5&ret=99&infl=abc');
    expect(params.age).toBe(80);
    expect(params.monthlyIncome).toBe(0);
    expect(params.annualReturn).toBe(12);
    expect(params.inflation).toBe(2);
  });
});
