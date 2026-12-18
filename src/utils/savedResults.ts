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
  /** 點回工具的路徑（舊紀錄可能沒有） */
  href?: string;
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

export const savedSignature = (metrics: SavedMetric[]): string =>
  JSON.stringify((metrics || []).slice(0, 6).map((m) => [String(m.label), String(m.value)]));

export const loadSavedResults = (storage: StorageLike | null = defaultStorage()): SavedResult[] => {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVED_RESULTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export type AddSavedResult = 'saved' | 'exists' | 'failed';

/** 存一筆；同一工具同一組數字已存過回 'exists' 不重複存；儲存被擋回 'failed' 不假裝成功。 */
export const addSavedResult = (
  entry: { toolName: string; href?: string; metrics: SavedMetric[] },
  storage: StorageLike | null = defaultStorage(),
  now: Date = new Date(),
): AddSavedResult => {
  if (!storage) return 'failed';
  const metrics = (entry.metrics || []).slice(0, 6).map((m) => ({
    label: String(m.label).slice(0, 24),
    value: String(m.value).slice(0, 60),
  }));
  const list = loadSavedResults(storage);
  const dup = list.some(
    (s) => s.toolName === entry.toolName && savedSignature(s.metrics || []) === savedSignature(metrics),
  );
  if (dup) return 'exists';
  try {
    const next: SavedResult[] = [
      { toolName: entry.toolName, href: entry.href, date: now.toISOString(), metrics },
      ...list,
    ].slice(0, SAVED_RESULTS_MAX);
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
  if (index < 0 || index >= list.length) return list;
  list.splice(index, 1);
  try {
    storage?.setItem(SAVED_RESULTS_KEY, JSON.stringify(list));
  } catch {
    // 刪不掉就回傳現況，畫面重繪後使用者看得到還在
    return loadSavedResults(storage);
  }
  return list;
};
