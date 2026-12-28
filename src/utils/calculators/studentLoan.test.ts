import { describe, expect, it } from 'vitest';

import {
  CURRENT_GRACE_YEARS,
  CURRENT_STUDENT_LOAN_RATE_PCT,
  EXTENSION_MULTIPLIER,
  LOW_INCOME_MONTHLY_THRESHOLD,
  MAX_RELIEF_YEARS,
  annuityMonthlyPayment,
  calcStudentLoan,
  interestOnlyMonthly,
  repaymentMonths,
  repaymentStartDate,
  type StudentLoanInput
} from './studentLoan';

// 預設情境：公立 4 年貸 29 萬、8 學期、現行利率 0.9%（2026/12/23 起）、2026/6/30 畢業、一般生 2 年寬限期
const base: StudentLoanInput = {
  totalAmount: 290000,
  semesters: 8,
  annualRatePct: CURRENT_STUDENT_LOAN_RATE_PCT,
  graduationDate: '2026-06-30',
  grace: 'current'
};

describe('student loan — 期數換算（一學期還一年）', () => {
  it('1 學期＝12 期、6 學期＝72 期、8 學期＝96 期', () => {
    expect(repaymentMonths(1)).toBe(12);
    expect(repaymentMonths(6)).toBe(72);
    expect(repaymentMonths(8)).toBe(96);
  });

  it('calc 回傳 8 年／96 期', () => {
    const result = calcStudentLoan(base);
    expect(result.months).toBe(96);
    expect(result.years).toBe(8);
  });
});

describe('student loan — 月付與總利息（本息攤還）', () => {
  it('任務範例重算：舊制 1.775%／96 期，29 萬→3,243、40 萬→4,473、60 萬→6,709', () => {
    // 手算：月付＝P×r×(1+r)^96÷[(1+r)^96−1]，r＝1.775%÷12，四捨五入至元
    expect(Math.round(annuityMonthlyPayment(290000, 1.775, 96))).toBe(3243);
    expect(Math.round(annuityMonthlyPayment(400000, 1.775, 96))).toBe(4473);
    expect(Math.round(annuityMonthlyPayment(600000, 1.775, 96))).toBe(6709);
  });

  it('現行利率 0.9%（2026/12/23 郵局指標 1.81% 推導）、29 萬／96 期月付 3,132', () => {
    expect(CURRENT_STUDENT_LOAN_RATE_PCT).toBe(0.9);
    expect(Math.round(annuityMonthlyPayment(290000, CURRENT_STUDENT_LOAN_RATE_PCT, 96))).toBe(3132);
  });

  it('2026/8/1–12/22 期間 0.775%／96 期（歷史值）：29 萬→3,116、40 萬→4,299、60 萬→6,448', () => {
    expect(Math.round(annuityMonthlyPayment(290000, 0.775, 96))).toBe(3116);
    expect(Math.round(annuityMonthlyPayment(400000, 0.775, 96))).toBe(4299);
    expect(Math.round(annuityMonthlyPayment(600000, 0.775, 96))).toBe(6448);
  });

  it('預設情境總利息＝月付×期數−本金：3,132×96−290,000＝10,672', () => {
    const result = calcStudentLoan(base);
    expect(result.monthlyPayment).toBe(3132);
    expect(result.totalInterest).toBe(10672);
    expect(result.totalPayment).toBe(3132 * 96);
  });

  it('舊制對照：同條件 1.775% 月付 3,243、總利息 21,328', () => {
    const result = calcStudentLoan(base);
    expect(result.atPreviousRate.monthlyPayment).toBe(3243);
    expect(result.atPreviousRate.totalInterest).toBe(21328);
  });

  it('零利率時月付＝本金÷期數', () => {
    expect(annuityMonthlyPayment(290000, 0, 96)).toBeCloseTo(290000 / 96, 10);
  });
});

describe('student loan — 還款起算日', () => {
  it('現行寬限期 2 年：2026/6/30 畢業，滿 2 年之次日 2028/7/1 起還', () => {
    expect(CURRENT_GRACE_YEARS).toBe(2);
    expect(repaymentStartDate('2026-06-30', 'current')).toBe('2028-07-01');
    const result = calcStudentLoan(base);
    expect(result.graceYears).toBe(2);
    expect(result.repaymentStart).toBe('2028-07-01');
  });

  it('舊制寬限期 1 年：2026/6/30 畢業，2027/7/1 起還', () => {
    expect(repaymentStartDate('2026-06-30', 'previous')).toBe('2027-07-01');
  });

  it('在職專班無寬限期：畢業日次日 2026/7/1 起還', () => {
    expect(repaymentStartDate('2026-06-30', 'working')).toBe('2026-07-01');
    const result = calcStudentLoan({ ...base, grace: 'working' });
    expect(result.graceYears).toBe(0);
    expect(result.repaymentStart).toBe('2026-07-01');
  });

  it('還清日：第 1 期為起算日當月，96 期最後一期 2036/6/1', () => {
    const result = calcStudentLoan(base);
    expect(result.payoffDate).toBe('2036-06-01');
  });
});

describe('student loan — 三種救急方案', () => {
  it('只繳息不還本：月付＝本金×年利率÷12，29 萬@0.9%→218 元', () => {
    expect(interestOnlyMonthly(290000, 0.775)).toBe(187);
    expect(interestOnlyMonthly(400000, 0.775)).toBe(258);
    expect(interestOnlyMonthly(600000, 0.775)).toBe(388);
    const result = calcStudentLoan(base);
    expect(result.relief.interestOnly.monthlyDuring).toBe(218);
    expect(result.relief.interestOnly.maxYears).toBe(MAX_RELIEF_YEARS);
    expect(result.relief.interestOnly.monthlyAfter).toBe(3132);
    // 總利息看實際用幾年，工具不編單一數字
    expect(result.relief.interestOnly.totalInterestAfter).toBeNull();
  });

  it('低所得緩繳：門檻 5 萬元／月，緩繳期間月付 0 元、最長 12 年，總利息不變', () => {
    expect(LOW_INCOME_MONTHLY_THRESHOLD).toBe(50000);
    const result = calcStudentLoan(base);
    expect(result.relief.lowIncomeDeferral.monthlyDuring).toBe(0);
    expect(result.relief.lowIncomeDeferral.maxYears).toBe(12);
    expect(result.relief.lowIncomeDeferral.monthlyAfter).toBe(3132);
    // 緩繳期間利息政府負擔，學生總利息不變、期限順延
    expect(result.relief.lowIncomeDeferral.totalInterestAfter).toBe(10672);
  });

  it('拉長 1.5 倍：96 期→144 期，利率減 0.1% 補貼後 0.8%，月付 2,113', () => {
    expect(EXTENSION_MULTIPLIER).toBe(1.5);
    const result = calcStudentLoan(base);
    expect(result.relief.extended.monthlyDuring).toBe(2113);
    expect(result.relief.extended.monthlyAfter).toBe(2113);
    expect(result.relief.extended.maxYears).toBe(12);
    // 總利息 2,113×144−290,000＝14,272，比正常還多付 3,600
    expect(result.relief.extended.totalInterestAfter).toBe(14272);
    expect((result.relief.extended.totalInterestAfter ?? 0) - result.totalInterest).toBe(3600);
  });

  it('拉長 1.5 倍另兩例：40 萬→2,893、60 萬→4,339', () => {
    expect(Math.round(annuityMonthlyPayment(400000, 0.675, 144))).toBe(2893);
    expect(Math.round(annuityMonthlyPayment(600000, 0.675, 144))).toBe(4339);
  });
});

describe('巡檢回歸 2026-12-16', () => {
  const base = { semesters: 8, annualRatePct: 0.775, graduationDate: '2026-06-30', grace: 'current' as const };
  it('本金極小（100 元）總利息不為負數', () => {
    const r = calcStudentLoan({ ...base, totalAmount: 100 });
    expect(r.totalInterest).toBeGreaterThanOrEqual(0);
    expect(r.totalPayment).toBe(r.principal + r.totalInterest);
    expect(r.atPreviousRate.totalInterest).toBeGreaterThanOrEqual(0);
  });
  it('不存在的畢業日期（2026-02-30）不進位，退回預設起算', () => {
    expect(repaymentStartDate('2026-02-30', 'current')).toBe(repaymentStartDate('2026-06-30', 'current'));
  });
});
