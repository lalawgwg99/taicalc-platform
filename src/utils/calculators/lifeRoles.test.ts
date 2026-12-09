import { describe, expect, it } from 'vitest';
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
});
