/**
 * 結果連結共用模組（TaiCalc 第一層第 7 項）
 *
 * 一個模組管全部工具的參數讀寫，不要每支工具各寫一套：
 * - buildShareUrl：把輸入寫進 URL 參數（?salary=45000&dependents=1），
 *   別人點開直接看到同一組輸入與結果。超過長度上限時，從最不重要
 *   的欄位開始捨棄（呼叫端把欄位依重要度由高到低排），絕不硬塞。
 * - readShareParams：讀參數回來，逐欄驗證、箝制在合理範圍；
 *   被竄改的值直接忽略、用回預設，頁面不當掉。
 * - 剪貼簿不由這裡管，沿用既有的 src/utils/clipboard.ts。
 *
 * 不含姓名、電話、任何識別資訊：各工具只傳數字／模式等試算輸入。
 */

export const MAX_SHARE_URL_LENGTH = 1800;

export interface ShareParamEntry {
  key: string;
  value: string | number | boolean | null | undefined;
  /** 沒填時也寫進連結（預設：空值不寫） */
  includeEmpty?: boolean;
}

function entriesToQuery(entries: ShareParamEntry[]): URLSearchParams {
  const p = new URLSearchParams();
  for (const e of entries) {
    if (e.value === null || e.value === undefined) continue;
    if (e.value === '' && !e.includeEmpty) continue;
    p.set(e.key, String(e.value));
  }
  return p;
}

/**
 * 組分享連結。entries 依重要度由高到低排：
 * 超過 maxLength 時從最後一欄開始捨棄，直到塞得下或只剩第一欄。
 * origin 預設取 window.location.origin（SSR 時傳空字串、回相對路徑）。
 */
export function buildShareUrl(
  path: string,
  entries: ShareParamEntry[],
  opts: { origin?: string; maxLength?: number } = {},
): string {
  const origin =
    opts.origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const maxLength = opts.maxLength ?? MAX_SHARE_URL_LENGTH;
  const kept = [...entries];
  let url = `${origin}${path}?${entriesToQuery(kept).toString()}`;
  while (url.length > maxLength && kept.length > 1) {
    kept.pop();
    url = `${origin}${path}?${entriesToQuery(kept).toString()}`;
  }
  return url;
}

export type ParamKind = 'number' | 'int' | 'bool' | 'enum';

export interface ParamSpec {
  kind: ParamKind;
  /** 數字／整數的下限（含），超出就箝制 */
  min?: number;
  /** 數字／整數的上限（含），超出就箝制 */
  max?: number;
  /** enum 允許的值 */
  allowed?: string[];
}

/**
 * 讀 URL 參數。只回傳「有出現在網址裡、且通過驗證」的欄位；
 * 缺欄、不是數字、超出列舉、被竄改的值一律忽略，呼叫端留著預設值。
 * 數字超出 min/max 時箝制到邊界，不直接丟掉（例如月數 99 → 12）。
 */
export function readShareParams(
  search: string,
  spec: Record<string, ParamSpec>,
): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  if (typeof search !== 'string' || search === '') return out;
  const p = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  for (const [key, rule] of Object.entries(spec)) {
    if (!p.has(key)) continue;
    const raw = p.get(key);
    if (raw === null || raw === '') continue;
    if (rule.kind === 'bool') {
      if (raw === '1' || raw.toLowerCase() === 'true') out[key] = true;
      else if (raw === '0' || raw.toLowerCase() === 'false') out[key] = false;
      continue;
    }
    if (rule.kind === 'enum') {
      if (rule.allowed?.includes(raw)) out[key] = raw;
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) continue;
    const v = rule.kind === 'int' ? Math.floor(n) : n;
    const lo = rule.min ?? -Infinity;
    const hi = rule.max ?? Infinity;
    out[key] = Math.min(hi, Math.max(lo, v));
  }
  return out;
}

/** 網址裡有沒有任一分享參數（用來決定「URL 優先於 localStorage」）。 */
export function hasShareParams(search: string, keys: string[]): boolean {
  if (typeof search !== 'string' || search === '') return false;
  const p = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  return keys.some((k) => p.has(k));
}

/**
 * Threads 三行版文案（TaiCalc 第一層第 8 項）。
 *
 * 第一行體感句、第二行結論句由各工具人工寫（不用模板套數字、不寫建議、
 * 不寫「你應該」）；第三行固定是這句＋連結，連結裡有輸入的數字。
 * LINE 版維持一行結論＋連結（ResultShare 那邊組裝），不在這裡。
 */
export const THREADS_CTA = '我在 TaiCalc 算的，換你的數字試試';

export function buildThreadsText(
  feelLine: string,
  resultLine: string,
  url: string,
): string {
  return `${feelLine}\n${resultLine}\n${THREADS_CTA}：${url}`;
}
