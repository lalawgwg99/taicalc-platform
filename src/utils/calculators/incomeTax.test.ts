import { describe, it, expect } from 'vitest';
import { calculateIncomeTax } from './incomeTax';

const base = {
  filingStatus: 'single' as const,
  deductionType: 'standard' as const,
  dividendTaxMode: 'combined' as const,
  salaryIncome: 1_000_000,
  spouseSalary: 0,
  dividendIncome: 0,
  interestIncome: 0,
  rentalIncome: 0,
  otherIncome: 0,
  laborPensionSelfContribution: 0,
  dependents: 0,
  longTermCareEligibleCount: 0,
  disabilityCount: 0,
  preschoolCount: 0,
  rentDeduction: 0,
  donationDeduction: 0,
  insuranceDeduction: 0,
  medicalDeduction: 0,
  mortgageDeduction: 0,
  politicalDeduction: 0,
};

describe('incomeTax 115 年度新制', () => {
  it('單身年薪 100 萬、無扶養 → 應納稅額 26,800（免稅額 101,000＋標扣 136,000＋薪扣 227,000）', () => {
    const r = calculateIncomeTax(base);
    expect(r.exemptionAmount).toBe(101_000);
    expect(r.taxableIncome).toBe(536_000);
    expect(r.netTax).toBe(26_800);
  });

  it('未成年子女 2 人 → 免稅額 404,000，基本生活費差額 120,000，稅額 5,650', () => {
    // 成員 3 人：基本生活費總額 660,000；免稅額 404,000＋標扣 136,000＝540,000，差額 120,000
    const r = calculateIncomeTax({ ...base, dependents: 2, minorChildren: 2 });
    expect(r.exemptionAmount).toBe(404_000);
    expect(r.basicLivingTotal).toBe(660_000);
    expect(r.basicLivingDifference).toBe(120_000);
    expect(r.taxableIncome).toBe(113_000);
    expect(r.netTax).toBe(5_650);
  });

  it('單身無扶養 → 基本生活費差額 0（免稅 101,000＋標扣 136,000＝237,000 ＞ 220,000）', () => {
    const r = calculateIncomeTax(base);
    expect(r.basicLivingDifference).toBe(0);
  });

  it('一家四口單薪 120 萬 → 差額 103,000，課稅所得 93,000，稅額 4,650', () => {
    // 成員 4 人：總額 880,000；免稅額 505,000＋夫妻標扣 272,000＝777,000，差額 103,000
    const r = calculateIncomeTax({
      ...base, filingStatus: 'married', salaryIncome: 1_200_000, dependents: 2, minorChildren: 2,
    });
    expect(r.basicLivingDifference).toBe(103_000);
    expect(r.taxableIncome).toBe(93_000);
    expect(r.netTax).toBe(4_650);
  });

  it('扶養 70 歲以上父母 2 人 → 免稅額 101,000＋2×151,500，差額 120,000', () => {
    const r = calculateIncomeTax({ ...base, dependents: 2, elderlyDependents: 2 });
    expect(r.exemptionAmount).toBe(404_000);
    expect(r.basicLivingDifference).toBe(120_000);
    expect(r.netTax).toBe(5_650);
  });

  it('本人年滿 70 歲 → 免稅額 151,500', () => {
    const r = calculateIncomeTax({ ...base, selfAge70: true });
    expect(r.exemptionAmount).toBe(151_500);
    expect(r.taxableIncome).toBe(485_500);
  });

  it('70 歲以上扶養人數與未成年子女合計超過扶養人數時依序 clamp', () => {
    const r = calculateIncomeTax({ ...base, dependents: 2, minorChildren: 1, elderlyDependents: 5 });
    expect(r.exemptionAmount).toBe(101_000 + 151_500 + 151_500);
  });

  it('未成年子女數超過扶養人數時只算到扶養人數（clamp）', () => {
    const r = calculateIncomeTax({ ...base, dependents: 1, minorChildren: 5 });
    expect(r.exemptionAmount).toBe(101_000 + 151_500);
  });

  it('minorChildren 為 NaN／未填 → 視為 0，不影響結果', () => {
    const r = calculateIncomeTax({ ...base, dependents: 1, minorChildren: NaN });
    expect(r.exemptionAmount).toBe(202_000);
  });

  it('已婚＋1 名未成年子女 → 免稅額 2×101,000＋151,500', () => {
    const r = calculateIncomeTax({ ...base, filingStatus: 'married', dependents: 1, minorChildren: 1 });
    expect(r.totalExemptions).toBe(3);
    expect(r.exemptionAmount).toBe(202_000 + 151_500);
  });
});
