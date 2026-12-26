import { describe, expect, it } from 'vitest';
import { calculateLaborPensionTaxSaving, estimateMarginalTaxRate } from './laborPension';

describe('calculateLaborPensionTaxSaving（勞退自提與省稅同口徑拆項回歸測試）', () => {
  it('總提撥與總省稅維持同口徑（過去估計＋未來），並清楚拆出過去估計與未來年數', () => {
    const res = calculateLaborPensionTaxSaving({
      salary: 66800,
      currentAge: 40,
      retireAge: 65,
      pastYears: 10,
      selfRate: 6,
      taxRate: 20,
    });

    expect(res.monthlyWageGrade).toBe(66800);
    expect(res.selfMonthlyContribution).toBe(4008);
    expect(res.selfYearlyContribution).toBe(48096);
    expect(res.pastYears).toBe(10);
    expect(res.futureYears).toBe(25);
    expect(res.totalYears).toBe(35);

    // 自己總共提撥：過去 10 年估計 + 未來 25 年 = 共 35 年
    expect(res.pastSelfContributionEstimate).toBe(48096 * 10);
    expect(res.futureSelfContribution).toBe(48096 * 25);
    expect(res.totalSelfContribution).toBe(48096 * 35);
    expect(res.totalSelfContribution).toBe(
      res.pastSelfContributionEstimate + res.futureSelfContribution,
    );

    // 省稅口徑與自己總共提撥完全一致：過去 10 年估計 (9,619×10) + 未來 25 年 (9,619×25) = 共 35 年 (9,619×35)
    expect(res.taxSavingYearly).toBe(9619);
    expect(res.pastTaxSavingEstimate).toBe(9619 * 10);
    expect(res.futureTaxSaving).toBe(9619 * 25);
    expect(res.totalTaxSaving).toBe(9619 * 35);
    expect(res.totalTaxSaving).toBe(res.pastTaxSavingEstimate + res.futureTaxSaving);
  });

  it('過去已提繳年資為 0 時，過去估計為 0，總額等於未來年數', () => {
    const res = calculateLaborPensionTaxSaving({
      salary: 45000,
      currentAge: 35,
      retireAge: 65,
      pastYears: 0,
      selfRate: 6,
      taxRate: 12,
    });

    expect(res.pastYears).toBe(0);
    expect(res.futureYears).toBe(30);
    expect(res.totalYears).toBe(30);
    expect(res.pastSelfContributionEstimate).toBe(0);
    expect(res.pastTaxSavingEstimate).toBe(0);
    expect(res.taxSavingYearly).toBe(3957);
    expect(res.futureTaxSaving).toBe(3957 * 30);
    expect(res.totalTaxSaving).toBe(res.futureTaxSaving);
  });

  it('自提 0% 時提撥與省稅（過去估計／未來／總計）皆為 0', () => {
    const res = calculateLaborPensionTaxSaving({
      salary: 60000,
      currentAge: 30,
      retireAge: 65,
      pastYears: 5,
      selfRate: 0,
      taxRate: 20,
    });
    expect(res.totalSelfContribution).toBe(0);
    expect(res.taxSavingYearly).toBe(0);
    expect(res.pastTaxSavingEstimate).toBe(0);
    expect(res.futureTaxSaving).toBe(0);
    expect(res.totalTaxSaving).toBe(0);
  });

  it('未來年數限制在 1 到 50 年之間，過去年資負數歸 0、上限 60 年', () => {
    const minRes = calculateLaborPensionTaxSaving({
      salary: 45000,
      currentAge: 65,
      retireAge: 65,
      pastYears: -3,
      selfRate: 6,
      taxRate: 12,
    });
    expect(minRes.pastYears).toBe(0);
    expect(minRes.futureYears).toBe(1);
    expect(minRes.totalYears).toBe(1);
    expect(minRes.totalTaxSaving).toBe(minRes.taxSavingYearly);

    const maxRes = calculateLaborPensionTaxSaving({
      salary: 45000,
      currentAge: 20,
      retireAge: 85,
      pastYears: 80,
      selfRate: 6,
      taxRate: 12,
    });
    expect(maxRes.pastYears).toBe(60);
    expect(maxRes.futureYears).toBe(50);
    expect(maxRes.totalYears).toBe(110);
    expect(maxRes.totalTaxSaving).toBe(maxRes.taxSavingYearly * 110);
  });
});

describe('estimateMarginalTaxRate（勞退稅率預設依月薪推估）', () => {
  it('月薪 4.5 萬與 5 萬屬 5% 級距，與文章內嵌省稅 1,649／1,822 一致', () => {
    expect(estimateMarginalTaxRate(45000)).toBe(5);
    expect(estimateMarginalTaxRate(50000)).toBe(5);
    expect(calculateLaborPensionTaxSaving({ salary: 50000, currentAge: 30, retireAge: 65, selfRate: 6, taxRate: estimateMarginalTaxRate(50000) }).taxSavingYearly).toBe(1822);
  });
  it('月薪約 9 萬進 12%、更高依序進級', () => {
    expect(estimateMarginalTaxRate(90000)).toBe(12);
    expect(estimateMarginalTaxRate(160000)).toBe(20);
  });
});
