// 生小孩三筆錢試算核心：生育給付＋補助、產假薪水、育嬰留停津貼。
// 法源：
// 1) 生育給付＋補助：勞工保險條例第 32 條（分娩或早產一次給與 60 日，
//    即平均月投保薪資 2 個月，雙生以上比例增給）；勞動部「勞工生育補助要點」
//    （2025-12-02 發布）第 5 點：2026-01-01 以後分娩或早產，生育給付加計
//    補助合計每胎 100,000 元，雙生以上比例增給，合併發給免另行申請。
// 2) 產假薪水：性別平等工作法第 15 條（現行產假 8 週；2026-11-13 三讀、
//    行政院 2026-12-16 發布施行令，2027-01-01 起延長為 14 週，前 8 週強制
//    休假、第 9 至 14 週得申請提前銷假，雇主依法給付之薪資得向中央主管
//    機關申請補助）；工資依勞動基準法第 50 條第 2 項：受僱滿 6 個月工資
//    照給，未滿 6 個月減半。本工具以「月薪 ÷ 30 × 產假日數」估算，實際
//    依公司工資計算方式為準。
// 3) 育嬰留停津貼：就業保險法第 19-2 條 60%＋政府加發 20%＝平均月投保
//    薪資 80%，每名子女每人最長 6 個月（2027-01-01 起 6+3：雙親各領滿
//    6 個月可各再領 3 個月）；投保薪資上限 45,800 元，每月最高 36,640 元。
//    津貼與補助分別算到元再相加（沿用 parentalLeaveBenefit 捨入方式）。

import Decimal from 'decimal.js';
import { EMPLOYMENT_INSURED_SALARY_CAP } from '../../data/calculators/taiwanInsurance';

export const BIRTH_TOTAL_PER_BABY = 100000;
export const MATERNITY_LEAVE_WEEKS_CURRENT = 8;
export const MATERNITY_LEAVE_WEEKS_2027 = 14;

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const round = (v: Decimal): number => v.round().toNumber();

export interface BirthBenefitsInput {
  /** 媽媽月薪（稅前，產假薪水與少領差額用） */
  monthlySalary: number;
  /** 媽媽平均月投保薪資（生育給付與留停津貼用，上限 45,800） */
  averageInsuredSalary: number;
  /** 胎數（1 單胎、2 雙胞胎、3 三胞胎） */
  babies: number;
  /** 任職是否滿 6 個月（產假工資照給／減半） */
  tenureOver6Months: boolean;
  /** 產假適用制度：2026 現行 8 週／2027 新制 14 週 */
  maternitySystem: '2026' | '2027';
  /** 媽媽預計請領留停月數（0–6） */
  selfLeaveMonths: number;
  /** 配偶（可選）：平均月投保薪資與請領月數 */
  spouse?: { averageInsuredSalary: number; months: number } | null;
}

export interface BirthBenefitsResult {
  appliedInsuredSalary: number;
  babies: number;
  // 第一筆：生育給付＋補助
  maternityBenefit: number; // 勞保生育給付（投保薪資 2 個月 × 胎數）
  birthSubsidy: number; // 政府補助差額
  birthTotal: number; // 合計（每胎 10 萬 × 胎數）
  // 第二筆：產假薪水
  maternityWeeks: number;
  maternityDays: number;
  maternityPay: number;
  // 第三筆：育嬰留停津貼
  leaveMonthly: number; // 媽媽每月（80%）
  leaveMonths: number;
  leaveTotal: number;
  spouseLeaveMonthly: number;
  spouseLeaveTotal: number;
  // 合計與少領
  grandTotal: number;
  /** 請留停每月比上班月薪少領多少（月薪 − 津貼，可能為負不顯示） */
  monthlyShortfall: number;
}

const clampMonths = (m: number): number => Math.min(6, Math.max(0, Math.floor(num(m))));

function leaveMonthlyOf(averageInsuredSalary: number): number {
  const applied = Math.min(round(new Decimal(num(averageInsuredSalary))), EMPLOYMENT_INSURED_SALARY_CAP);
  const base = new Decimal(applied);
  return round(base.mul(0.6)) + round(base.mul(0.2));
}

export function calculateBirthBenefits(input: BirthBenefitsInput): BirthBenefitsResult {
  const babies = Math.min(3, Math.max(1, Math.floor(num(input.babies)) || 1));
  const appliedInsuredSalary = Math.min(
    round(new Decimal(num(input.averageInsuredSalary))),
    EMPLOYMENT_INSURED_SALARY_CAP,
  );

  // 第一筆：給付 = 平均月投保薪資 × 2 個月 × 胎數；補助補到每胎 10 萬
  const maternityBenefit = appliedInsuredSalary * 2 * babies;
  const birthTotal = BIRTH_TOTAL_PER_BABY * babies;
  const birthSubsidy = Math.max(0, birthTotal - maternityBenefit);

  // 第二筆：月薪 ÷ 30 × 產假日數，任職未滿 6 個月減半
  const maternityWeeks = input.maternitySystem === '2027'
    ? MATERNITY_LEAVE_WEEKS_2027
    : MATERNITY_LEAVE_WEEKS_CURRENT;
  const maternityDays = maternityWeeks * 7;
  const payRate = input.tenureOver6Months ? 1 : 0.5;
  const maternityPay = round(
    new Decimal(num(input.monthlySalary)).div(30).mul(maternityDays).mul(payRate),
  );

  // 第三筆：投保薪資 80% × 月數（媽媽＋配偶）
  const leaveMonthly = leaveMonthlyOf(appliedInsuredSalary);
  const leaveMonths = clampMonths(input.selfLeaveMonths);
  const leaveTotal = leaveMonthly * leaveMonths;
  const spouseLeaveMonthly = input.spouse ? leaveMonthlyOf(input.spouse.averageInsuredSalary) : 0;
  const spouseLeaveTotal = input.spouse
    ? spouseLeaveMonthly * clampMonths(input.spouse.months)
    : 0;

  return {
    appliedInsuredSalary,
    babies,
    maternityBenefit,
    birthSubsidy,
    birthTotal,
    maternityWeeks,
    maternityDays,
    maternityPay,
    leaveMonthly,
    leaveMonths,
    leaveTotal,
    spouseLeaveMonthly,
    spouseLeaveTotal,
    grandTotal: birthTotal + maternityPay + leaveTotal + spouseLeaveTotal,
    monthlyShortfall: Math.round(num(input.monthlySalary)) - leaveMonthly,
  };
}
