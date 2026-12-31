import {
  EMPLOYEE_HEALTH_SHARE,
  EMPLOYEE_LABOR_SHARE,
  EMPLOYER_HEALTH_DEPENDENT_FACTOR,
  EMPLOYER_HEALTH_SHARE,
  EMPLOYER_LABOR_SHARE,
  EMPLOYER_PENSION_RATE,
  HEALTH_INSURANCE_GRADES,
  HEALTH_INSURANCE_GRADES_2027_DRAFT,
  HEALTH_INSURANCE_MAX,
  HEALTH_INSURANCE_RATE,
  LABOR_INSURANCE_GRADES,
  LABOR_INSURANCE_GRADES_2027,
  LABOR_INSURANCE_MAX,
  EMPLOYMENT_INSURANCE_GRADES,
  EMPLOYMENT_INSURED_SALARY_CAP,
  LABOR_ORDINARY_INSURANCE_RATE_2027,
  NON_EMPLOYEE_LABOR_INSURANCE_RATE,
  NON_EMPLOYEE_LABOR_INSURANCE_RATE_2027,
  UNION_HEALTH_SHARE,
  UNION_LABOR_SHARE,
  calcSplitLaborPremiumParts,
  capHealthDependents,
  getInsuredSalary,
  type InsuranceRole
} from '../../data/calculators/taiwanInsurance';
import { getPensionGrade } from './pensionGrade';

export interface InsuranceCalculationInput {
  salary: number;
  role: InsuranceRole;
  dependents?: number;
}

export interface InsuranceCalculationResult {
  workerLabor: number;
  /** 勞保普通事故自付（一般受僱者與就保分開四捨五入；工會／雇主身分無就保，全額在此） */
  workerLaborOrdinary: number;
  /** 就業保險自付（僅一般受僱者；工會／雇主身分為 0） */
  workerLaborEmployment: number;
  workerHealth: number;
  workerTotal: number;
  employerLabor: number;
  employerLaborOrdinary: number;
  employerLaborEmployment: number;
  employerHealth: number;
  employerPension: number;
  employerTotal: number;
  laborBracket: number;
  healthBracket: number;
  pensionBasis: number;
  effectiveDependents: number;
}

const normalizeSalary = (salary: number): number => (Number.isFinite(salary) ? Math.min(999_999_999, Math.max(0, salary)) : 0);

interface InsuranceParamSet {
  laborGrades: readonly number[];
  employmentGrades: readonly number[];
  healthGrades: readonly number[];
  ordinaryRate: number | undefined;
  nonEmployeeRate: number;
}

const PARAMS_2026: InsuranceParamSet = {
  laborGrades: LABOR_INSURANCE_GRADES,
  employmentGrades: EMPLOYMENT_INSURANCE_GRADES,
  healthGrades: HEALTH_INSURANCE_GRADES,
  ordinaryRate: undefined,
  nonEmployeeRate: NON_EMPLOYEE_LABOR_INSURANCE_RATE
};

// 116 年對照：勞保 10 級＋普通事故 12%（工會／雇主身分同為 12%）已公告；
// 健保 57 級草案暫估（正式公告未發布，呈現時必須明示）。
const PARAMS_2027: InsuranceParamSet = {
  laborGrades: LABOR_INSURANCE_GRADES_2027,
  employmentGrades: EMPLOYMENT_INSURANCE_GRADES,
  healthGrades: HEALTH_INSURANCE_GRADES_2027_DRAFT,
  ordinaryRate: LABOR_ORDINARY_INSURANCE_RATE_2027,
  nonEmployeeRate: NON_EMPLOYEE_LABOR_INSURANCE_RATE_2027
};

const calculateInsurancePremiumsWithParams = (
  input: InsuranceCalculationInput,
  params: InsuranceParamSet
): InsuranceCalculationResult => {
  const salary = normalizeSalary(input.salary);
  const effectiveDependents = capHealthDependents(input.dependents ?? 0);
  // 薪資未填（0）時不套最低級距顯示保費，避免「月薪 0 卻要繳 1,196 元」的誤導畫面
  if (salary <= 0) {
    return {
      workerLabor: 0, workerLaborOrdinary: 0, workerLaborEmployment: 0,
      workerHealth: 0, workerTotal: 0,
      employerLabor: 0, employerLaborOrdinary: 0, employerLaborEmployment: 0,
      employerHealth: 0, employerPension: 0, employerTotal: 0,
      laborBracket: 0, healthBracket: 0, pensionBasis: 0, effectiveDependents
    };
  }
  const laborBracket = getInsuredSalary(salary, params.laborGrades, LABOR_INSURANCE_MAX);
  const healthBracket = getInsuredSalary(salary, params.healthGrades, HEALTH_INSURANCE_MAX);
  const pensionBasis = getPensionGrade(salary);
  const employmentBracket = getInsuredSalary(salary, params.employmentGrades, EMPLOYMENT_INSURED_SALARY_CAP);

  let workerLabor = 0;
  let workerLaborOrdinary = 0;
  let workerLaborEmployment = 0;
  let employerLaborOrdinary = 0;
  let employerLaborEmployment = 0;
  let workerHealth = 0;
  let employerLabor = 0;
  let employerHealth = 0;
  let employerPension = 0;

  if (input.role === 'employee') {
    // 勞保費＝勞保普通事故費＋就業保險費，各自四捨五入再相加（勞保局分擔表算法）
    const workerParts = calcSplitLaborPremiumParts(laborBracket, EMPLOYEE_LABOR_SHARE, params.ordinaryRate, employmentBracket);
    workerLabor = workerParts.total;
    workerLaborOrdinary = workerParts.ordinary;
    workerLaborEmployment = workerParts.employment;
    // 健保費依健保署分擔金額表：本人與每位眷屬同額（先四捨五入），總額＝每人金額×（1＋眷屬數）；
    // 先乘後四捨五入會在 50,600 元級距眷屬 3 人時差 1 元（3,139 vs 表列 3,140）
    workerHealth =
      Math.round(healthBracket * HEALTH_INSURANCE_RATE * EMPLOYEE_HEALTH_SHARE) *
      (1 + effectiveDependents);
    const employerParts = calcSplitLaborPremiumParts(laborBracket, EMPLOYER_LABOR_SHARE, params.ordinaryRate, employmentBracket);
    employerLabor = employerParts.total;
    employerLaborOrdinary = employerParts.ordinary;
    employerLaborEmployment = employerParts.employment;
    employerHealth = Math.round(
      healthBracket * HEALTH_INSURANCE_RATE * EMPLOYER_HEALTH_SHARE * EMPLOYER_HEALTH_DEPENDENT_FACTOR
    );
    employerPension = Math.round(pensionBasis * EMPLOYER_PENSION_RATE);
  } else if (input.role === 'union') {
    workerLabor = Math.round(laborBracket * params.nonEmployeeRate * UNION_LABOR_SHARE);
    workerLaborOrdinary = workerLabor;
    workerHealth =
      Math.round(healthBracket * HEALTH_INSURANCE_RATE * UNION_HEALTH_SHARE) *
      (1 + effectiveDependents);
  } else {
    workerLabor = Math.round(laborBracket * params.nonEmployeeRate);
    workerLaborOrdinary = workerLabor;
    workerHealth =
      Math.round(healthBracket * HEALTH_INSURANCE_RATE) * (1 + effectiveDependents);
  }

  return {
    workerLabor,
    workerLaborOrdinary,
    workerLaborEmployment,
    workerHealth,
    workerTotal: workerLabor + workerHealth,
    employerLabor,
    employerLaborOrdinary,
    employerLaborEmployment,
    employerHealth,
    employerPension,
    employerTotal: employerLabor + employerHealth + employerPension,
    laborBracket,
    healthBracket,
    pensionBasis,
    effectiveDependents
  };
};

/** 現行（2027）參數試算。 */
export const calculateInsurancePremiums = (
  input: InsuranceCalculationInput
): InsuranceCalculationResult => calculateInsurancePremiumsWithParams(input, PARAMS_2026);

/**
 * 116 年（2027）對照試算：勞保 10 級＋普通事故 12% 已公告；
 * 健保以 57 級草案暫估（正式公告未發布），呈現時必須明示暫估。
 */
export const calculateInsurancePremiums2027 = (
  input: InsuranceCalculationInput
): InsuranceCalculationResult => calculateInsurancePremiumsWithParams(input, PARAMS_2027);
