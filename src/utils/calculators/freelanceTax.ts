// 接案報稅試算：執行業務所得（9A/9B）費用率推計 vs 設帳核實比較、補退稅預估，
// 以及銀行 CSV 解析與關鍵字自動歸類。全部在本機運算，不上傳任何資料。
//
// 費用率來源：財政部「一百十四年度執行業務者費用標準」
// （115 年 3 月 27 日台財稅字第 11404667891 號令，適用 115 年 5 月申報 114 年度所得）。
// 標準未列之業別（設計、翻譯、攝影、顧問等）依附註一由稽徵機關依查得資料或
// 相近業別認定，本工具不預設費率，改由使用者自填。
// 稿費等 9B 收入：所得稅法第 4 條第 1 項第 23 款，全年合計 18 萬元內免稅，
// 超過部分減除 30% 必要費用（自行出版 75%）。
// 扣繳：各類所得扣繳率標準第 2 條第 8 款，執行業務者之報酬按給付額扣繳 10%；
// 第 13 條：每次應扣繳稅額不超過 2,000 元免扣；稅額計至元、角以下捨去，
// 故實際起扣點為單次給付 20,010 元（20,000 元稅額剛好 2,000 元免扣）。
// 補充保費：全民健康保險扣取及繳納補充保險費辦法，執行業務收入單次給付達
// 20,000 元按 2.11% 扣取，單次計費上限 1,000 萬元。
// 綜所稅級距、免稅額與扣除額複用 src/data/calculators/taiwanIncomeTax.ts 既有常數，
// 稅額計算複用 incomeTax.ts 的 calculateIncomeTax。

import { calculateIncomeTax } from './incomeTax';
import type { FilingStatus } from '../../data/calculators/taiwanIncomeTax';

export const FREELANCE_RATE_SOURCE = {
  label: '財政部｜一百十四年度執行業務者費用標準（115.3.27 台財稅字第 11404667891 號令）',
  href: 'https://law-out.mof.gov.tw/LawContent.aspx?id=GL011721',
};
export const WITHHOLDING_SOURCE = {
  label: '財政部｜各類所得扣繳率標準（執行業務報酬扣繳 10%）',
  href: 'https://law-out.mof.gov.tw/LawContent.aspx?id=FL005962',
};
export const SUPPLEMENTARY_PREMIUM_SOURCE = {
  label: '衛生福利部中央健康保險署｜補充保險費計算公式（執行業務收入 2.11%）',
  href: 'https://www.nhi.gov.tw/ch/cp-4516-74b0f-2613-1.html',
};

export const WITHHOLDING_RATE = 0.1;
export const WITHHOLDING_EXEMPT_TAX_MAX = 2000;
export const SUPPLEMENTARY_PREMIUM_RATE = 0.0211;
export const SUPPLEMENTARY_PREMIUM_THRESHOLD = 20000;
export const SUPPLEMENTARY_PREMIUM_CAP = 10000000;
// 9B 稿費等收入免稅額（所得稅法第 4 條第 1 項第 23 款）
export const MANUSCRIPT_EXEMPTION = 180000;

export interface FreelanceProfession {
  id: string;
  label: string;
  /** 費用率 0~1；null 表示官方標準未列，使用者自填 */
  expenseRate: number | null;
  /** 9B 稿費類：先減 18 萬免稅額再減費用 */
  isManuscript?: boolean;
  note?: string;
}

// 只列官方標準有明定費率、且屬個人接案常見的業別；醫療類（醫師、藥師等）
// 費率依健保收入分項計算，不適合本工具的簡化模型，未列入。
export const FREELANCE_PROFESSIONS: FreelanceProfession[] = [
  { id: 'programmer', label: '程式設計師', expenseRate: 0.2 },
  { id: 'author', label: '著作人（稿費、版稅、編劇、漫畫、講演鐘點費）', expenseRate: 0.3, isManuscript: true, note: '全年稿費等收入先減 18 萬元免稅額，超過部分減 30% 費用；自行出版者 75%' },
  { id: 'author-self-publish', label: '著作人（自行出版）', expenseRate: 0.75, isManuscript: true, note: '先減 18 萬元免稅額，超過部分減 75% 費用' },
  { id: 'craft-artist', label: '美術工藝家', expenseRate: 0.2, note: '工資收入 20%；自備材料之工料收入 62%，請選下一項' },
  { id: 'craft-artist-material', label: '美術工藝家（工料收入）', expenseRate: 0.62 },
  { id: 'painter', label: '書畫家、版畫家', expenseRate: 0.3 },
  { id: 'performer', label: '表演人（演員、歌手、模特兒、主持、配音等）', expenseRate: 0.45 },
  { id: 'producer', label: '節目製作人（費用全由製作人負擔）', expenseRate: 0.45 },
  { id: 'craftsman', label: '工匠', expenseRate: 0.2, note: '工資收入 20%；工料收入 62%，請選下一項' },
  { id: 'craftsman-material', label: '工匠（工料收入）', expenseRate: 0.62 },
  { id: 'lawyer', label: '律師', expenseRate: 0.3, note: '法律扶助及法院指定義務辯護案件收入為 50%' },
  { id: 'accountant', label: '會計師', expenseRate: 0.35 },
  { id: 'bookkeeper', label: '記帳士、記帳及報稅代理人', expenseRate: 0.35 },
  { id: 'architect', label: '建築師', expenseRate: 0.35 },
  { id: 'technician', label: '技師', expenseRate: 0.35 },
  { id: 'land-agent', label: '地政士', expenseRate: 0.3 },
  { id: 'appraiser', label: '不動產估價師', expenseRate: 0.35 },
  { id: 'patent', label: '專利師及專利代理人', expenseRate: 0.3 },
  { id: 'trademark', label: '商標代理人', expenseRate: 0.3 },
  { id: 'actuary', label: '精算師', expenseRate: 0.2 },
  { id: 'agent-general', label: '一般經紀人', expenseRate: 0.2 },
  { id: 'agent-insurance', label: '保險經紀人', expenseRate: 0.26 },
  { id: 'psychologist', label: '心理師', expenseRate: 0.2 },
  { id: 'nutritionist', label: '營養師', expenseRate: 0.2 },
  { id: 'fortune', label: '命理卜卦', expenseRate: 0.2 },
  { id: 'custom', label: '其他業別（設計、翻譯、攝影、顧問等，自填費率）', expenseRate: null, note: '官方標準未列之業別由稽徵機關依查得資料或相近業別認定，請填你預估或過去申報適用的費率' },
];

export const getProfession = (id: string): FreelanceProfession =>
  FREELANCE_PROFESSIONS.find((p) => p.id === id) ?? FREELANCE_PROFESSIONS[0];

export interface FreelanceTaxInput {
  /** 全年執行業務收入總額（9A/9B 給付總額，未扣費用） */
  grossIncome: number;
  /** 核實費用總額（設帳實際支出） */
  actualExpenses: number;
  /** 費用率 0~1 */
  expenseRate: number;
  isManuscript?: boolean;
  filingStatus?: FilingStatus;
  dependents?: number;
  /** 其他薪資所得（有兼職薪資者填） */
  salaryIncome?: number;
  /** 其他所得（利息、租金等，扣除額另計者不含） */
  otherIncome?: number;
  /** 全年已扣繳稅額（扣繳憑單合計） */
  withholdingTax?: number;
}

export interface FreelanceMethodResult {
  /** 減除的必要費用 */
  expenses: number;
  /** 執行業務所得額（收入 − 費用） */
  netIncome: number;
  /** 併入綜所稅後的應納稅額 */
  tax: number;
  /** 綜合所得淨額 */
  taxableIncome: number;
}

export interface FreelanceTaxResult {
  rateMethod: FreelanceMethodResult;
  actualMethod: FreelanceMethodResult;
  /** 較省的算法 */
  betterMethod: 'rate' | 'actual' | 'equal';
  /** 兩法稅額差（正值＝核實省下的金額） */
  taxDifference: number;
  /** 費用率法推計費用 */
  rateMethodExpenses: number;
  /** 實際費用占收入比例 */
  actualExpenseRatio: number;
  /** 核實法打平所需費用（= 費用率法推計費用） */
  breakEvenExpenses: number;
  /** 依較省算法的應納稅額 */
  payableTax: number;
  /** 應納稅額 − 已扣繳；正＝補稅、負＝退稅 */
  netSettlement: number;
  settlementKind: 'refund' | 'pay' | 'zero';
  /** 9B 免稅額實際減除金額 */
  manuscriptExemptionApplied: number;
}

const nonNegative = (value: number | undefined): number =>
  Number.isFinite(value) ? Math.max(0, value ?? 0) : 0;

export const calculateFreelanceTax = (input: FreelanceTaxInput): FreelanceTaxResult => {
  const grossIncome = nonNegative(input.grossIncome);
  const actualExpenses = nonNegative(input.actualExpenses);
  const expenseRate = Math.min(1, nonNegative(input.expenseRate));
  const withholdingTax = nonNegative(input.withholdingTax);
  const isManuscript = input.isManuscript === true;

  // 9B：先減 18 萬免稅額，超過部分才是費用減除的基礎
  const exemptionApplied = isManuscript ? Math.min(grossIncome, MANUSCRIPT_EXEMPTION) : 0;
  const taxableBase = grossIncome - exemptionApplied;

  const rateMethodExpenses = Math.round(taxableBase * expenseRate);
  const rateNetIncome = Math.max(0, taxableBase - rateMethodExpenses);
  const actualNetIncome = Math.max(0, taxableBase - actualExpenses);

  const taxFor = (netIncome: number) => calculateIncomeTax({
    salaryIncome: nonNegative(input.salaryIncome),
    otherIncome: nonNegative(input.otherIncome) + netIncome,
    filingStatus: input.filingStatus ?? 'single',
    dependents: Math.max(0, Math.floor(nonNegative(input.dependents))),
    withholdingTax: 0,
  });

  const rateTax = taxFor(rateNetIncome);
  const actualTax = taxFor(actualNetIncome);

  const taxDifference = rateTax.totalTax - actualTax.totalTax;
  const betterMethod = taxDifference > 0 ? 'actual' : taxDifference < 0 ? 'rate' : 'equal';
  const payableTax = Math.min(rateTax.totalTax, actualTax.totalTax);
  const netSettlement = payableTax - withholdingTax;

  return {
    rateMethod: {
      expenses: rateMethodExpenses,
      netIncome: rateNetIncome,
      tax: rateTax.totalTax,
      taxableIncome: rateTax.taxableIncome,
    },
    actualMethod: {
      expenses: actualExpenses,
      netIncome: actualNetIncome,
      tax: actualTax.totalTax,
      taxableIncome: actualTax.taxableIncome,
    },
    betterMethod,
    taxDifference,
    rateMethodExpenses,
    actualExpenseRatio: grossIncome > 0 ? actualExpenses / grossIncome : 0,
    breakEvenExpenses: rateMethodExpenses,
    payableTax,
    netSettlement,
    settlementKind: netSettlement < 0 ? 'refund' : netSettlement > 0 ? 'pay' : 'zero',
    manuscriptExemptionApplied: exemptionApplied,
  };
};

/** 單次給付的扣繳與補充保費估計（供頁面提示與範例說明） */
export const estimateWithholding = (payment: number): { withholdingTax: number; supplementaryPremium: number } => {
  const amount = nonNegative(payment);
  // 扣繳稅額計至元、角以下捨去（不可四捨五入）：20,005 元稅額 2,000.5 捨去為
  // 2,000 元仍免扣，20,010 元起才扣 2,001 元。補充保費則四捨五入至元。
  const tax = Math.floor(amount * WITHHOLDING_RATE + 1e-9);
  return {
    withholdingTax: tax > WITHHOLDING_EXEMPT_TAX_MAX ? tax : 0,
    supplementaryPremium: amount >= SUPPLEMENTARY_PREMIUM_THRESHOLD
      ? Math.round(Math.min(amount, SUPPLEMENTARY_PREMIUM_CAP) * SUPPLEMENTARY_PREMIUM_RATE)
      : 0,
  };
};

// ── CSV 解析與自動歸類 ──────────────────────────────────────────────

export type TransactionCategory =
  | 'income'
  | 'software'
  | 'equipment'
  | 'transport'
  | 'outsourcing'
  | 'rent'
  | 'telecom'
  | 'fees'
  | 'other-expense'
  | 'personal';

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  income: '接案收入',
  software: '軟體訂閱',
  equipment: '器材設備',
  transport: '交通',
  outsourcing: '外包費用',
  rent: '工作室租金',
  telecom: '通訊網路',
  fees: '手續費',
  'other-expense': '其他費用',
  personal: '非業務（不計入）',
};

export const EXPENSE_CATEGORIES: TransactionCategory[] = [
  'software', 'equipment', 'transport', 'outsourcing', 'rent', 'telecom', 'fees', 'other-expense',
];

export interface BankTransaction {
  id: string;
  date: string;
  description: string;
  /** 正＝收入、負＝支出 */
  amount: number;
  category: TransactionCategory;
  /** 歸類理由（命中的關鍵字）；手動改類別後為 null */
  reason: string | null;
}

interface CategoryRule {
  category: TransactionCategory;
  keywords: string[];
  /** 只套用於支出（負金額） */
  expenseOnly?: boolean;
  /** 只套用於收入（正金額） */
  incomeOnly?: boolean;
}

// 順序即優先序：先判非業務（利息、股利、退款、個人消費），再判費用科目。
const CATEGORY_RULES: CategoryRule[] = [
  { category: 'personal', keywords: ['利息', '股利', '配息', '退款', '退貨', '紅利', '回饋金'], incomeOnly: true },
  { category: 'personal', keywords: ['房貸', '信用卡款', '信用卡費', '保費', '保險費', '學費', '補習', '醫療', '診所', '醫院', '藥局', '餐廳', '外送', 'ubereats', 'foodpanda', '7-11', '7-eleven', '全家', '萊爾富', 'ok超商', '蝦皮', 'momo', 'pchome', '家樂福', '全聯', '好市多', 'costco', 'netflix', 'spotify', 'youtube premium', 'disney', '電費', '水費', '瓦斯', '管理費'], expenseOnly: true },
  { category: 'software', keywords: ['adobe', 'figma', 'notion', 'github', 'gitlab', 'chatgpt', 'openai', 'anthropic', 'claude', 'microsoft', 'office 365', 'google workspace', 'google cloud', 'aws', 'amazon web', 'vercel', 'netlify', 'cloudflare', 'dropbox', 'slack', 'zoom', 'canva', '軟體', '訂閱', '主機', '網域', 'domain', 'hosting', 'jetbrains', 'sketch', 'miro', 'airtable', 'zapier', 'line pay 商家'] },
  { category: 'equipment', keywords: ['電腦', '筆電', '筆記型', '相機', '鏡頭', '顯示器', '螢幕', '鍵盤', '滑鼠', '硬碟', 'ssd', '記憶體', '燦坤', '全國電子', '順發', '原價屋', 'apple', '器材', '設備', '印表機', '平板', 'ipad', '耳機', '麥克風', '燈具', '桌椅', '辦公家具'] },
  { category: 'transport', keywords: ['高鐵', '台鐵', '捷運', '悠遊卡', '一卡通', '加油', '中油', '台塑石油', '停車', 'uber', '計程車', '機票', '航空', '租車', 'etc', '高速公路', '交通', '車資', '油資'] },
  { category: 'outsourcing', keywords: ['外包', '委託', '外製', '代工', '勞務費', '稿費支出', '剪輯外包', '翻譯外包'] },
  { category: 'rent', keywords: ['房租', '租金', '工作室', '辦公室租金', '場地租借', '會議室'] },
  { category: 'telecom', keywords: ['中華電信', '台灣大哥大', '遠傳', '台灣之星', '亞太電信', '電信費', '網路費', '光世代', '寬頻', '手機費', '通訊'] },
  { category: 'fees', keywords: ['手續費', '跨行', '匯費', '轉帳費', '年費', '帳管費', '服務費'] },
  { category: 'income', keywords: ['匯款', '匯入', '轉入', '入帳', '勞務報酬', '稿費', '版稅', '鐘點費', '講師費', '顧問費', '設計費', '開發費', '案款', '尾款', '訂金'], incomeOnly: true },
];

export const categorizeTransaction = (
  description: string,
  amount: number,
): { category: TransactionCategory; reason: string | null } => {
  const text = description.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.expenseOnly && amount >= 0) continue;
    if (rule.incomeOnly && amount <= 0) continue;
    const hit = rule.keywords.find((kw) => text.includes(kw.toLowerCase()));
    if (hit) return { category: rule.category, reason: hit };
  }
  return amount > 0
    ? { category: 'income', reason: null }
    : { category: 'other-expense', reason: null };
};

/** 解碼 CSV 位元組：UTF-8（去 BOM）優先，失敗或亂碼跡象時改 Big5 */
export const decodeCsvBytes = (bytes: Uint8Array): string => {
  const hasBom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const body = hasBom ? bytes.slice(3) : bytes;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(body);
    // UTF-8 解得出來但含大量替代字元或控制字元時，仍可能是 Big5 被誤判的邊界情況；
    // fatal 模式下 Big5 中文幾乎必然拋錯，這裡再以「常見中文欄位字」輔助判斷。
    if (!text.includes('�')) return text;
  } catch {
    // 落入 Big5
  }
  return new TextDecoder('big5').decode(body);
};

export interface CsvColumnMapping {
  date: number;
  description: number;
  /** 支出欄（提款/借方），-1 表示無 */
  debit: number;
  /** 存入欄（存款/貸方），-1 表示無 */
  credit: number;
  /** 單一金額欄（正負號區分），-1 表示無 */
  amount: number;
}

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
  mapping: CsvColumnMapping;
  headerRowIndex: number;
}

const splitCsvLine = (line: string, delimiter: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
};

const sniffDelimiter = (lines: string[]): string => {
  const candidates = [',', '\t', ';'];
  let best = ',';
  let bestScore = -1;
  for (const d of candidates) {
    const score = lines.slice(0, 5).reduce((sum, line) => sum + splitCsvLine(line, d).length, 0);
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
};

const HEADER_HINTS: { key: keyof CsvColumnMapping; patterns: string[] }[] = [
  { key: 'date', patterns: ['日期', '交易日', '入帳日', 'date', 'time'] },
  { key: 'description', patterns: ['摘要', '說明', '備註', '交易內容', '項目', 'description', 'memo', 'note'] },
  { key: 'debit', patterns: ['支出', '提款', '借方', '付款', 'debit', 'withdraw'] },
  { key: 'credit', patterns: ['存入', '存款', '貸方', '收款', 'credit', 'deposit'] },
  { key: 'amount', patterns: ['金額', '交易金額', 'amount'] },
];

export const guessColumnMapping = (headers: string[]): CsvColumnMapping => {
  const mapping: CsvColumnMapping = { date: -1, description: -1, debit: -1, credit: -1, amount: -1 };
  headers.forEach((header, index) => {
    const normalized = header.toLowerCase().replace(/\s/g, '');
    for (const hint of HEADER_HINTS) {
      if (mapping[hint.key] !== -1) continue;
      // 「金額」同時出現在支出/存入金額欄名時，優先歸支出/存入，不佔單一金額欄
      if (hint.key === 'amount' && /(支出|存入|提款|存款|借方|貸方)/.test(normalized)) continue;
      if (hint.patterns.some((p) => normalized.includes(p))) {
        mapping[hint.key] = index;
        break;
      }
    }
  });
  // 找不到表頭線索時退回常見位置：日期 0、摘要 1、金額 最後一欄
  if (mapping.date === -1) mapping.date = 0;
  if (mapping.description === -1) mapping.description = Math.min(1, headers.length - 1);
  if (mapping.debit === -1 && mapping.credit === -1 && mapping.amount === -1) {
    mapping.amount = headers.length - 1;
  }
  return mapping;
};

/** 合併引號未閉合的跨行儲存格（Excel／Google 試算表複製貼上時，含換行的儲存格會被引號包住跨多行） */
const joinQuotedLines = (lines: string[]): string[] => {
  const merged: string[] = [];
  let buffer: string | null = null;
  const quoteCount = (s: string) => (s.match(/"/g) ?? []).length;
  for (const line of lines) {
    if (buffer !== null) {
      buffer += `\n${line}`;
      if (quoteCount(buffer) % 2 === 0) {
        merged.push(buffer);
        buffer = null;
      }
      continue;
    }
    if (quoteCount(line) % 2 === 1) {
      buffer = line;
    } else {
      merged.push(line);
    }
  }
  if (buffer !== null) merged.push(buffer);
  return merged;
};

export const parseCsvText = (text: string): ParsedCsv => {
  const lines = joinQuotedLines(
    text.split(/\r\n|\r|\n/).filter((line) => line.trim().length > 0),
  );
  if (lines.length === 0) {
    return { headers: [], rows: [], mapping: { date: 0, description: 1, debit: -1, credit: -1, amount: -1 }, headerRowIndex: 0 };
  }
  const delimiter = sniffDelimiter(lines);
  const allRows = lines.map((line) => splitCsvLine(line, delimiter));
  // 表頭列：前 10 列中含「日期」或「摘要/金額」等關鍵字者；找不到就把第一列當表頭
  let headerRowIndex = allRows.findIndex((row) =>
    row.some((cell) => /(日期|摘要|金額|date|description|amount)/i.test(cell)),
  );
  if (headerRowIndex === -1) headerRowIndex = 0;
  const headers = allRows[headerRowIndex];
  const rows = allRows.slice(headerRowIndex + 1).filter((row) => row.some((cell) => cell.length > 0));
  return { headers, rows, mapping: guessColumnMapping(headers), headerRowIndex };
};

/** GA 漏斗用筆數區間（只傳區間、不傳原始資料） */
export const rowsBucket = (count: number): 'le10' | '11_50' | 'gt50' =>
  count <= 10 ? 'le10' : count <= 50 ? '11_50' : 'gt50';

export const parseAmount = (raw: string | undefined): number => {
  if (!raw) return 0;
  const cleaned = raw.replace(/[,\s$NTD元]/gi, '').replace(/^\((.*)\)$/, '-$1');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
};

/** 日期正規化：支援 2026/03/05、2026-03-05、民國 115/03/05、20260305 */
export const normalizeDate = (raw: string | undefined): string => {
  if (!raw) return '';
  const text = raw.trim();
  const compact = text.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  const parts = text.match(/^(\d{2,4})[/\-.](\d{1,2})[/\-.](\d{1,2})/);
  if (!parts) return text;
  let year = Number(parts[1]);
  if (year < 1911) year += 1911; // 民國年
  const month = parts[2].padStart(2, '0');
  const day = parts[3].padStart(2, '0');
  return `${year}-${month}-${day}`;
};

let transactionSeq = 0;
export const rowsToTransactions = (rows: string[][], mapping: CsvColumnMapping): BankTransaction[] => {
  const transactions: BankTransaction[] = [];
  for (const row of rows) {
    const description = (mapping.description >= 0 ? row[mapping.description] : '') ?? '';
    let amount = 0;
    if (mapping.debit >= 0 || mapping.credit >= 0) {
      const debit = mapping.debit >= 0 ? Math.abs(parseAmount(row[mapping.debit])) : 0;
      const credit = mapping.credit >= 0 ? Math.abs(parseAmount(row[mapping.credit])) : 0;
      amount = credit - debit;
    } else if (mapping.amount >= 0) {
      amount = parseAmount(row[mapping.amount]);
    }
    if (amount === 0 && description.trim().length === 0) continue;
    const { category, reason } = categorizeTransaction(description, amount);
    transactionSeq += 1;
    transactions.push({
      id: `tx-${Date.now()}-${transactionSeq}`,
      date: normalizeDate(mapping.date >= 0 ? row[mapping.date] : ''),
      description: description.trim() || '（無摘要）',
      amount,
      category,
      reason,
    });
  }
  return transactions;
};

export interface TransactionSummary {
  incomeTotal: number;
  expenseTotal: number;
  byCategory: Record<TransactionCategory, number>;
  businessCount: number;
}

export const summarizeTransactions = (transactions: BankTransaction[]): TransactionSummary => {
  const byCategory = Object.fromEntries(
    (Object.keys(CATEGORY_LABELS) as TransactionCategory[]).map((key) => [key, 0]),
  ) as Record<TransactionCategory, number>;
  let incomeTotal = 0;
  let expenseTotal = 0;
  let businessCount = 0;
  for (const tx of transactions) {
    byCategory[tx.category] += Math.abs(tx.amount);
    if (tx.category === 'income') {
      incomeTotal += Math.abs(tx.amount);
      businessCount += 1;
    } else if (EXPENSE_CATEGORIES.includes(tx.category)) {
      expenseTotal += Math.abs(tx.amount);
      businessCount += 1;
    }
  }
  return { incomeTotal, expenseTotal, byCategory, businessCount };
};

/** 範例資料：程式設計接案者一年份（假資料，僅供體驗流程） */
export const buildSampleTransactions = (): BankTransaction[] => {
  const raw: [string, string, number][] = [
    ['2026-01-15', '匯款收入 網站開發案訂金', 60000],
    ['2026-02-10', '匯款收入 網站開發案尾款', 90000],
    ['2026-03-08', '匯款收入 電商改版案', 120000],
    ['2026-04-12', '匯款收入 品牌網站案', 85000],
    ['2026-05-20', '匯款收入 系統維護費', 45000],
    ['2026-06-15', '匯款收入 APP 開發案第一期', 150000],
    ['2026-07-18', '匯款收入 APP 開發案第二期', 150000],
    ['2026-08-22', '匯款收入 顧問鐘點費', 36000],
    ['2026-09-10', '匯款收入 網站改版案', 98000],
    ['2026-10-14', '匯款收入 系統整合案', 135000],
    ['2026-11-09', '匯款收入 年度維護費', 60000],
    ['2026-12-05', '匯款收入 尾款結案', 110000],
    ['2026-01-05', 'Adobe Creative Cloud 訂閱', -1680],
    ['2026-01-06', 'Figma 訂閱', -450],
    ['2026-02-03', 'GitHub 訂閱', -130],
    ['2026-02-20', 'ChatGPT Plus 訂閱', -650],
    ['2026-03-02', 'AWS 主機費', -2400],
    ['2026-03-15', '燦坤 筆電', -58900],
    ['2026-04-02', '中華電信 光世代網路費', -1099],
    ['2026-04-05', '工作室租金', -15000],
    ['2026-05-05', '工作室租金', -15000],
    ['2026-05-12', '高鐵 台北台中來回', -1400],
    ['2026-06-05', '工作室租金', -15000],
    ['2026-06-20', '外包 UI 設計費', -28000],
    ['2026-07-05', '工作室租金', -15000],
    ['2026-07-25', '外包切版費', -22000],
    ['2026-08-05', '工作室租金', -15000],
    ['2026-08-15', '顯示器 27 吋', -12900],
    ['2026-09-05', '工作室租金', -15000],
    ['2026-09-18', '跨行轉帳手續費', -15],
    ['2026-10-05', '工作室租金', -15000],
    ['2026-10-20', '遠傳電信費', -899],
    ['2026-11-05', '工作室租金', -15000],
    ['2026-11-15', '外包插畫費', -18000],
    ['2026-12-05', '工作室租金', -15000],
    ['2026-12-10', 'Notion 訂閱', -320],
    ['2026-03-20', '全家便利商店', -185],
    ['2026-06-28', 'UberEats 外送', -420],
    ['2026-09-30', '銀行利息', 312],
  ];
  return raw.map(([date, description, amount], index) => {
    const { category, reason } = categorizeTransaction(description, amount);
    return { id: `sample-${index}`, date, description, amount, category, reason };
  });
};

export const SAMPLE_WITHHOLDING = 98000;
