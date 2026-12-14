/**
 * 長照專區政策數字與試算邏輯（2026-12-14 自 CarePilot 搬入）。
 *
 * 金額單一來源：CarePilot lib/policyData.ts（核對日 2026-12-09），
 * 數字經給付辦法附表核實。捨入規則：部分負擔依《長期照顧服務申請
 * 及給付辦法》附表五備註「小數點後無條件捨去」，自付＝floor(額度×比率)、
 * 補助＝額度−自付，不要用四捨五入（會差 1 元）。
 */

export const CARE_POLICY_VERSION = '2026-12-09';

export type TransportRegion = 'region1' | 'region2' | 'region3' | 'region4';

export const TRANSPORT_REGIONS: Record<
  TransportRegion,
  { label: string; monthlyQuota: number; description: string; copayGeneral: number; copayMidLow: number }
> = {
  region1: { label: '第一區', monthlyQuota: 1680, description: '第三類自付 30%・第二類 10%・第一類 0%', copayGeneral: 0.3, copayMidLow: 0.1 },
  region2: { label: '第二區', monthlyQuota: 1840, description: '第三類自付 27%・第二類 9%・第一類 0%', copayGeneral: 0.27, copayMidLow: 0.09 },
  region3: { label: '第三區', monthlyQuota: 2000, description: '第三類自付 25%・第二類 8%・第一類 0%', copayGeneral: 0.25, copayMidLow: 0.08 },
  region4: { label: '第四區', monthlyQuota: 2400, description: '原鄉、離島等指定地區・第三類自付 21%・第二類 7%・第一類 0%', copayGeneral: 0.21, copayMidLow: 0.07 },
};

export const CMS_CARE_QUOTAS: Record<number, number> = {
  1: 0,
  2: 10020,
  3: 15460,
  4: 18580,
  5: 24100,
  6: 28070,
  7: 32090,
  8: 36180,
};

export const RESPITE_YEARLY_QUOTAS = { standard: 32340, highNeed: 48510 } as const;

// 長照身分別（給付辦法第 14 條）：第一類＝列冊低收、中低收或領中低老人津貼第 1 款（0%）；
// 第二類＝領中低老人津貼第 2 款或身障生活補助（照顧 5%）；第三類＝其他（16%）。
export type IncomeStatus = 'general' | 'mid-low' | 'low';

export const CO_PAY_RATES: Record<IncomeStatus, { care: number; device: number }> = {
  general: { care: 0.16, device: 0.3 },
  'mid-low': { care: 0.05, device: 0.1 },
  low: { care: 0, device: 0 },
};

export function copayAmount(quota: number, rate: number): number {
  return Math.floor(quota * rate);
}

export function getRespiteYearlyQuota(cmsLevel: number): number {
  if (cmsLevel >= 7 && cmsLevel <= 8) return RESPITE_YEARLY_QUOTAS.highNeed;
  if (cmsLevel >= 2 && cmsLevel <= 6) return RESPITE_YEARLY_QUOTAS.standard;
  return 0;
}

export type CareType = 'home-care' | 'day-care' | 'foreign-caregiver' | 'institution';

export interface CareBudgetResult {
  totalSubsidyMonthly: number;
  outOfPocketMonthly: number;
  assistiveDeviceQuota: number;
  transportQuotaMonthly: number;
}

export interface CareBudgetOptions {
  transportRegion?: TransportRegion;
  isExistingResident?: boolean;
  hasModerateDisabilityCert?: boolean;
}

/**
 * 長照四包錢每月試算（額度用滿的上限估算）。
 * 紅線範例：CMS4、第三類、居家照顧、交通第一區 →
 * 補助 19,048（照顧 15,608＋交通 1,176＋喘息 2,264）、自付 3,907（2,972＋504＋431）。
 */
export function calculateCareBudget(
  cmsLevel: number,
  incomeStatus: IncomeStatus,
  careType: CareType,
  options: CareBudgetOptions = {},
): CareBudgetResult {
  const transportRegion = options.transportRegion ?? 'region1';
  const transportQuotaMonthly = TRANSPORT_REGIONS[transportRegion].monthlyQuota;

  if (careType === 'institution') {
    const qualifiesFull = cmsLevel >= 4 || options.hasModerateDisabilityCert === true;
    const subsidy = qualifiesFull ? 15000 : options.isExistingResident === true ? 5000 : 0;
    return {
      totalSubsidyMonthly: subsidy,
      outOfPocketMonthly: Math.max(0, 45000 - subsidy),
      assistiveDeviceQuota: 0,
      transportQuotaMonthly: 0,
    };
  }

  let baseQuota = CMS_CARE_QUOTAS[cmsLevel] ?? 0;
  const rates = CO_PAY_RATES[incomeStatus];
  const transportCopayRate =
    incomeStatus === 'low'
      ? 0
      : incomeStatus === 'mid-low'
        ? TRANSPORT_REGIONS[transportRegion].copayMidLow
        : TRANSPORT_REGIONS[transportRegion].copayGeneral;

  // 聘外籍看護：第一包額度僅剩 30%（不是歸零；2025-09-01 起可用日照、家托）
  if (careType === 'foreign-caregiver') {
    baseQuota = baseQuota * 0.3;
  }

  const copayOf = (quota: number, rate: number) => Math.floor(quota * rate);
  const subsidyOf = (quota: number, rate: number) => quota - copayOf(quota, rate);

  const subsidyCare = subsidyOf(baseQuota, rates.care);
  const outOfPocketCare = copayOf(baseQuota, rates.care);

  let subsidyTransport = 0;
  let outOfPocketTransport = 0;
  if (cmsLevel >= 2) {
    subsidyTransport = subsidyOf(transportQuotaMonthly, transportCopayRate);
    outOfPocketTransport = copayOf(transportQuotaMonthly, transportCopayRate);
  }

  const respiteQuotaMonthly = getRespiteYearlyQuota(cmsLevel) / 12;
  const subsidyRespite = subsidyOf(respiteQuotaMonthly, rates.care);
  const outOfPocketRespite = copayOf(respiteQuotaMonthly, rates.care);

  return {
    totalSubsidyMonthly: Math.floor(subsidyCare + subsidyTransport + subsidyRespite),
    outOfPocketMonthly: outOfPocketCare + outOfPocketTransport + outOfPocketRespite,
    assistiveDeviceQuota: cmsLevel >= 2 ? 40000 : 0,
    transportQuotaMonthly: cmsLevel >= 2 ? transportQuotaMonthly : 0,
  };
}

export function getCMSLevelName(level: number): string {
  const names: Record<number, string> = {
    1: '未失能',
    2: '輕度失能',
    3: '中度失能',
    4: '中度失能',
    5: '重度失能',
    6: '重度失能',
    7: '極重度失能',
    8: '極重度失能',
  };
  return names[level] ?? '';
}

export function getIncomeStatusName(status: IncomeStatus): string {
  const names: Record<IncomeStatus, string> = {
    general: '第三類（一般戶）',
    'mid-low': '第二類（中低老人津貼／身障生活補助）',
    low: '第一類（列冊低收、中低收）',
  };
  return names[status];
}

// ─── 外籍看護雇主成本 ──────────────────────────────────────────────

export const FOREIGN_CAREGIVER_2026 = {
  contractMonthlyWage: 20000,
  employmentStabilityFee: 2000,
  // 115 年健保第一級投保金額 29,500 級距雇主負擔估算，以健保單為準
  employerNhiEstimate: 1428,
} as const;

export const FOREIGN_CAREGIVER_ESTIMATES = {
  occupationalInsuranceMonthly: 56,
  accidentInsuranceYearly: 400,
  agencyServiceFeeYearlyCap: 2000,
} as const;

export function caregiverOvertimeDailyWage(monthlyWage: number): number {
  return Math.round(monthlyWage / 30);
}

export interface ForeignCaregiverInput {
  monthlyWage: number;
  overtimeDays: number;
  useAgency: boolean;
  agencyIntroFee: number;
}

export interface ForeignCaregiverResult {
  overtimeDaily: number;
  overtimePay: number;
  agencyServiceMonthly: number;
  accidentMonthly: number;
  monthlyTotal: number;
  firstYearTotal: number;
}

/** 預設情境（月薪 20,000、加班 4 天、委託仲介）每月合計 26,352 元。 */
export function calcForeignCaregiverCost(input: ForeignCaregiverInput): ForeignCaregiverResult {
  const overtimeDaily = caregiverOvertimeDailyWage(input.monthlyWage);
  const overtimePay = overtimeDaily * input.overtimeDays;
  const agencyServiceMonthly = input.useAgency
    ? FOREIGN_CAREGIVER_ESTIMATES.agencyServiceFeeYearlyCap / 12
    : 0;
  const accidentMonthly = FOREIGN_CAREGIVER_ESTIMATES.accidentInsuranceYearly / 12;
  const monthlyTotal =
    input.monthlyWage +
    overtimePay +
    FOREIGN_CAREGIVER_2026.employmentStabilityFee +
    FOREIGN_CAREGIVER_2026.employerNhiEstimate +
    FOREIGN_CAREGIVER_ESTIMATES.occupationalInsuranceMonthly +
    accidentMonthly +
    agencyServiceMonthly;
  return {
    overtimeDaily,
    overtimePay,
    agencyServiceMonthly,
    accidentMonthly,
    monthlyTotal,
    firstYearTotal: monthlyTotal * 12 + (input.useAgency ? input.agencyIntroFee : 0),
  };
}

// ─── 住宿式機構補助（115 年度現制） ──────────────────────────────────

export type InstitutionType =
  | 'nursing'
  | 'psychiatric'
  | 'elderly'
  | 'disability'
  | 'veterans'
  | 'ltc'
  | 'other';

export type QualifyType = 'cms4' | 'disability' | 'existing' | 'none';

export const INSTITUTION_MONTHLY_SEVERE = 15000;
export const INSTITUTION_MONTHLY_EXISTING = 5000;
export const INSTITUTION_ANNUAL_CAP_SEVERE = 180000;
export const INSTITUTION_ANNUAL_CAP_EXISTING = 60000;
export const INSTITUTION_TRANSITION_GUARANTEE = 120000;

export interface InstitutionSubsidyInput {
  institution: InstitutionType;
  qualify: QualifyType;
  monthlyFee: number;
  months: number;
  transition: boolean;
}

export interface InstitutionSubsidyResult {
  eligible: boolean;
  ineligibleReason: string | null;
  monthlySubsidy: number;
  annualSubsidy: number;
  monthlyGap: number;
  annualGap: number;
  annualCap: number;
  selfPayTotal: number;
}

export function calcInstitutionSubsidy(input: InstitutionSubsidyInput): InstitutionSubsidyResult {
  const fee = Math.max(0, Math.floor(Number(input.monthlyFee) || 0));
  const months = Math.min(12, Math.max(0, Math.floor(Number(input.months) || 0)));
  const selfPayTotal = fee * months;

  if (input.institution === 'other') {
    return {
      eligible: false,
      ineligibleReason:
        '你選的機構不在 115 年度方案指定的 7 類機構內（例如安養床），本方案不補助。先確認機構類型，或打 1966 詢問（前 5 分鐘免費）。',
      monthlySubsidy: 0,
      annualSubsidy: 0,
      monthlyGap: fee,
      annualGap: selfPayTotal,
      annualCap: 0,
      selfPayTotal,
    };
  }

  if (input.qualify === 'none') {
    return {
      eligible: false,
      ineligibleReason: '三類資格都不符合。建議先打 1966 做長照需要評估（前 5 分鐘免費）。',
      monthlySubsidy: 0,
      annualSubsidy: 0,
      monthlyGap: fee,
      annualGap: selfPayTotal,
      annualCap: 0,
      selfPayTotal,
    };
  }

  const monthlySubsidy =
    input.qualify === 'existing' ? INSTITUTION_MONTHLY_EXISTING : INSTITUTION_MONTHLY_SEVERE;
  const annualCap =
    input.qualify === 'existing' ? INSTITUTION_ANNUAL_CAP_EXISTING : INSTITUTION_ANNUAL_CAP_SEVERE;

  // 115 年度過渡保障：1–8 月保障 12 萬是住滿期間的總額，月數未滿 8 個月按實際月數計，
  // 不可一勾就領 12 萬（CarePilot 2026-11-09 稽核修正，搬家時保留）。
  const annualSubsidy =
    input.transition && input.qualify !== 'existing'
      ? Math.min(
          Math.min(months, 8) * INSTITUTION_MONTHLY_SEVERE +
            Math.max(0, months - 8) * INSTITUTION_MONTHLY_SEVERE,
          annualCap,
          selfPayTotal,
        )
      : Math.min(monthlySubsidy * months, annualCap, selfPayTotal);

  return {
    eligible: true,
    ineligibleReason: null,
    monthlySubsidy,
    annualSubsidy,
    monthlyGap: Math.max(0, fee - monthlySubsidy),
    annualGap: selfPayTotal - annualSubsidy,
    annualCap,
    selfPayTotal,
  };
}
