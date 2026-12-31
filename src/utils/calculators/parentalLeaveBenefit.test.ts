import { describe, expect, it } from 'vitest';
import {
  calculateParentalLeaveBenefit,
  resolveAverageInsuredSalary,
} from './parentalLeaveBenefit';

describe('育嬰留職停薪津貼', () => {
  it('投保薪資 45,800：每月 36,640（津貼 27,480＋補助 9,160）、6 個月 219,840', () => {
    // 津貼＝45,800 × 60%＝27,480；補助＝45,800 × 20%＝9,160；合計 36,640；×6＝219,840
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: 45_800, months: 6 } });
    expect(r.self.monthlyBenefit).toBe(27_480);
    expect(r.self.monthlySubsidy).toBe(9_160);
    expect(r.self.monthlyTotal).toBe(36_640);
    expect(r.self.total).toBe(219_840);
    expect(r.combinedTotal).toBe(219_840);
    expect(r.spouse).toBeNull();
    expect(r.newSystemPreview).toBeNull();
  });

  it('投保薪資 29,500：每月 23,600（津貼 17,700＋補助 5,900）', () => {
    // 津貼＝29,500 × 60%＝17,700；補助＝29,500 × 20%＝5,900；合計 23,600
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: 29_500, months: 6 } });
    expect(r.self.monthlyBenefit).toBe(17_700);
    expect(r.self.monthlySubsidy).toBe(5_900);
    expect(r.self.monthlyTotal).toBe(23_600);
    expect(r.self.total).toBe(141_600);
  });

  it('勞保局官方範例：平均月投保薪資 36,300 → 每月 29,040', () => {
    // 勞保局問答範例：36,300 × 80%＝29,040（津貼 21,780＋補助 7,260）
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: 36_300, months: 3 } });
    expect(r.self.monthlyBenefit).toBe(21_780);
    expect(r.self.monthlySubsidy).toBe(7_260);
    expect(r.self.monthlyTotal).toBe(29_040);
    expect(r.self.total).toBe(87_120);
  });

  it('月薪對應級距：40,000 → 級距 40,100 → 每月 32,080', () => {
    const resolved = resolveAverageInsuredSalary({ mode: 'salary', salary: 40_000 });
    expect(resolved.grade).toBe(40_100);
    expect(resolved.averageSalary).toBe(40_100);
    // 40,100 × 60%＝24,060；× 20%＝8,020；合計 32,080
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: resolved.averageSalary, months: 6 } });
    expect(r.self.monthlyTotal).toBe(32_080);
  });

  it('月薪超過上限：60,000 → 按就保上限 50,600 計算並標示 capped', () => {
    const resolved = resolveAverageInsuredSalary({ mode: 'salary', salary: 60_000 });
    expect(resolved.grade).toBe(50_600);
    expect(resolved.capped).toBe(true);
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: resolved.averageSalary, months: 6 } });
    expect(r.self.monthlyTotal).toBe(40_480);
  });

  it('月薪低於最低級距：25,000 → 按最低級距 30,900 並標示 floored', () => {
    const resolved = resolveAverageInsuredSalary({ mode: 'salary', salary: 25_000 });
    expect(resolved.grade).toBe(30_900);
    expect(resolved.floored).toBe(true);
  });

  it('直接輸入平均月投保薪資：超過上限按 50,600、小數四捨五入至元', () => {
    const over = resolveAverageInsuredSalary({ mode: 'average', averageSalary: 52_000 });
    expect(over.averageSalary).toBe(50_600);
    expect(over.capped).toBe(true);
    // 36,300.5 元以下四捨五入 → 36,301
    const frac = resolveAverageInsuredSalary({ mode: 'average', averageSalary: 36_300.5 });
    expect(frac.averageSalary).toBe(36_301);
  });

  it('捨入：津貼與補助分別計算至元（角以下四捨五入）後相加', () => {
    // 平均 29,503：津貼＝29,503 × 60%＝17,701.8 → 17,702；補助＝29,503 × 20%＝5,900.6 → 5,901；合計 23,603
    const r = calculateParentalLeaveBenefit({ self: { averageSalary: 29_503, months: 1 } });
    expect(r.self.monthlyBenefit).toBe(17_702);
    expect(r.self.monthlySubsidy).toBe(5_901);
    expect(r.self.monthlyTotal).toBe(23_603);
  });

  it('月數邊界：現行制最長 6 個月，輸入 9 按 6 計；0 個月總額 0', () => {
    const over = calculateParentalLeaveBenefit({ self: { averageSalary: 45_800, months: 9 } });
    expect(over.self.months).toBe(6);
    expect(over.self.total).toBe(219_840);
    const zero = calculateParentalLeaveBenefit({ self: { averageSalary: 45_800, months: 0 } });
    expect(zero.self.total).toBe(0);
    expect(zero.self.monthlyTotal).toBe(36_640);
  });

  it('雙親合計：本人 45,800×6 個月＋配偶 36,300×6 個月＝394,080', () => {
    // 本人 36,640 × 6＝219,840；配偶 29,040 × 6＝174,240；合計 394,080
    const r = calculateParentalLeaveBenefit({
      self: { averageSalary: 45_800, months: 6 },
      spouse: { averageSalary: 36_300, months: 6 },
    });
    expect(r.spouse?.monthlyTotal).toBe(29_040);
    expect(r.combinedTotal).toBe(394_080);
  });

  it('2027 新制 6+3：雙親各 9 個月合計 591,120（2027-01-01 施行）', () => {
    // 本人 36,640 × 9＝329,760（多領 3 個月＝109,920）；配偶 29,040 × 9＝261,360（多領 87,120）；合計 591,120
    const r = calculateParentalLeaveBenefit({
      self: { averageSalary: 45_800, months: 6 },
      spouse: { averageSalary: 36_300, months: 6 },
    });
    expect(r.newSystemPreview?.selfTotal).toBe(329_760);
    expect(r.newSystemPreview?.spouseTotal).toBe(261_360);
    expect(r.newSystemPreview?.combinedTotal).toBe(591_120);
    expect(r.newSystemPreview?.selfExtraTotal).toBe(109_920);
    expect(r.newSystemPreview?.spouseExtraTotal).toBe(87_120);
  });

  it('異常輸入：0、負數、NaN 歸零；極大值按上限不溢出', () => {
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: 0, months: 6 } }).self.monthlyTotal).toBe(0);
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: -10_000, months: 6 } }).self.monthlyTotal).toBe(0);
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: NaN, months: NaN } }).self.total).toBe(0);
    const huge = calculateParentalLeaveBenefit({ self: { averageSalary: 500_000, months: 6 } });
    expect(huge.self.appliedSalary).toBe(50_600);
    expect(huge.self.monthlyTotal).toBe(40_480);
    expect(resolveAverageInsuredSalary({ mode: 'salary', salary: 0 }).averageSalary).toBe(0);
    expect(resolveAverageInsuredSalary({ mode: 'average', averageSalary: NaN }).averageSalary).toBe(0);
  });
});
