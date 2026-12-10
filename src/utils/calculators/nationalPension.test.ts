import { describe, expect, it } from 'vitest';
import {
  NATIONAL_PENSION_CROSSOVER_YEARS,
  calculateNationalPension,
} from './nationalPension';

// 勞保局試算頁範例（月投保金額 21,103 元、加計金額 4,049 元）：
// https://www.bli.gov.tw/0100410.html
// - 年資 2 年：A 式 (21,103×2×0.65%)+4,049＝4,323 元；B 式 21,103×2×1.3%＝549 元
// 衛福部社會保險司問答（115-01-02 更新）：
// - 年資 35 年：A 式 8,850 元、B 式 9,602 元，採 B 式
// - 年資 15 年：A 式 6,107 元、B 式 4,115 元，採 A 式
describe('calculateNationalPension', () => {
  it('matches the BLI example: 2 years of coverage', () => {
    const result = calculateNationalPension(2, 0);
    expect(result.formulaA).toBe(4323);
    expect(result.formulaB).toBe(549);
    expect(result.formula).toBe('A 式');
    expect(result.monthly).toBe(4323);
    expect(result.annual).toBe(4323 * 12);
  });

  it('matches the MOHW example: 35 years uses B formula', () => {
    const result = calculateNationalPension(35, 0);
    expect(result.formulaA).toBe(8850);
    expect(result.formulaB).toBe(9602);
    expect(result.formula).toBe('B 式');
    expect(result.monthly).toBe(9602);
  });

  it('matches the MOHW example: 15 years uses A formula', () => {
    const result = calculateNationalPension(15, 0);
    expect(result.formulaA).toBe(6107);
    expect(result.formulaB).toBe(4115);
    expect(result.formula).toBe('A 式');
    expect(result.monthly).toBe(6107);
  });

  it('converts months into fractional years', () => {
    // 10 年 6 個月＝10.5 年：A＝21,103×10.5×0.65%+4,049＝5,489；B＝2,880
    const result = calculateNationalPension(10, 6);
    expect(result.years).toBeCloseTo(10.5, 8);
    expect(result.formulaA).toBe(5489);
    expect(result.formulaB).toBe(2881);
    expect(result.monthly).toBe(5489);
  });

  it('crosses over near 29.5 years: A wins below, B wins above', () => {
    expect(NATIONAL_PENSION_CROSSOVER_YEARS).toBeCloseTo(29.52, 2);
    const below = calculateNationalPension(29, 0);
    expect(below.formula).toBe('A 式');
    expect(below.formulaA).toBeGreaterThan(below.formulaB);
    const above = calculateNationalPension(30, 0);
    expect(above.formula).toBe('B 式');
    expect(above.formulaB).toBeGreaterThan(above.formulaA);
    // 29 年 6 個月（29.5 年）仍是 A 式較高，只差 3 元
    const edge = calculateNationalPension(29, 6);
    expect(edge.formula).toBe('A 式');
    expect(edge.formulaA - edge.formulaB).toBe(3);
  });

  it('forces B formula when already receiving a labor or civil-service annuity', () => {
    const result = calculateNationalPension(10, 0, true);
    expect(result.aFormulaBlocked).toBe(true);
    expect(result.formula).toBe('B 式');
    expect(result.monthly).toBe(result.formulaB);
    expect(result.formulaA).toBe(5421);
  });

  it('returns zero with no coverage years', () => {
    const result = calculateNationalPension(0, 0);
    expect(result).toEqual({
      years: 0, formulaA: 0, formulaB: 0, formula: '—',
      monthly: 0, annual: 0, aFormulaBlocked: false,
    });
  });

  it('treats invalid or negative input as zero, not as the A-formula addition', () => {
    expect(calculateNationalPension(NaN, 0).monthly).toBe(0);
    expect(calculateNationalPension(-5, 0).monthly).toBe(0);
    expect(calculateNationalPension(0, -3).monthly).toBe(0);
  });
});
