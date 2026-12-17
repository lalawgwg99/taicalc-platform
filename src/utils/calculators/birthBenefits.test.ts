import { describe, expect, it } from 'vitest';
import { calculateBirthBenefits } from './birthBenefits';

const base = {
  monthlySalary: 45800,
  averageInsuredSalary: 45800,
  babies: 1,
  tenureOver6Months: true,
  maternitySystem: '2027' as const,
  selfLeaveMonths: 6,
};

describe('生小孩三筆錢', () => {
  it('投保上限單胎 2027 新制：生育 10 萬（給付 91,600＋補助 8,400）、產假 14 週、留停 6 個月 219,840', () => {
    const r = calculateBirthBenefits(base);
    expect(r.maternityBenefit).toBe(91600);
    expect(r.birthSubsidy).toBe(8400);
    expect(r.birthTotal).toBe(100000);
    expect(r.maternityWeeks).toBe(14);
    expect(r.maternityPay).toBe(Math.round((45800 / 30) * 98)); // 149,613
    expect(r.leaveMonthly).toBe(36640);
    expect(r.leaveTotal).toBe(219840);
    expect(r.grandTotal).toBe(100000 + r.maternityPay + 219840);
  });

  it('2026 現行產假 8 週（56 天）', () => {
    const r = calculateBirthBenefits({ ...base, maternitySystem: '2026' });
    expect(r.maternityDays).toBe(56);
    expect(r.maternityPay).toBe(Math.round((45800 / 30) * 56)); // 85,493
  });

  it('雙胞胎生育合計 20 萬、給付比例增給', () => {
    const r = calculateBirthBenefits({ ...base, babies: 2 });
    expect(r.maternityBenefit).toBe(183200);
    expect(r.birthTotal).toBe(200000);
    expect(r.birthSubsidy).toBe(16800);
  });

  it('任職未滿 6 個月產假薪水減半', () => {
    const full = calculateBirthBenefits(base);
    const half = calculateBirthBenefits({ ...base, tenureOver6Months: false });
    expect(half.maternityPay).toBe(Math.round(full.maternityPay / 2));
  });

  it('投保薪資超過上限按 45,800 算；月薪 6 萬留停每月少領 23,360', () => {
    const r = calculateBirthBenefits({ ...base, monthlySalary: 60000, averageInsuredSalary: 60000 });
    expect(r.appliedInsuredSalary).toBe(45800);
    expect(r.leaveMonthly).toBe(36640);
    expect(r.monthlyShortfall).toBe(23360);
  });

  it('配偶一起請領加進合計；不請留停第三筆為 0', () => {
    const r = calculateBirthBenefits({
      ...base,
      selfLeaveMonths: 0,
      spouse: { averageInsuredSalary: 36300, months: 6 },
    });
    expect(r.leaveTotal).toBe(0);
    expect(r.spouseLeaveMonthly).toBe(29040);
    expect(r.spouseLeaveTotal).toBe(174240);
  });
});
