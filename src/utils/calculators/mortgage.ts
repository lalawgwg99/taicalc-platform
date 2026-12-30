import Decimal from 'decimal.js';

export interface MortgageRateStep {
  fromMonth: number;
  rate: number;
}

export interface MortgagePaymentSegment {
  fromMonth: number;
  toMonth: number;
  rate: number;
  pay: number;
  grace: boolean;
}

export interface MortgageCalculationInput {
  amountWan: number;
  years: number;
  graceYears: number;
  rate1: number;
  rate2: number;
  twoStageMode: boolean;
  stage1Months: number;
  // 分段利率（青安3.0補貼退場階梯）：自 fromMonth 起適用 rate（%）。
  // 有提供時優先於 twoStageMode；利率變動當月以剩餘本金與剩餘期數重算月付。
  rateSteps?: MortgageRateStep[];
  prepaymentMode: boolean;
  extraMonthly: number;
  extraLump: number;
  lumpYear: number;
}

export interface MortgageCalculationResult {
  gracePay: number;
  lastGracePay: number;
  afterGracePay: number;
  graceIncrease: number;
  graceIncreaseRatio: number;
  noGraceTotalInterest: number;
  graceExtraInterest: number;
  stage2Pay: number;
  basePay: number;
  totalInterest: number;
  totalPayment: number;
  interestSaved: number;
  monthsSaved: number;
  finalMonths: number;
  segments: MortgagePaymentSegment[];
}

export const calculatePayment = (
  rateYear: number,
  nMonths: number,
  presentValue: Decimal.Value
): Decimal => {
  const yearlyRate = new Decimal(rateYear);
  const months = new Decimal(nMonths);
  const principal = new Decimal(presentValue);

  if (yearlyRate.equals(0)) {
    return principal.div(months);
  }

  const monthlyRate = yearlyRate.div(100).div(12);
  const power = monthlyRate.plus(1).pow(months);
  return principal.mul(monthlyRate).mul(power).div(power.minus(1));
};

export const calculateMortgageResults = (
  rawInput: MortgageCalculationInput
): MortgageCalculationResult => {
  // 輸入上限箝制（2026-12-30 巡檢）：與元件驗證同口徑放進純函式，
  // 超大貸款/年限/利率/提前還款不溢出、負值不產生負月付。
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, Number.isFinite(v) ? v : 0));
  const input: MortgageCalculationInput = { ...rawInput,
    amountWan: clamp(rawInput.amountWan, 10000),
    years: clamp(rawInput.years, 50),
    graceYears: clamp(rawInput.graceYears, 10),
    rate1: clamp(rawInput.rate1, 20),
    rate2: clamp(rawInput.rate2, 20),
    stage1Months: clamp(rawInput.stage1Months, 600),
    extraMonthly: clamp(rawInput.extraMonthly, 10_000_000),
    extraLump: clamp(rawInput.extraLump, 10000),
    lumpYear: clamp(rawInput.lumpYear, 50),
    rateSteps: (rawInput.rateSteps ?? []).map((s) => ({ fromMonth: clamp(s.fromMonth, 600), rate: clamp(s.rate, 20) })),
  };
  const loan = new Decimal(input.amountWan || 0).mul(10000);
  const totalMonths = Math.round((input.years || 0) * 12);
  const graceMonths = Math.min(totalMonths, Math.round((input.graceYears || 0) * 12));
  const changeMonth = input.twoStageMode ? input.stage1Months : Number.MAX_SAFE_INTEGER;
  const rateSteps = (input.rateSteps ?? [])
    .filter((step) => Number.isFinite(step.fromMonth) && Number.isFinite(step.rate))
    .sort((a, b) => a.fromMonth - b.fromMonth);

  if (totalMonths <= 0) {
    return {
      gracePay: 0,
      lastGracePay: 0,
      afterGracePay: 0,
      graceIncrease: 0,
      graceIncreaseRatio: 0,
      noGraceTotalInterest: 0,
      graceExtraInterest: 0,
      stage2Pay: 0,
      basePay: 0,
      totalInterest: 0,
      totalPayment: 0,
      interestSaved: 0,
      monthsSaved: 0,
      finalMonths: 0,
      segments: []
    };
  }

  const annualRateAt = (month: number): number => {
    if (rateSteps.length > 0) {
      let rate = rateSteps[0].rate;
      for (const step of rateSteps) {
        if (month >= step.fromMonth) rate = step.rate;
      }
      return rate;
    }
    return month <= changeMonth ? input.rate1 : (input.rate2 || input.rate1);
  };

  const getRate = (month: number): Decimal => new Decimal(annualRateAt(month)).div(100).div(12);

  let standardBalance = loan;
  let totalInterest = new Decimal(0);
  let gracePay = new Decimal(0);
  let lastGracePay = new Decimal(0);
  let afterGracePay = new Decimal(0);
  let stage2Pay = new Decimal(0);
  let currentPayment = new Decimal(0);
  const scheduledPayments: Decimal[] = [];
  const segments: MortgagePaymentSegment[] = [];
  let segmentStart = 1;
  let segmentRate = annualRateAt(1);
  let segmentPay: Decimal | null = null;
  let segmentGrace = graceMonths > 0;

  const closeSegment = (toMonth: number) => {
    if (segmentPay === null || toMonth < segmentStart) return;
    segments.push({
      fromMonth: segmentStart,
      toMonth,
      rate: segmentRate,
      pay: segmentPay.toNumber(),
      grace: segmentGrace
    });
  };

  for (let month = 1; month <= totalMonths; month += 1) {
    const rate = getRate(month);
    const interest = standardBalance.mul(rate).round();
    totalInterest = totalInterest.plus(interest);

    let payment = new Decimal(0);
    const inGrace = month <= graceMonths;
    if (inGrace) {
      payment = interest;
      if (month === 1) gracePay = payment;
      if (month === graceMonths) lastGracePay = payment;
    } else {
      const rateChanged = month > 1 && annualRateAt(month) !== annualRateAt(month - 1);
      if (month === graceMonths + 1 || rateChanged) {
        const remainingMonths = totalMonths - month + 1;
        currentPayment = standardBalance.gt(0)
          ? calculatePayment(annualRateAt(month), remainingMonths, standardBalance).round()
          : new Decimal(0);
        if (rateChanged && stage2Pay.equals(0)) stage2Pay = currentPayment;
      }

      payment = currentPayment;
      if (month === graceMonths + 1) afterGracePay = payment;
    }

    if (segmentPay === null) {
      segmentPay = payment;
    } else if (inGrace !== segmentGrace || annualRateAt(month) !== segmentRate || !payment.equals(segmentPay)) {
      closeSegment(month - 1);
      segmentStart = month;
      segmentRate = annualRateAt(month);
      segmentPay = payment;
      segmentGrace = inGrace;
    }

    scheduledPayments.push(payment);
    standardBalance = standardBalance.minus(payment.minus(interest));
  }
  closeSegment(totalMonths);

  let prepaymentInterest = totalInterest;
  let finalMonths = totalMonths;

  if (input.prepaymentMode && (input.extraMonthly > 0 || input.extraLump > 0)) {
    let prepaymentBalance = loan;
    prepaymentInterest = new Decimal(0);
    finalMonths = 0;
    const lumpMonth = input.lumpYear * 12;
    const extraMonthly = new Decimal(input.extraMonthly || 0);
    const extraLump = new Decimal(input.extraLump || 0).mul(10000);

    for (let month = 1; month <= totalMonths; month += 1) {
      if (prepaymentBalance.lte(10)) {
        if (!finalMonths) finalMonths = month - 1;
        break;
      }

      finalMonths = month;
      const rate = getRate(month);
      const interest = prepaymentBalance.mul(rate).round();
      prepaymentInterest = prepaymentInterest.plus(interest);

      const basePayment = scheduledPayments[month - 1] || new Decimal(0);
      const actualPayment = month <= graceMonths ? interest : basePayment;
      let extraPayment = extraMonthly;

      if (month === lumpMonth) {
        extraPayment = extraPayment.plus(extraLump);
      }

      let totalPayment = actualPayment.plus(extraPayment);
      if (totalPayment.gt(prepaymentBalance.plus(interest))) {
        totalPayment = prepaymentBalance.plus(interest);
      }

      prepaymentBalance = prepaymentBalance.minus(totalPayment.minus(interest));
    }
  }

  // 寬限期到期衝擊：與「同條件、無寬限期」對照（同一利率路徑、提前還款不計）。
  // 到期跳升以「寬限期最後一個月月付 → 期滿後第一個月月付」計（分段利率下
  // 寬限期內月付會逐年變動，用首月利率低估跳升幅度，故取末月為基準）。
  let noGraceTotalInterest = totalInterest.toNumber();
  let graceIncrease = 0;
  let graceIncreaseRatio = 0;
  if (graceMonths > 0) {
    const baseline = calculateMortgageResults({ ...input, graceYears: 0, prepaymentMode: false });
    noGraceTotalInterest = baseline.totalInterest;
    graceIncrease = afterGracePay.minus(lastGracePay).toNumber();
    graceIncreaseRatio = lastGracePay.gt(0) ? afterGracePay.div(lastGracePay).toNumber() : 0;
  }

  return {
    gracePay: gracePay.toNumber(),
    lastGracePay: lastGracePay.toNumber(),
    afterGracePay: afterGracePay.toNumber(),
    graceIncrease,
    graceIncreaseRatio,
    noGraceTotalInterest,
    graceExtraInterest: Math.max(0, totalInterest.toNumber() - noGraceTotalInterest),
    stage2Pay: (stage2Pay.gt(0) ? stage2Pay : afterGracePay).toNumber(),
    basePay: afterGracePay.toNumber(),
    totalInterest: totalInterest.toNumber(),
    totalPayment: loan.plus(totalInterest).toNumber(),
    interestSaved: totalInterest.minus(prepaymentInterest).toNumber(),
    monthsSaved: totalMonths - finalMonths,
    finalMonths,
    segments
  };
};
