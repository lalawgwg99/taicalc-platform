import { describe, expect, it } from 'vitest';

import {
  calcWaterBill,
  type WaterBillInput
} from './waterBill';

const taiwanBase: WaterBillInput = {
  supplier: 'taiwan',
  cycle: 'bimonthly',
  usageM3: 0,
  meterMm: 20,
  sewerConnected: false,
  sewerRatePerM3: 5,
  cleaningRatePerM3: 0
};

const taipeiBase: WaterBillInput = {
  supplier: 'taipei',
  cycle: 'monthly',
  usageM3: 0,
  meterMm: 20,
  sewerConnected: false,
  sewerRatePerM3: 5,
  cleaningRatePerM3: 0
};

describe('water bill — 台水四段費率', () => {
  it('matches the official worked example: 隔月抄表 110 度、20mm、無代徵', () => {
    // 台水官網「抄表計費」原文例：隔月抄表實用 110 度
    // ＝20×7.35＋40×9.45＋40×11.55＋10×12.075＝1107.75 元
    // 基本費 35.7×2＝71.4；回饋費＝(1107.75÷1.05)×5%＝52.75→52.8（角以下四捨五入）
    const result = calcWaterBill({ ...taiwanBase, usageM3: 110 });

    expect(result.usageCharge).toBe(1107.75);
    expect(result.basicFee).toBe(71.4);
    expect(result.rebateFee).toBe(52.8);
    expect(result.sewerFee).toBe(0);
    expect(result.cleaningFee).toBe(0);
    expect(result.total).toBe(1232);
    expect(result.monthlyAverage).toBe(616);
  });

  it('applies monthly tiers + user-entered levies: 每月 30 度、清除 3.7、污水 5', () => {
    // 用水費 10×7.35＋20×9.45＝262.5；基本費 35.7；回饋 (262.5÷1.05)×5%＝12.5
    // 清除 3.7×30＝111；污水 5×30＝150；合計 571.7→572
    const result = calcWaterBill({
      ...taiwanBase,
      cycle: 'monthly',
      usageM3: 30,
      sewerConnected: true,
      cleaningRatePerM3: 3.7
    });

    expect(result.usageCharge).toBe(262.5);
    expect(result.basicFee).toBe(35.7);
    expect(result.rebateFee).toBe(12.5);
    expect(result.cleaningFee).toBe(111);
    expect(result.sewerFee).toBe(150);
    expect(result.total).toBe(572);
  });

  it('charges the first tier only at 10 度、13mm、無代徵', () => {
    // 用水費 10×7.35＝73.5；基本費 17.85；回饋 (73.5÷1.05)×5%＝3.5；合計 94.85→95
    const result = calcWaterBill({
      ...taiwanBase,
      cycle: 'monthly',
      usageM3: 10,
      meterMm: 13
    });

    expect(result.usageCharge).toBe(73.5);
    expect(result.basicFee).toBe(17.85);
    expect(result.rebateFee).toBe(3.5);
    expect(result.total).toBe(95);
  });

  it('enters the fourth tier at 51 度（每月）', () => {
    // 用水費 73.5＋189＋231＋12.075＝505.575；回饋 (505.575÷1.05)×5%＝24.075→24.1
    // 合計 505.575＋35.7＋24.1＝565.375→565
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 51 });

    expect(result.usageCharge).toBe(505.575);
    expect(result.rebateFee).toBe(24.1);
    expect(result.total).toBe(565);
    expect(result.tierStatus.index).toBe(4);
    expect(result.tierStatus.degreesToNext).toBeNull();
  });

  it('still charges the basic fee at zero usage', () => {
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 0 });

    expect(result.usageCharge).toBe(0);
    expect(result.basicFee).toBe(35.7);
    expect(result.rebateFee).toBe(0);
    expect(result.total).toBe(36);
  });

  it('doubles the basic fee for bimonthly billing', () => {
    const monthly = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 0 });
    const bimonthly = calcWaterBill({ ...taiwanBase, cycle: 'bimonthly', usageM3: 0 });

    expect(monthly.basicFee).toBe(35.7);
    expect(bimonthly.basicFee).toBe(71.4);
  });
});

describe('water bill — 北水五級費率', () => {
  it('matches the official worked example: 每月 25 度、20mm、有污水下水道', () => {
    // 北水官網常見問答原文例：用水費 6.7×25−34＝133.5→134；
    // 基本費 68；回饋費 0.5×25＝12.5→13；污水 5×25＝125；合計 340
    const result = calcWaterBill({ ...taipeiBase, usageM3: 25, sewerConnected: true });

    expect(result.usageCharge).toBe(134);
    expect(result.basicFee).toBe(68);
    expect(result.rebateFee).toBe(13);
    expect(result.sewerFee).toBe(125);
    expect(result.total).toBe(340);
  });

  it('charges the first tier only at 20 度、13mm、無污水', () => {
    // 用水費 20×5＝100；基本費 17；回饋 0.5×20＝10；合計 127
    const result = calcWaterBill({ ...taipeiBase, usageM3: 20, meterMm: 13 });

    expect(result.usageCharge).toBe(100);
    expect(result.basicFee).toBe(17);
    expect(result.rebateFee).toBe(10);
    expect(result.total).toBe(127);
  });

  it('applies the second tier at 60 度、有污水', () => {
    // 用水費 20×5＋40×6.7＝368；基本費 68；回饋 30；污水 300；合計 766
    const result = calcWaterBill({ ...taipeiBase, usageM3: 60, sewerConnected: true });

    expect(result.usageCharge).toBe(368);
    expect(result.rebateFee).toBe(30);
    expect(result.sewerFee).toBe(300);
    expect(result.total).toBe(766);
  });

  it('enters the third tier at 61 度（四捨五入到元）', () => {
    // 用水費 20×5＋40×6.7＋1×8.5＝376.5→377；回饋 0.5×61＝30.5→31；
    // 污水 305；合計 377＋68＋31＋305＝781
    const result = calcWaterBill({ ...taipeiBase, usageM3: 61, sewerConnected: true });

    expect(result.usageCharge).toBe(377);
    expect(result.rebateFee).toBe(31);
    expect(result.total).toBe(781);
  });

  it('doubles tiers and basic fee for bimonthly billing: 隔月 50 度', () => {
    // 隔月級距 1-40 度 5.0、41-120 度 6.7：用水費 40×5＋10×6.7＝267；
    // 基本費 68×2＝136；回饋 25；污水 250；合計 678；月均 339
    const result = calcWaterBill({
      ...taipeiBase,
      cycle: 'bimonthly',
      usageM3: 50,
      sewerConnected: true
    });

    expect(result.usageCharge).toBe(267);
    expect(result.basicFee).toBe(136);
    expect(result.rebateFee).toBe(25);
    expect(result.total).toBe(678);
    expect(result.monthlyAverage).toBe(339);
  });

  it('proves bimonthly tiers double: 隔月 40 度全在第一級', () => {
    const bimonthly = calcWaterBill({ ...taipeiBase, cycle: 'bimonthly', usageM3: 40 });
    const monthly = calcWaterBill({ ...taipeiBase, cycle: 'monthly', usageM3: 40 });

    expect(bimonthly.usageCharge).toBe(200);
    expect(monthly.usageCharge).toBe(234);
  });
});

describe('water bill — 級距跳段提醒', () => {
  it('台水每月 30 度落在第二段，再多 1 度跳第三段', () => {
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 30 });

    expect(result.tierStatus.index).toBe(2);
    expect(result.tierStatus.label).toBe('第二段');
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(11.55);
  });

  it('台水每月 10 度落在第一段，再多 1 度跳第二段', () => {
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 10 });

    expect(result.tierStatus.index).toBe(1);
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(9.45);
  });

  it('台水每月 50 度落在第三段，再多 1 度跳第四段', () => {
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: 50 });

    expect(result.tierStatus.index).toBe(3);
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(12.075);
  });

  it('北水每月 20 度落在第一段，再多 1 度跳第二段', () => {
    const result = calcWaterBill({ ...taipeiBase, usageM3: 20 });

    expect(result.tierStatus.index).toBe(1);
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(6.7);
  });

  it('北水每月 60 度落在第二段，再多 1 度跳第三段', () => {
    const result = calcWaterBill({ ...taipeiBase, usageM3: 60 });

    expect(result.tierStatus.index).toBe(2);
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(8.5);
  });

  it('北水每月 200 度落在第三段，再多 1 度跳第四段', () => {
    const result = calcWaterBill({ ...taipeiBase, usageM3: 200 });

    expect(result.tierStatus.index).toBe(3);
    expect(result.tierStatus.degreesToNext).toBe(1);
    expect(result.tierStatus.nextRate).toBe(14);
  });

  it('北水每月 25 度再多 36 度跳第三段', () => {
    const result = calcWaterBill({ ...taipeiBase, usageM3: 25 });

    expect(result.tierStatus.index).toBe(2);
    expect(result.tierStatus.degreesToNext).toBe(36);
    expect(result.tierStatus.nextRate).toBe(8.5);
  });
});

describe('water bill — 每多用 1 度的邊際金額', () => {
  it('台水 30 度、污水 5、清除 3.7：下一度邊際 20.8 元', () => {
    // 下一度 31 度落第三段 11.55；回饋 11.55÷1.05×5%＝0.55；代徵 5＋3.7
    const result = calcWaterBill({
      ...taiwanBase,
      cycle: 'monthly',
      usageM3: 30,
      sewerConnected: true,
      cleaningRatePerM3: 3.7
    });

    expect(result.marginalPerM3).toBe(20.8);
  });

  it('北水 25 度、污水 5：下一度邊際 12.2 元', () => {
    // 下一度 26 度仍在第二段 6.7；回饋 0.5；污水 5
    const result = calcWaterBill({ ...taipeiBase, usageM3: 25, sewerConnected: true });

    expect(result.marginalPerM3).toBe(12.2);
  });
});

describe('water bill — 輸入守衛', () => {
  it('guards non-finite usage without NaN (treated as zero, basic fee still applies)', () => {
    const result = calcWaterBill({ ...taiwanBase, usageM3: Infinity });

    expect(result.usageM3).toBe(0);
    expect(result.usageCharge).toBe(0);
    expect(result.total).toBe(71);
    expect(Number.isFinite(result.total)).toBe(true);
  });

  it('treats negative usage as zero', () => {
    const result = calcWaterBill({ ...taiwanBase, cycle: 'monthly', usageM3: -5 });

    expect(result.usageM3).toBe(0);
    expect(result.total).toBe(36);
  });
});
