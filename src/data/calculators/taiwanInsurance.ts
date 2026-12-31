import Decimal from 'decimal.js';

export type InsuranceRole = 'employee' | 'union' | 'employer';

// 現行參數年度（西元）；2027/1/1 切換時與下方費率、級距表一併更新。
export const PARAM_YEAR = 2027;

export const MINIMUM_WAGE = 30900;
export const MINIMUM_HOURLY_WAGE = 205;
export const LABOR_INSURANCE_MAX = 45800;
// 就業保險投保薪資上限：116 年起與勞保分流，勞動部 115/12/30 勞動保 1 字
// 第 1150102990 號令發布就業保險投保薪資分級表（12 級），上限 50,600 元，
// 2027-01-01 起實施。
export const EMPLOYMENT_INSURED_SALARY_CAP = 50600;
export const HEALTH_INSURANCE_MAX = 313000;
export const LABOR_PENSION_MAX = 150000;
export const MAX_HEALTH_DEPENDENTS = 3;

// 116 年一般受僱勞工：勞保普通事故 12% + 就業保險 1%（勞保局 116 年費率公告）。
export const LABOR_INSURANCE_RATE = 0.13;
// 勞保普通事故費率（不含就業保險 1%）：115 年 11.5%。勞保局〈勞工保險普通事故
// 及就業保險合計之保險費分擔金額表〉將勞保與就保分開四捨五入再相加；合計費率
// 一次四捨五入會在 40,100 元級距差 1 元（勞工自付 1,002 vs 1,003），29,500 元
// 級距雇主負擔差 1 元（2,582 vs 2,581）。本站勞保費依勞保局分表方式計算。
export const LABOR_ORDINARY_INSURANCE_RATE = 0.12;
export const EMPLOYMENT_INSURANCE_RATE = 0.01;
export const NON_EMPLOYEE_LABOR_INSURANCE_RATE = 0.12;
export const HEALTH_INSURANCE_RATE = 0.0517;
export const SUPPLEMENTARY_HEALTH_RATE = 0.0211;

export const EMPLOYEE_LABOR_SHARE = 0.2;
export const EMPLOYEE_HEALTH_SHARE = 0.3;
export const EMPLOYER_LABOR_SHARE = 0.7;
export const EMPLOYER_HEALTH_SHARE = 0.6;
export const EMPLOYER_HEALTH_DEPENDENT_FACTOR = 1.56;
export const EMPLOYER_PENSION_RATE = 0.06;
export const UNION_LABOR_SHARE = 0.6;
export const UNION_HEALTH_SHARE = 0.6;

export const LABOR_INSURANCE_GRADES: readonly number[] = [
  30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800
];

// 就業保險投保薪資分級表（116 年，12 級）：勞動部 115/12/30 勞動保 1 字
// 第 1150102990 號令發布，2027-01-01 起實施；月薪 45,801～48,200 元對
// 48,200 元級、48,201 元以上對 50,600 元級，與勞保上限 45,800 元分流。
export const EMPLOYMENT_INSURANCE_GRADES: readonly number[] = [
  30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800,
  48200, 50600
];

// 健保投保金額分級表 57 級：健保署 115/12/16 發布 116 年保險費負擔金額表
// （表頭仍標「草案」、116/1/1 起實施，第 1 級 30,900 元、本人 479 元）；
// 分級表正式公告（行政院公報）未發布，正式公告後逐級核對更新，頁面須明示。
export const HEALTH_INSURANCE_GRADES: readonly number[] = [
  30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800,
  48200, 50600, 53000, 55400, 57800, 60800, 63800, 66800, 69800, 72800,
  76500, 80200, 83900, 87600, 92100, 96600, 101100, 105600, 110100, 115500,
  120900, 126300, 131700, 137100, 142500, 147900, 150000, 156400, 162800,
  169200, 175600, 182000, 189500, 197000, 204500, 212000, 219500, 228200,
  236900, 245600, 254300, 263000, 273000, 283000, 293000, 303000, 313000
];

export const getInsuredSalary = (
  salary: number,
  table: readonly number[],
  max: number
): number => {
  const normalizedSalary = Math.max(0, salary);

  if (normalizedSalary < table[0]) {
    return table[0];
  }

  if (normalizedSalary >= max) {
    return max;
  }

  for (const grade of table) {
    if (grade >= normalizedSalary) {
      return grade;
    }
  }

  return max;
};

export const capHealthDependents = (dependents: number): number => {
  const normalizedDependents = Number.isFinite(dependents) ? Math.floor(dependents) : 0;
  return Math.min(MAX_HEALTH_DEPENDENTS, Math.max(0, normalizedDependents));
};

// 一般受僱勞工的勞保費（勞工自付或雇主負擔）：勞保普通事故費與就業保險費
// 各自四捨五入再相加，與勞保局分擔金額表一致。Decimal 十進位運算避免
// 浮點誤差踩到 .5 邊界（例如 29,500 元級距就保雇主負擔 206.5 應進為 207）。
export const calcSplitLaborPremium = (
  grade: number,
  share: number,
  ordinaryRate: number = LABOR_ORDINARY_INSURANCE_RATE,
  employmentGrade: number = grade
): number => {
  const g = new Decimal(grade);
  return g
    .mul(ordinaryRate)
    .mul(share)
    .round()
    .plus(new Decimal(employmentGrade).mul(EMPLOYMENT_INSURANCE_RATE).mul(share).round())
    .toNumber();
};

// 勞保普通事故與就業保險分開列示（116 年對照逐項拆解用）：各自四捨五入，
// 合計與 calcSplitLaborPremium 一致。
export const calcSplitLaborPremiumParts = (
  grade: number,
  share: number,
  ordinaryRate: number = LABOR_ORDINARY_INSURANCE_RATE,
  employmentGrade: number = grade
): { ordinary: number; employment: number; total: number } => {
  const g = new Decimal(grade);
  const ordinary = g.mul(ordinaryRate).mul(share).round().toNumber();
  const employment = new Decimal(employmentGrade).mul(EMPLOYMENT_INSURANCE_RATE).mul(share).round().toNumber();
  return { ordinary, employment, total: ordinary + employment };
};

// ── 116 年（2027）對照參數 ──────────────────────────────────────────────
// 2027/1/1 正式切換前，薪資頁與勞健保頁先以「對照」呈現，現行試算不動。
// 已公告：最低工資 30,900／時薪 205（勞動部 116 年最低工資公告）；勞保普通
// 事故費率 12%＋就保 1%＝13%、勞保分級表 10 級（第 1 級 30,900、刪 30,300、
// 上限 45,800，勞動部 115/11/17 勞動保 3 字第 1150093467 號令）；勞退分級表
// 第 26 級 30,900（勞動部 115/11/20 勞動福 3 字第 1150154418 號令）。
export const MINIMUM_WAGE_2027 = 30900;
export const MINIMUM_HOURLY_WAGE_2027 = 205;
export const LABOR_ORDINARY_INSURANCE_RATE_2027 = 0.12;
export const LABOR_INSURANCE_RATE_2027 = 0.13;
export const NON_EMPLOYEE_LABOR_INSURANCE_RATE_2027 = 0.12;

export const LABOR_INSURANCE_GRADES_2027: readonly number[] = [
  30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800
];

// 健保分級表 57 級為衛福部 115/12/1 預告草案（衛部保字第 1151260596 號），
// 正式公告未發布：第 1 級 30,900、刪 30,300、上限 313,000 不變。116 年對照
// 的健保金額以此草案暫估，頁面必須明示「草案暫估、正式公告後更新」，
// 不得當成已公告數字。費率維持 5.17%。
export const HEALTH_INSURANCE_GRADES_2027_DRAFT: readonly number[] = [
  30900, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800,
  48200, 50600, 53000, 55400, 57800, 60800, 63800, 66800, 69800, 72800,
  76500, 80200, 83900, 87600, 92100, 96600, 101100, 105600, 110100, 115500,
  120900, 126300, 131700, 137100, 142500, 147900, 150000, 156400, 162800,
  169200, 175600, 182000, 189500, 197000, 204500, 212000, 219500, 228200,
  236900, 245600, 254300, 263000, 273000, 283000, 293000, 303000, 313000
];

// 2026 年歷史級距（文章內嵌對照用）：勞保 11 級、健保 58 級。
export const LABOR_INSURANCE_GRADES_2026: readonly number[] = [
  29500, 30300, 31800, 33300, 34800, 36300, 38200, 40100, 42000, 43900, 45800
];
export const HEALTH_INSURANCE_GRADES_2026: readonly number[] = [
  29500, 30300, ...HEALTH_INSURANCE_GRADES_2027_DRAFT.slice(1)
];
