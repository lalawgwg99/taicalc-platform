import { describe, expect, it } from 'vitest';
import { calculateRentVsBuy } from './rentVsBuy';

// 預設值與合併前 RentVsBuy.vue 預設輸入（房價 1,200 萬、頭期 300 萬、利率 2%、
// 30 年、月租 25,000、比較 10 年、房價漲 3%、租金漲 2%、投資報酬 5%）逐一對照，
// 2026-12-07 合併驗算基準。
const defaults = {
  homePriceWan: 1200,
  downWan: 300,
  rate: 2,
  loanYears: 30,
  monthlyRent: 25_000,
  years: 10,
  homeAppr: 3,
  rentAppr: 2,
  investRate: 5,
};

describe('租 vs 買比較（合併自租金解析頁）', () => {
  it('預設輸入結果與合併前一致', () => {
    const r = calculateRentVsBuy(defaults);
    expect(Math.round(r.buyMonthly)).toBe(33_266);
    expect(Math.round(r.carryMonthly)).toBe(10_000);
    expect(Math.round(r.buyTotalMonthly)).toBe(43_266);
    expect(r.homeValue).toBe(16_126_997);
    expect(Math.round(r.remainingLoan)).toBe(3_615_314);
    expect(Math.round(r.buyNetAsset)).toBe(12_511_683);
    expect(r.downInvest).toBe(4_886_684);
    expect(r.rentNetAsset).toBe(4_886_684);
    expect(r.totalRentPaid).toBe(3_284_916);
    expect(Math.round(r.diff)).toBe(7_624_999);
  });

  it('利率 0 時月付為本金均攤、剩餘貸款線性遞減', () => {
    const r = calculateRentVsBuy({ ...defaults, rate: 0 });
    expect(r.buyMonthly).toBe(9_000_000 / 360);
    expect(r.remainingLoan).toBe(9_000_000 * (1 - 120 / 360));
  });

  it('頭期款等於房價時無貸款', () => {
    const r = calculateRentVsBuy({ ...defaults, downWan: 1200 });
    expect(r.loan).toBe(0);
    expect(r.buyMonthly).toBe(0);
    expect(r.remainingLoan).toBe(0);
  });

  it('租金不漲時總租金為年租金 × 年數', () => {
    const r = calculateRentVsBuy({ ...defaults, rentAppr: 0 });
    expect(r.totalRentPaid).toBe(25_000 * 12 * 10);
  });
});
