// 年度必算清單（2027 年版）：一年看一次的對帳頁資料。
// 數值一律引用引擎常數或引擎重算，不另打一份數字；測試綁死防漂移。
// 待公告項目（健保 57 級、就保上限分級表、國保費率、116 年度扣繳起扣點）
// 只標待公告／草案暫估，複製文字不帶草案數字。
import {
  MINIMUM_WAGE,
  MINIMUM_HOURLY_WAGE,
  MINIMUM_WAGE_2027,
  MINIMUM_HOURLY_WAGE_2027,
  LABOR_INSURANCE_RATE,
  LABOR_INSURANCE_RATE_2027,
  LABOR_ORDINARY_INSURANCE_RATE,
  LABOR_ORDINARY_INSURANCE_RATE_2027,
  EMPLOYMENT_INSURANCE_RATE,
  LABOR_INSURANCE_GRADES,
  LABOR_INSURANCE_GRADES_2027,
  LABOR_INSURANCE_MAX,
  HEALTH_INSURANCE_RATE,
  HEALTH_INSURANCE_MAX,
  SUPPLEMENTARY_HEALTH_RATE,
} from './calculators/taiwanInsurance';
import {
  BASIC_LIVING_EXPENSE_PER_PERSON,
  EXEMPTION_PER_PERSON,
  MINOR_CHILD_EXEMPTION,
  STANDARD_DEDUCTION_SINGLE,
  SALARY_SPECIAL_MAX,
} from './calculators/taiwanIncomeTax';
import { WITHHOLD_THRESHOLD, WITHHOLD_RATE, SUPP_MULTIPLE } from '../utils/calculators/yearEndBonus';
import { NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT } from '../utils/calculators/nationalPension';
import { calculateSalaryBreakdown, calculateSalaryBreakdown2027 } from '../utils/calculators/salary';
import { DEADLINES } from '../utils/deadlines';
import { platformGovernance } from './regulatoryMetadata';

export type AnnualChecklistStatus = 'announced' | 'pending' | 'unchanged';

export interface AnnualChecklistIcs {
  /** 與 deadlines.ts 共用 id 時不重複建事件（報稅筆） */
  id: string;
  title: string;
  date: string;
  kind: 'deadline' | 'effective';
  note: string;
  href: string;
}

export interface AnnualChecklistItem {
  id: string;
  title: string;
  status: AnnualChecklistStatus;
  /** 時間點一句：生效日或截止日，待公告寫待公告 */
  whenLine: string;
  /** 今年變什麼（跟去年差在哪） */
  changeLine: string;
  /** 對你影響一句 */
  impactLine: string;
  /** 待公告註記（可選）：草案只能出現在這裡並明標 */
  pendingNote?: string;
  toolHref: string;
  toolLabel: string;
  sourceLabel: string;
  sourceHref?: string;
  /** 複製純文字用的一行（不含草案數字） */
  copyLine: string;
  ics?: AnnualChecklistIcs;
}

const fmt = (n: number) => n.toLocaleString('zh-TW');
const pct = (r: number) => `${Number((r * 100).toFixed(2))}%`;

// 引擎重算錨點（與 compare2027.test.ts 同源）：健保級距待公告，含草案成分，引用必標暫估。
const netAtMinimumWage2027 = calculateSalaryBreakdown2027({
  salary: MINIMUM_WAGE_2027,
  bonusMonths: 0,
  pensionRate: 0,
}).mNet;
const netDiffAt = (salary: number) =>
  calculateSalaryBreakdown2027({ salary, bonusMonths: 0, pensionRate: 0 }).mNet -
  calculateSalaryBreakdown({ salary, bonusMonths: 0, pensionRate: 0 }).mNet;

const incomeTaxDeadline = DEADLINES.find((d) => d.id === 'income-tax-2027');
const singleFreeThreshold = EXEMPTION_PER_PERSON + STANDARD_DEDUCTION_SINGLE + SALARY_SPECIAL_MAX;

export const ANNUAL_CHECKLIST_YEAR = 2027;
/** 參數版本讀中央治理，不在清單頁寫死 */
export const ANNUAL_CHECKLIST_PARAM_VERSION = platformGovernance.version;

export const ANNUAL_PENDING_SUMMARY =
  '還沒公告的：健保投保金額級距（57 級草案）、就業保險投保上限分級表、國民年金費率、116 年度薪資扣繳起扣點。公告後更新這一頁，也可留 email 等提醒。';

export const ANNUAL_CHECKLIST: AnnualChecklistItem[] = [
  {
    id: 'income-tax-2027',
    title: '綜合所得稅申報',
    status: 'announced',
    whenLine: '2027 年 5 月 1 日到 5 月 31 日申報，5 月 31 日截止',
    changeLine: `115 年度所得（2026 年賺的）明年 5 月申報。跟上一年度比：每人基本生活所需費用 ${fmt(BASIC_LIVING_EXPENSE_PER_PERSON - 7000)} 元 → ${fmt(BASIC_LIVING_EXPENSE_PER_PERSON)} 元（多 7,000 元）；一般免稅額每人 ${fmt(EXEMPTION_PER_PERSON)} 元、單身標準扣除額 ${fmt(STANDARD_DEDUCTION_SINGLE)} 元，都比上一年度調高；受扶養未成年子女免稅額加成 50%，每人 ${fmt(MINOR_CHILD_EXEMPTION)} 元。`,
    impactLine: `單身、只有薪資收入、採標準扣除額的人，年薪 ${fmt(singleFreeThreshold)} 元以下應納稅額是 0；扶養人數越多，基本生活費差額越可能用得到。`,
    toolHref: '/tools/income-tax-calculator',
    toolLabel: '去算今年要繳多少',
    sourceLabel: '財政部（115 年度每人基本生活所需費用與免稅額、扣除額公告）',
    sourceHref:
      'https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=eaa048b49f3e42b6a31f9851fc907866',
    copyLine: `綜合所得稅：2027/5/31 前申報 115 年度所得；基本生活費每人 ${fmt(BASIC_LIVING_EXPENSE_PER_PERSON)} 元、免稅額每人 ${fmt(EXEMPTION_PER_PERSON)} 元`,
    ics: incomeTaxDeadline
      ? {
          id: incomeTaxDeadline.id,
          title: incomeTaxDeadline.title,
          date: incomeTaxDeadline.date,
          kind: 'deadline',
          note: incomeTaxDeadline.note,
          href: incomeTaxDeadline.href,
        }
      : undefined,
  },
  {
    id: 'minimum-wage-2027',
    title: '最低工資',
    status: 'announced',
    whenLine: '2027 年 1 月 1 日起生效',
    changeLine: `月薪 ${fmt(MINIMUM_WAGE)} 元 → ${fmt(MINIMUM_WAGE_2027)} 元（多 ${fmt(MINIMUM_WAGE_2027 - MINIMUM_WAGE)} 元）、時薪 ${fmt(MINIMUM_HOURLY_WAGE)} 元 → ${fmt(MINIMUM_HOURLY_WAGE_2027)} 元。`,
    impactLine: `領最低工資、沒有勞退自提的人，每月實拿約 ${fmt(netAtMinimumWage2027)} 元（健保級距待公告，這個數字用草案暫估，正式公告後可能差幾元）。時薪制低於 ${fmt(MINIMUM_HOURLY_WAGE_2027)} 元的，1 月起都要調整。`,
    toolHref: '/tools/salary-calculator',
    toolLabel: '去算薪資實拿（有 2027 對照）',
    sourceLabel: '勞動部（116 年最低工資公告）',
    sourceHref: 'https://www.mol.gov.tw/1607/28162/28652/28922/28931/28937/28940/34586/post',
    copyLine: `最低工資：月薪 ${fmt(MINIMUM_WAGE_2027)} 元、時薪 ${fmt(MINIMUM_HOURLY_WAGE_2027)} 元（2027/1/1 起）`,
    ics: {
      id: 'minimum-wage-2027-effective',
      title: '最低工資新制上路',
      date: '2027-01-01',
      kind: 'effective',
      note: `最低工資月薪 ${fmt(MINIMUM_WAGE_2027)} 元、時薪 ${fmt(MINIMUM_HOURLY_WAGE_2027)} 元，2027 年 1 月 1 日起生效。`,
      href: '/annual-checklist',
    },
  },
  {
    id: 'labor-insurance-2027',
    title: '勞保費率與級距',
    status: 'announced',
    whenLine: '2027 年 1 月 1 日起生效',
    changeLine: `費率 ${pct(LABOR_INSURANCE_RATE)} → ${pct(LABOR_INSURANCE_RATE_2027)}（普通事故 ${pct(LABOR_ORDINARY_INSURANCE_RATE)} → ${pct(LABOR_ORDINARY_INSURANCE_RATE_2027)}，就業保險 ${pct(EMPLOYMENT_INSURANCE_RATE)} 不變）；投保薪資分級表 ${LABOR_INSURANCE_GRADES.length} 級 → ${LABOR_INSURANCE_GRADES_2027.length} 級（刪 30,300 元這一級，第 1 級 ${fmt(LABOR_INSURANCE_GRADES_2027[0])} 元），上限 ${fmt(LABOR_INSURANCE_MAX)} 元不變。`,
    impactLine: `沒加薪的人：月薪 40,000 元每月實拿少約 ${fmt(Math.abs(netDiffAt(40000)))} 元、月薪 50,000 元少約 ${fmt(Math.abs(netDiffAt(50000)))} 元（健保級距待公告，含草案暫估成分）。`,
    pendingNote:
      '就業保險投保上限將與勞保分流調高（草案方向上限 50,600 元），正式分級表待公告；公告前試算先以現行上限 45,800 元計，不寫死新值。',
    toolHref: '/tools/insurance-calculator',
    toolLabel: '去算勞健保自付額（有 2027 對照）',
    sourceLabel: '勞動部 115 年 11 月 17 日令、勞保局（116 年勞保投保薪資分級表）',
    sourceHref: 'https://www.bli.gov.tw/0108700.html',
    copyLine: `勞保：費率 ${pct(LABOR_INSURANCE_RATE)} → ${pct(LABOR_INSURANCE_RATE_2027)}、分級表剩 ${LABOR_INSURANCE_GRADES_2027.length} 級、上限 ${fmt(LABOR_INSURANCE_MAX)} 元不變（2027/1/1 起）；就保上限分級表待公告`,
    ics: {
      id: 'labor-insurance-2027-effective',
      title: '勞保費率新制上路',
      date: '2027-01-01',
      kind: 'effective',
      note: `勞保費率 ${pct(LABOR_INSURANCE_RATE_2027)}、投保薪資分級表 ${LABOR_INSURANCE_GRADES_2027.length} 級，2027 年 1 月 1 日起生效。`,
      href: '/annual-checklist',
    },
  },
  {
    id: 'health-insurance-grades-2027',
    title: '健保投保金額級距',
    status: 'pending',
    whenLine: '待公告（正式公告未發布）',
    changeLine: `57 級分級表目前只有衛福部 2026 年 12 月 1 日的預告草案，正式公告還沒發布。這一頁不列草案級距表、不給確定實拿數字；現行費率 ${pct(HEALTH_INSURANCE_RATE)}、投保金額上限 ${fmt(HEALTH_INSURANCE_MAX)} 元先照舊看。`,
    impactLine: '本站 2027 對照試算的健保金額用草案暫估，看到「暫估」兩個字就表示公告後可能再差幾元。公告後這一頁會更新。',
    toolHref: '/tools/insurance-calculator',
    toolLabel: '去看勞健保對照（健保暫估）',
    sourceLabel: '衛福部預告草案（衛部保字第 1151260596 號）、健保署（現行投保金額分級表）',
    sourceHref: 'https://www.nhi.gov.tw/ch/cp-19421-f9533-2569-1.html',
    copyLine: '健保投保金額級距：待公告（目前只有預告草案，公告後更新）',
  },
  {
    id: 'year-end-bonus-withholding',
    title: '年終獎金預扣',
    status: 'unchanged',
    whenLine: '年終發放時（各公司日期不同，沒有固定期限）',
    changeLine: `規則沒變：單次給付達 ${fmt(WITHHOLD_THRESHOLD)} 元（115 年度起扣點），按給付總額預扣 ${pct(WITHHOLD_RATE)}；補充保費按全年累計獎金超過投保金額 ${SUPP_MULTIPLE} 倍的部分，以 ${pct(SUPPLEMENTARY_HEALTH_RATE)} 計扣。今年沒變，但每年最容易被嚇到的一筆就是它。`,
    impactLine: `年終剛好 ${fmt(WITHHOLD_THRESHOLD)} 元的人，預扣後先少 ${fmt(Math.round(WITHHOLD_THRESHOLD * WITHHOLD_RATE))} 元；這是預扣、不是多繳，明年 5 月申報時會結算退補。`,
    pendingNote: '116 年度薪資所得扣繳稅額表（新起扣點）待財政部公告，年終入帳前以公司薪資單與公告為準。',
    toolHref: '/tools/year-end-bonus-calculator',
    toolLabel: '去算年終實拿',
    sourceLabel: '財政部（薪資所得扣繳稅額表）、健保署（補充保險費）',
    sourceHref: 'https://www.nhi.gov.tw/ch/cp-3277-6c895-2588-1.html',
    copyLine: `年終獎金預扣：規則未變，單次達 ${fmt(WITHHOLD_THRESHOLD)} 元起按總額預扣 ${pct(WITHHOLD_RATE)}（116 年度起扣點待公告）`,
  },
  {
    id: 'labor-pension-2027',
    title: '勞退自提與提繳級距',
    status: 'announced',
    whenLine: '2027 年 1 月 1 日起生效',
    changeLine: `自提上限 6% 不變；勞退月提繳工資分級表第 26 級調整為 ${fmt(MINIMUM_WAGE_2027)} 元，其餘級距不變。`,
    impactLine: `領最低工資又自提 6% 的人，每月自提 ${fmt(Math.round(MINIMUM_WAGE * 0.06))} 元 → ${fmt(Math.round(MINIMUM_WAGE_2027 * 0.06))} 元（多 ${fmt(Math.round(MINIMUM_WAGE_2027 * 0.06) - Math.round(MINIMUM_WAGE * 0.06))} 元），雇主提撥 6% 也多同樣金額。自提當年免稅，省多少看你的稅率。`,
    pendingNote: `國民年金 2027 年費率是否調整待公告；現行月投保金額 ${fmt(NATIONAL_PENSION_MONTHLY_INSURED_AMOUNT)} 元、費率 10.5%，公告前不寫死新值。`,
    toolHref: '/tools/labor-pension-calculator',
    toolLabel: '去算勞退自提',
    sourceLabel: '勞動部 115 年 11 月 20 日令、勞保局（勞退月提繳工資分級表）',
    sourceHref: 'https://www.bli.gov.tw/0102563.html',
    copyLine: `勞退：自提上限 6% 不變、提繳級距第 26 級 ${fmt(MINIMUM_WAGE_2027)} 元（2027/1/1 起）；國保費率待公告`,
    ics: {
      id: 'labor-pension-2027-effective',
      title: '勞退提繳級距新制上路',
      date: '2027-01-01',
      kind: 'effective',
      note: `勞退月提繳工資分級表第 26 級 ${fmt(MINIMUM_WAGE_2027)} 元，2027 年 1 月 1 日起生效；自提上限 6% 不變。`,
      href: '/annual-checklist',
    },
  },
];

/** 一鍵複製的純文字：待公告筆只寫待公告，不帶草案數字。 */
export const buildAnnualChecklistCopyText = (): string => {
  const lines = [
    `TaiCalc ${ANNUAL_CHECKLIST_YEAR} 年度必算清單（今年有變的 ${ANNUAL_CHECKLIST.length} 件事）`,
    ...ANNUAL_CHECKLIST.map(
      (item, i) => `${i + 1}. ${item.copyLine} → taicalc.com${item.toolHref}`,
    ),
    '待公告：健保級距、就保上限分級表、國保費率、116 年度扣繳起扣點（公告後更新）',
    '清單頁：taicalc.com/annual-checklist',
  ];
  return lines.join('\n');
};
