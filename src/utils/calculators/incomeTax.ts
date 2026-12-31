import {
  BASIC_INCOME_DEDUCTION_AMOUNT,
  BASIC_LIVING_EXPENSE_PER_PERSON,
  CARE_RENT_EXCLUSION_RATE,
  DISABILITY_DEDUCTION_PER_PERSON,
  DONATION_CAP_RATE,
  EDUCATION_DEDUCTION_PER_PERSON,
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
// 夫妻計稅方式（所得稅法第 15 條第 2 項）：合併、本人薪資分開、配偶薪資分開。
// 各類所得分開需非薪資所得歸屬資料，本工具未提供，UI 會揭露。
export type TaxMethod = 'combined' | 'selfSalarySeparate' | 'spouseSalarySeparate';
export type CareRentExclusionReason = 'rate' | 'dividend' | 'basicIncome' | null;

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
  // 就讀大專以上院校子女人數（教育學費特別扣除每人 25,000 元）
  educationCount?: number;
  deductionType?: DeductionType;
  dividendTaxMode?: DividendTaxMode;
  laborPensionSelfContribution?: number;
  donationDeduction?: number;
  // 人身保險費（每人每年上限 24,000 元）
  insuranceDeduction?: number;
  // 社會保險費：健保＋勞保＋農保＋國保＋軍公教保險費，115 年起全額列舉、不受 24,000 元限制
  socialInsuranceDeduction?: number;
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
  // 以下兩項為「實際適用」金額：觸發排富時為 0，請求金額見 *Requested
  longTermCareDeduction: number;
  disabilityDeduction: number;
  preschoolDeduction: number;
  educationDeduction: number;
  rentSpecialDeduction: number;
  longTermCareRequested: number;
  rentRequested: number;
  careRentExcluded: boolean;
  careRentExclusionReason: CareRentExclusionReason;
  basicLivingTotal: number;
  basicLivingDifference: number;
  laborPensionSelfContribution: number;
  itemizedTotal: number;
  donationApplied: number;
  mortgageApplied: number;
  recommendation: DeductionType;
  taxableIncome: number;
  baseTax: number;
  dividendCredit: number;
  dividendSeparateTax: number;
  totalTax: number;
  taxMethod: TaxMethod;
  methodTaxes: { combined: number; selfSalarySeparate: number | null; spouseSalarySeparate: number | null };
  countsClamped: boolean;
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

// 人數欄上限：超過視為誤填並箝制（UI 會提示已按上限計算）
const MAX_COUNT = 20;
const normalizeCount = (value: number | undefined): number => Math.floor(normalizeAmount(value));
const clampCount = (value: number | undefined): { count: number; clamped: boolean } => {
  const raw = normalizeCount(value);
  return { count: Math.min(raw, MAX_COUNT), clamped: raw > MAX_COUNT };
};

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

interface MethodComputation {
  taxableIncome: number;
  baseTax: number;
  basicLivingDifference: number;
  marginalRates: number[];
  displayBracketIncome: number;
}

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

  const depClamp = clampCount(input.dependents);
  const careClamp = clampCount(input.longTermCareEligibleCount);
  const disClamp = clampCount(input.disabilityCount);
  const preClamp = clampCount(input.preschoolCount);
  const eduClamp = clampCount(input.educationCount);
  const countsClamped = depClamp.clamped || careClamp.clamped || disClamp.clamped
    || preClamp.clamped || eduClamp.clamped;

  const dependentsCount = depClamp.count;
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
  const selfSalarySpecial = Math.min(salaryIncome, SALARY_SPECIAL_MAX);
  const spouseSalarySpecial = filingStatus === 'married' ? Math.min(spouseSalary, SALARY_SPECIAL_MAX) : 0;
  const savingsDeduction = Math.min(interestIncome, SAVINGS_DEDUCTION_MAX);
  const longTermCareRequested = careClamp.count * LONG_TERM_CARE_PER_PERSON;
  const disabilityDeduction = disClamp.count * DISABILITY_DEDUCTION_PER_PERSON;
  const preschoolCount = preClamp.count;
  const preschoolDeduction = preschoolCount > 0
    ? PRESCHOOL_FIRST_CHILD + Math.max(0, preschoolCount - 1) * PRESCHOOL_ADDITIONAL_CHILD
    : 0;
  // 教育學費：大專以上子女每人 25,000 元，人數以扶養人數為上限
  const educationDeduction = Math.min(eduClamp.count, dependentsCount) * EDUCATION_DEDUCTION_PER_PERSON;
  const rentRequested = Math.min(normalizeAmount(input.rentDeduction), RENT_DEDUCTION_MAX);

  // 列舉扣除：捐贈以綜合所得總額 20% 為限（政府捐獻除外，UI 註明）；
  // 人身保險費每人 24,000 元上限，社會保險費（健保＋勞保等）115 年起全額列扣；
  // 自用住宅購屋借款利息上限 30 萬元，且須先減除儲蓄投資特別扣除額。
  const donationApplied = Math.min(
    normalizeAmount(input.donationDeduction),
    Math.floor(grossIncome * DONATION_CAP_RATE)
  );
  const itemizedInsuranceCap = INSURANCE_DEDUCTION_PER_PERSON * totalExemptions;
  const mortgageApplied = Math.max(
    0,
    Math.min(normalizeAmount(input.mortgageDeduction), MORTGAGE_INTEREST_DEDUCTION_MAX) - savingsDeduction
  );
  const itemizedTotal = donationApplied
    + Math.min(normalizeAmount(input.insuranceDeduction), itemizedInsuranceCap)
    + normalizeAmount(input.socialInsuranceDeduction)
    + normalizeAmount(input.medicalDeduction)
    + mortgageApplied
    + normalizeAmount(input.politicalDeduction);

  const recommendation: DeductionType = itemizedTotal > standardDeduction ? 'itemized' : 'standard';
  const deductionAmount = deductionType === 'itemized' ? itemizedTotal : standardDeduction;

  // 基本生活費總額（納稅者權利保護法第 4 條）：220,000 × 申報戶成員人數。
  // 比較基礎為免稅額＋扣除額合計（不含薪資特扣、財產交易損失），含教育學費等特別扣除。
  const basicLivingTotal = BASIC_LIVING_EXPENSE_PER_PERSON * totalExemptions;

  const computeMethod = (method: TaxMethod, includeCareRent: boolean): MethodComputation => {
    const careRent = includeCareRent ? longTermCareRequested + rentRequested : 0;
    const basicLivingComparison = exemptionAmount
      + deductionAmount
      + savingsDeduction
      + disabilityDeduction
      + preschoolDeduction
      + educationDeduction
      + careRent;
    const basicLivingDifference = Math.max(0, basicLivingTotal - basicLivingComparison);
    const sharedDeductions = deductionAmount
      + savingsDeduction
      + disabilityDeduction
      + preschoolDeduction
      + educationDeduction
      + careRent
      + basicLivingDifference;

    if (method === 'combined') {
      const taxableIncome = Math.max(
        0,
        grossIncome - salarySpecialDeduction - exemptionAmount - sharedDeductions
          - laborPensionSelfContribution
      );
      return {
        taxableIncome,
        baseTax: calculateProgressiveIncomeTax(taxableIncome),
        basicLivingDifference,
        marginalRates: [getIncomeTaxBracket(taxableIncome).rate],
        displayBracketIncome: taxableIncome
      };
    }

    // 薪資分開計稅（所得稅法第 17 條）：分開者之本人免稅額與薪資特扣自其薪資所得減除；
    // 其餘免稅額、扣除額、基本生活費差額一律由合併申報方減除。勞退自提歸本人薪資。
    const separateIsSelf = method === 'selfSalarySeparate';
    const separateSalary = separateIsSelf ? salaryIncome : spouseSalary;
    const separateExemption = separateIsSelf ? selfExemption : spouseExemption;
    const separateSalarySpecial = separateIsSelf ? selfSalarySpecial : spouseSalarySpecial;
    const separatePension = separateIsSelf ? laborPensionSelfContribution : 0;
    const separateNet = Math.max(
      0,
      separateSalary - separateExemption - separateSalarySpecial - separatePension
    );
    const restNet = Math.max(
      0,
      (grossIncome - separateSalary)
        - (salarySpecialDeduction - separateSalarySpecial)
        - (exemptionAmount - separateExemption)
        - sharedDeductions
        - (separateIsSelf ? 0 : laborPensionSelfContribution)
    );
    return {
      taxableIncome: separateNet + restNet,
      baseTax: calculateProgressiveIncomeTax(separateNet) + calculateProgressiveIncomeTax(restNet),
      basicLivingDifference,
      marginalRates: [
        getIncomeTaxBracket(separateNet).rate,
        getIncomeTaxBracket(restNet).rate
      ],
      displayBracketIncome: Math.max(separateNet, restNet)
    };
  };

  const methods: TaxMethod[] = filingStatus === 'married'
    ? ['combined', 'selfSalarySeparate', 'spouseSalarySeparate']
    : ['combined'];

  // 排富判斷（所得稅法第 17 條）：股利 28% 分開計稅、基本所得額逾 750 萬元者直接不適用；
  // 稅率門檻以「減除長照＋租金後」各計稅方式的適用稅率判定，逐方式判斷。
  // 基本所得額含海外所得等加計項目，本工具以合併計稅之綜合所得淨額為下限估計。
  const combinedWithCareRent = computeMethod('combined', true);
  const basicIncomeExcluded = combinedWithCareRent.taxableIncome > BASIC_INCOME_DEDUCTION_AMOUNT;
  const dividendExcluded = dividendTaxMode === 'separate' && dividendIncome > 0;

  let careRentExclusionReason: CareRentExclusionReason = null;
  const methodResults = new Map<TaxMethod, MethodComputation>();
  const methodExcluded = new Map<TaxMethod, boolean>();
  for (const method of methods) {
    const withCareRent = method === 'combined' ? combinedWithCareRent : computeMethod(method, true);
    let excluded = false;
    if (longTermCareRequested + rentRequested > 0) {
      if (dividendExcluded) {
        excluded = true;
        careRentExclusionReason = 'dividend';
      } else if (basicIncomeExcluded) {
        excluded = true;
        careRentExclusionReason = 'basicIncome';
      } else if (withCareRent.marginalRates.some((rate) => rate >= CARE_RENT_EXCLUSION_RATE)) {
        excluded = true;
        careRentExclusionReason = 'rate';
      }
    }
    methodExcluded.set(method, excluded);
    methodResults.set(method, excluded ? computeMethod(method, false) : withCareRent);
  }

  const totalTaxFor = (baseTax: number): number => {
    if (dividendTaxMode === 'separate') {
      return Math.max(0, baseTax + Math.round(dividendIncome * SEPARATE_DIVIDEND_TAX_RATE));
    }
    const credit = Math.min(DIVIDEND_CREDIT_MAX, Math.round(dividendIncome * DIVIDEND_CREDIT_RATE));
    // 合併計稅：可抵減稅額超過應納稅額者應退還（所得稅法第 15 條），負值＝退稅，不夾 0
    return baseTax - credit;
  };

  let taxMethod: TaxMethod = 'combined';
  let chosen = methodResults.get('combined') as MethodComputation;
  let chosenTotalTax = totalTaxFor(chosen.baseTax);
  const methodTaxes: IncomeTaxCalculationResult['methodTaxes'] = {
    combined: chosenTotalTax,
    selfSalarySeparate: null,
    spouseSalarySeparate: null
  };
  for (const method of methods.slice(1)) {
    const result = methodResults.get(method) as MethodComputation;
    const total = totalTaxFor(result.baseTax);
    methodTaxes[method] = total;
    if (total < chosenTotalTax) {
      taxMethod = method;
      chosen = result;
      chosenTotalTax = total;
    }
  }

  const careRentExcluded = methodExcluded.get(taxMethod) === true;
  const longTermCareDeduction = careRentExcluded ? 0 : longTermCareRequested;
  const rentSpecialDeduction = careRentExcluded ? 0 : rentRequested;

  const taxableIncome = chosen.taxableIncome;
  const baseTax = chosen.baseTax;
  const basicLivingDifference = chosen.basicLivingDifference;
  const dividendCredit = dividendTaxMode === 'combined'
    ? Math.min(DIVIDEND_CREDIT_MAX, Math.round(dividendIncome * DIVIDEND_CREDIT_RATE))
    : 0;
  const dividendSeparateTax = dividendTaxMode === 'separate'
    ? Math.round(dividendIncome * SEPARATE_DIVIDEND_TAX_RATE)
    : 0;
  const totalTax = chosenTotalTax;

  const currentBracket = getIncomeTaxBracket(chosen.displayBracketIncome);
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
    educationDeduction,
    rentSpecialDeduction,
    longTermCareRequested,
    rentRequested,
    careRentExcluded,
    careRentExclusionReason: careRentExcluded ? careRentExclusionReason : null,
    basicLivingTotal,
    basicLivingDifference,
    laborPensionSelfContribution,
    itemizedTotal,
    donationApplied,
    mortgageApplied,
    recommendation,
    taxableIncome,
    baseTax,
    dividendCredit,
    dividendSeparateTax,
    totalTax,
    taxMethod,
    methodTaxes,
    countsClamped,
    currentBracket,
    taxBracketLabel,
    totalIncomeForDisplay,
    afterTaxIncome,
    effectiveRate,
    afterTaxRate,
    netTax
  };
};
