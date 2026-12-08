import { describe, expect, it } from 'vitest';

import {
  NON_SUMMER_ELECTRICITY_RATES,
  SUMMER_ELECTRICITY_RATES,
  calcApplianceReplacementSavings,
  calcElectricityCostSummary,
  estimateAcInputKw,
  estimateAcMonthlyKwh
} from './electricity';

describe('electricity calculator rules', () => {
  it('applies current non-summer tier pricing for 300 kWh (Taipower rounding: tiers to 0.1, total to integer)', () => {
    const summary = calcElectricityCostSummary(300, NON_SUMMER_ELECTRICITY_RATES);

    expect(summary.energyCharge).toBe(620);
    expect(summary.minimumChargeApplied).toBe(0);
    expect(summary.totalCost).toBe(620);
  });

  it('truncates tier amounts below the 角位 instead of rounding (Taipower 營業規章施行細則）', () => {
    // 夏月 127 度：120×1.78=213.6；7×2.55=17.85 分位捨去為 17.8 → 合計 231.4 → 231 元。
    // 若誤用四捨五入至角會得到 232 元（2026-12-08 Gemini 審查指出、已對台電規章核實）。
    const summary = calcElectricityCostSummary(127, SUMMER_ELECTRICITY_RATES);
    expect(summary.tiers[1].cost).toBe(17.8);
    expect(summary.totalCost).toBe(231);
  });

  it('keeps exact-角 tier amounts intact despite float error (500 kWh non-summer)', () => {
    // 210×2.26=474.6 在浮點為 474.5999…，捨去邏輯不可誤殺為 474.5。
    const summary = calcElectricityCostSummary(500, NON_SUMMER_ELECTRICITY_RATES);
    expect(summary.tiers[1].cost).toBe(474.6);
    expect(summary.totalCost).toBe(1220);
  });

  it('guards non-finite kWh input', () => {
    const summary = calcElectricityCostSummary(Infinity, NON_SUMMER_ELECTRICITY_RATES);
    expect(Number.isFinite(summary.totalCost)).toBe(true);
  });

  it('applies current summer tier pricing for 300 kWh', () => {
    const summary = calcElectricityCostSummary(300, SUMMER_ELECTRICITY_RATES);

    expect(summary.totalCost).toBe(673);
  });

  it('enforces the monthly minimum charge for low usage', () => {
    const summary = calcElectricityCostSummary(30, NON_SUMMER_ELECTRICITY_RATES);

    expect(summary.energyCharge).toBe(53);
    expect(summary.minimumChargeApplied).toBe(47);
    expect(summary.totalCost).toBe(100);
  });

  it('charges the monthly minimum at zero usage (Taipower minimum consumption)', () => {
    const summary = calcElectricityCostSummary(0, NON_SUMMER_ELECTRICITY_RATES);

    expect(summary.tiers).toEqual([]);
    expect(summary.energyCharge).toBe(0);
    expect(summary.minimumChargeApplied).toBe(100);
    expect(summary.totalCost).toBe(100);
  });

  it('converts BTU/h and COP to estimated input power', () => {
    const inputKw = estimateAcInputKw({
      mode: 'btu',
      btuPerHour: 12000,
      efficiencyValue: 4
    });

    expect(inputKw).toBeCloseTo(0.879, 3);
    expect(estimateAcMonthlyKwh(inputKw, 8)).toBe(211);
  });
});

describe('appliance replacement savings（換機省多少）', () => {
  it('fridge preset: 550 → 300 kWh saves 250 kWh and NT$444/year', () => {
    // 月均 45.83 度電費 82 元、25 度電費 45 元（皆第 1 級距 1.78 元/度）→ 月省 37 元 × 12
    const result = calcApplianceReplacementSavings(550, 300);

    expect(result.savedKwhPerYear).toBe(250);
    expect(result.savedCostPerYear).toBe(444);
    expect(result.savedCost10Years).toBe(4440);
    expect(result.isSaving).toBe(true);
  });

  it('AC preset: 1100 → 650 kWh saves 450 kWh and NT$804/year', () => {
    // 月均 91.67 度電費 163 元、54.17 度電費 96 元 → 月省 67 元 × 12
    const result = calcApplianceReplacementSavings(1100, 650);

    expect(result.savedKwhPerYear).toBe(450);
    expect(result.savedCostPerYear).toBe(804);
    expect(result.savedCost10Years).toBe(8040);
    expect(result.isSaving).toBe(true);
  });

  it('blends 8 non-summer + 4 summer months when tiers differ by season', () => {
    // 月均 200 度：非夏月 394 元、夏月 418 元；月均 100 度：178 元
    // 年省 = (394-178)×8 + (418-178)×4 = 2,688 元
    const result = calcApplianceReplacementSavings(2400, 1200);

    expect(result.savedKwhPerYear).toBe(1200);
    expect(result.savedCostPerYear).toBe(2688);
  });

  it('reports no saving when the new appliance uses more', () => {
    const result = calcApplianceReplacementSavings(300, 550);

    expect(result.savedKwhPerYear).toBe(-250);
    expect(result.savedCostPerYear).toBe(0);
    expect(result.savedCost10Years).toBe(0);
    expect(result.isSaving).toBe(false);
  });

  it('handles zero and non-finite inputs without NaN', () => {
    const zero = calcApplianceReplacementSavings(0, 0);
    expect(zero.savedKwhPerYear).toBe(0);
    expect(zero.savedCostPerYear).toBe(0);
    expect(zero.isSaving).toBe(false);

    const nan = calcApplianceReplacementSavings(Number.NaN, Infinity);
    expect(Number.isFinite(nan.savedCostPerYear)).toBe(true);
    expect(Number.isFinite(nan.savedKwhPerYear)).toBe(true);
  });
});
