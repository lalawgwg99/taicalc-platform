import Decimal from 'decimal.js';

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
  LABOR_ORDINARY_INSURANCE_RATE,
  LABOR_ORDINARY_INSURANCE_RATE_2027,
  SUPPLEMENTARY_HEALTH_RATE,
  calcSplitLaborPremium,
  calcSplitLaborPremiumParts,
  capHealthDependents,
  getInsuredSalary
} from '../../data/calculators/taiwanInsurance';
import { getPensionGrade } from './pensionGrade';

export interface SalaryCalculationInput {
  salary: number;
  bonusMonths: number;
  pensionRate: number;
  /** 健保眷屬人數（0–3，3 人以上以 3 人計） */
  healthDependents?: number;
}

export interface SalaryCalculationResult {
  labor: number;
  /** 勞保普通事故自付（與就保分開四捨五入，合計＝labor） */
  laborOrdinary: number;
  /** 就業保險自付（與勞保普通事故分開四捨五入，合計＝labor） */
  laborEmployment: number;
  health: number;
  healthPerPerson: number;
  healthDependents: number;
  penS: number;
  mNet: number;
  yNet: number;
  employerLabor: number;
  employerHealth: number;
  employerPension: number;
  empCost: number;
  tCost: number;
  laborGrade: number;
  healthGrade: number;
  pensionBasis: number;
}

export const estimateAnnualSalaryIncome = (salary: number, bonusMonths: number): number => {
  const normalizedSalary = Number.isFinite(salary) ? Math.max(0, salary) : 0;
  const normalizedBonusMonths = Number.isFinite(bonusMonths) ? Math.min(24, Math.max(0, bonusMonths)) : 0;
  return Math.round(normalizedSalary * (12 + normalizedBonusMonths));
};

interface SalaryParamSet {
  laborGrades: readonly number[];
  employmentGrades: readonly number[];
  healthGrades: readonly number[];
  ordinaryRate: number;
}

const PARAMS_2026: SalaryParamSet = {
  laborGrades: LABOR_INSURANCE_GRADES,
  employmentGrades: EMPLOYMENT_INSURANCE_GRADES,
  healthGrades: HEALTH_INSURANCE_GRADES,
  ordinaryRate: LABOR_ORDINARY_INSURANCE_RATE
};

// 116 年對照參數：勞保 10 級＋普通事故 12% 已公告；健保 57 級草案暫估
// （正式公告未發布，見 taiwanInsurance 註解），勞退提繳工資級距比照健保級距。
const PARAMS_2027: SalaryParamSet = {
  laborGrades: LABOR_INSURANCE_GRADES_2027,
  employmentGrades: EMPLOYMENT_INSURANCE_GRADES,
  healthGrades: HEALTH_INSURANCE_GRADES_2027_DRAFT,
  ordinaryRate: LABOR_ORDINARY_INSURANCE_RATE_2027
};

const calculateSalaryBreakdownWithParams = (
  input: SalaryCalculationInput,
  params: SalaryParamSet
): SalaryCalculationResult => {
  // 月薪上限 999,999,999（2026-12-30 巡檢）：超大值箝制避免實拿溢出版面；0 維持全 0 不套最低級距
  const salary = new Decimal(Number.isFinite(input.salary) ? Math.min(999_999_999, Math.max(0, input.salary)) : 0);
  const bonusMonths = new Decimal(Number.isFinite(input.bonusMonths) ? Math.min(24, Math.max(0, input.bonusMonths)) : 0);
  // 勞退自提法定上限 6%：localStorage 還原或外部呼叫傳入超限值時箝制，避免自提吃掉整份薪水出現負實拿（2026-11-16 稽核）
  const pensionRate = new Decimal(Number.isFinite(input.pensionRate) ? Math.min(6, Math.max(0, input.pensionRate)) : 0);
  // 健保眷屬 3 人以上以 3 人計（全民健康保險法第 27 條附表備註）；外部傳入超限或小數時箝制
  const healthDependents = capHealthDependents(input.healthDependents ?? 0);

  // 月薪為 0（或被清空成 NaN）時不應套用最低投保級距，否則會顯示負實拿。
  if (salary.isZero()) {
    return {
      labor: 0,
      laborOrdinary: 0,
      laborEmployment: 0,
      health: 0,
      healthPerPerson: 0,
      healthDependents,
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
    };
  }

  const laborGrade = new Decimal(
    getInsuredSalary(salary.toNumber(), params.laborGrades, LABOR_INSURANCE_MAX)
  );
  const healthGrade = new Decimal(
    getInsuredSalary(salary.toNumber(), params.healthGrades, HEALTH_INSURANCE_MAX)
  );
  const pensionBasis = new Decimal(getPensionGrade(salary.toNumber()));
  // 就保級距與勞保分流（116 年上限 50,600）：月薪逾 45,800 時就保費以
  // 48,200／50,600 級計，勞保普通事故仍以 45,800 級計。
  const employmentGrade = getInsuredSalary(
    salary.toNumber(),
    params.employmentGrades,
    EMPLOYMENT_INSURED_SALARY_CAP
  );

  // 勞保費＝勞保普通事故費＋就業保險費，各自四捨五入再相加（勞保局分擔表算法；
  // 合計費率一次四捨五入會在 40,100 元級距差 1 元）。職災、健保與勞退算法不變。
  const laborParts = calcSplitLaborPremiumParts(
    laborGrade.toNumber(),
    EMPLOYEE_LABOR_SHARE,
    params.ordinaryRate,
    employmentGrade
  );
  const labor = laborParts.total;
  // 健保費依健保署分擔金額表：本人與每位眷屬同額（投保金額×5.17%×30% 四捨五入），
  // 總額＝每人金額×（1＋眷屬人數）。先乘後四捨五入會在 50,600 元級距眷屬 3 人時差 1 元（3,139 vs 表列 3,140）。
  const healthPerPerson = healthGrade.mul(HEALTH_INSURANCE_RATE).mul(EMPLOYEE_HEALTH_SHARE).round().toNumber();
  const health = healthPerPerson * (1 + healthDependents);
  const penS = pensionBasis.mul(pensionRate).div(100).round().toNumber();
  // 月薪填小數（如 30,000.5）時實拿四捨五入到整數元，避免顯示 $28,772.5
  const mNet = salary.minus(labor).minus(health).minus(penS).round().toNumber();

  const bonusTotal = salary.mul(bonusMonths);
  const fourTimesInsured = healthGrade.mul(4);
  // 補充保費單次費基上限 1,000 萬（與 yearEndBonus SUPP_BASE_CAP 同口徑，2026-12-28 稽核）
  const suppBase = Decimal.min(Decimal.max(bonusTotal.minus(fourTimesInsured), 0), 10000000);
  const suppHealthBonus = suppBase.mul(SUPPLEMENTARY_HEALTH_RATE).round();

  const employerLabor = calcSplitLaborPremium(
    laborGrade.toNumber(),
    EMPLOYER_LABOR_SHARE,
    params.ordinaryRate,
    employmentGrade
  );
  const employerHealth = healthGrade
    .mul(HEALTH_INSURANCE_RATE)
    .mul(EMPLOYER_HEALTH_SHARE)
    .mul(EMPLOYER_HEALTH_DEPENDENT_FACTOR)
    .round()
    .toNumber();
  const employerPension = pensionBasis.mul(EMPLOYER_PENSION_RATE).round().toNumber();
  const empCost = employerLabor + employerHealth + employerPension;
  const tCost = salary.plus(empCost).toNumber();

  // 整年總共＝稅前實拿（月實拿×12＋年終－補充保費），不含所得稅效果：
  // 稅務區已用 calculateIncomeTax 實算含自提的稅額，若此處再加估計省稅，
  // 扣完稅年薪會把同一筆節稅算兩次（2026-11-03 每日優化發現：45,000 元自提 6%
  // 時舊算法多算 3,957 元）。
  const yNet = new Decimal(mNet)
    .mul(12)
    .plus(bonusTotal)
    .minus(suppHealthBonus)
    .round()
    .toNumber();

  return {
    labor,
    laborOrdinary: laborParts.ordinary,
    laborEmployment: laborParts.employment,
    health,
    healthPerPerson,
    healthDependents,
    penS,
    mNet,
    yNet,
    employerLabor,
    employerHealth,
    employerPension,
    empCost,
    tCost,
    laborGrade: laborGrade.toNumber(),
    healthGrade: healthGrade.toNumber(),
    pensionBasis: pensionBasis.toNumber()
  };
};

/** 現行（2027）參數試算。 */
export const calculateSalaryBreakdown = (
  input: SalaryCalculationInput
): SalaryCalculationResult => calculateSalaryBreakdownWithParams(input, PARAMS_2026);

/**
 * 116 年（2027）對照試算：勞保 10 級＋普通事故 12% 已公告；
 * 健保以 57 級草案暫估（正式公告未發布），呈現時必須明示暫估。
 */
export const calculateSalaryBreakdown2027 = (
  input: SalaryCalculationInput
): SalaryCalculationResult => calculateSalaryBreakdownWithParams(input, PARAMS_2027);
