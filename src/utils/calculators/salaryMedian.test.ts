import { describe, expect, it } from 'vitest';

import {
  SALARY_MEDIAN_AGE_GROUPS,
  SALARY_MEDIAN_YEAR,
  formatSalaryMedianLine,
  getSalaryMedianAgeGroup,
  medianMonthlyWan,
  toWan,
} from './salaryMedian';

describe('salaryMedian（同齡薪資中位數對照）', () => {
  it('資料年度為 114 年（主計總處 2026-11-30 發布的新版）', () => {
    expect(SALARY_MEDIAN_YEAR).toBe(114);
  });

  it('六個年齡組中位數與主計總處 114 年表 6（全體受僱員工）逐筆一致', () => {
    const got = Object.fromEntries(
      SALARY_MEDIAN_AGE_GROUPS.map((g) => [g.id, g.medianAnnualWan]),
    );
    expect(got).toEqual({
      under25: 38.7,
      'age25-29': 53.8,
      'age30-39': 60.0,
      'age40-49': 63.4,
      'age50-64': 59.7,
      age65plus: 45.3,
    });
  });

  it('月均＝年薪÷12，一位小數', () => {
    expect(medianMonthlyWan(60.0)).toBe('5.0');
    expect(medianMonthlyWan(38.7)).toBe('3.2');
    expect(medianMonthlyWan(53.8)).toBe('4.5');
    expect(medianMonthlyWan(63.4)).toBe('5.3');
    expect(medianMonthlyWan(59.7)).toBe('5.0');
    expect(medianMonthlyWan(45.3)).toBe('3.8');
  });

  it('30–39 歲對照行：只並列中位數與使用者年薪，不寫判決句、不寫排名', () => {
    const group = getSalaryMedianAgeGroup('age30-39')!;
    // 預設月薪 50,000、年終 2 個月 → 稅前年薪 700,000
    const line = formatSalaryMedianLine(group, 700000);
    expect(line).toBe(
      '30–39 歲受僱員工全年總薪資中位數約 60.0 萬元（月均約 5.0 萬），你的月薪加年終換算成年薪約 70.0 萬元（稅前）。',
    );
    expect(line).not.toMatch(/低於|高於|贏過|排名|%|百分/);
  });

  it('未填月薪時只寫中位數那句', () => {
    const group = getSalaryMedianAgeGroup('under25')!;
    expect(formatSalaryMedianLine(group, 0)).toBe(
      '未滿 25 歲受僱員工全年總薪資中位數約 38.7 萬元（月均約 3.2 萬）。',
    );
  });

  it('未知年齡組回 null，不顯示對照行', () => {
    expect(getSalaryMedianAgeGroup(null)).toBeNull();
    expect(getSalaryMedianAgeGroup(undefined)).toBeNull();
    // @ts-expect-error 刻意傳非法 id
    expect(getSalaryMedianAgeGroup('age35')).toBeNull();
  });

  it('toWan：金額換萬元一位小數，負值與非數字歸零', () => {
    expect(toWan(720000)).toBe('72.0');
    expect(toWan(0)).toBe('0.0');
    expect(toWan(-5)).toBe('0.0');
    expect(toWan(NaN)).toBe('0.0');
  });
});
