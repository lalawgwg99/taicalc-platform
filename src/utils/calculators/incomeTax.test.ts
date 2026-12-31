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

describe('incomeTax 排富與新制（2026-12-07 稽核修復）', () => {
  it('長照排富：年薪 300 萬＋扶養失能 70 歲父母 1 人 → 長照不適用，稅額 313,500', () => {
    // 減除長照後課稅 2,204,500 落 20% 級距 → 排除長照；基本生活差額變 51,500
    const r = calculateIncomeTax({
      ...base, salaryIncome: 3_000_000, dependents: 1, elderlyDependents: 1, longTermCareEligibleCount: 1,
    });
    expect(r.careRentExcluded).toBe(true);
    expect(r.careRentExclusionReason).toBe('rate');
    expect(r.longTermCareDeduction).toBe(0);
    expect(r.basicLivingDifference).toBe(51_500);
    expect(r.taxableIncome).toBe(2_333_000);
    expect(r.netTax).toBe(313_500);
  });

  it('租金排富：年薪 250 萬＋租金 18 萬 → 租金不適用，稅額 254,100', () => {
    const r = calculateIncomeTax({ ...base, salaryIncome: 2_500_000, rentDeduction: 180_000 });
    expect(r.careRentExcluded).toBe(true);
    expect(r.rentSpecialDeduction).toBe(0);
    expect(r.netTax).toBe(254_100);
  });

  it('股利 28% 分開計稅 → 長照不適用', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 1_200_000, dividendIncome: 500_000, dividendTaxMode: 'separate',
      dependents: 1, elderlyDependents: 1, longTermCareEligibleCount: 1,
    });
    expect(r.careRentExcluded).toBe(true);
    expect(r.careRentExclusionReason).toBe('dividend');
    expect(r.longTermCareDeduction).toBe(0);
  });

  it('低所得長照正常適用：年薪 120 萬＋扶養失能父母 → 長照 180,000 全額扣除', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 1_200_000, dependents: 1, elderlyDependents: 1, longTermCareEligibleCount: 1,
    });
    expect(r.careRentExcluded).toBe(false);
    expect(r.longTermCareDeduction).toBe(180_000);
  });

  it('社會保險費全額列舉：年薪 120 萬＋房貸利息 12 萬＋社會保險費 51,420 → 列舉 171,420、稅 41,370', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 1_200_000, deductionType: 'itemized',
      mortgageDeduction: 120_000, socialInsuranceDeduction: 51_420,
    });
    expect(r.itemizedTotal).toBe(171_420);
    expect(r.netTax).toBe(41_370);
  });

  it('人身保險費仍受每人 24,000 上限；社會保險費不受限', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 1_200_000, deductionType: 'itemized',
      insuranceDeduction: 100_000, socialInsuranceDeduction: 50_000,
    });
    expect(r.itemizedTotal).toBe(24_000 + 50_000);
  });

  it('教育學費：扶養大學生 1 人 → 扣除 25,000 並計入基本生活費比較', () => {
    const r = calculateIncomeTax({ ...base, salaryIncome: 1_200_000, dependents: 1, educationCount: 1 });
    expect(r.educationDeduction).toBe(25_000);
    // 成員 2 人總額 440,000；比較 202,000＋136,000＋25,000＝363,000 → 差額 77,000
    expect(r.basicLivingDifference).toBe(77_000);
    expect(r.taxableIncome).toBe(1_200_000 - 227_000 - 202_000 - 136_000 - 25_000 - 77_000);
  });

  it('捐贈上限：捐贈 100 萬、所得 200 萬 → 只認列 40 萬（20%）', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 2_000_000, deductionType: 'itemized', donationDeduction: 1_000_000,
    });
    expect(r.donationApplied).toBe(400_000);
  });

  it('自用住宅利息先減儲蓄特扣：利息所得 10 萬＋房貸利息 12 萬 → 房貸認列 2 萬', () => {
    const r = calculateIncomeTax({
      ...base, salaryIncome: 1_200_000, interestIncome: 100_000, deductionType: 'itemized',
      mortgageDeduction: 120_000,
    });
    expect(r.savingsDeduction).toBe(100_000);
    expect(r.mortgageApplied).toBe(20_000);
  });

  it('夫妻薪資分開計稅自動取低：本人 180 萬＋配偶 150 萬 → 分開計稅稅額低於合併', () => {
    const r = calculateIncomeTax({
      ...base, filingStatus: 'married', salaryIncome: 1_800_000, spouseSalary: 1_500_000,
    });
    expect(r.methodTaxes.combined).toBe(321_300);
    expect(r.taxMethod).not.toBe('combined');
    expect(r.totalTax).toBe(199_240);
  });

  it('夫妻單薪 → 合併計稅（分開無效益時不誤選）', () => {
    const r = calculateIncomeTax({
      ...base, filingStatus: 'married', salaryIncome: 1_200_000, spouseSalary: 0,
    });
    expect(r.taxMethod).toBe('combined');
  });

  it('人數上限：扶養 100 人 → 箝制 20 人並標記 countsClamped', () => {
    const r = calculateIncomeTax({ ...base, dependents: 100 });
    expect(r.totalExemptions).toBe(21);
    expect(r.countsClamped).toBe(true);
  });
});

describe('巡檢 2026-12-31：股利合併計稅退稅', () => {
  it('薪資 60 萬＋股利 50 萬合併 → 可抵減超過應納稅額，退稅 8,880（所得稅法第 15 條）', () => {
    const r = calculateIncomeTax({ ...base, salaryIncome: 600_000, dividendIncome: 500_000 });
    expect(r.totalTax).toBe(-8_880);
    expect(r.afterTaxIncome).toBe(1_108_880);
  });
});
