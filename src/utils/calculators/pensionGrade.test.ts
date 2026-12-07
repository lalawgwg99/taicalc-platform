import { describe, expect, it } from 'vitest';
import { getPensionGrade, PENSION_GRADES } from './pensionGrade';

describe('getPensionGrade', () => {
  it('uses the official 115-year 62-grade table', () => {
    // 勞保局 115 年月提繳工資分級表共 62 級；第 21 級 25,250、第 24 級 28,590、第 25 級 29,500
    expect(PENSION_GRADES).toHaveLength(62);
    expect(getPensionGrade(25220)).toBe(25250);
    expect(getPensionGrade(25251)).toBe(26400);
    expect(getPensionGrade(28000)).toBe(28590);
    expect(getPensionGrade(28590)).toBe(28590);
    expect(getPensionGrade(28591)).toBe(29500);
  });

  it('maps salary to the next grade up, not the raw salary', () => {
    // 月薪 45,000 元對應提繳工資 45,800 元（勞保局舉例）；自提 6% 為每月 2,748 元
    expect(getPensionGrade(45000)).toBe(45800);
    expect(getPensionGrade(50000)).toBe(50600);
    expect(getPensionGrade(29500)).toBe(29500);
    expect(getPensionGrade(45800)).toBe(45800);
    expect(getPensionGrade(45801)).toBe(48200);
  });

  it('clamps to the grade range', () => {
    expect(getPensionGrade(1000)).toBe(1500);
    expect(getPensionGrade(200000)).toBe(150000);
  });
});
