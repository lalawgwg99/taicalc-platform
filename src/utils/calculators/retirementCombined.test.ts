import { describe, expect, it } from 'vitest';
import {
  annuityDueMonthlyFactorYears,
  calculateLaborPensionSavingsMonthly,
  calculateNationalPension,
  calculateRetirementCombined,
  laborInsuranceStatutoryAge,
  type RetirementCombinedInput,
} from './retirementCombined';

const baseInput: RetirementCombinedInput = {
  currentAge: 45,
  retirementAge: 65,
  laborInsuranceYears: 10,
  averageInsuredSalary: 45800,
  laborPensionClaimAge: 65,
  laborSavingsMonthlyWage: 45000,
  laborSavingsYears: 10,
  laborSavingsSelfRate: 0,
  nationalPensionYears: 5,
  targetMonthlyExpense: 50000,
  annualReturnRate: 4,
  currentYear: 2026,
};

describe('calculateNationalPension', () => {
  it('matches the official 15-year example: A 6,107 / B 4,115', () => {
    // 勞保局 115 年：月投保金額 21,103、加計金額 4,049
    // A＝21,103×15×0.65%＋4,049＝6,107；B＝21,103×15×1.3%＝4,115
    const result = calculateNationalPension(15);
    expect(result.formulaA).toBe(6107);
    expect(result.formulaB).toBe(4115);
    expect(result.monthly).toBe(6107);
    expect(result.chosenFormula).toBe('A 式');
  });

  it('forces B formula when the labor insurance pension is claimed', () => {
    // 領取勞保老年年金者不得選 A 式，國保按 B 式發給
    const result = calculateNationalPension(15, { laborPensionClaimed: true });
    expect(result.monthly).toBe(4115);
    expect(result.chosenFormula).toBe('B 式');
    expect(result.reason).toBe('labor-pension');
  });

  it('returns zero for zero years instead of the A-formula additional amount', () => {
    const result = calculateNationalPension(0);
    expect(result.formulaA).toBe(0);
    expect(result.formulaB).toBe(0);
    expect(result.monthly).toBe(0);
  });

  it('matches the official 2-year example: A 4,323 / B 549', () => {
    const result = calculateNationalPension(2);
    expect(result.formulaA).toBe(4323);
    expect(result.formulaB).toBe(549);
  });
});

describe('calculateRetirementCombined continueWorking', () => {
  const nationalOnlyInput: RetirementCombinedInput = {
    ...baseInput,
    currentAge: 45,
    retirementAge: 65,
    laborInsuranceYears: 0,
    laborSavingsYears: 0,
    laborSavingsMonthlyWage: 0,
    nationalPensionYears: 15,
  };

  it('continueWorking=false：勞保 0 年不可領，國保採 A 式 6,107', () => {
    // 已離開勞保：勞保年資不再加計至退休年齡，推估年資維持 0
    // 勞保月領 0 → 不觸發「領勞保年金不得選 A 式」，國保 15 年 A 式＝21,103×15×0.65%＋4,049＝6,107
    const result = calculateRetirementCombined({ ...nationalOnlyInput, continueWorking: false });
    expect(result.laborInsurance.projectedYears).toBe(0);
    expect(result.laborInsurance.eligible).toBe(false);
    expect(result.laborInsurance.monthly).toBe(0);
    expect(result.nationalPension.monthly).toBe(6107);
    expect(result.nationalPension.chosenFormula).toBe('A 式');
    expect(result.continueWorking).toBe(false);
  });

  it('continueWorking=true（預設）：同輸入勞保加計 20 年，國保改 B 式 4,115', () => {
    const result = calculateRetirementCombined(nationalOnlyInput);
    expect(result.laborInsurance.projectedYears).toBe(20);
    expect(result.laborInsurance.eligible).toBe(true);
    expect(result.laborInsurance.monthly).toBeGreaterThan(0);
    expect(result.nationalPension.monthly).toBe(4115);
    expect(result.nationalPension.chosenFormula).toBe('B 式');
    expect(result.continueWorking).toBe(true);
  });

  it('continueWorking=false：勞退不再新增提繳，既有餘額仍複利成長', () => {
    // 已提繳 10 年、專戶餘額 500,000、報酬 4%：20 年後 ≈500,000×(1+0.04/12)^240
    const result = calculateRetirementCombined({
      ...baseInput,
      continueWorking: false,
      laborSavingsYears: 10,
      laborSavingsCurrentBalance: 500000,
    });
    expect(result.laborSavings.totalYears).toBe(10);
    expect(result.laborSavings.futureYears).toBe(0);
    const expected = Math.round(500000 * Math.pow(1 + 0.04 / 12, 240));
    expect(Math.abs(result.laborSavings.accountAtClaim - expected)).toBeLessThanOrEqual(2);
    // 提繳年資未滿 15 年 → 只能一次領
    expect(result.laborSavings.monthlyEligible).toBe(false);
    expect(result.laborSavings.lumpSum).toBe(result.laborSavings.accountAtClaim);
  });
});

describe('labor pension savings monthly payout', () => {
  it('reproduces the official annuity factor and example at age 60', () => {
    // 勞保局：60 歲平均餘命 23 年、利率 1.1473%，期初年金現值因子 20.239737682；專戶 200 萬月領 8,235 元
    expect(annuityDueMonthlyFactorYears(23, 1.1473)).toBeCloseTo(20.239737682, 6);
    const payout = calculateLaborPensionSavingsMonthly(2_000_000, 60);
    expect(payout.lifeExpectancyYears).toBe(23);
    expect(payout.monthly).toBe(8235);
  });

  it('uses the official life expectancy table by claim age', () => {
    expect(calculateLaborPensionSavingsMonthly(1_000_000, 65).lifeExpectancyYears).toBe(19);
    expect(calculateLaborPensionSavingsMonthly(1_000_000, 70).lifeExpectancyYears).toBe(16);
    expect(calculateLaborPensionSavingsMonthly(1_000_000, 90).lifeExpectancyYears).toBe(6);
  });
});

describe('laborInsuranceStatutoryAge', () => {
  it('maps birth year to the statutory claim age', () => {
    expect(laborInsuranceStatutoryAge(80, 2026).statutoryAge).toBe(60); // 民國 35 年生
    expect(laborInsuranceStatutoryAge(66, 2026).statutoryAge).toBe(63); // 民國 49 年生
    expect(laborInsuranceStatutoryAge(60, 2026).statutoryAge).toBe(65); // 民國 55 年生
    expect(laborInsuranceStatutoryAge(45, 2026).statutoryAge).toBe(65); // 民國 70 年生
  });
});

describe('calculateRetirementCombined', () => {
  it('matches the labor insurance validation case: 30 years at 45,800 -> B 21,297', () => {
    // A＝45,800×30×0.775%＋3,000＝13,648.5→13,649；B＝45,800×30×1.55%＝21,297，擇優 B 式
    const result = calculateRetirementCombined(baseInput);
    expect(result.laborInsurance.projectedYears).toBe(30);
    expect(result.laborInsurance.formulaA).toBe(13649);
    expect(result.laborInsurance.formulaB).toBe(21297);
    expect(result.laborInsurance.monthly).toBe(21297);
    expect(result.laborInsurance.formula).toBe('B 式');
  });

  it('applies B formula to national pension when labor pension is claimed', () => {
    // 國保 5 年：A＝21,103×5×0.65%＋4,049＝4,735；B＝21,103×5×1.3%＝1,372
    const result = calculateRetirementCombined(baseInput);
    expect(result.nationalPension.formulaA).toBe(4735);
    expect(result.nationalPension.formulaB).toBe(1372);
    expect(result.nationalPension.monthly).toBe(1372);
    expect(result.flags.nationalBOnlyDueLaborPension).toBe(true);
  });

  it('clamps insured salary above the 45,800 cap', () => {
    const result = calculateRetirementCombined({ ...baseInput, averageInsuredSalary: 100000 });
    expect(result.laborInsurance.appliedInsuredSalary).toBe(45800);
    expect(result.laborInsurance.insuredSalaryCapped).toBe(true);
    expect(result.laborInsurance.monthly).toBe(21297);
  });

  it('keeps national pension at zero when years are zero', () => {
    const result = calculateRetirementCombined({ ...baseInput, nationalPensionYears: 0 });
    expect(result.nationalPension.monthly).toBe(0);
    expect(result.totalMonthly).toBe(result.laborInsurance.monthly + result.laborSavings.monthly);
  });

  it('allows labor pension at 65 when labor + national years reach 15', () => {
    // 勞保推估 10 年＋國保 5 年＝15 年：65 歲可領年金、不適用增減給
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 60,
      retirementAge: 65,
      laborInsuranceYears: 5,
      laborPensionClaimAge: 60,
      nationalPensionYears: 5,
    });
    expect(result.laborInsurance.projectedYears).toBe(10);
    expect(result.laborInsurance.combinedEligible).toBe(true);
    expect(result.laborInsurance.appliedClaimAge).toBe(65);
    expect(result.laborInsurance.ageAdjustment).toBe(0);
    // B＝45,800×10×1.55%＝7,099
    expect(result.laborInsurance.monthly).toBe(7099);
  });

  it('falls back to the labor lump sum when combined years stay below 15', () => {
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 65,
      retirementAge: 65,
      laborInsuranceYears: 10,
      nationalPensionYears: 3,
    });
    expect(result.laborInsurance.monthly).toBe(0);
    // 老年一次金：平均投保薪資×年資＝45,800×10
    expect(result.laborInsurance.lumpSum).toBe(458000);
    // 未領勞保年金時國保可擇優 A 式：21,103×3×0.65%＋4,049＝4,461
    expect(result.nationalPension.monthly).toBe(4461);
    expect(result.nationalPension.chosenFormula).toBe('A 式');
  });

  it('applies delayed-claim increase against the statutory age', () => {
    // 2026 年 66 歲（民國 49 年生，法定 63 歲），66 歲請領延後 3 年增給 12%
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 66,
      retirementAge: 66,
      laborInsuranceYears: 30,
      laborPensionClaimAge: 66,
    });
    expect(result.laborInsurance.statutoryAge).toBe(63);
    expect(result.laborInsurance.ageAdjustment).toBeCloseTo(0.12);
    // 21,297×1.12＝23,853
    expect(result.laborInsurance.monthly).toBe(23853);
  });

  it('does not allow claiming the labor pension before retirement age', () => {
    const result = calculateRetirementCombined({ ...baseInput, laborPensionClaimAge: 60 });
    expect(result.laborInsurance.appliedClaimAge).toBe(65);
    expect(result.flags.laborClaimAgeAdjusted).toBe(true);
    expect(result.laborInsurance.monthly).toBe(21297);
  });

  it('accumulates the labor savings account with the official wage grade', () => {
    // 月薪 45,000 對應提繳工資 45,800；雇主 6%＋自提 6% 每月 5,496 元；報酬率 0%、1 年累積 65,952 元
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 45,
      retirementAge: 46,
      laborSavingsYears: 0,
      laborSavingsSelfRate: 6,
      annualReturnRate: 0,
    });
    expect(result.laborSavings.grade).toBe(45800);
    expect(result.laborSavings.monthlyContribution).toBe(5496);
    expect(result.laborSavings.accountAtClaim).toBe(65952);
    // 提繳年資未滿 15 年：月領不適用，顯示一次領金額
    expect(result.laborSavings.monthly).toBe(0);
    expect(result.laborSavings.lumpSum).toBe(65952);
  });

  it('pays a monthly labor savings pension once contribution years reach 15', () => {
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 60,
      retirementAge: 65,
      laborSavingsYears: 10,
      annualReturnRate: 0,
    });
    expect(result.laborSavings.totalYears).toBe(15);
    expect(result.laborSavings.monthlyEligible).toBe(true);
    expect(result.laborSavings.monthly).toBeGreaterThan(0);
    expect(result.laborSavings.claimAge).toBe(65);
    expect(result.laborSavings.lifeExpectancyYears).toBe(19);
  });

  it('uses a provided current account balance instead of the estimate', () => {
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 65,
      retirementAge: 65,
      laborSavingsYears: 30,
      laborSavingsCurrentBalance: 2_000_000,
      annualReturnRate: 0,
    });
    expect(result.laborSavings.usedCurrentBalance).toBe(true);
    expect(result.laborSavings.accountAtClaim).toBe(2_000_000);
    expect(result.laborSavings.monthly).toBeGreaterThan(0);
  });

  it('handles retirement age at or before current age without NaN', () => {
    const result = calculateRetirementCombined({
      ...baseInput,
      currentAge: 65,
      retirementAge: 60,
    });
    expect(result.yearsToRetirement).toBe(0);
    expect(Number.isFinite(result.totalMonthly)).toBe(true);
    expect(Number.isFinite(result.requiredMonthlySaving)).toBe(true);
    expect(result.flags.retirementAgeNotAfterCurrentAge).toBe(true);
    if (result.monthlyGap > 0) {
      expect(result.flags.needsLumpSum).toBe(true);
      expect(result.requiredMonthlySaving).toBe(result.requiredCapital);
    }
  });

  it('requires no extra saving when the target is already covered', () => {
    const result = calculateRetirementCombined({ ...baseInput, targetMonthlyExpense: 10000 });
    expect(result.monthlyGap).toBe(0);
    expect(result.requiredCapital).toBe(0);
    expect(result.requiredMonthlySaving).toBe(0);
  });

  it('converts the gap into a monthly saving amount', () => {
    const result = calculateRetirementCombined(baseInput);
    expect(result.monthlyGap).toBe(result.targetMonthlyExpense - result.totalMonthly);
    expect(result.requiredCapital).toBeGreaterThan(0);
    expect(result.requiredMonthlySaving).toBeGreaterThan(0);
    expect(result.requiredMonthlySaving).toBeLessThan(result.requiredCapital);
    expect(result.fundingYears).toBe(19); // 65 歲退休，平均餘命 19 年
  });

  it('treats retirementAge below currentAge as retiring now (effective age)', () => {
    // Gemini 審查 P0：retirementAge 清空變 0 時 fundingYears 曾以 0 歲餘命灌水為 83 年
    const cleared = calculateRetirementCombined({ ...baseInput, currentAge: 65, retirementAge: 0 });
    const at65 = calculateRetirementCombined({ ...baseInput, currentAge: 65, retirementAge: 65 });
    expect(cleared.effectiveRetirementAge).toBe(65);
    expect(cleared.fundingYears).toBe(19); // 65 歲平均餘命
    expect(cleared.requiredCapital).toBe(at65.requiredCapital);
    expect(cleared.requiredMonthlySaving).toBe(at65.requiredMonthlySaving);
    expect(cleared.flags.retirementBefore65).toBe(false);
    expect(cleared.laborInsurance.startAge).toBe(at65.laborInsurance.startAge);
  });

  it('clamps currentAge to 18 when cleared or negative (2026-12-30 巡檢，取代舊 50 年上限口徑)', () => {
    // 2026-12-14 巡檢第2組：currentAge 清空／負數被歸 0，累積期曾灌水成 65 年
    for (const badAge of [0, -5, NaN]) {
      const result = calculateRetirementCombined({ ...baseInput, currentAge: badAge });
      expect(result.yearsToRetirement).toBe(47); // 18 歲箝制 → 65 歲退休
      expect(Number.isFinite(result.totalMonthly)).toBe(true);
    }
  });

  it('clamps a retirementAge earlier than currentAge in general', () => {
    const earlier = calculateRetirementCombined({ ...baseInput, currentAge: 50, retirementAge: 45 });
    const same = calculateRetirementCombined({ ...baseInput, currentAge: 50, retirementAge: 50 });
    expect(earlier.effectiveRetirementAge).toBe(50);
    expect(earlier.yearsToRetirement).toBe(0);
    expect(earlier.fundingYears).toBe(same.fundingYears);
    expect(earlier.requiredCapital).toBe(same.requiredCapital);
    expect(earlier.totalMonthly).toBe(same.totalMonthly);
  });

  it('does not flag claim-age adjustment when labor pension is not eligible', () => {
    const result = calculateRetirementCombined({
      ...baseInput,
      laborInsuranceYears: 0,
      nationalPensionYears: 0,
      continueWorking: false,
    });
    expect(result.laborInsurance.eligible).toBe(false);
    expect(result.flags.laborClaimAgeAdjusted).toBe(false);
  });

  it('returns zeros for an all-zero input without NaN', () => {
    const result = calculateRetirementCombined({
      currentAge: 0,
      retirementAge: 0,
      laborInsuranceYears: 0,
      averageInsuredSalary: 0,
      laborPensionClaimAge: 65,
      laborSavingsMonthlyWage: 0,
      laborSavingsYears: 0,
      laborSavingsSelfRate: 0,
      nationalPensionYears: 0,
      targetMonthlyExpense: 0,
      annualReturnRate: 4,
      currentYear: 2026,
    });
    expect(result.totalMonthly).toBe(0);
    expect(result.laborInsurance.monthly).toBe(0);
    expect(result.laborSavings.monthly).toBe(0);
    expect(result.nationalPension.monthly).toBe(0);
    expect(Number.isFinite(result.requiredMonthlySaving)).toBe(true);
  });
});

describe('退休年齡邊界（2026-12-30 巡檢）', () => {
  it('目前年齡 0 箝制為 18 歲，不灌水累積期', () => {
    const zero = calculateRetirementCombined({ ...baseInput, currentAge: 0 });
    const eighteen = calculateRetirementCombined({ ...baseInput, currentAge: 18 });
    expect(zero).toEqual(eighteen);
  });
});
