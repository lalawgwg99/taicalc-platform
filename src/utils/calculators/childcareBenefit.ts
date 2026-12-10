// 育兒補助總額試算：每月可領／可省＋出生領到 18 歲總額。
//
// 數字核實（2026-12-10 對官方原文逐筆核實，見檔尾法源註解）：
// - 成長津貼：行政院「臺灣人口對策新戰略—家庭支持篇」（115/5/28 通過），
//   0 到未滿 18 歲每人每月 5,000 元；0 到未滿 6 歲全額入帳戶，6 到未滿 18 歲
//   一半（2,500 元）自由運用、一半（2,500 元）存入「兒少成長津貼專戶」，
//   國家提撥預存、管理投資。從出生領滿 18 歲＝108 萬元（現金 72 萬＋專戶本金 36 萬）。
//   狀態：規劃中，目標 2027/1/1 上路，經費已編入 116 年度總預算、待立法院審議；
//   申請方式與首次撥款日尚未公告（TVBS 2026-12-08 更新；行政院長 12/8 立院答詢）。
//   專戶投資收益與保底細則未定：總額只算本金 108 萬，不加利息、不承諾成年後金額。
//   注意：立法院 2026/7/24 三讀的《臺灣兒少成長及未來帳戶條例》（114 萬版）
//   行政院不予副署、總統未公布，未生效，不可與本方案混用。
// - 可疊加：成長津貼與育兒津貼／托育補助可同時領（國發會人口對策新戰略說明；
//   行政院院會公布內容）。0–2 歲第 1 胎：在家帶 5,000＋5,000＝10,000／月；
//   送公托 7,000＋5,000＝12,000／月；送準公托 13,000＋5,000＝18,000／月。
// - 育兒津貼（現行，衛福部／行政院）：未滿 2 歲自己帶，第 1 名 5,000、第 2 名 6,000、
//   第 3 名以上 7,000 元／月；2 至未滿 6 歲自行照顧或就讀私幼同額；5 歲就學補助同額。
// - 托育補助（現行，國發會措施 5／衛福部，113/1/1 起）：未滿 2 歲送托，
//   一般戶公共化 7,000／8,000／9,000、準公共 13,000／14,000／15,000 元／月
//   （依第 1／2／3 名子女）；中低收入戶加 2,000、低收入戶加 4,000（本工具只算一般戶）。
//   與育兒津貼互斥：同一名幼兒只能擇一（申請資格明載「未領取育兒津貼」）。
//   滿 2 歲續留原托育可延到未滿 3 歲、補助總額不變；本工具 2 歲起改按幼兒園段估算。
// - 幼兒園月繳上限（現行，衛福部 113 年托育補助再調高／教育部）：第 1 胎公立 1,000、
//   非營利 2,000、準公共 3,000 元／月；第 2 胎公立免費、非營利 1,000、準公共 2,000；
//   第 3 胎以上公立／非營利免費、準公共 1,000。讀公立／非營利／準公共的月份
//   不能領育兒津貼（互斥）；就讀私幼或在家照顧才領育兒津貼。
// - 生育補助（現行，2026/1/1 起）：中央補足至每胎 10 萬元（原有保險給付＋政府差額；
//   未參加社會保險者直接領 10 萬元；雙胞胎 20 萬）。本工具一生總額只對 0 歲子女
//   計入 10 萬元（假設 2026/1/1 後出生；2025 年底出生的 0 歲寶寶請自行扣掉）。
//   地方生育津貼各縣市不同，另計，不含在本工具。
//
// 制度兩段標示：version='plan2027'（2027 規劃版，含成長津貼）／
// 'current2026'（現行制 2026，不含成長津貼）。預設 plan2027，頁面須明標狀態。
// 捨入規則：全部金額皆為整數元，無小數；月繳、月領皆按月計，不按日比例。

/** 0–2 歲照顧方式：自己帶（領育兒津貼）／送公托／送準公托（三者互斥） */
export type CareMode0to2 = 'self' | 'public' | 'quasi';
/** 2–6 歲幼兒園：公立／非營利／準公共／私幼或在家照顧（後者領育兒津貼） */
export type KindergartenType = 'public' | 'nonprofit' | 'quasi' | 'private';
/** 制度版本：2027 規劃版（含成長津貼）／現行制 2026（不含成長津貼） */
export type PlanVersion = 'plan2027' | 'current2026';

export interface ChildInput {
  /** 年齡（歲）：0–17，0＝未滿 1 歲 */
  ageYears: number;
  /** 胎次：第 1／2／3 名子女；第 3 名以上皆按第 3 名費率 */
  birthOrder: number;
  /** 0–2 歲照顧方式（年齡未滿 2 歲時才用） */
  care0to2: CareMode0to2;
  /** 2–6 歲幼兒園（年齡 2–5 歲時才用） */
  kindergarten: KindergartenType;
}

export interface ChildcareBenefitInput {
  children: ChildInput[];
  version: PlanVersion;
}

/** 成長津貼每月總額（元）：0–18 歲不分胎次皆 5,000 */
export const GROWTH_MONTHLY = 5000;
/** 成長津貼：未滿 6 歲每月直接領（現金） */
export const GROWTH_CASH_UNDER6 = 5000;
/** 成長津貼：6 歲起每月直接領（現金） */
export const GROWTH_CASH_6PLUS = 2500;
/** 成長津貼：6 歲起每月存專戶 */
export const GROWTH_ESCROW_6PLUS = 2500;
/** 育兒津貼月額（元）：第 1／2／3 名以上子女 */
export const CHILD_ALLOWANCE_MONTHLY = [5000, 6000, 7000];
/** 托育補助月額（元，一般戶）：公共化 第 1／2／3 名 */
export const PUBLIC_CARE_MONTHLY = [7000, 8000, 9000];
/** 托育補助月額（元，一般戶）：準公共 第 1／2／3 名 */
export const QUASI_CARE_MONTHLY = [13000, 14000, 15000];
/** 幼兒園月繳上限（元）：公立／非營利／準公共 × 第 1／2／3 名 */
export const KINDERGARTEN_FEE_MONTHLY: Record<
  Exclude<KindergartenType, 'private'>,
  [number, number, number]
> = {
  public: [1000, 0, 0],
  nonprofit: [2000, 1000, 0],
  quasi: [3000, 2000, 1000],
};
/** 生育補助：中央補足至每胎（元），2026/1/1 起 */
export const BIRTH_SUBSIDY_PER_CHILD = 100000;
/** 成長津貼：未滿 6 歲月數（出生到滿 6 歲） */
export const GROWTH_MONTHS_UNDER6 = 72;
/** 成長津貼：6 歲到未滿 18 歲月數 */
export const GROWTH_MONTHS_6PLUS = 144;
/** 0–2 歲段月數／2–6 歲段月數 */
export const MONTHS_0_TO_2 = 24;
export const MONTHS_2_TO_6 = 48;

const clampInt = (value: number, min: number, max: number, fallback: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback;

/** 胎次轉費率序號：第 1／2／3 名以上 → 0／1／2 */
export const birthOrderIndex = (birthOrder: number): number =>
  clampInt(birthOrder, 1, 3, 1) - 1;

const normalizeChild = (child: ChildInput, index: number): ChildInput => ({
  ageYears: clampInt(child.ageYears, 0, 17, 0),
  birthOrder: clampInt(child.birthOrder, 1, 3, index + 1),
  care0to2: child.care0to2 === 'public' || child.care0to2 === 'quasi' ? child.care0to2 : 'self',
  kindergarten:
    child.kindergarten === 'public' ||
    child.kindergarten === 'nonprofit' ||
    child.kindergarten === 'quasi'
      ? child.kindergarten
      : 'private',
});

export interface ChildMonthly {
  ageYears: number;
  birthOrder: number;
  /** 成長津貼每月現金（元）：2027 規劃版才有；現行制為 0 */
  growthCash: number;
  /** 成長津貼每月存專戶（元）：6 歲起 2,500；現行制為 0 */
  growthEscrow: number;
  /** 育兒津貼或托育補助每月（元）：0–2 歲按照顧方式擇一；2–6 歲私幼／在家才有 */
  allowance: number;
  /** 0–2 歲照顧方式或 2–6 歲幼兒園的說明（人話） */
  allowanceLabel: string;
  /** 幼兒園月繳（元）：2–6 歲讀公立／非營利／準公共才有 */
  kindergartenFee: number;
  /** 每月淨領（元）＝成長津貼現金＋津貼／補助－幼兒園月繳 */
  netMonthly: number;
}

export interface ChildLifetime {
  ageYears: number;
  birthOrder: number;
  /** 成長津貼一生總額本金（元）：出生領到 18 歲；現行制為 0 */
  growthTotal: number;
  /** 其中直接領到的現金（元） */
  growthCashTotal: number;
  /** 其中存入專戶的本金（元），滿 18 歲領出；不含投資收益 */
  growthEscrowTotal: number;
  /** 育兒津貼／托育補助 0–6 歲累計（元） */
  allowanceTotal: number;
  /** 生育補助（元）：只計 0 歲子女，假設 2026/1/1 後出生 */
  birthSubsidy: number;
  /** 幼兒園月繳 2–6 歲累計（元） */
  kindergartenFeeTotal: number;
  /** 一生全部領到（元）＝成長津貼＋津貼／補助＋生育補助 */
  totalReceived: number;
  /** 一生扣繳後淨領（元）＝全部領到－幼兒園月繳 */
  netLifetime: number;
}

export interface ChildcareBenefitSummary {
  version: PlanVersion;
  childrenCount: number;
  monthly: {
    growthCash: number;
    growthEscrow: number;
    allowance: number;
    kindergartenFee: number;
    /** 每月淨領＝成長津貼現金＋津貼／補助－幼兒園月繳 */
    netMonthly: number;
    perChild: ChildMonthly[];
  };
  lifetime: {
    growthTotal: number;
    growthCashTotal: number;
    growthEscrowTotal: number;
    allowanceTotal: number;
    birthSubsidy: number;
    kindergartenFeeTotal: number;
    totalReceived: number;
    netLifetime: number;
    perChild: ChildLifetime[];
  };
}

/** 單名子女本月：成長津貼現金／專戶＋津貼或補助擇一－幼兒園月繳 */
export const calcChildMonthly = (child: ChildInput, version: PlanVersion): ChildMonthly => {
  const c = normalizeChild(child, 0);
  const order = birthOrderIndex(c.birthOrder);
  const isPlan2027 = version === 'plan2027';

  const growthCash = isPlan2027 ? (c.ageYears < 6 ? GROWTH_CASH_UNDER6 : GROWTH_CASH_6PLUS) : 0;
  const growthEscrow = isPlan2027 && c.ageYears >= 6 ? GROWTH_ESCROW_6PLUS : 0;

  let allowance = 0;
  let allowanceLabel = '';
  let kindergartenFee = 0;
  if (c.ageYears < 2) {
    // 0–2 歲：育兒津貼與托育補助互斥，只能擇一
    if (c.care0to2 === 'self') {
      allowance = CHILD_ALLOWANCE_MONTHLY[order];
      allowanceLabel = '育兒津貼（自己帶）';
    } else if (c.care0to2 === 'public') {
      allowance = PUBLIC_CARE_MONTHLY[order];
      allowanceLabel = '托育補助（公共化）';
    } else {
      allowance = QUASI_CARE_MONTHLY[order];
      allowanceLabel = '托育補助（準公共）';
    }
  } else if (c.ageYears < 6) {
    // 2–6 歲：讀公立／非營利／準公共繳月費、不能領育兒津貼；私幼或在家才領津貼
    if (c.kindergarten === 'private') {
      allowance = CHILD_ALLOWANCE_MONTHLY[order];
      allowanceLabel = '育兒津貼（私幼／在家）';
    } else {
      kindergartenFee = KINDERGARTEN_FEE_MONTHLY[c.kindergarten][order];
      allowanceLabel =
        c.kindergarten === 'public'
          ? '公立幼兒園（月繳，不領津貼）'
          : c.kindergarten === 'nonprofit'
            ? '非營利幼兒園（月繳，不領津貼）'
            : '準公共幼兒園（月繳，不領津貼）';
    }
  } else {
    allowanceLabel = '6 歲以上，只領成長津貼';
  }

  return {
    ageYears: c.ageYears,
    birthOrder: c.birthOrder,
    growthCash,
    growthEscrow,
    allowance,
    allowanceLabel,
    kindergartenFee,
    netMonthly: growthCash + allowance - kindergartenFee,
  };
};

/** 單名子女一生（出生→18 歲，假設按所選照顧方式一路走到底）：成長津貼 108 萬本金＋津貼／補助＋生育補助－幼兒園月繳 */
export const calcChildLifetime = (child: ChildInput, version: PlanVersion): ChildLifetime => {
  const c = normalizeChild(child, 0);
  const order = birthOrderIndex(c.birthOrder);
  const isPlan2027 = version === 'plan2027';

  // 成長津貼：0–6 歲 5,000×72 月＝36 萬全現金；6–18 歲（2,500 現金＋2,500 專戶）×144 月＝36 萬＋36 萬
  const growthCashTotal = isPlan2027
    ? GROWTH_CASH_UNDER6 * GROWTH_MONTHS_UNDER6 + GROWTH_CASH_6PLUS * GROWTH_MONTHS_6PLUS
    : 0;
  const growthEscrowTotal = isPlan2027 ? GROWTH_ESCROW_6PLUS * GROWTH_MONTHS_6PLUS : 0;
  const growthTotal = growthCashTotal + growthEscrowTotal;

  // 0–2 歲津貼／補助 ×24 月（擇一）
  const monthly0to2 =
    c.care0to2 === 'self'
      ? CHILD_ALLOWANCE_MONTHLY[order]
      : c.care0to2 === 'public'
        ? PUBLIC_CARE_MONTHLY[order]
        : QUASI_CARE_MONTHLY[order];
  // 2–6 歲：私幼／在家領津貼 ×48 月；讀公立／非營利／準公共繳月費 ×48 月、不領津貼
  const monthly2to6Allowance = c.kindergarten === 'private' ? CHILD_ALLOWANCE_MONTHLY[order] : 0;
  const monthly2to6Fee =
    c.kindergarten === 'private' ? 0 : KINDERGARTEN_FEE_MONTHLY[c.kindergarten][order];
  const allowanceTotal = monthly0to2 * MONTHS_0_TO_2 + monthly2to6Allowance * MONTHS_2_TO_6;
  const kindergartenFeeTotal = monthly2to6Fee * MONTHS_2_TO_6;

  // 生育補助只計 0 歲子女（假設 2026/1/1 後出生；2025 年底出生請扣掉這 10 萬）
  const birthSubsidy = c.ageYears === 0 ? BIRTH_SUBSIDY_PER_CHILD : 0;

  const totalReceived = growthTotal + allowanceTotal + birthSubsidy;
  return {
    ageYears: c.ageYears,
    birthOrder: c.birthOrder,
    growthTotal,
    growthCashTotal,
    growthEscrowTotal,
    allowanceTotal,
    birthSubsidy,
    kindergartenFeeTotal,
    totalReceived,
    netLifetime: totalReceived - kindergartenFeeTotal,
  };
};

export const calcChildcareBenefit = (input: ChildcareBenefitInput): ChildcareBenefitSummary => {
  const version: PlanVersion = input.version === 'current2026' ? 'current2026' : 'plan2027';
  const raw = Array.isArray(input.children) ? input.children.slice(0, 4) : [];
  const children = raw.length
    ? raw.map((child, index) => normalizeChild(child, index))
    : [normalizeChild({ ageYears: 0, birthOrder: 1, care0to2: 'self', kindergarten: 'public' }, 0)];

  const perChildMonthly = children.map((child) => calcChildMonthly(child, version));
  const perChildLifetime = children.map((child) => calcChildLifetime(child, version));
  const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

  const monthlyGrowthCash = sum(perChildMonthly.map((c) => c.growthCash));
  const monthlyGrowthEscrow = sum(perChildMonthly.map((c) => c.growthEscrow));
  const monthlyAllowance = sum(perChildMonthly.map((c) => c.allowance));
  const monthlyFee = sum(perChildMonthly.map((c) => c.kindergartenFee));

  const lifetimeGrowthTotal = sum(perChildLifetime.map((c) => c.growthTotal));
  const lifetimeGrowthCash = sum(perChildLifetime.map((c) => c.growthCashTotal));
  const lifetimeGrowthEscrow = sum(perChildLifetime.map((c) => c.growthEscrowTotal));
  const lifetimeAllowance = sum(perChildLifetime.map((c) => c.allowanceTotal));
  const lifetimeBirth = sum(perChildLifetime.map((c) => c.birthSubsidy));
  const lifetimeFee = sum(perChildLifetime.map((c) => c.kindergartenFeeTotal));
  const lifetimeReceived = lifetimeGrowthTotal + lifetimeAllowance + lifetimeBirth;

  return {
    version,
    childrenCount: children.length,
    monthly: {
      growthCash: monthlyGrowthCash,
      growthEscrow: monthlyGrowthEscrow,
      allowance: monthlyAllowance,
      kindergartenFee: monthlyFee,
      netMonthly: monthlyGrowthCash + monthlyAllowance - monthlyFee,
      perChild: perChildMonthly,
    },
    lifetime: {
      growthTotal: lifetimeGrowthTotal,
      growthCashTotal: lifetimeGrowthCash,
      growthEscrowTotal: lifetimeGrowthEscrow,
      allowanceTotal: lifetimeAllowance,
      birthSubsidy: lifetimeBirth,
      kindergartenFeeTotal: lifetimeFee,
      totalReceived: lifetimeReceived,
      netLifetime: lifetimeReceived - lifetimeFee,
      perChild: perChildLifetime,
    },
  };
};
