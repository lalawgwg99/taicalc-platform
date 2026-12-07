import { describe, expect, it } from 'vitest';
import { calculateRentCost, estimateRentSubsidy, hasValidRent } from './rentCost';

// 預設值與合併前 RentCostCalculator.vue 預設輸入（月租 15,000、押金 2 個月、
// 租期 12 個月、管理費 1,000、水電 1,000）逐一對照，2026-12-07 合併驗算基準。
describe('租金負擔試算（合併自租金解析頁）', () => {
  it('預設輸入結果與合併前一致', () => {
    const r = calculateRentCost({
      monthlyRent: 15_000,
      depositMonths: 2,
      leaseMonths: 12,
      managementFee: 1_000,
      electricityFee: 1_000,
    });
    expect(r.actualMonthly).toBe(17_000);
    expect(r.depositTotal).toBe(30_000);
    expect(r.depositCostAnnual).toBe(510);
    expect(r.totalCost).toBe(204_000);
    expect(r.firstMonthTotal).toBe(47_000);
  });

  it('補貼估算：台北單身未滿 40 歲（3,000 × 1.2）', () => {
    expect(estimateRentSubsidy('Taipei', 'SingleL40', 15_000)).toBe(3_600);
  });

  it('補貼不超過實際租金（核實補貼原則）', () => {
    expect(estimateRentSubsidy('Taipei', 'Baby2026_3', 5_000)).toBe(5_000);
  });

  it('未知縣市／身分退回預設級距', () => {
    expect(estimateRentSubsidy('Nowhere', 'Unknown', 15_000)).toBe(2_000);
  });

  it('月租 0 或非數字視為未填', () => {
    expect(hasValidRent(0)).toBe(false);
    expect(hasValidRent(Number.NaN)).toBe(false);
    expect(hasValidRent(15_000)).toBe(true);
  });
});
