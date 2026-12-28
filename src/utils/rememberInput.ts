/**
 * 記住上次輸入共用模組（TaiCalc 第一層第 14 項）
 *
 * 一個模組管全部工具的上次輸入，不要每支工具各寫一套：
 * - saveRemembered／loadRemembered／clearRemembered：每支工具一個 key
 *  （`taicalc:last:<工具>`），只存這台裝置的 localStorage，不上傳。
 * - 讀回來時逐欄驗證、箝制在合理範圍；被竄改的值直接忽略，不當掉頁面。
 * - 無痕模式／LINE 內建瀏覽器 localStorage 不可用時，全部靜默不記、不彈錯。
 * - 舊版各工具自寫的 key（taicalc_salary_inputs 等）第一次讀到就搬到新 key，
 *   舊 key 刪掉，舊使用者的數字不會丟。
 * - rateYear：存檔時記下當下費率年份；讀回來發現年份變了（例如 2027 參數
 *   切換），回報 rateChanged，工具顯示「2027 年費率已更新」，數字沿用。
 * - createSaveGate：程式寫入（還原／帶分享參數開啟／按清除）不寫回 storage，
 *   只有使用者親手改的才存；避免開了別人分享連結就蓋掉自己的數字，
 *   也避免按清除後立刻又把預設值存回去、假裝是「上次填的」。
 *
 * 優先順序（第 7 項已定）：URL 分享參數 > localStorage > 預設值。
 * 這裡不管 URL，那是各工具 onMounted 用 shareLink 判斷的；這裡只管存取。
 */

export const REMEMBER_PREFIX = 'taicalc:last:';

export type RememberKind = 'number' | 'int' | 'bool' | 'enum' | 'json';

export interface RememberFieldSpec {
  kind: RememberKind;
  /** 數字／整數的下限（含），超出就箝制 */
  min?: number;
  /** 數字／整數的上限（含），超出就箝制 */
  max?: number;
  /** enum 允許的值 */
  allowed?: string[];
  /** kind 為 'json' 時用：回傳清理後的值，undefined 表示此欄不採用 */
  parse?: (raw: unknown) => unknown | undefined;
}

export interface RememberedData {
  values: Record<string, number | string | boolean | unknown>;
  /** 存檔時的費率年份（舊版存檔沒有，undefined） */
  rateYear?: number;
  /** 費率年份變了（例如 2027 參數切換後第一次回訪） */
  rateChanged: boolean;
}

/** localStorage 能不能用：無痕／LINE 內建瀏覽器可能直接拋錯，探一次就知道。 */
export function storageAvailable(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const probe = '__taicalc_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function validateField(raw: unknown, rule: RememberFieldSpec): unknown | undefined {
  if (rule.kind === 'json') {
    if (typeof rule.parse !== 'function') return undefined;
    return rule.parse(raw);
  }
  if (rule.kind === 'bool') {
    if (typeof raw === 'boolean') return raw;
    if (raw === 1 || raw === '1') return true;
    if (raw === 0 || raw === '0') return false;
    return undefined;
  }
  if (rule.kind === 'enum') {
    return typeof raw === 'string' && rule.allowed?.includes(raw) ? raw : undefined;
  }
  if (typeof raw !== 'number' && typeof raw !== 'string') return undefined;
  if (typeof raw === 'string' && raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const v = rule.kind === 'int' ? Math.floor(n) : n;
  const lo = rule.min ?? -Infinity;
  const hi = rule.max ?? Infinity;
  return Math.min(hi, Math.max(lo, v));
}

function validateAll(
  rawValues: unknown,
  spec: Record<string, RememberFieldSpec>,
): Record<string, number | string | boolean | unknown> | null {
  if (!rawValues || typeof rawValues !== 'object' || Array.isArray(rawValues)) return null;
  const out: Record<string, number | string | boolean | unknown> = {};
  for (const [key, rule] of Object.entries(spec)) {
    const v = validateField((rawValues as Record<string, unknown>)[key], rule);
    if (v !== undefined) out[key] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * 存上次輸入。rateYear 有傳才記（沒費率年份概念的工具不用傳）。
 * localStorage 不可用時靜默不記，不拋錯。
 */
export function saveRemembered(
  toolKey: string,
  values: Record<string, number | string | boolean | unknown>,
  rateYear?: number,
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      REMEMBER_PREFIX + toolKey,
      JSON.stringify({ v: 1, rateYear, values }),
    );
  } catch {
    /* 無痕／LINE 內建瀏覽器：靜默不記 */
  }
}

/**
 * 讀上次輸入。沒有、壞掉、全部欄位都不合格時回 null（工具留著預設值）。
 * opts.legacyKey：舊版自寫的 key，讀到就搬到新 key 並刪掉舊 key。
 * opts.currentRateYear：有傳才比對年份，變了就 rateChanged。
 */
export function loadRemembered(
  toolKey: string,
  spec: Record<string, RememberFieldSpec>,
  opts: { legacyKey?: string; currentRateYear?: number } = {},
): RememberedData | null {
  const finish = (
    values: Record<string, number | string | boolean | unknown>,
    rateYear?: number,
  ): RememberedData => ({
    values,
    rateYear,
    rateChanged:
      opts.currentRateYear !== undefined &&
      rateYear !== undefined &&
      rateYear !== opts.currentRateYear,
  });

  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(REMEMBER_PREFIX + toolKey);
    if (raw) {
      const data = JSON.parse(raw);
      const values = validateAll(data?.values, spec);
      if (values) return finish(values, typeof data?.rateYear === 'number' ? data.rateYear : undefined);
    }
    if (opts.legacyKey) {
      const legacyRaw = localStorage.getItem(opts.legacyKey);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        const values = validateAll(legacy, spec);
        if (values) {
          // 搬家：寫進新 key、刪掉舊 key，下次直接讀新 key
          saveRemembered(toolKey, values, opts.currentRateYear);
          try {
            localStorage.removeItem(opts.legacyKey);
          } catch {
            /* 刪不掉就算了，下次還讀得到 */
          }
          return finish(values, opts.currentRateYear);
        }
      }
    }
  } catch {
    /* 存檔壞掉／localStorage 不可用：當作沒存過 */
  }
  return null;
}

/** 清掉一支工具的上次輸入（也清舊版 key，避免舊數字下次又搬回來）。 */
export function clearRemembered(toolKey: string, legacyKey?: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(REMEMBER_PREFIX + toolKey);
    if (legacyKey) localStorage.removeItem(legacyKey);
  } catch {
    /* 清不掉就算了，下次進站還是預設值 */
  }
}

/** 清掉全部工具的上次輸入（共用手機換人時用，暫無 UI 呼叫，備用）。 */
export function clearAllRemembered(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(REMEMBER_PREFIX)) keys.push(k);
    }
    for (const k of keys) localStorage.removeItem(k);
  } catch {
    /* 靜默 */
  }
}

/**
 * 存檔守門：程式寫入不存檔、使用者親手改才存。
 *
 * 用法：onMounted 還原／帶參數開啟／按清除前呼叫 beginProgrammatic()，
 * 之後 nextTick 呼叫 sync()；存檔 watcher 開頭呼叫 shouldSave()，
 * 回 false 就跳過這次。watcher 是批次觸發的，一批程式改動最多只會
 * 觸發一次 watcher，所以一次跳過就夠；若程式改動根本沒觸發 watcher
 *（值本來就一樣），sync() 會把 epoch 對齊，避免下一次使用者輸入被誤跳過。
 */
export function createSaveGate(): {
  beginProgrammatic: () => void;
  shouldSave: () => boolean;
  sync: () => void;
} {
  let epoch = 0;
  let seen = 0;
  return {
    beginProgrammatic() {
      epoch++;
    },
    shouldSave(): boolean {
      if (seen !== epoch) {
        seen = epoch;
        return false;
      }
      return true;
    },
    sync() {
      seen = epoch;
    },
  };
}

export interface SummaryField {
  label: string;
  value: number | string | null | undefined;
  /** 預設：數字加千分位；字串原樣 */
  format?: (v: number | string) => string;
}

/**
 * 把還原的值組成「上次你填的是 …」的摘要，例如「月薪 45,000、年終 2 個月」。
 * 空值／0（看工具決定要不要傳）的欄位跳過；全部跳過就回空字串，
 * 工具收到空字串就不顯示提示。
 */
export function summarizeRemembered(fields: SummaryField[]): string {
  const parts: string[] = [];
  for (const f of fields) {
    if (f.value === null || f.value === undefined || f.value === '') continue;
    const text =
      typeof f.format === 'function'
        ? f.format(f.value)
        : typeof f.value === 'number'
          ? f.value.toLocaleString('en-US')
          : String(f.value);
    parts.push(`${f.label} ${text}`);
  }
  return parts.join('、');
}
