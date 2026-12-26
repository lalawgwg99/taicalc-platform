import { describe, expect, it } from 'vitest';

import {
  calculateNetBonus,
  calculateSuppFee,
  calculateSuppThreshold,
  calculateWithholdingTax
} from './yearEndBonus';

// 手算驗算（投保金額皆以 45,800 元為例，補充保費門檻 45,800 × 4 = 183,200 元）：
// 案例 1：年終 80,000（未達起扣點）→ 預扣 0、補充保費 0、實拿 80,000
// 案例 2：年終 100,000 → 預扣 100,000 × 5% = 5,000、補充保費 0、實拿 95,000
// 案例 3：年終 250,000 → 預扣 12,500、補充保費 (250,000 − 183,200) × 2.11% = 66,800 × 2.11% = 1,409.48 → 1,409、實拿 236,091
describe('calculateWithholdingTax', () => {
  it('案例 1：年終 80,000 未達起扣點，免預扣', () => {
    expect(calculateWithholdingTax(80000)).toBe(0);
  });

  it('案例 2：年終 100,000 預扣 5,000', () => {
    expect(calculateWithholdingTax(100000)).toBe(5000);
  });

  it('案例 3：年終 250,000 預扣 12,500', () => {
    expect(calculateWithholdingTax(250000)).toBe(12500);
  });

  it('邊界：90,500 免扣、90,501 扣 4,525（90,501 × 5% = 4,525.05 四捨五入）', () => {
    expect(calculateWithholdingTax(90500)).toBe(0);
    expect(calculateWithholdingTax(90501)).toBe(4525);
  });

  it('0、負數、NaN 一律回 0', () => {
    expect(calculateWithholdingTax(0)).toBe(0);
    expect(calculateWithholdingTax(-1000)).toBe(0);
    expect(calculateWithholdingTax(NaN)).toBe(0);
  });
});

describe('calculateSuppFee', () => {
  it('補充保費門檻：投保金額 45,800 × 4 = 183,200', () => {
    expect(calculateSuppThreshold(45800)).toBe(183200);
  });

  it('案例 1、2：年終未超過門檻，補充保費為 0', () => {
    expect(calculateSuppFee(80000, 45800)).toBe(0);
    expect(calculateSuppFee(100000, 45800)).toBe(0);
  });

  it('案例 3：年終 250,000 超過 66,800，補充保費 1,409', () => {
    expect(calculateSuppFee(250000, 45800)).toBe(1409);
  });

  it('邊界：剛好等於門檻不扣；年終 200,000 超過 16,800，補充保費 354', () => {
    expect(calculateSuppFee(183200, 45800)).toBe(0);
    expect(calculateSuppFee(200000, 45800)).toBe(354);
  });

  it('0、負數、NaN 獎金一律回 0；投保金額為 0（未填）時補充保費為 0，不按全額計費', () => {
    expect(calculateSuppFee(0, 45800)).toBe(0);
    expect(calculateSuppFee(250000, 0)).toBe(0);
    expect(calculateSuppFee(NaN, 45800)).toBe(0);
  });
});

describe('calculateSuppFee 全年累計（投保金額 45,800，門檻 183,200）', () => {
  it('已領 100,000＋本次 100,000：累計 200,000 超 16,800，補充保費 354（單筆估會誤算為 0）', () => {
    expect(calculateSuppFee(100000, 45800, 100000)).toBe(354);
  });

  it('已領 150,000＋本次 100,000：累計 250,000 超 66,800，補充保費 1,409', () => {
    expect(calculateSuppFee(100000, 45800, 150000)).toBe(1409);
  });

  it('費基不超過本次給付：已領 500,000＋本次 100,000，費基取 100,000，補充保費 2,110', () => {
    expect(calculateSuppFee(100000, 45800, 500000)).toBe(2110);
  });

  it('月薪 8 萬情境：已領 300,000＋本次 100,000（投保 80,200，門檻 320,800），超 79,200，補充保費 1,671', () => {
    expect(calculateSuppFee(100000, 80200, 300000)).toBe(1671);
    expect(calculateNetBonus(400000, 80200)).toBe(378329);
    expect(calculateNetBonus(150000, 50600)).toBe(142500);
  });

  it('其他獎金為 0 時與舊行為一致', () => {
    expect(calculateSuppFee(250000, 45800, 0)).toBe(1409);
    expect(calculateSuppFee(100000, 45800, 0)).toBe(0);
  });

  it('單次費基上限 1,000 萬：年終 2,000 萬補充保費封頂 211,000（不是 418,135）', () => {
    expect(calculateSuppFee(20000000, 45800)).toBe(211000);
    expect(calculateNetBonus(20000000, 45800)).toBe(20000000 - 1000000 - 211000);
  });

  it('其他獎金負數、NaN 一律當 0', () => {
    expect(calculateSuppFee(100000, 45800, -50000)).toBe(0);
    expect(calculateSuppFee(100000, 45800, NaN)).toBe(0);
  });
});

describe('calculateNetBonus', () => {
  it('案例 1：80,000 全拿', () => {
    expect(calculateNetBonus(80000, 45800)).toBe(80000);
  });

  it('案例 2：100,000 − 5,000 = 95,000', () => {
    expect(calculateNetBonus(100000, 45800)).toBe(95000);
  });

  it('案例 3：250,000 − 12,500 − 1,409 = 236,091', () => {
    expect(calculateNetBonus(250000, 45800)).toBe(236091);
  });

  it('90,501 魔咒：實拿 85,976，比 90,500 全拿少 4,524', () => {
    expect(calculateNetBonus(90501, 45800)).toBe(85976);
    expect(calculateNetBonus(90500, 45800)).toBe(90500);
  });

  it('全年累計：已領 100,000＋本次 100,000，100,000 − 5,000 − 354 = 94,646', () => {
    expect(calculateNetBonus(100000, 45800, 100000)).toBe(94646);
  });
});

describe('2026-12-07 稽核回歸：投保金額未填', () => {
  it('投保金額 0 或負數時補充保費為 0，不按全額扣', () => {
    expect(calculateSuppFee(250000, 0, 0)).toBe(0);
    expect(calculateSuppFee(250000, -45800, 0)).toBe(0);
    expect(calculateNetBonus(250000, 0)).toBe(237500);
  });
});
