// 就學貸款還款試算：本息攤還月付、總利息、還款起算日、三種寬緩方案對照。
//
// 法源（2026-12-10 對教育部／國發會／臺灣銀行原文逐筆核實，現行規定）：
// - 高級中等以上學校學生就學貸款辦法 §11（115/6/10 修正發布、115/8/1 施行，
//   全國法規資料庫 https://law.moj.gov.tw/LawClass/LawSingle.aspx?media=print&pcode=H0020008&flno=11）：
//   貸款一學期者之償還貸款期限，得以一年計，餘此類推；在職專班之學生應於學業完成
//   即依年金法按月平均攤還本息，其餘貸款學生應自事實完成日後滿二年之次日起開始償還；
//   緩繳本金總計不得超過十二年；經學生專案向承貸銀行申請並經同意者，貸款一學期
//   得以一年六個月計，持低收入戶或中低收入戶證明者，得以二年計。
// - 教育部「高級中等以上學校學生就學貸款作業要點」十七、十八
//   （https://edu.law.moe.gov.tw/LawContent.aspx?id=FL008654）：
//   滿二年之次日起開始償還；在職專班學業完成日後之次日起開始償還；
//   緩繳門檻：開始償還貸款之前一年度，平均每月所得未達 5 萬元（每多 1 名子女放寬
//   1 萬元）或低收入戶／中低收入戶；最多申請十二次，每次一年，緩繳期間之利息由
//   主管機關負擔；緩繳十二次者得申請延長償還期限（貸款一學期以一年六個月計，
//   低收入戶或中低收入戶得以二年計），延長期間利息由借款人負擔、主管機關酌予
//   補貼利率 0.1%。
// - 國發會「臺灣人口對策新戰略」措施 8 學貸利息再調降
//   （https://newpopstrategy.ndc.gov.tw/Content_List.aspx?n=270294B764A64AB5；
//   行政院 115/5/27 宣布、115/8/1 實施；教育部 115/7/24 臺教高(四)字第 1152202306 號函同文）：
//   在學期間一律免利息；寬限期由 1 年延長至畢業（休退學、服義務兵役、教育實習）後
//   2 年再開始還款；畢業後開始還款者，學生負擔利率由 1.775% 調降至 0.775%（政府補貼 1%）。
//   → 任務原訂「2027 新制研議中、未公告」已過時：新制 2026/8/1 已施行，
//   本工具預設採現行利率／2 年寬限期；舊制 1.775%／1 年僅供對照，不當預設。
//   2026/12/23 中華郵政一年期定儲機動利率 1.685%→1.81%（中央社 2026/12/23），
//   學生負擔利率＝1.81＋0.15－銀行吸收 0.06－政府補貼 1＝0.9%，預設同步更新。
// - 臺灣銀行就學貸款寬緩措施申辦程序（https://sloan.bot.com.tw；
//   教育部 115/7/24 函亦列「緩繳本息、只繳息不還本、延長還款年限」）：
//   只繳息不還本（自付利息緩繳）無條件可申請，每次至少 1 年、總計最長 12 年，
//   期間暫免還本金、按月自付利息；低所得緩繳（免付息）期間免還本息。
//
// 捨入規則：月付四捨五入至元；總利息＝月付（已四捨五入）×期數−本金，
// 與銀行逐月四捨五入一致，尾差數十元內；實際月付以承貸銀行通知為準。

/** 現行學生負擔利率（2026/12/23 起）：郵局一年期定儲機動 1.81%＋0.15%－銀行吸收 0.06%－政府補貼 1%＝0.9%（指標浮動，郵局牌告變動時同步更新） */
export const CURRENT_STUDENT_LOAN_RATE_PCT = 0.9;
/** 舊制學生負擔利率（2026/8/1 前；催收戶亦回復此利率計息） */
export const PREVIOUS_STUDENT_LOAN_RATE_PCT = 1.775;
/** 現行寬限期（年）：畢業滿 2 年之次日起開始還款 */
export const CURRENT_GRACE_YEARS = 2;
/** 舊制寬限期（年）：2025 年 6 月前畢業者仍為 1 年 */
export const PREVIOUS_GRACE_YEARS = 1;
/** 低所得緩繳門檻：前一年度平均每月所得未達此金額（元） */
export const LOW_INCOME_MONTHLY_THRESHOLD = 50000;
/** 每多 1 名子女，低所得門檻放寬金額（元／月） */
export const LOW_INCOME_THRESHOLD_PER_CHILD = 10000;
/** 只繳息／緩繳本金最長總年數 */
export const MAX_RELIEF_YEARS = 12;
/** 延長還款：貸款一學期以 1.5 年計 */
export const EXTENSION_MULTIPLIER = 1.5;
/** 延長還款（低收入戶／中低收入戶）：貸款一學期以 2 年計 */
export const EXTENSION_MULTIPLIER_LOW_INCOME = 2;
/** 延長還款期間，主管機關酌予補貼利率（百分點） */
export const EXTENSION_RATE_SUBSIDY_PCT = 0.1;

export type GraceOption = 'current' | 'previous' | 'working';

export interface StudentLoanInput {
  /** 申貸總額（元）：全部學期加總 */
  totalAmount: number;
  /** 申貸學期數：一學期還一年 */
  semesters: number;
  /** 學生負擔年利率（%）：現行 0.9（2026/12/23 起） */
  annualRatePct: number;
  /** 畢業（或休退學、服役、實習期滿）日期，YYYY-MM-DD */
  graduationDate: string;
  /** 寬限期選項：current＝2 年現行、previous＝1 年舊制、working＝在職專班 0 年 */
  grace: GraceOption;
}

export interface ReliefOption {
  /** 方案名 */
  name: string;
  /** 救急期間每月要繳多少（元）；低所得緩繳為 0 */
  monthlyDuring: number;
  /** 救急期間最長幾年 */
  maxYears: number;
  /** 救急結束後每月恢復多少（元） */
  monthlyAfter: number;
  /** 救急走完後的總利息（元）：低所得緩繳期間利息政府負擔、總利息不變；
   *  拉長 1.5 倍按延長後期數重算；只繳息的總利息看實際用幾年，無法單一數字，填 null */
  totalInterestAfter: number | null;
  /** 條件與提醒（人話） */
  note: string;
}

export interface StudentLoanSummary {
  principal: number;
  semesters: number;
  /** 還款期數（月）：一學期＝12 期 */
  months: number;
  /** 還款年限（年） */
  years: number;
  annualRatePct: number;
  /** 每月應還本息（元，已四捨五入） */
  monthlyPayment: number;
  /** 總利息（元）＝月付×期數−本金 */
  totalInterest: number;
  /** 本息合計（元） */
  totalPayment: number;
  /** 寬限期（年） */
  graceYears: number;
  /** 還款起算日（滿寬限期之次日），YYYY-MM-DD */
  repaymentStart: string;
  /** 最後一期還款日，YYYY-MM-DD */
  payoffDate: string;
  /** 舊制 1.775% 對照：同條件月付與總利息（僅供對照） */
  atPreviousRate: { monthlyPayment: number; totalInterest: number };
  /** 三種救急方案對照 */
  relief: {
    interestOnly: ReliefOption;
    lowIncomeDeferral: ReliefOption;
    extended: ReliefOption;
  };
}

const roundYuan = (value: number): number => Math.round(value + 1e-9);

/** 一學期還一年：期數（月）＝學期數 × 12 */
export const repaymentMonths = (semesters: number): number => {
  const s = Number.isFinite(semesters) ? Math.min(20, Math.max(1, Math.floor(semesters))) : 8;
  return s * 12;
};

/** 本息攤還月付（未四捨五入）：P×r×(1+r)^n÷[(1+r)^n−1]，r＝年利率÷12 */
export const annuityMonthlyPayment = (
  principal: number,
  annualRatePct: number,
  months: number
): number => {
  const p = Math.max(0, principal);
  const n = Math.max(1, Math.floor(months));
  const r = Math.max(0, annualRatePct) / 100 / 12;
  if (r === 0) return p / n;
  const power = Math.pow(1 + r, n);
  return (p * r * power) / (power - 1);
};

/** 只繳息不還本：每月只繳利息＝本金×年利率÷12 */
export const interestOnlyMonthly = (principal: number, annualRatePct: number): number =>
  roundYuan(Math.max(0, principal) * Math.max(0, annualRatePct) / 100 / 12);

const parseDate = (iso: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  // 2026-02-30 這類不存在的日期 JS 會自動進位，須驗證年月日未被改寫
  const valid = !Number.isNaN(date.getTime())
    && date.getFullYear() === Number(match[1])
    && date.getMonth() === Number(match[2]) - 1
    && date.getDate() === Number(match[3]);
  return valid ? date : null;
};

const formatDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addYears = (date: Date, years: number): Date => {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + years);
  return next;
};

const addMonths = (date: Date, months: number): Date => {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
};

const addDays = (date: Date, days: number): Date => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const graceYearsOf = (grace: GraceOption): number =>
  grace === 'working' ? 0 : grace === 'previous' ? PREVIOUS_GRACE_YEARS : CURRENT_GRACE_YEARS;

/** 還款起算日：畢業日滿寬限期之次日（在職專班為畢業日之次日） */
export const repaymentStartDate = (graduationDate: string, grace: GraceOption): string => {
  const base = parseDate(graduationDate) ?? new Date(2026, 5, 30);
  return formatDate(addDays(addYears(base, graceYearsOf(grace)), 1));
};

export const calcStudentLoan = (input: StudentLoanInput): StudentLoanSummary => {
  const principal = Number.isFinite(input.totalAmount)
    ? Math.min(10_000_000, Math.max(0, Math.floor(input.totalAmount)))
    : 0;
  const semesters = Number.isFinite(input.semesters)
    ? Math.min(20, Math.max(1, Math.floor(input.semesters)))
    : 8;
  const annualRatePct = Number.isFinite(input.annualRatePct)
    ? Math.min(20, Math.max(0, input.annualRatePct))
    : CURRENT_STUDENT_LOAN_RATE_PCT;
  const grace = input.grace === 'working' || input.grace === 'previous' ? input.grace : 'current';

  const months = repaymentMonths(semesters);
  const monthlyPayment = roundYuan(annuityMonthlyPayment(principal, annualRatePct, months));
  // 本金極小時月付四捨五入可能讓總利息變負數，利息下限為 0；利率 0% 時捨入尾差不算利息
  const totalInterest = annualRatePct === 0 ? 0 : Math.max(0, monthlyPayment * months - principal);
  const graceYears = graceYearsOf(grace);
  const start = repaymentStartDate(input.graduationDate, grace);
  const startDate = parseDate(start) ?? new Date(2028, 6, 1);
  // 最後一期：起算日當月為第 1 期，往後推 months−1 個月
  const payoffDate = formatDate(addMonths(startDate, months - 1));

  const prevMonthly = roundYuan(
    annuityMonthlyPayment(principal, PREVIOUS_STUDENT_LOAN_RATE_PCT, months)
  );

  // 延長還款：期數 ×1.5，延長期間利率減 0.1% 政府補貼
  const extendedMonths = Math.round(months * EXTENSION_MULTIPLIER);
  const extendedRate = Math.max(0, annualRatePct - EXTENSION_RATE_SUBSIDY_PCT);
  const extendedMonthly = roundYuan(
    annuityMonthlyPayment(principal, extendedRate, extendedMonths)
  );

  const interestOnlyMonthlyAmount = interestOnlyMonthly(principal, annualRatePct);

  return {
    principal,
    semesters,
    months,
    years: months / 12,
    annualRatePct,
    monthlyPayment,
    totalInterest,
    totalPayment: principal + totalInterest,
    graceYears,
    repaymentStart: start,
    payoffDate,
    atPreviousRate: {
      monthlyPayment: prevMonthly,
      totalInterest: Math.max(0, prevMonthly * months - principal)
    },
    relief: {
      interestOnly: {
        name: '只繳息不還本',
        monthlyDuring: interestOnlyMonthlyAmount,
        maxYears: MAX_RELIEF_YEARS,
        monthlyAfter: monthlyPayment,
        totalInterestAfter: null,
        note: '不用任何條件就能申請，最長 12 年；期間本金一毛沒少，結束後恢復原月付；多付的總利息＝只繳息幾年 × 每年利息，期限順延。'
      },
      lowIncomeDeferral: {
        name: '低所得緩繳',
        monthlyDuring: 0,
        maxYears: MAX_RELIEF_YEARS,
        monthlyAfter: monthlyPayment,
        totalInterestAfter: totalInterest,
        note: '前一年平均月收入未達 5 萬元（每多 1 名子女放寬 1 萬元）或低收／中低收可申請，最長 12 年；緩繳期間免還本息、利息政府負擔，總利息不變、期限順延。'
      },
      extended: {
        name: '拉長 1.5 倍',
        monthlyDuring: extendedMonthly,
        maxYears: Math.round(months * EXTENSION_MULTIPLIER) / 12,
        monthlyAfter: extendedMonthly,
        totalInterestAfter: Math.max(0, extendedMonthly * extendedMonths - principal),
        note: '須先用完 12 次緩繳、再專案向承貸銀行申請；一學期以 1.5 年計（低收／中低收 2 年），延長期間利率減 0.1% 政府補貼，月付變輕、總利息變多。'
      }
    }
  };
};
