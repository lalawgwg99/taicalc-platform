import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';

import { getInsuredSalary } from '../../data/calculators/taiwanInsurance';
import { calculateSalaryBreakdown, estimateAnnualSalaryIncome } from './salary';

describe('calculateSalaryBreakdown', () => {
  it('月薪 50000 時實拿為正數且等於月薪減去各項扣除', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 1, pensionRate: 6 });
    expect(r.mNet).toBe(50000 - r.labor - r.health - r.penS);
    expect(r.mNet).toBeGreaterThan(0);
    expect(r.labor).toBeGreaterThan(0);
    expect(r.health).toBeGreaterThan(0);
  });

  it('月薪為 0 時全部歸零，不顯示負實拿（2026-10-08 bug）', () => {
    const r = calculateSalaryBreakdown({ salary: 0, bonusMonths: 1, pensionRate: 6 });
    expect(r).toEqual({
      labor: 0,
      laborOrdinary: 0,
      laborEmployment: 0,
      health: 0,
      healthPerPerson: 0,
      healthDependents: 0,
      penS: 0,
      mNet: 0,
      yNet: 0,
      employerLabor: 0,
      employerHealth: 0,
      employerPension: 0,
      empCost: 0,
      tCost: 0,
      laborGrade: 0,
      healthGrade: 0,
      pensionBasis: 0
    });
  });

  it('NaN 或負數輸入視同 0，不產生非有限值', () => {
    for (const salary of [NaN, -100]) {
      const r = calculateSalaryBreakdown({ salary, bonusMonths: 0, pensionRate: 0 });
      expect(Object.values(r).every((v) => Number.isFinite(v))).toBe(true);
      expect(r.mNet).toBe(0);
    }
  });

  it('月薪填小數時每月實拿四捨五入到整數元（2026-12-18 巡檢）', () => {
    const r = calculateSalaryBreakdown({ salary: 30000.5, bonusMonths: 2, pensionRate: 0 });
    expect(Number.isInteger(r.mNet)).toBe(true);
    expect(r.mNet).toBe(28718);
  });

  it('高薪 120000 不超過投保上限且結果合理', () => {
    const r = calculateSalaryBreakdown({ salary: 120000, bonusMonths: 0, pensionRate: 6 });
    expect(r.mNet).toBeGreaterThan(0);
    expect(r.mNet).toBeLessThan(120000);
  });

  it('自提 6% 時整年總共不含節稅概估，避免與稅務區實算稅額重複計算（2026-11-03 bug）', () => {
    const r = calculateSalaryBreakdown({ salary: 45000, bonusMonths: 0, pensionRate: 6 });
    expect(r.mNet).toBe(40351);
    expect(r.penS).toBe(2748);
    // 稅前整年實拿＝月實拿×12，不再加自提×12% 的概估省稅（舊值 488721 多算 3957）
    expect(r.yNet).toBe(r.mNet * 12);
    expect(r.yNet).toBe(484212);
  });

  // 勞保與健保／勞退是四張不同的分級表，上限各異（115 年：勞保 45,800、
  // 職保 72,800、健保 313,000、勞退 150,000）。月薪 50,000 時勞保投保薪資
  // 封頂 45,800（勞保費 1,145），健保投保金額才走到 50,600（健保費 785），
  // 實拿 48,070。2026-11-08 手機檢查稽核曾誤把勞退／健保級距 50,600 當成
  // 勞保級距、要求改成 1,265／47,950，經勞動部勞保投保薪資分級表核實為誤判，
  // 本測試釘住正確值，防止日後被「修正」成錯誤數字。
  it('勞保 10 級邊界：每級上限取該級、超過 1 元取下一級、超過 45,800 封頂', () => {
    const grades = [30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800];
    for (let i = 0; i < grades.length; i++) {
      const g = grades[i];
      expect(calculateSalaryBreakdown({ salary: g, bonusMonths: 0, pensionRate: 0 }).laborGrade).toBe(g);
      if (i < grades.length - 1) {
        expect(calculateSalaryBreakdown({ salary: g + 1, bonusMonths: 0, pensionRate: 0 }).laborGrade).toBe(grades[i + 1]);
      }
    }
    expect(calculateSalaryBreakdown({ salary: 45801, bonusMonths: 0, pensionRate: 0 }).laborGrade).toBe(45800);
    expect(calculateSalaryBreakdown({ salary: 300000, bonusMonths: 0, pensionRate: 0 }).laborGrade).toBe(45800);
  });

  it('月薪 50,000：勞保 1,200（普通事故上限 45,800＋就保 50,600 級）、健保 785（50,600）、實拿 48,015', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(45800);
    expect(r.healthGrade).toBe(50600);
    expect(r.labor).toBe(1200);
    expect(r.health).toBe(785);
    expect(r.mNet).toBe(48015);
    const s6 = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 6 });
    expect(s6.penS).toBe(3036);
    expect(s6.mNet).toBe(44979);
  });

  it('月薪 60,000：勞保 1,200、健保 943（60,800）、實拿 57,857', () => {
    const r = calculateSalaryBreakdown({ salary: 60000, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(45800);
    expect(r.healthGrade).toBe(60800);
    expect(r.labor).toBe(1200);
    expect(r.health).toBe(943);
    expect(r.mNet).toBe(57857);
    const s6 = calculateSalaryBreakdown({ salary: 60000, bonusMonths: 0, pensionRate: 6 });
    expect(s6.penS).toBe(3648);
    expect(s6.mNet).toBe(54209);
  });

  it('對照表其餘兩列：30,000 與 40,000 與頁面數字一致', () => {
    const r30 = calculateSalaryBreakdown({ salary: 30000, bonusMonths: 0, pensionRate: 0 });
    expect([r30.laborGrade, r30.healthGrade, r30.labor, r30.health, r30.mNet]).toEqual([30900, 30900, 804, 479, 28717]);
    const r30s = calculateSalaryBreakdown({ salary: 30000, bonusMonths: 0, pensionRate: 6 });
    expect([r30s.penS, r30s.mNet]).toEqual([1854, 26863]);
    const r40 = calculateSalaryBreakdown({ salary: 40000, bonusMonths: 0, pensionRate: 0 });
    expect([r40.laborGrade, r40.healthGrade, r40.labor, r40.health, r40.mNet]).toEqual([40100, 40100, 1042, 622, 38336]);
    const r40s = calculateSalaryBreakdown({ salary: 40000, bonusMonths: 0, pensionRate: 6 });
    expect([r40s.penS, r40s.mNet]).toEqual([2406, 35930]);
  });
});

describe('estimateAnnualSalaryIncome', () => {
  it('50000 月薪＋1 個月年終＝650000', () => {
    expect(estimateAnnualSalaryIncome(50000, 1)).toBe(650000);
  });

  it('NaN 輸入回傳 0', () => {
    expect(estimateAnnualSalaryIncome(NaN, 1)).toBe(0);
  });
});

// 2027 年三級距實拿對照表（薪資頁 2027/1/1 生效，2026-11-14 第 15 輪）：
// 勞保費率 13%（勞工負擔 20%）、健保 5.17%（勞工負擔 30%）。2027 年級距表
// 已於 2026-11-17 由勞動部公告（勞動保 2 字第 1150092891 號）：第 1 級 30,900 元、
// 30,300 級刪除、剩 10 級。勞保費依勞保局 116 年版分擔表：勞保 12% 與就保 1%
// 分開四捨五入再相加（30,900 級：742＋62＝804，不是合計 13% 一次算的 803）。
// 健保 2027 年分級表尚未公告，以下健保一欄暫以第 1 級 30,900 元推算。
// 關鍵邊界：月薪剛好等於級距值取該級（30,900→30,900，不是 31,800）——
// 2027 最低工資指南文曾誤寫 31,800／勞保 827／實拿 29,580，經勞保局
// 「勞工保險投保薪資分級表」（第 1 級「29,500 元以下」→29,500 元）核實為誤，本測試釘住正確值。
describe('2027 年實拿對照表', () => {
  const LABOR_GRADES_2027 = [30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800];
  const HEALTH_GRADES_2027 = [
    30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800, 48200, 50600, 53000,
    55400, 57800, 60800
  ];

  const calc2027 = (salary: number, pensionRate: number) => {
    const laborGrade = getInsuredSalary(salary, LABOR_GRADES_2027, 45800);
    const healthGrade = getInsuredSalary(salary, HEALTH_GRADES_2027, 313000);
    // 勞保 12% 與就保 1% 分開四捨五入再相加（勞保局分擔表算法）
    const laborOrdinary = new Decimal(laborGrade).mul(0.12).mul(0.2).round();
    const employmentGrade = getInsuredSalary(salary, [...LABOR_GRADES_2027, 48200, 50600], 50600);
    const laborEmployment = new Decimal(employmentGrade).mul(0.01).mul(0.2).round();
    const labor = laborOrdinary.plus(laborEmployment).toNumber();
    const health = new Decimal(healthGrade).mul(0.0517).mul(0.3).round().toNumber();
    const penS = new Decimal(Math.min(healthGrade, 150000)).mul(pensionRate).div(100).round().toNumber();
    return { laborGrade, healthGrade, labor, health, penS, mNet: salary - labor - health - penS };
  };

  it('月薪剛好等於級距值取該級：30,900→30,900（不是 31,800）', () => {
    expect(getInsuredSalary(30900, LABOR_GRADES_2027, 45800)).toBe(30900);
    expect(getInsuredSalary(30900, HEALTH_GRADES_2027, 313000)).toBe(30900);
  });

  it('月薪 30,900：勞保 804（742＋62）、健保 479、實拿 29,617、自提 6% 後 27,763', () => {
    const r = calc2027(30900, 0);
    expect([r.laborGrade, r.healthGrade, r.labor, r.health, r.mNet]).toEqual([30900, 30900, 804, 479, 29617]);
    expect(calc2027(30900, 6).mNet).toBe(27763);
    expect(calc2027(30900, 6).penS).toBe(1854);
  });

  it('月薪 45,000：勞保 1,191（上限 45,800）、健保 710、實拿 43,099、自提 6% 後 40,351', () => {
    const r = calc2027(45000, 0);
    expect([r.laborGrade, r.healthGrade, r.labor, r.health, r.mNet]).toEqual([45800, 45800, 1191, 710, 43099]);
    expect(calc2027(45000, 6).mNet).toBe(40351);
    expect(calc2027(45000, 6).penS).toBe(2748);
  });

  it('月薪 60,000：勞保 1,200、健保 943（60,800）、實拿 57,857、自提 6% 後 54,209', () => {
    const r = calc2027(60000, 0);
    expect([r.laborGrade, r.healthGrade, r.labor, r.health, r.mNet]).toEqual([45800, 60800, 1200, 943, 57857]);
    expect(calc2027(60000, 6).mNet).toBe(54209);
    expect(calc2027(60000, 6).penS).toBe(3648);
  });
});

describe('calculateSalaryBreakdown 自提上限（2026-11-16 稽核）', () => {
  it('自提 200% 箝制為法定上限 6%：penS 與 6% 相同、實拿為正', () => {
    const capped = calculateSalaryBreakdown({ salary: 45800, bonusMonths: 0, pensionRate: 200 });
    const normal = calculateSalaryBreakdown({ salary: 45800, bonusMonths: 0, pensionRate: 6 });
    expect(capped.penS).toBe(normal.penS);
    expect(capped.mNet).toBe(normal.mNet);
    expect(capped.mNet).toBeGreaterThan(0);
  });

  it('自提負數歸零', () => {
    const r = calculateSalaryBreakdown({ salary: 45800, bonusMonths: 0, pensionRate: -5 });
    expect(r.penS).toBe(0);
  });
});

describe('calculateSalaryBreakdown 健保眷屬（2026-12-04 新增）', () => {
  // 健保署分擔金額表：本人與每位眷屬同額（投保金額×5.17%×30% 四捨五入），
  // 總額＝每人金額×（1＋眷屬人數），眷屬 3 人以上以 3 人計。
  it('月薪 50,000、眷屬 0：健保 785、實拿 48,015', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 0 });
    expect(r.healthGrade).toBe(50600);
    expect(r.healthPerPerson).toBe(785);
    expect(r.health).toBe(785);
    expect(r.labor).toBe(1200);
    expect(r.mNet).toBe(48015);
  });

  it('未傳眷屬欄位時預設 0 人，結果與眷屬 0 相同', () => {
    const omitted = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0 });
    const explicit = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 0 });
    expect(omitted).toEqual(explicit);
  });

  it('月薪 50,000、眷屬 1：健保 1,570、實拿 47,230', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 1 });
    expect(r.health).toBe(1570);
    expect(r.mNet).toBe(47230);
  });

  it('月薪 50,000、眷屬 3：健保 3,140（785×4，分擔表每人四捨五入後相加）', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 3 });
    expect(r.health).toBe(3140);
    expect(r.mNet).toBe(50000 - 1200 - 3140);
  });

  it('眷屬超過 3 人以 3 人計、負數與小數箝制', () => {
    const over = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 5 });
    expect(over.healthDependents).toBe(3);
    expect(over.health).toBe(3140);
    const negative = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: -2 });
    expect(negative.healthDependents).toBe(0);
    expect(negative.health).toBe(785);
    const fractional = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 2.7 });
    expect(fractional.healthDependents).toBe(2);
    expect(fractional.health).toBe(785 * 3);
  });

  it('眷屬不影響雇主健保負擔（雇主以平均眷屬 1.56 人計）', () => {
    const none = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 0 });
    const three = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0, healthDependents: 3 });
    expect(three.employerHealth).toBe(none.employerHealth);
    expect(three.empCost).toBe(none.empCost);
  });
});

describe('補充保費費基上限與年終月數箝制（2026-12-28 稽核）', () => {
  it('月薪 200 萬、年終 12 個月：補充保費封頂 211,000，整年不被多扣', () => {
    const r = calculateSalaryBreakdown({ salary: 2000000, bonusMonths: 12, pensionRate: 0 });
    // 整年 = 月實拿*12 + 年終 24,000,000 - 211,000
    expect(r.yNet).toBe(r.mNet * 12 + 24000000 - 211000);
  });
  it('年終 500 個月箝制 24 個月', () => {
    const a = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 500, pensionRate: 0 });
    const b = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 24, pensionRate: 0 });
    expect(a.yNet).toBe(b.yNet);
    expect(estimateAnnualSalaryIncome(50000, 500)).toBe(50000 * 36);
  });
});

describe('薪資邊界（2026-12-30 巡檢）', () => {
  it('月薪 30,900（2027 口徑）：套 30,900 級距，勞保 804＋健保 479，實拿 29,617，不為 0', () => {
    const r = calculateSalaryBreakdown({ salary: 30900, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(30900); expect(r.labor).toBe(804); expect(r.health).toBe(479); expect(r.mNet).toBe(29617);
  });
  it('月薪低於最低級距（20,000）：套最低級距 30,900 計保費', () => {
    const r = calculateSalaryBreakdown({ salary: 20000, bonusMonths: 0, pensionRate: 0 });
    expect(r.laborGrade).toBe(30900); expect(r.labor).toBe(804); expect(r.health).toBe(479);
  });
  it('超大月薪箝制 999,999,999，結果有限', () => {
    const over = calculateSalaryBreakdown({ salary: 1e15, bonusMonths: 0, pensionRate: 0 });
    const cap = calculateSalaryBreakdown({ salary: 999_999_999, bonusMonths: 0, pensionRate: 0 });
    expect(over.mNet).toBe(cap.mNet); expect(Number.isFinite(over.yNet)).toBe(true);
  });
});
