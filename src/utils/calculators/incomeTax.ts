import {
  BASIC_LIVING_EXPENSE_PER_PERSON,
  DISABILITY_DEDUCTION_PER_PERSON,
  ELDERLY_EXEMPTION,
  DIVIDEND_CREDIT_MAX,
  DIVIDEND_CREDIT_RATE,
  EXEMPTION_PER_PERSON,
  INSURANCE_DEDUCTION_PER_PERSON,
  LONG_TERM_CARE_PER_PERSON,
  MINOR_CHILD_EXEMPTION,
  MORTGAGE_INTEREST_DEDUCTION_MAX,
  PRESCHOOL_ADDITIONAL_CHILD,
  PRESCHOOL_FIRST_CHILD,
  RENT_DEDUCTION_MAX,
  SALARY_SPECIAL_MAX,
  SAVINGS_DEDUCTION_MAX,
  SEPARATE_DIVIDEND_TAX_RATE,
  calculateProgressiveIncomeTax,
  getIncomeTaxBracket,
  getStandardDeduction,
  type FilingStatus,
  type IncomeTaxBracket
} from '../../data/calculators/taiwanIncomeTax';

export type DeductionType = 'standard' | 'itemized';
export type DividendTaxMode = 'combined' | 'separate';

export interface IncomeTaxCalculationInput {
  salaryIncome?: number;
  spouseSalary?: number;
  dividendIncome?: number;
  interestIncome?: number;
  rentalIncome?: number;
  otherIncome?: number;
  filingStatus?: FilingStatus;
  dependents?: number;
  minorChildren?: number;
  elderlyDependents?: number;
  selfAge70?: boolean;
  spouseAge70?: boolean;
  longTermCareEligibleCount?: number;
  disabilityCount?: number;
  preschoolCount?: number;
  deductionType?: DeductionType;
  dividendTaxMode?: DividendTaxMode;
  laborPensionSelfContribution?: number;
  donationDeduction?: number;
  insuranceDeduction?: number;
  medicalDeduction?: number;
  mortgageDeduction?: number;
  rentDeduction?: number;
  politicalDeduction?: number;
  withholdingTax?: number;
}

export interface IncomeTaxCalculationResult {
  grossIncome: number;
  salarySpecialDeduction: number;
  totalExemptions: number;
  exemptionAmount: number;
  standardDeduction: number;
  savingsDeduction: number;
  longTermCareDeduction: number;
  disabilityDeduction: number;
  preschoolDeduction: number;
  rentSpecialDeduction: number;
  basicLivingTotal: number;
  basicLivingDifference: number;
  laborPensionSelfContribution: number;
  itemizedTotal: number;
  recommendation: DeductionType;
  taxableIncome: number;
  baseTax: number;
  dividendCredit: number;
  dividendSeparateTax: number;
  totalTax: number;
  currentBracket: IncomeTaxBracket;
  taxBracketLabel: string;
  totalIncomeForDisplay: number;
  afterTaxIncome: number;
  effectiveRate: number;
  afterTaxRate: number;
  netTax: number;
}

const normalizeAmount = (value: number | undefined): number => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, value ?? 0);
};

const normalizeCount = (value: number | undefined): number => Math.floor(normalizeAmount(value));

const calculateSalarySpecialDeduction = (
  salaryIncome: number,
  spouseSalary: number,
  filingStatus: FilingStatus
): number => {
  if (filingStatus === 'married' && spouseSalary > 0) {
    return Math.min(salaryIncome, SALARY_SPECIAL_MAX) + Math.min(spouseSalary, SALARY_SPECIAL_MAX);
  }

  return Math.min(salaryIncome, SALARY_SPECIAL_MAX);
};

export const calculateIncomeTax = (
  input: IncomeTaxCalculationInput
): IncomeTaxCalculationResult => {
  const filingStatus = input.filingStatus ?? 'single';
  const deductionType = input.deductionType ?? 'standard';
  const dividendTaxMode = input.dividendTaxMode ?? 'combined';

  const salaryIncome = normalizeAmount(input.salaryIncome);
  const spouseSalary = filingStatus === 'married' ? normalizeAmount(input.spouseSalary) : 0;
  const dividendIncome = normalizeAmount(input.dividendIncome);
  const interestIncome = normalizeAmount(input.interestIncome);
  const rentalIncome = normalizeAmount(input.rentalIncome);
  const otherIncome = normalizeAmount(input.otherIncome);
  const laborPensionSelfContribution = normalizeAmount(input.laborPensionSelfContribution);

  const grossIncome = salaryIncome
    + (dividendTaxMode === 'combined' ? dividendIncome : 0)
    + interestIncome
    + rentalIncome
    + otherIncome
    + spouseSalary;

  const dependentsCount = normalizeCount(input.dependents);
  // 未成年子女與 70 歲以上扶養親屬都是扶養親屬的子集：免稅額 151,500，其餘維持 101,000。
  const minorChildrenCount = Math.min(dependentsCount, normalizeCount(input.minorChildren));
  const elderlyDependentsCount = Math.min(
    dependentsCount - minorChildrenCount,
    normalizeCount(input.elderlyDependents)
  );
  const totalExemptions = 1 + (filingStatus === 'married' ? 1 : 0) + dependentsCount;
  const selfExemption = input.selfAge70 ? ELDERLY_EXEMPTION : EXEMPTION_PER_PERSON;
  const spouseExemption = filingStatus === 'married'
    ? (input.spouseAge70 ? ELDERLY_EXEMPTION : EXEMPTION_PER_PERSON)
    : 0;
  const exemptionAmount = selfExemption + spouseExemption
    + (dependentsCount - minorChildrenCount - elderlyDependentsCount) * EXEMPTION_PER_PERSON
    + minorChildrenCount * MINOR_CHILD_EXEMPTION
    + elderlyDependentsCount * ELDERLY_EXEMPTION;
  const standardDeduction = getStandardDeduction(filingStatus);
  const salarySpecialDeduction = calculateSalarySpecialDeduction(salaryIncome, spouseSalary, filingStatus);
  const savingsDeduction = Math.min(interestIncome, SAVINGS_DEDUCTION_MAX);
  const longTermCareDeduction = normalizeCount(input.longTermCareEligibleCount) * LONG_TERM_CARE_PER_PERSON;
  const disabilityDeduction = normalizeCount(input.disabilityCount) * DISABILITY_DEDUCTION_PER_PERSON;
  const preschoolCount = normalizeCount(input.preschoolCount);
  const preschoolDeduction = preschoolCount > 0
    ? PRESCHOOL_FIRST_CHILD + Math.max(0, preschoolCount - 1) * PRESCHOOL_ADDITIONAL_CHILD
    : 0;
  const rentSpecialDeduction = Math.min(normalizeAmount(input.rentDeduction), RENT_DEDUCTION_MAX);

  const itemizedInsuranceCap = INSURANCE_DEDUCTION_PER_PERSON * totalExemptions;
  const itemizedTotal = normalizeAmount(input.donationDeduction)
    + Math.min(normalizeAmount(input.insuranceDeduction), itemizedInsuranceCap)
    + normalizeAmount(input.medicalDeduction)
    + Math.min(normalizeAmount(input.mortgageDeduction), MORTGAGE_INTEREST_DEDUCTION_MAX)
    + normalizeAmount(input.politicalDeduction);

  const recommendation: DeductionType = itemizedTotal > standardDeduction ? 'itemized' : 'standard';
  const deductionAmount = deductionType === 'itemized' ? itemizedTotal : standardDeduction;

  // 基本生活費差額（納稅者權利保護法第 4 條）：基本生活費總額（220,000 × 申報戶成員人數）
  // 超過免稅額及扣除額合計數（不含財產交易損失及薪資所得特別扣除額）的部分，可再自所得總額減除。
  const basicLivingTotal = BASIC_LIVING_EXPENSE_PER_PERSON * totalExemptions;
  const basicLivingComparison = exemptionAmount
    + deductionAmount
    + savingsDeduction
    + longTermCareDeduction
    + disabilityDeduction
    + preschoolDeduction
    + rentSpecialDeduction;
  const basicLivingDifference = Math.max(0, basicLivingTotal - basicLivingComparison);

  const taxableIncome = Math.max(
    0,
    grossIncome
      - salarySpecialDeduction
      - exemptionAmount
      - deductionAmount
      - savingsDeduction
      - longTermCareDeduction
      - disabilityDeduction
      - preschoolDeduction
      - rentSpecialDeduction
      - basicLivingDifference
      - laborPensionSelfContribution
  );

  const baseTax = calculateProgressiveIncomeTax(taxableIncome);
  const dividendCredit = dividendTaxMode === 'combined'
    ? Math.min(DIVIDEND_CREDIT_MAX, Math.round(dividendIncome * DIVIDEND_CREDIT_RATE))
    : 0;
  const dividendSeparateTax = dividendTaxMode === 'separate'
    ? Math.round(dividendIncome * SEPARATE_DIVIDEND_TAX_RATE)
    : 0;
  const totalTax = dividendTaxMode === 'separate'
    ? Math.max(0, baseTax + dividendSeparateTax)
    : Math.max(0, baseTax - dividendCredit);

  const currentBracket = getIncomeTaxBracket(taxableIncome);
  const taxBracketLabel = taxableIncome > 0 ? `${currentBracket.rate * 100}%` : '0%（免稅）';
  const totalIncomeForDisplay = grossIncome + (dividendTaxMode === 'separate' ? dividendIncome : 0);
  const afterTaxIncome = Math.max(0, totalIncomeForDisplay - totalTax);
  const effectiveRate = totalIncomeForDisplay > 0
    ? Number(((totalTax / totalIncomeForDisplay) * 100).toFixed(1))
    : 0;
  const afterTaxRate = totalIncomeForDisplay > 0
    ? Number(((1 - totalTax / totalIncomeForDisplay) * 100).toFixed(1))
    : 100;
  const netTax = Math.round(totalTax - normalizeAmount(input.withholdingTax));

  return {
    grossIncome,
    salarySpecialDeduction,
    totalExemptions,
    exemptionAmount,
    standardDeduction,
    savingsDeduction,
    longTermCareDeduction,
    disabilityDeduction,
    preschoolDeduction,
    rentSpecialDeduction,
    basicLivingTotal,
    basicLivingDifference,
    laborPensionSelfContribution,
    itemizedTotal,
    recommendation,
    taxableIncome,
    baseTax,
    dividendCredit,
    dividendSeparateTax,
    totalTax,
    currentBracket,
    taxBracketLabel,
    totalIncomeForDisplay,
    afterTaxIncome,
    effectiveRate,
    afterTaxRate,
    netTax
  };
};
