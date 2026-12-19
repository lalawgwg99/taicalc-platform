import { describe, expect, it } from 'vitest';
import { acTaxRefund, calculateAirconSizing, cspfThresholds } from './airconSizing';

// 係數來源（2026-12-07 查證）：
// - 每坪 0.5–0.6 kW 為台灣選購彙整經驗值；西曬、頂樓各 +20%（10–20% 區間取上緣）。
// - 1 RT＝3.517 kW（12,000 BTU/h ÷ 3,412.14）。
// - CSPF 2025 分級基準（分離式氣冷）：≤4.0kW 1 級 ≥6.23、3 級下限 5.16；
//   4.0–7.1kW 1 級 ≥5.60、3 級下限 4.68；7.1–10.0kW 1 級 ≥5.37、3 級下限 4.49。
// - 年耗電＝能力 ÷ CSPF × 年運轉時數（標示標準 1,200 小時＝預設 8 小時×5 個月×30 天）。
// - 貨物稅退稅（財政部稅額表）：冷暖氣機 <3.6kW → 1,600 元；≥3.6kW → 2,000 元。

describe('acTaxRefund 貨物稅退稅級距', () => {
  it('3.6kW 以下退 1,600，3.6kW 以上退 2,000', () => {
    expect(acTaxRefund(2.8)).toBe(1600);
    expect(acTaxRefund(3.59)).toBe(1600);
    expect(acTaxRefund(3.6)).toBe(2000);
    expect(acTaxRefund(7.2)).toBe(2000);
  });

  it('能力 0 或負數不退稅、不 NaN', () => {
    expect(acTaxRefund(0)).toBe(0);
    expect(acTaxRefund(-1)).toBe(0);
    expect(acTaxRefund(Number.NaN)).toBe(0);
  });
});

describe('cspfThresholds 2025 分級基準', () => {
  it('依額定冷氣能力分帶', () => {
    expect(cspfThresholds(2.8)).toEqual({ grade1: 6.23, grade3: 5.16 });
    expect(cspfThresholds(4.0)).toEqual({ grade1: 6.23, grade3: 5.16 });
    expect(cspfThresholds(5.0)).toEqual({ grade1: 5.60, grade3: 4.68 });
    expect(cspfThresholds(7.2)).toEqual({ grade1: 5.37, grade3: 4.49 });
    expect(cspfThresholds(12.0)).toEqual({ grade1: 5.18, grade3: 4.35 });
    // 高於 14.0kW 另有一帶：1 級 ≥5.03、3 級下限 4.22（附表五）
    expect(cspfThresholds(20.0)).toEqual({ grade1: 5.03, grade3: 4.22 });
  });
});

describe('calculateAirconSizing 建議能力區間', () => {
  it('5 坪臥室無加成：區間 2.5–3.0 kW，含 2.8 kW 級，建議級距 2.8', () => {
    const r = calculateAirconSizing({ ping: 5 });
    expect(r.hasInput).toBe(true);
    expect(r.rangeLowKw).toBe(2.5);
    expect(r.rangeHighKw).toBe(3.0);
    expect(r.rangeLowKw).toBeLessThanOrEqual(2.8);
    expect(r.rangeHighKw).toBeGreaterThanOrEqual(2.8);
    expect(r.suggestedSizeKw).toBe(2.8);
    // 噸數：2.5÷3.517≈0.71、3.0÷3.517≈0.85、2.8÷3.517≈0.80
    expect(r.rangeLowRt).toBe(0.71);
    expect(r.rangeHighRt).toBe(0.85);
    expect(r.suggestedSizeRt).toBe(0.8);
  });

  it('西曬＋頂樓加成後區間上移：5 坪 → 3.6–4.32 kW，建議 4.1 級', () => {
    const base = calculateAirconSizing({ ping: 5 });
    const boosted = calculateAirconSizing({ ping: 5, westSun: true, topFloor: true });
    expect(boosted.factor).toBe(1.44);
    expect(boosted.rangeLowKw).toBe(3.6);
    expect(boosted.rangeHighKw).toBe(4.3);
    expect(boosted.rangeLowKw).toBeGreaterThan(base.rangeLowKw);
    expect(boosted.suggestedSizeKw).toBe(4.1);
  });

  it('客廳係數 1.1：8 坪客廳區間 4.4–5.28 kW，建議 5.0 級', () => {
    const r = calculateAirconSizing({ ping: 8, roomType: 'living' });
    expect(r.rangeLowKw).toBe(4.4);
    expect(r.rangeHighKw).toBe(5.3);
    expect(r.suggestedSizeKw).toBe(5.0);
  });

  it('坪數過大超過最大級距：標記 oversize、不硬湊單台', () => {
    const r = calculateAirconSizing({ ping: 30, roomType: 'open' });
    expect(r.oversize).toBe(true);
    expect(r.suggestedSizeKw).toBeNull();
  });

  it('0 坪防呆：無輸入、全部歸零不 NaN', () => {
    const r = calculateAirconSizing({ ping: 0 });
    expect(r.hasInput).toBe(false);
    expect(r.rangeLowKw).toBe(0);
    expect(r.grade1YearKwh).toBe(0);
    expect(r.grade1YearCost).toBe(0);
    expect(r.taxRefund).toBe(0);
    expect(r.subsidy).toBe(0);
    expect(Number.isNaN(r.savedCostPerYear)).toBe(false);
  });
});

describe('calculateAirconSizing 年耗電與年電費', () => {
  // 預設 8 小時×5 個月×30 天＝1,200 小時（與能源標示年運轉時數相同）
  // 2.8kW：1 級年耗電＝2.8÷6.23×1200≈539 度；3 級＝2.8÷5.16×1200≈651 度
  // 年電費（月均度數單獨計價，4 夏月＋1 非夏月）：
  // 1 級月均 107.9 度→每月 192 元→年 960 元；
  // 3 級月均 130.2 度→夏月 240 元、非夏月 237 元→年 1,197 元；年省 237 元
  it('5 坪預設：1 級年耗電 539 度、年電費 960 元；對 3 級年省 112 度／237 元', () => {
    const r = calculateAirconSizing({ ping: 5 });
    expect(r.annualHours).toBe(1200);
    expect(r.grade1YearKwh).toBe(539);
    expect(r.grade3YearKwh).toBe(651);
    expect(r.grade1YearCost).toBe(960);
    expect(r.grade3YearCost).toBe(1197);
    expect(r.savedKwhPerYear).toBe(112);
    expect(r.savedCostPerYear).toBe(237);
    expect(r.savedCost10Years).toBe(2370);
  });

  it('使用時數加倍，年耗電約加倍', () => {
    const doubled = calculateAirconSizing({ ping: 5, hoursPerDay: 16 });
    // 2.8÷6.23×2400≈1078.7→1079（未四捨五入前恰為兩倍）
    expect(doubled.grade1YearKwh).toBe(1079);
  });

  it('使用月數 0：年耗電與年電費為 0，不 NaN', () => {
    const r = calculateAirconSizing({ ping: 5, monthsPerYear: 0 });
    expect(r.grade1YearKwh).toBe(0);
    expect(r.grade1YearCost).toBe(0);
  });
});

describe('calculateAirconSizing 補助與淨價', () => {
  it('2.8 級（<3.6kW）：退稅 1,600＋補助 3,000，淨價＝價格−4,600', () => {
    const r = calculateAirconSizing({ ping: 5, modelPrice: 30000 });
    expect(r.taxRefund).toBe(1600);
    expect(r.subsidy).toBe(3000);
    expect(r.totalSavings).toBe(4600);
    expect(r.netPrice).toBe(25400);
  });

  it('4.1 級（≥3.6kW）：退稅 2,000，合計省 5,000', () => {
    const r = calculateAirconSizing({ ping: 5, westSun: true, topFloor: true, modelPrice: 42000 });
    expect(r.taxRefund).toBe(2000);
    expect(r.totalSavings).toBe(5000);
    expect(r.netPrice).toBe(37000);
  });

  it('無舊機回收：補助 0，只剩退稅', () => {
    const r = calculateAirconSizing({ ping: 5, modelPrice: 30000, tradeIn: false });
    expect(r.subsidy).toBe(0);
    expect(r.totalSavings).toBe(1600);
    expect(r.netPrice).toBe(28400);
  });

  it('未輸入機型價格：淨價為 null，不顯示假價格', () => {
    const r = calculateAirconSizing({ ping: 5 });
    expect(r.netPrice).toBeNull();
    expect(r.totalSavings).toBe(4600);
  });

  it('價格低於可省金額：淨價箝制為 0 不為負', () => {
    const r = calculateAirconSizing({ ping: 5, modelPrice: 3000 });
    expect(r.netPrice).toBe(0);
  });
});
