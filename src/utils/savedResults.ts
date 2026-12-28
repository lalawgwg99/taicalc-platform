// 存試算結果（localStorage，不需帳號）：工具頁通用存檔列、文章內嵌試算、
// 既有 SnapshotButton 共用同一把 key 與格式，/track「我的試算」統一列出。
export const SAVED_RESULTS_KEY = 'taicalc-snapshots-v1';
export const SAVED_RESULTS_MAX = 30;

export interface SavedMetric {
  label: string;
  value: string;
}

export interface SavedResult {
  toolName: string;
  /** 工具 slug（例如 salary-calculator）；舊紀錄沒有，時間軸以 href 路徑為主鍵 */
  toolSlug?: string;
  /** 存下時的參數版本（platformGovernance.version）；舊紀錄沒有 */
  paramVersion?: string;
  /** 點回工具的路徑（可帶查詢參數以還原輸入；舊紀錄可能沒有） */
  href?: string;
  /** 本次試算的輸入條件摘要（例如：月薪 $50,000・年終 2 個月） */
  summary?: string;
  date: string;
  metrics: SavedMetric[];
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const defaultStorage = (): StorageLike | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

/** 將完整 URL 或相對路徑正規化為安全的站內相對路徑（保留 query string） */
export const toRelativeToolHref = (href?: string): string | undefined => {
  if (!href || typeof href !== 'string') return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    return `${u.pathname}${u.search}`;
  } catch {
    return undefined;
  }
};

/** 從站內路徑取工具 slug：/tools/salary-calculator?x=1 → salary-calculator */
export const toolSlugFromHref = (href?: string): string | undefined => {
  const path = (href || '').split('?')[0].replace(/\/$/, '');
  const slug = path.split('/').filter(Boolean).pop();
  return slug || undefined;
};

const cleanText = (v: unknown, maxLen: number): string =>
  String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);

export const savedSignature = (metrics: SavedMetric[]): string =>
  JSON.stringify(
    (metrics || [])
      .slice(0, 6)
      .map((m) => [cleanText(m.label, 32), cleanText(m.value, 60)]),
  );

const isValidSavedResult = (s: unknown): s is SavedResult => {
  if (!s || typeof s !== 'object') return false;
  const r = s as Record<string, unknown>;
  return (
    typeof r.toolName === 'string' &&
    typeof r.date === 'string' &&
    Array.isArray(r.metrics) &&
    r.metrics.every(
      (m) => !!m && typeof m === 'object' && typeof (m as SavedMetric).label === 'string' && typeof (m as SavedMetric).value === 'string',
    )
  );
};

export const loadSavedResults = (storage: StorageLike | null = defaultStorage()): SavedResult[] => {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVED_RESULTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    // 元素形狀損毀（null、metrics 非陣列等）逐筆丟棄，不讓整區拋錯（2026-12-28 稽核）
    return Array.isArray(list) ? list.filter(isValidSavedResult) : [];
  } catch {
    return [];
  }
};

export type AddSavedResult = 'saved' | 'exists' | 'failed';

/** 存一筆；同一工具同一組數字與條件已存過回 'exists' 不重複存；儲存被擋回 'failed' 不假裝成功。 */
export const addSavedResult = (
  entry: { toolName: string; toolSlug?: string; paramVersion?: string; href?: string; summary?: string; metrics: SavedMetric[] },
  storage: StorageLike | null = defaultStorage(),
  now: Date = new Date(),
): AddSavedResult => {
  if (!storage) return 'failed';
  const metrics = (entry.metrics || [])
    .slice(0, 6)
    .map((m) => ({
      label: cleanText(m.label, 32),
      value: cleanText(m.value, 60),
    }))
    .filter((m) => m.label || m.value);
  const summary = entry.summary ? cleanText(entry.summary, 140) : undefined;
  const href = toRelativeToolHref(entry.href);
  const list = loadSavedResults(storage);
  const sig = savedSignature(metrics);
  const dup = list.some(
    (s) =>
      s.toolName === entry.toolName &&
      savedSignature(s.metrics || []) === sig &&
      cleanText(s.summary || '', 140) === (summary || ''),
  );
  if (dup) return 'exists';
  try {
    const record: SavedResult = {
      toolName: cleanText(entry.toolName, 60),
      ...(entry.toolSlug ? { toolSlug: cleanText(entry.toolSlug, 80) } : {}),
      ...(entry.paramVersion ? { paramVersion: cleanText(entry.paramVersion, 40) } : {}),
      ...(href ? { href } : {}),
      ...(summary ? { summary } : {}),
      date: now.toISOString(),
      metrics,
    };
    const next: SavedResult[] = [record, ...list].slice(0, SAVED_RESULTS_MAX);
    storage.setItem(SAVED_RESULTS_KEY, JSON.stringify(next));
  } catch {
    return 'failed';
  }
  return 'saved';
};

export const removeSavedResult = (
  index: number,
  storage: StorageLike | null = defaultStorage(),
): SavedResult[] => {
  const list = loadSavedResults(storage);
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return list;
  list.splice(index, 1);
  try {
    storage?.setItem(SAVED_RESULTS_KEY, JSON.stringify(list));
  } catch {
    // 刪不掉就回傳現況，畫面重繪後使用者看得到還在
    return loadSavedResults(storage);
  }
  return list;
};
