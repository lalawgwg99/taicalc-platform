// 育嬰留職停薪津貼試算核心
// 法源：就業保險法第 11 條第 1 項第 4 款（資格：就保年資合計滿 1 年、子女滿 3 歲前、
// 依性別平等工作法辦理育嬰留職停薪）、第 19-2 條（前 6 個月平均月投保薪資 60%、
// 每一子女合計最長 6 個月）；就業保險法施行細則第 19-2 條（按月於期初發給，
// 未滿 1 個月以 30 日為 1 個月按比例計算）。
// 政府加發 20%：110 年 7 月 1 日起依《育嬰留職停薪薪資補助要點》加發平均月投保
// 薪資 20% 薪資補助，與津貼合併發給、無須另行申請（勞保局育嬰留職停薪津貼問答），
// 合計為平均月投保薪資 80%。
// 捨入：就保法第 40 條準用勞工保險條例——平均月投保薪資以新臺幣為單位、元以下
// 四捨五入（勞保條例第 19 條）；保險給付金額以新臺幣元為單位、角以下四捨五入
// （勞保條例施行細則第 55 條）。津貼 60% 與補助 20% 分別計算至元後相加。
// 2027 新制（6+3）：性別平等工作法與就業保險法修正 2026-11-13 三讀通過，雙親各
// 領滿 6 個月可各再領 3 個月（每人最長 9 個月、合計 18 個月）；施行日由行政院另定、
// 勞動部目標 2027-01-01，尚未生效。本工具以現行 6 個月為準，9 個月僅作新制預估。
// TODO(2027-switch): 行政院指定施行日期之令發布後，將 6+3 改為正式邏輯（月數開放至 9、
// 資格文案更新）；就保分級表正式公告後 EMPLOYMENT_INSURED_SALARY_CAP 改 50600。
// 2026-12-09 查證：三讀 2026-11-13、行政院會 2026-11-19 定案 116/1/1 上路，施行令未發布。

import Decimal from 'decimal.js';
import {
  EMPLOYMENT_INSURED_SALARY_CAP,
  LABOR_INSURANCE_GRADES,
  getInsuredSalary,
} from '../../data/calculators/taiwanInsurance';

export { EMPLOYMENT_INSURED_SALARY_CAP };

export const PARENTAL_LEAVE_MAX_MONTHS = 6;
export const PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS = 9;

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// 平均月投保薪資：元以下四捨五入（Decimal 避免浮點踩 .5 邊界）
const roundToDollar = (value: Decimal): number => value.round().toNumber();

export interface AverageSalaryResolution {
  averageSalary: number;
  grade: number | null;
  capped: boolean;
  floored: boolean;
}

// 月薪 → 投保級距（沿用站上分級表單一來源）；假設留停前 6 個月同級距，
// 平均月投保薪資即該級距。直接輸入平均值者，四捨五入至元並受就保上限約束。
export function resolveAverageInsuredSalary(input: {
  mode: 'salary' | 'average';
  salary?: number;
  averageSalary?: number;
}): AverageSalaryResolution {
  if (input.mode === 'salary') {
    const salary = num(input.salary);
    if (salary === 0) return { averageSalary: 0, grade: null, capped: false, floored: false };
    const grade = getInsuredSalary(salary, LABOR_INSURANCE_GRADES, EMPLOYMENT_INSURED_SALARY_CAP);
    return {
      averageSalary: grade,
      grade,
      capped: salary > EMPLOYMENT_INSURED_SALARY_CAP,
      floored: salary < LABOR_INSURANCE_GRADES[0],
    };
  }
  const raw = num(input.averageSalary);
  const rounded = roundToDollar(new Decimal(raw));
  return {
    averageSalary: Math.min(rounded, EMPLOYMENT_INSURED_SALARY_CAP),
    grade: null,
    capped: rounded > EMPLOYMENT_INSURED_SALARY_CAP,
    floored: false,
  };
}

export interface ParentalLeavePersonInput {
  averageSalary: number;
  months: number;
}

export interface ParentalLeavePersonResult {
  appliedSalary: number;
  monthlyBenefit: number;
  monthlySubsidy: number;
  monthlyTotal: number;
  months: number;
  total: number;
}

export interface ParentalLeaveResult {
  self: ParentalLeavePersonResult;
  spouse: ParentalLeavePersonResult | null;
  combinedTotal: number;
  maxMonths: number;
  // 2027 新制（6+3）預估：雙親各領滿 6 個月後各再領 3 個月。
  // 僅在雙親都請領時提供；新制尚未生效，金額為預估。
  newSystemPreview: {
    selfTotal: number;
    spouseTotal: number;
    combinedTotal: number;
    selfExtraTotal: number;
    spouseExtraTotal: number;
  } | null;
}

const clampMonths = (months: number): number =>
  Math.min(PARENTAL_LEAVE_MAX_MONTHS, Math.max(0, Math.floor(num(months))));

function calculatePerson(input: ParentalLeavePersonInput): ParentalLeavePersonResult {
  const appliedSalary = Math.min(
    roundToDollar(new Decimal(num(input.averageSalary))),
    EMPLOYMENT_INSURED_SALARY_CAP,
  );
  const base = new Decimal(appliedSalary);
  const monthlyBenefit = roundToDollar(base.mul(0.6));
  const monthlySubsidy = roundToDollar(base.mul(0.2));
  const monthlyTotal = monthlyBenefit + monthlySubsidy;
  const months = clampMonths(input.months);
  return {
    appliedSalary,
    monthlyBenefit,
    monthlySubsidy,
    monthlyTotal,
    months,
    total: monthlyTotal * months,
  };
}

export function calculateParentalLeaveBenefit(input: {
  self: ParentalLeavePersonInput;
  spouse?: ParentalLeavePersonInput | null;
}): ParentalLeaveResult {
  const self = calculatePerson(input.self);
  const spouse = input.spouse ? calculatePerson(input.spouse) : null;
  const combinedTotal = self.total + (spouse?.total ?? 0);

  let newSystemPreview: ParentalLeaveResult['newSystemPreview'] = null;
  if (spouse) {
    const extraMonths = PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS - PARENTAL_LEAVE_MAX_MONTHS;
    const selfExtraTotal = self.monthlyTotal * extraMonths;
    const spouseExtraTotal = spouse.monthlyTotal * extraMonths;
    newSystemPreview = {
      selfTotal: self.monthlyTotal * PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS,
      spouseTotal: spouse.monthlyTotal * PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS,
      combinedTotal:
        self.monthlyTotal * PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS +
        spouse.monthlyTotal * PARENTAL_LEAVE_NEW_SYSTEM_MAX_MONTHS,
      selfExtraTotal,
      spouseExtraTotal,
    };
  }

  return { self, spouse, combinedTotal, maxMonths: PARENTAL_LEAVE_MAX_MONTHS, newSystemPreview };
}
