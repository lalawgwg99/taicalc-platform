import { describe, expect, it } from 'vitest';
import { calculateOvertime } from './overtime';
import { calculateHouseTax } from './houseTax';
import { calculateRentDeduction } from './rentDeduction';
import { calculateDeliveryIncome } from './deliveryIncome';

// 黃金值來源：每組皆以法規倍率／稅率與公式手算（見各段註解），非由程式輸出反推。
// 本檔鎖定 2026-12-20 自四支 Vue 元件抽出純函式時的既有行為（行為零改變）。

describe('加班費 overtime（勞基法第 24 條倍率；時薪精確值計算、結果四捨五入）', () => {
  // 基準：月薪 45,800 ÷ 240 小時 ＝ 時薪 190.8333…，顯示四捨五入 191。
  const base = { monthlySalary: 45_800, monthlyHours: 240 };

  it('平日 2 小時：190.8333 × 4/3 × 2 ＝ 508.89 → 509', () => {
    const r = calculateOvertime({ ...base, type: 'weekday', weekdayHours1: 2, weekdayHours2: 0 });
    expect(r.baseHourlyRate).toBe(191);
    expect(r.currentOvertimePay).toBe(509);
    expect(r.currentHours).toBe(2);
  });

  it('平日上限（邊界箝制）：輸入 5＋5 小時箝制為 2＋2，190.8333 ×（4/3×2＋5/3×2）＝190.8333×6＝1,145', () => {
    const r = calculateOvertime({ ...base, type: 'weekday', weekdayHours1: 5, weekdayHours2: 5 });
    expect(r.currentHours).toBe(4);
    expect(r.currentOvertimePay).toBe(1_145);
  });

  it('休息日：2＋4 小時 190.8333×（4/3×2＋5/3×4）＝1,781.11→1,781；滿 12 小時 190.8333×（4/3×2＋5/3×6＋8/3×4）＝4,452.78→4,453', () => {
    expect(calculateOvertime({ ...base, type: 'restday', restdayHours1: 2, restdayHours2: 4, restdayHours3: 0 })
      .currentOvertimePay).toBe(1_781);
    const max = calculateOvertime({ ...base, type: 'restday', restdayHours1: 2, restdayHours2: 6, restdayHours3: 4 });
    expect(max.currentHours).toBe(12);
    expect(max.currentOvertimePay).toBe(4_453);
  });

  it('國定假日：8 小時內加發 1 日工資 190.8333×8＝1,526.67→1,527（出勤 1 小時亦同）；再加超過 4 小時 190.8333×6＝1,145，合計 2,672', () => {
    expect(calculateOvertime({ ...base, type: 'holiday', holidayHours1: 8, holidayHours2: 0 })
      .currentOvertimePay).toBe(1_527);
    expect(calculateOvertime({ ...base, type: 'holiday', holidayHours1: 1, holidayHours2: 0 })
      .currentOvertimePay).toBe(1_527);
    expect(calculateOvertime({ ...base, type: 'holiday', holidayHours1: 8, holidayHours2: 4 })
      .currentOvertimePay).toBe(2_672);
  });

  it('邊界：換算基準 0 小時退回 240（同平日 2 小時 509）；月薪 0 則加班費 0、倍率顯示 —', () => {
    expect(calculateOvertime({ monthlySalary: 45_800, monthlyHours: 0, type: 'weekday', weekdayHours1: 2 })
      .currentOvertimePay).toBe(509);
    const zero = calculateOvertime({ monthlySalary: 0, monthlyHours: 240, type: 'weekday', weekdayHours1: 2 });
    expect(zero.currentOvertimePay).toBe(0);
    expect(zero.overtimeMultiple).toBe('—');
  });
});

describe('房屋稅 house-tax（房屋稅 2.0 財政部差別稅率基準；臺南依其自治條例 114/7/1）', () => {
  // 基準：評定現值 100 萬，稅額＝現值 × 稅率。
  const base = { assessedValue: 1_000_000, group: 'metro' as const, households: 2 };

  it('自住 1.2%：1,000,000 × 1.2% ＝ 12,000；單一自住 1.0% ＝ 10,000', () => {
    const self = calculateHouseTax({ ...base, usage: 'self' });
    expect(self.rate).toBe(1.2);
    expect(self.tax).toBe(12_000);
    expect(calculateHouseTax({ ...base, usage: 'single' }).tax).toBe(10_000);
  });

  it('五都非自住 2 戶 3.2%：1,000,000 × 3.2% ＝ 32,000，比自住多 20,000', () => {
    const r = calculateHouseTax({ ...base, usage: 'nonowner' });
    expect(r.rate).toBe(3.2);
    expect(r.tax).toBe(32_000);
    expect(r.extraVsSelf).toBe(20_000);
  });

  it('臺南非自住 2 戶 2.6%（與五都不同）＝ 26,000；其他縣市 1 戶 2.6% ＝ 26,000、2 戶 3.2% ＝ 32,000', () => {
    expect(calculateHouseTax({ ...base, group: 'tainan', usage: 'nonowner' }).tax).toBe(26_000);
    expect(calculateHouseTax({ ...base, group: 'nonmetro', usage: 'nonowner', households: 1 }).tax).toBe(26_000);
    expect(calculateHouseTax({ ...base, group: 'nonmetro', usage: 'nonowner', households: 2 }).tax).toBe(32_000);
  });

  it('出租達標級距：4 戶以內 1.5% ＝ 15,000；5～6 戶 2.0% ＝ 20,000；7 戶以上 2.4% ＝ 24,000', () => {
    expect(calculateHouseTax({ ...base, usage: 'rental', households: 4 }).tax).toBe(15_000);
    expect(calculateHouseTax({ ...base, usage: 'rental', households: 5 }).tax).toBe(20_000);
    expect(calculateHouseTax({ ...base, usage: 'rental', households: 7 }).tax).toBe(24_000);
  });

  it('邊界：現值 0 為無效（錯誤提示、稅額 0）；現值 20 億按 10 億上限計，自住 1,000,000,000 × 1.2% ＝ 12,000,000', () => {
    const invalid = calculateHouseTax({ ...base, assessedValue: 0, usage: 'self' });
    expect(invalid.assessedInvalid).toBe(true);
    expect(invalid.assessedError).toBe('請輸入房屋評定現值');
    expect(invalid.tax).toBe(0);
    const capped = calculateHouseTax({ ...base, assessedValue: 2_000_000_000, usage: 'self' });
    expect(capped.safeAssessed).toBe(1_000_000_000);
    expect(capped.tax).toBe(12_000_000);
  });
});

describe('租金特別扣除額 rent-deduction（所得稅法第 17 條：上限 18 萬、補助先減除、稅率 20% 以上排富）', () => {
  const base = {
    monthlyRent: 15_000, months: 12, subsidyMonthly: 0,
    rateMode: 'direct' as const, directRate: 0.12, netIncome: 800_000, raisePct: 5,
  };

  it('月租 15,000×12＝180,000 恰達上限，12% 省稅 180,000×12%＝21,600；漲租 5% 多付 9,000，淨效益 12,600，損益平衡漲幅 12.0%', () => {
    const r = calculateRentDeduction(base);
    expect(r.annualRent).toBe(180_000);
    expect(r.deduction).toBe(180_000);
    expect(r.taxSaved).toBe(21_600);
    expect(r.extraRentYear).toBe(9_000);
    expect(r.netBenefit).toBe(12_600);
    expect(r.breakevenPct).toBe(12);
  });

  it('月租 20,000×12＝240,000 超過上限，扣除額箝制 180,000，12% 省稅仍 21,600', () => {
    const r = calculateRentDeduction({ ...base, monthlyRent: 20_000 });
    expect(r.annualRent).toBe(240_000);
    expect(r.deduction).toBe(180_000);
    expect(r.taxSaved).toBe(21_600);
  });

  it('每月補助 5,000 先減除：（15,000−5,000）×12＝120,000，12% 省稅 14,400', () => {
    const r = calculateRentDeduction({ ...base, subsidyMonthly: 5_000 });
    expect(r.deductibleBase).toBe(120_000);
    expect(r.deduction).toBe(120_000);
    expect(r.taxSaved).toBe(14_400);
  });

  it('排富：邊際稅率 20% 不適用，扣除額照算 180,000 但省稅 0', () => {
    const r = calculateRentDeduction({ ...base, directRate: 0.2 });
    expect(r.excluded).toBe(true);
    expect(r.deduction).toBe(180_000);
    expect(r.taxSaved).toBe(0);
  });

  it('邊界：所得淨額 800,000 落 115 年度 12% 級距（610,000＜800,000≤1,380,000）省稅 21,600；月數 15 箝制 12；補助高於租金扣除額 0', () => {
    const byIncome = calculateRentDeduction({ ...base, rateMode: 'income' });
    expect(byIncome.marginalRate).toBe(0.12);
    expect(byIncome.taxSaved).toBe(21_600);
    const clamped = calculateRentDeduction({ ...base, months: 15 });
    expect(clamped.clampedMonths).toBe(12);
    expect(clamped.taxSaved).toBe(21_600);
    const overSubsidy = calculateRentDeduction({ ...base, subsidyMonthly: 20_000 });
    expect(overSubsidy.deduction).toBe(0);
    expect(overSubsidy.taxSaved).toBe(0);
  });
});

describe('外送收入 delivery-income（油錢＝里程÷油耗×油價；各項成本先四捨五入再加總）', () => {
  // 預設成本參數與元件一致：油價 30 元/L、油耗 35 km/L、保養 0.8 元/km。
  const base = {
    baseIncome: 60_000, incentive: 5_000, kilometers: 3_000, workHours: 200,
    gasPrice: 30, kmPerLiter: 35, maintenancePerKm: 0.8, insuranceMonthly: 2_000,
  };

  it('收入 65,000；油錢 3,000÷35×30＝2,571.43→2,571，保養 3,000×0.8＝2,400，保險 2,000，總成本 6,971，入袋 58,029', () => {
    const r = calculateDeliveryIncome(base);
    expect(r.grossIncome).toBe(65_000);
    expect(r.gasCost).toBe('2,571');
    expect(r.maintenanceTotal).toBe('2,400');
    expect(r.totalCostRaw).toBe(6_971);
    expect(r.netIncomeRaw).toBe(58_029);
    // 時薪 58,029÷200＝290.145→290；每公里 58,029÷3,000＝19.343→19.3；
    // 油錢佔比 2,571.43÷65,000＝3.96%→4%；利潤率 58,029÷65,000＝89.28%→89%；年入袋 58,029×12＝696,348
    expect(r.hourlyRate).toBe(290);
    expect(r.perKm).toBe(19.3);
    expect(r.fuelCostRatioDisplay).toBe('4%');
    expect(r.profitMarginDisplay).toBe('89%');
    expect(r.annualNetDisplay).toBe('696,348');
  });

  it('邊界：全零輸入入袋 0，時薪／每公里／百分比未定義顯示 —', () => {
    const r = calculateDeliveryIncome({ ...base, baseIncome: 0, incentive: 0, kilometers: 0, workHours: 0, insuranceMonthly: 0 });
    expect(r.netIncomeRaw).toBe(0);
    expect(r.hourlyDisplay).toBe('—');
    expect(r.perKmDisplay).toBe('—');
    expect(r.fuelCostRatioDisplay).toBe('—');
    expect(r.profitMarginDisplay).toBe('—');
  });

  it('入不敷出：收入 5,000、成本同基準 6,971，入袋 −1,971；時薪 −1,971÷200→−10，利潤率 −39%', () => {
    const r = calculateDeliveryIncome({ ...base, baseIncome: 5_000, incentive: 0 });
    expect(r.netIncomeRaw).toBe(-1_971);
    expect(r.hourlyDisplay).toBe('−$10');
    expect(r.perKmDisplay).toBe('−$0.7');
    expect(r.profitMarginDisplay).toBe('−39%');
  });

  it('邊界：油耗 0 不除以零、油錢 0，總成本 2,400＋2,000＝4,400，入袋 65,000−4,400＝60,600', () => {
    const r = calculateDeliveryIncome({ ...base, kmPerLiter: 0 });
    expect(r.gasCostRaw).toBe(0);
    expect(r.totalCostRaw).toBe(4_400);
    expect(r.netIncomeRaw).toBe(60_600);
  });

  it('邊界：負輸入全箝制為 0（負里程不變負成本），只剩獎勵 5,000 入袋', () => {
    const r = calculateDeliveryIncome({
      ...base, baseIncome: -60_000, kilometers: -3_000, workHours: -200, insuranceMonthly: -2_000,
    });
    expect(r.cKilometers).toBe(0);
    expect(r.totalCostRaw).toBe(0);
    expect(r.netIncomeRaw).toBe(5_000);
    expect(r.hourlyDisplay).toBe('—');
  });
});
