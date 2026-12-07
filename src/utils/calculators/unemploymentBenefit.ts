// 失業給付試算核心
// 來源：就業保險法第 16 條、勞保局失業給付試算說明。
// 給付＝離職退保前 6 個月平均月投保薪資 × 60%，最長 6 個月；
// 離職時年滿 45 歲或領有身心障礙證明者，最長 9 個月。
// 扶養眷屬加給（勞保局：每名受扶養眷屬加給平均月投保薪資 10%、
// 最多 2 名）已納入計算：月給付＝平均薪資 × (60% + 10% × n)。實際金額以勞保局核定為準。

export interface UnemploymentInput {
  averageSalary: number;
  age: number;
  disabled: boolean;
  dependents?: number;
}

export interface UnemploymentResult {
  monthly: number;
  maxMonths: number;
  maxTotal: number;
  appliedSalary: number;
  salaryCapped: boolean;
}

import { EMPLOYMENT_INSURED_SALARY_CAP } from '../../data/calculators/taiwanInsurance';

// 就業保險投保薪資上限以 taiwanInsurance.ts 為單一來源（115 年 45,800 元；
// 116 年起上限提高至至少 5 萬元，分級表尚未公告，公告後同步更新該處）
export { EMPLOYMENT_INSURED_SALARY_CAP };

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function calculateUnemploymentBenefit(input: UnemploymentInput): UnemploymentResult {
  const rawSalary = num(input.averageSalary);
  const salary = Math.min(rawSalary, EMPLOYMENT_INSURED_SALARY_CAP);
  const salaryCapped = rawSalary > EMPLOYMENT_INSURED_SALARY_CAP;
  const age = Math.floor(num(input.age));
  const dependents = Math.min(2, Math.max(0, Math.floor(num(input.dependents ?? 0))));
  const maxMonths = age >= 45 || input.disabled === true ? 9 : 6;
  const monthly = Math.round(salary * (0.6 + 0.1 * dependents));
  return { monthly, maxMonths, maxTotal: monthly * maxMonths, appliedSalary: salary, salaryCapped };
}
