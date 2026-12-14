import { describe, expect, it } from 'vitest';

import { calculateInsurancePremiums, calculateInsurancePremiums2027 } from './insurance';
import { calculateSalaryBreakdown, calculateSalaryBreakdown2027 } from './salary';

// 116 年（2027）對照驗算錨點：勞保 10 級＋普通事故 12%＋就保 1% 已公告；
// 健保 57 級草案暫估（第 1 級 30,900）。勞保普通事故與就保分開四捨五入。
describe('calculateSalaryBreakdown2027 錨點', () => {
  const anchors: Array<[number, number, number, number]> = [
    // 月薪, 勞保自付, 健保自付（無眷屬）, 實拿（無自提）
    [30900, 804, 479, 29617],
    [40000, 1042, 622, 38336],
    [50000, 1191, 785, 48024],
    [60000, 1191, 943, 57866]
  ];

  it.each(anchors)('月薪 %i：勞保 %i、健保 %i、實拿 %i', (salary, labor, health, net) => {
    const r = calculateSalaryBreakdown2027({ salary, bonusMonths: 0, pensionRate: 0 });
    expect(r.labor).toBe(labor);
    expect(r.health).toBe(health);
    expect(r.mNet).toBe(net);
    expect(r.laborOrdinary + r.laborEmployment).toBe(r.labor);
  });

  it('月薪 30,900 逐項拆解：勞保普通事故 742＋就保 62＝804', () => {
    const r = calculateSalaryBreakdown2027({ salary: 30900, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborOrdinary).toBe(742);
    expect(r.laborEmployment).toBe(62);
    expect(r.laborGrade).toBe(30900);
    expect(r.healthGrade).toBe(30900);
  });

  it('自提 6%：月薪 30,900 提繳工資 30,900、自提 1,854、實拿 27,763', () => {
    const r = calculateSalaryBreakdown2027({ salary: 30900, bonusMonths: 0, pensionRate: 6 });
    expect(r.pensionBasis).toBe(30900);
    expect(r.penS).toBe(1854);
    expect(r.mNet).toBe(27763);
  });

  it('雇最低工資員工 2027 每月總成本 37,061 元', () => {
    const r = calculateSalaryBreakdown2027({ salary: 30900, bonusMonths: 0, pensionRate: 0 });
    expect(r.tCost).toBe(37061);
  });

  it('沒加薪差額：月薪 40,000 少 40 元、50,000 少 46 元', () => {
    const diff = (salary: number) =>
      calculateSalaryBreakdown2027({ salary, bonusMonths: 0, pensionRate: 0 }).mNet -
      calculateSalaryBreakdown({ salary, bonusMonths: 0, pensionRate: 0 }).mNet;
    expect(diff(40000)).toBe(-40);
    expect(diff(50000)).toBe(-46);
    expect(diff(60000)).toBe(-46);
  });

  it('邊界：月薪 0 與負數回全 0，不套最低級距、不出現負實拿', () => {
    for (const salary of [0, -5000, Number.NaN]) {
      const r = calculateSalaryBreakdown2027({ salary, bonusMonths: 0, pensionRate: 6 });
      expect(r.labor).toBe(0);
      expect(r.health).toBe(0);
      expect(r.mNet).toBe(0);
    }
  });

  it('邊界：30,300 級刪除——月薪 30,300 勞保對到 30,900 級', () => {
    const r = calculateSalaryBreakdown2027({ salary: 30300, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(30900);
    expect(r.healthGrade).toBe(30900);
  });

  it('邊界：勞保上限 45,800，月薪 100,000 勞保自付固定 1,191', () => {
    const r = calculateSalaryBreakdown2027({ salary: 100000, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(45800);
    expect(r.labor).toBe(1191);
    expect(r.healthGrade).toBe(101100);
  });

  it('眷屬 3 人健保同額×4，眷屬 5 人箝制為 3 人', () => {
    const r3 = calculateSalaryBreakdown2027({
      salary: 50000,
      bonusMonths: 0,
      pensionRate: 0,
      healthDependents: 3
    });
    const r5 = calculateSalaryBreakdown2027({
      salary: 50000,
      bonusMonths: 0,
      pensionRate: 0,
      healthDependents: 5
    });
    expect(r3.health).toBe(785 * 4);
    expect(r5.health).toBe(r3.health);
  });
});

describe('calculateInsurancePremiums2027', () => {
  it('勞工身分月薪 40,000：本人勞保 1,042（962＋80）、健保 622', () => {
    const r = calculateInsurancePremiums2027({ salary: 40000, role: 'employee', dependents: 0 });
    expect(r.workerLabor).toBe(1042);
    expect(r.workerLaborOrdinary).toBe(962);
    expect(r.workerLaborEmployment).toBe(80);
    expect(r.workerHealth).toBe(622);
    expect(r.workerTotal).toBe(1664);
  });

  it('工會身分 2027 費率 12%：月薪 30,900 勞保自付 2,225、無就保', () => {
    const r = calculateInsurancePremiums2027({ salary: 30900, role: 'union', dependents: 0 });
    // 30,900 × 12% × 60% = 2,224.8 → 2,225
    expect(r.workerLabor).toBe(2225);
    expect(r.workerLaborEmployment).toBe(0);
    // 健保草案暫估：30,900 × 5.17% × 60% = 958.518 → 959
    expect(r.workerHealth).toBe(959);
  });

  it('雇主身分（自營）2027 費率 12% 全額：月薪 30,900 勞保 3,708', () => {
    const r = calculateInsurancePremiums2027({ salary: 30900, role: 'employer', dependents: 0 });
    expect(r.workerLabor).toBe(3708);
    expect(r.workerLaborEmployment).toBe(0);
  });

  it('月薪 0 回全 0', () => {
    const r = calculateInsurancePremiums2027({ salary: 0, role: 'employee', dependents: 2 });
    expect(r.workerTotal).toBe(0);
    expect(r.employerTotal).toBe(0);
  });
});

describe('2026 現行試算未被對照參數污染', () => {
  it('月薪 50,000 實拿仍為 48,070（勞保 1,145、健保 785）', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0 });
    expect(r.labor).toBe(1145);
    expect(r.health).toBe(785);
    expect(r.mNet).toBe(48070);
  });

  it('勞健保頁月薪 35,000 現行值不變', () => {
    const r = calculateInsurancePremiums({ salary: 35000, role: 'employee', dependents: 0 });
    expect(r.laborBracket).toBe(36300);
    expect(r.workerLabor).toBe(908);
  });
});
