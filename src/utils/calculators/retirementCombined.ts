import { calculateLaborPension, fin, money } from './decisionTools';
import { getPensionGrade } from './pensionGrade';

// 退休金合併試算：勞保老年年金＋勞退新制專戶＋國民年金老年年金。
// 官方參數（2026-12-07 查證，勞保局 bli.gov.tw）：
// - 國民年金：115 年 1 月起月投保金額 21,103 元、費率 10.5%（114 年 1 月起）、
//   一般被保險人自付 60% 每月 1,329 元；老年年金 A 式＝月投保金額×年資×0.65%＋4,049 元
//   （加計金額 113 年 1 月起），B 式＝月投保金額×年資×1.3%，65 歲起按月發給。
//   領取勞保老年年金者不得選 A 式，國保按 B 式發給。
// - 勞保老年年金：A 式＝平均月投保薪資×年資×0.775%＋3,000 元、B 式＝×年資×1.55%，擇優；
//   平均月投保薪資按加保期間最高 60 個月平均，上限 45,800 元；年資滿 15 年可領年金，
//   未滿 15 年但併計國保年資滿 15 年者，65 歲得請領年金且不適用提前減給／延後增給。
//   提前／延後以法定請領年齡為基準，每提前 1 年減給 4%、延後增給 4%，最多 5 年（±20%）。
// - 勞退新制：雇主提繳不得低於 6%、勞工自願提繳不得高於 6%；年滿 60 歲可請領，
//   實際提繳年資滿 15 年得選月退休金。月領＝專戶累積本金與收益 ÷ 期初年金現值因子 ÷ 12，
//   現行年金生命表採內政部 111 年全國簡易生命表平均餘命（取整），利率 1.1473%。

export const NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT = 21_103;
export const NATIONAL_PENSION_RATE = 10.5;
export const NATIONAL_PENSION_ADDITIONAL_AMOUNT = 4_049;
export const NATIONAL_PENSION_GENERAL_SELF_PAY_MONTHLY = 1_329;
export const LABOR_PENSION_ANNUITY_INTEREST_RATE = 1.1473;
// 報酬率預設 4%：勞保局曾以新制勞退近 10 年平均投資報酬率約 4.26% 說明長期績效，
// 本工具取整並下修為保守情境假設；2026 年勞退保證收益下限為 1.7108%（勞動基金運用局）。
// 報酬率僅為情境假設，非收益保證。
export const DEFAULT_ANNUAL_RETURN_RATE = 4;

// 勞退月退休金採計平均餘命（內政部 111 年全國簡易生命表，單一年齡組、全體，取整）
const LABOR_PENSION_LIFE_EXPECTANCY: Record<number, number> = {
  60: 23, 61: 23, 62: 22, 63: 21, 64: 20, 65: 19, 66: 19, 67: 18, 68: 17, 69: 16,
  70: 16, 71: 15, 72: 14, 73: 13, 74: 13, 75: 12, 76: 11, 77: 11, 78: 10, 79: 9,
  80: 9, 81: 8, 82: 8, 83: 7, 84: 6, 85: 6,
};

export function getLaborPensionLifeExpectancy(age: number): number {
  const applied = Math.min(85, Math.max(60, Math.floor(fin(age))));
  return LABOR_PENSION_LIFE_EXPECTANCY[applied];
}

// 期初年金現值因子（年）：每月期初領 1 元、領取 years 年，於年利率 annualRatePercent 下的現值 ÷ 12。
// 勞保局範例：60 歲平均餘命 23 年、利率 1.1473% 時因子為 20.239737682。
export function annuityDueMonthlyFactorYears(years: number, annualRatePercent: number): number {
  const term = fin(years);
  if (!(term > 0)) return 0;
  const annualRate = fin(annualRatePercent) / 100;
  if (annualRate === 0) return term;
  const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
  const presentValueMonths = (1 - Math.pow(1 + annualRate, -term)) * (1 + monthlyRate) / monthlyRate;
  return presentValueMonths / 12;
}

export function calculateLaborPensionSavingsMonthly(account: number, claimAge: number) {
  const appliedClaimAge = Math.min(85, Math.max(60, Math.floor(fin(claimAge))));
  const lifeExpectancyYears = getLaborPensionLifeExpectancy(appliedClaimAge);
  const annuityFactorYears = annuityDueMonthlyFactorYears(lifeExpectancyYears, LABOR_PENSION_ANNUITY_INTEREST_RATE);
  const monthly = fin(account) > 0 && annuityFactorYears > 0
    ? money(fin(account) / annuityFactorYears / 12)
    : 0;
  return { monthly, lifeExpectancyYears, annuityFactorYears, claimAge: appliedClaimAge };
}

export interface NationalPensionOptions {
  aEligible?: boolean;
  laborPensionClaimed?: boolean;
}

export function calculateNationalPension(years: number, options: NationalPensionOptions = {}) {
  const appliedYears = Math.min(40, fin(years));
  if (!(appliedYears > 0)) {
    // 年資 0 不得套用 A 式加計金額，月領為 0
    return {
      years: 0, formulaA: 0, formulaB: 0, monthly: 0,
      chosenFormula: '—' as const, aAvailable: false, reason: 'zero' as const,
    };
  }
  const formulaA = money(NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT * appliedYears * 0.0065 + NATIONAL_PENSION_ADDITIONAL_AMOUNT);
  const formulaB = money(NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT * appliedYears * 0.013);
  const aEligible = options.aEligible !== false;
  const laborPensionClaimed = options.laborPensionClaimed === true;
  const aAvailable = aEligible && !laborPensionClaimed;
  if (laborPensionClaimed) {
    return { years: appliedYears, formulaA, formulaB, monthly: formulaB, chosenFormula: 'B 式' as const, aAvailable, reason: 'labor-pension' as const };
  }
  if (!aEligible) {
    return { years: appliedYears, formulaA, formulaB, monthly: formulaB, chosenFormula: 'B 式' as const, aAvailable, reason: 'a-ineligible' as const };
  }
  const chooseA = formulaA >= formulaB;
  return {
    years: appliedYears, formulaA, formulaB,
    monthly: chooseA ? formulaA : formulaB,
    chosenFormula: chooseA ? 'A 式' as const : 'B 式' as const,
    aAvailable,
    reason: chooseA ? 'higher-a' as const : 'higher-b' as const,
  };
}

// 勞保老年年金法定請領年齡依出生年次推估（民國 46 年以前 60 歲、47 年 61 歲、48 年 62 歲、
// 49 年 63 歲、50 年 64 歲、51 年以後 65 歲）。出生年以 currentYear − 目前年齡估算，
// 生日月份未計入，實際法定年齡以勞保局核定為準。
export function laborInsuranceStatutoryAge(currentAge: number, currentYear = 2026) {
  const birthYear = currentYear - Math.floor(fin(currentAge));
  const rocBirthYear = birthYear - 1911;
  const statutoryAge = rocBirthYear <= 46 ? 60
    : rocBirthYear === 47 ? 61
      : rocBirthYear === 48 ? 62
        : rocBirthYear === 49 ? 63
          : rocBirthYear === 50 ? 64
            : 65;
  return { birthYear, rocBirthYear, statutoryAge };
}

export interface RetirementCombinedInput {
  currentAge: number;
  retirementAge: number;
  laborInsuranceYears: number;
  averageInsuredSalary: number;
  laborPensionClaimAge: number;
  laborSavingsMonthlyWage: number;
  laborSavingsYears: number;
  laborSavingsSelfRate: number;
  laborSavingsCurrentBalance?: number;
  nationalPensionYears: number;
  nationalPensionAEligible?: boolean;
  targetMonthlyExpense: number;
  annualReturnRate: number;
  currentYear?: number;
  // 預設 true：勞保年資與勞退提繳持續累積至退休年齡。
  // false（已離開勞保／終身國保）：勞保年資以目前為準不再加計，勞退不再新增提繳，
  // 既有專戶餘額仍以假設報酬率複利成長至退休年齡。
  continueWorking?: boolean;
}

// 目前年齡下限 18（2026-12-30 巡檢）：填 0/清空舊版累積期灌水至 50 年上限、合計高估
const clampAge = (value: number) => Math.min(100, Math.max(18, fin(value)));

export function calculateRetirementCombined(input: RetirementCombinedInput) {
  const currentAge = clampAge(input.currentAge);
  const retirementAge = clampAge(input.retirementAge);
  // 退休年齡小於目前年齡（或清空變 0）時，一律以目前年齡為有效退休年齡，
  // 否則 fundingYears 會以 0 歲餘命灌水、請領起始年齡與警語互相矛盾。
  const effectiveRetirementAge = Math.max(currentAge, retirementAge);
  // 目前年齡填負數／清空會被 fin() 歸 0，累積期灌水成 65 年、數字荒謬誤導；
  // 累積期上限 50 年（2026-12-14 巡檢第2組）
  const yearsToRetirement = Math.min(50, Math.max(0, effectiveRetirementAge - currentAge));
  const monthsToRetirement = Math.round(yearsToRetirement * 12);
  const annualReturnRate = Math.min(20, fin(input.annualReturnRate));
  const monthlyReturnRate = annualReturnRate / 100 / 12;
  const targetMonthlyExpense = fin(input.targetMonthlyExpense);
  const continueWorking = input.continueWorking !== false;

  // ── 勞保老年年金 ──
  // 年資填「目前已累積年資」；continueWorking 時假設持續工作投保至退休年齡，推估年資自動加計未來年數。
  // 未持續工作（已離開勞保）時推估年資＝目前年資，讓終身國保者能正確表達「不再累積勞保年資」。
  const laborYearsCurrent = Math.min(60, currentAge, fin(input.laborInsuranceYears));
  const laborProjectedYears = continueWorking
    ? Math.min(60, laborYearsCurrent + yearsToRetirement)
    : laborYearsCurrent;
  const nationalYears = Math.min(40, fin(input.nationalPensionYears));
  const combinedYears = laborProjectedYears + nationalYears;
  const laborEligible = laborProjectedYears >= 15;
  const combinedEligible = !laborEligible && laborProjectedYears > 0 && combinedYears >= 15;
  const laborPensionEligible = laborEligible || combinedEligible;
  const statutory = laborInsuranceStatutoryAge(currentAge, input.currentYear ?? 2026);
  const requestedClaimAge = Number.isFinite(input.laborPensionClaimAge) ? input.laborPensionClaimAge : 65;
  const clampedClaimAge = Math.min(70, Math.max(60, requestedClaimAge));
  let appliedClaimAge = clampedClaimAge;
  let claimAgeAdjusted = clampedClaimAge !== requestedClaimAge;
  if (combinedEligible) {
    // 併計國保滿 15 年者須年滿 65 歲請領，不適用提前減給／延後增給
    appliedClaimAge = 65;
    claimAgeAdjusted = requestedClaimAge !== 65;
  } else if (appliedClaimAge < effectiveRetirementAge) {
    // 請領年金須離職退保，請領年齡不得早於退休年齡
    appliedClaimAge = Math.min(70, Math.max(60, effectiveRetirementAge));
    claimAgeAdjusted = true;
  }
  // decisionTools.calculateLaborPension 以 65 歲為增減給基準；傳入 65＋（請領年齡−法定年齡）
  // 即可得到以法定年齡為基準的正確增減給比例（±20% 箝制由該函式處理）。
  const pseudoClaimAge = combinedEligible ? 65 : 65 + (appliedClaimAge - statutory.statutoryAge);
  const laborCalc = calculateLaborPension(input.averageInsuredSalary, laborProjectedYears, pseudoClaimAge, false);
  const laborMonthly = laborPensionEligible ? laborCalc.monthly : 0;
  const laborLumpSum = laborPensionEligible ? 0 : money(laborCalc.appliedInsuredSalary * laborProjectedYears);
  const laborStartAge = combinedEligible ? 65 : Math.max(effectiveRetirementAge, appliedClaimAge);

  // ── 勞退新制專戶 ──
  // 已提繳年資同樣自動加計至退休年齡；過去本金以目前提繳水準估算（未計過去收益，偏保守），
  // 知道目前專戶餘額時可直接填入取代估算。退休後至請領前專戶續以假設報酬率滾存。
  const wageInput = fin(input.laborSavingsMonthlyWage);
  const grade = wageInput > 0 ? getPensionGrade(wageInput) : 0;
  const selfRate = Math.round(Math.min(6, fin(input.laborSavingsSelfRate)) * 10) / 10;
  const employerMonthly = money(grade * 0.06);
  const selfMonthly = money(grade * selfRate / 100);
  const monthlyContribution = employerMonthly + selfMonthly;
  const savingsPastYears = Math.min(60, currentAge, fin(input.laborSavingsYears));
  // 未持續工作時提繳年資不再增加，專戶只以假設報酬率複利成長
  const savingsFutureYears = continueWorking ? yearsToRetirement : 0;
  const savingsTotalYears = savingsPastYears + savingsFutureYears;
  const currentBalance = fin(input.laborSavingsCurrentBalance ?? 0);
  const usedCurrentBalance = currentBalance > 0;
  const startingBalance = usedCurrentBalance ? currentBalance : monthlyContribution * savingsPastYears * 12;
  let balanceAfterContributions = startingBalance;
  for (let month = 0; month < monthsToRetirement; month++) {
    balanceAfterContributions = balanceAfterContributions * (1 + monthlyReturnRate) + (continueWorking ? monthlyContribution : 0);
  }
  const savingsClaimAge = Math.max(60, effectiveRetirementAge);
  const growthMonths = Math.max(0, Math.round((savingsClaimAge - effectiveRetirementAge) * 12));
  const accountAtClaim = balanceAfterContributions * Math.pow(1 + monthlyReturnRate, growthMonths);
  const savingsMonthlyEligible = savingsTotalYears >= 15 && accountAtClaim > 0;
  const savingsPayout = calculateLaborPensionSavingsMonthly(accountAtClaim, savingsClaimAge);
  const savingsMonthly = savingsMonthlyEligible ? savingsPayout.monthly : 0;
  const savingsLumpSum = savingsMonthlyEligible ? 0 : money(accountAtClaim);

  // ── 國民年金老年年金 ──
  // 年資填「65 歲時累計年資」（勞保期間不累積國保，未來空窗期由使用者估入）。
  const national = calculateNationalPension(nationalYears, {
    aEligible: input.nationalPensionAEligible !== false,
    laborPensionClaimed: laborMonthly > 0,
  });

  // ── 合計、缺口與每月需再存 ──
  // 合計為穩態口徑：勞退 60 歲起、國保 65 歲起請領，退休早於請領年齡者須另備過渡資金。
  const totalMonthly = laborMonthly + savingsMonthly + national.monthly;
  const monthlyGap = Math.max(0, targetMonthlyExpense - totalMonthly);
  const coverageRate = targetMonthlyExpense > 0 ? totalMonthly / targetMonthlyExpense * 100 : 0;
  // 缺口支應年數：以官方平均餘命表估退休後年數（退休早於 60 歲者加計至 60 歲的年數）
  const lifeTableAge = Math.max(60, effectiveRetirementAge);
  const fundingYears = getLaborPensionLifeExpectancy(lifeTableAge) + Math.max(0, 60 - effectiveRetirementAge);
  const requiredCapital = monthlyGap > 0
    ? money(monthlyGap * annuityDueMonthlyFactorYears(fundingYears, annualReturnRate) * 12)
    : 0;
  const needsLumpSum = monthlyGap > 0 && monthsToRetirement === 0;
  let requiredMonthlySaving = 0;
  if (monthlyGap > 0) {
    if (monthsToRetirement > 0) {
      const futureValueFactor = monthlyReturnRate > 0
        ? (Math.pow(1 + monthlyReturnRate, monthsToRetirement) - 1) / monthlyReturnRate
        : monthsToRetirement;
      requiredMonthlySaving = money(requiredCapital / futureValueFactor);
    } else {
      // 已達預計退休年齡：缺口無法再用每月儲蓄攤提，顯示需一次補足的資本
      requiredMonthlySaving = requiredCapital;
    }
  }

  return {
    currentAge,
    retirementAge,
    effectiveRetirementAge,
    yearsToRetirement,
    monthsToRetirement,
    annualReturnRate,
    targetMonthlyExpense,
    continueWorking,
    laborInsurance: {
      currentYears: laborYearsCurrent,
      projectedYears: laborProjectedYears,
      appliedInsuredSalary: laborCalc.appliedInsuredSalary,
      insuredSalaryCapped: laborCalc.insuredSalaryCapped,
      statutoryAge: statutory.statutoryAge,
      birthYear: statutory.birthYear,
      rocBirthYear: statutory.rocBirthYear,
      requestedClaimAge,
      appliedClaimAge,
      startAge: laborStartAge,
      ageAdjustment: laborPensionEligible ? laborCalc.ageAdjustment : 0,
      formula: laborCalc.formula,
      formulaA: laborCalc.formulaA,
      formulaB: laborCalc.formulaB,
      monthly: laborMonthly,
      annual: laborMonthly * 12,
      eligible: laborPensionEligible,
      combinedEligible,
      combinedYears,
      lumpSum: laborLumpSum,
    },
    laborSavings: {
      monthlyWageInput: wageInput,
      grade,
      employerMonthly,
      selfMonthly,
      monthlyContribution,
      selfRate,
      pastYears: savingsPastYears,
      futureYears: savingsFutureYears,
      totalYears: savingsTotalYears,
      startingBalance: money(startingBalance),
      usedCurrentBalance,
      balanceAtRetirement: money(balanceAfterContributions),
      accountAtClaim: money(accountAtClaim),
      claimAge: savingsClaimAge,
      lifeExpectancyYears: savingsPayout.lifeExpectancyYears,
      annuityFactorYears: savingsPayout.annuityFactorYears,
      monthly: savingsMonthly,
      monthlyEligible: savingsMonthlyEligible,
      lumpSum: savingsLumpSum,
    },
    nationalPension: {
      ...national,
      startAge: 65,
      monthlyInsuredAmount: NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT,
      additionalAmount: NATIONAL_PENSION_ADDITIONAL_AMOUNT,
    },
    totalMonthly,
    monthlyGap,
    coverageRate,
    requiredCapital,
    requiredMonthlySaving,
    fundingYears,
    flags: {
      retirementAgeNotAfterCurrentAge: retirementAge <= currentAge,
      laborSalaryCapped: laborCalc.insuredSalaryCapped,
      laborClaimAgeAdjusted: laborPensionEligible ? claimAgeAdjusted : false,
      laborCombinedEligibility: combinedEligible,
      laborNotEligible: !laborPensionEligible && laborProjectedYears > 0,
      laborSavingsMonthlyNotEligible: !savingsMonthlyEligible && accountAtClaim > 0,
      nationalBOnlyDueLaborPension: national.reason === 'labor-pension',
      nationalBOnlyDueAIneligible: national.reason === 'a-ineligible',
      retirementBefore65: effectiveRetirementAge < 65,
      needsLumpSum,
    },
  };
}

/** 警示句（工具頁與 /track 時間軸共用同一套文案，不另寫一套）。 */
export function buildRetirementWarnings(
  result: ReturnType<typeof calculateRetirementCombined>,
): string[] {
  const fmtMoney = (value: number) => `$${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')}`;
  const list: string[] = [];
  const flags = result.flags;
  if (flags.retirementAgeNotAfterCurrentAge) list.push('預計退休年齡不晚於目前年齡，已用目前年齡計算；每月缺口需以現有資產支應。');
  if (flags.laborSalaryCapped) list.push('平均月投保薪資已按上限 45,800 元計算，填更高不會增加勞保年金。');
  if (flags.laborCombinedEligibility) list.push('勞保年資併計國保才滿 15 年，勞保年金須年滿 65 歲請領，且不適用提前減給／延後增給。');
  else if (flags.laborClaimAgeAdjusted) list.push(`勞保年金請領年齡已調整為 ${result.laborInsurance.appliedClaimAge} 歲（須離職退保後請領，增減給以法定年齡 ${result.laborInsurance.statutoryAge} 歲為基準）。`);
  if (flags.laborNotEligible) list.push('勞保推估年資併計國保仍未滿 15 年，勞保改以 65 歲老年一次金估算，不計入月領合計。');
  if (flags.laborSavingsMonthlyNotEligible) list.push('勞退提繳年資未滿 15 年，60 歲後只能一次領專戶金額，月領合計未計入。');
  if (flags.nationalBOnlyDueLaborPension) list.push('你同時領勞保老年年金，國民年金依法按 B 式計算，不能選 A 式。');
  if (flags.nationalBOnlyDueAIneligible) list.push('你勾選不符合國保 A 式資格，國民年金按 B 式計算。');
  if (flags.retirementBefore65) list.push('合計是各筆都開始領之後的每月金額：勞退 60 歲起、國保 65 歲起，退休到請領之間的過渡期需另備資金。');
  if (flags.needsLumpSum) list.push(`已達預計退休年齡，每月缺口需一次準備約 ${fmtMoney(result.requiredCapital)} 資本，或以現有資產支應。`);
  return list;
}
