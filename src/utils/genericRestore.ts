/**
 * 通用存檔還原（2026-12-25 留客優化 C 路第 3 項）。
 *
 * 背景：「點回工具還原這次試算」以前只有少數工具真的還原——
 * 6 支專屬 SnapshotButton 傳 restoreHref、10 支接分享參數、6 支記住上次輸入；
 * 其餘工具存檔連結只是工具路徑（無參數），點回去是預設值，承諾落空。
 *
 * 做法（共用機制，一次接全部工具）：
 * - 存檔時（SaveResultBar／SnapshotButton）把計算面板裡的輸入欄位
 *   （input／select／textarea，不含 email／密碼等個資欄位）編進連結的
 *   `tc_in` 參數，跟著存檔紀錄留在這台裝置的 localStorage。
 * - 點回工具時 ToolLayout 讀 `tc_in`，等 Vue 水合後把值填回欄位並
 *   觸發 input／change，讓 v-model 同步重算。
 * - 舊紀錄（沒有還原參數）由 restoreLinkLabel 改誠實文案，
 *   不再承諾還原。
 *
 * 限制（誠實邊界）：按鈕式切換（模式／分頁籤的選中狀態）不在欄位裡，
 * 通用還原抓不到；有專屬 restoreHref 的工具仍以專屬參數為主，
 * tc_in 只是補齊其餘欄位。編碼太長（>6000 字）時不附參數，
 * 連結文案會自動降級為「開啟工具自己算」。
 */

export const GENERIC_RESTORE_PARAM = 'tc_in';

const MAX_ENTRIES = 80;
const MAX_VALUE_LENGTH = 200;
const MAX_ENCODED_LENGTH = 6000;

/** [欄位鍵, 值]；鍵前綴 i:=id、n:=name、x:=面板內順序、r:=radio（name=value） */
export type GenericRestoreEntry = [string, string | boolean];

const SKIPPED_INPUT_TYPES = new Set([
  'hidden', 'password', 'file', 'submit', 'button', 'reset', 'image',
  'email', 'tel', 'search',
]);

type FieldEl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isCapturable = (el: Element): el is FieldEl => {
  if (el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
    return !el.disabled && !el.hasAttribute('data-no-restore');
  }
  if (el instanceof HTMLInputElement) {
    return (
      !el.disabled &&
      !el.readOnly &&
      !SKIPPED_INPUT_TYPES.has(el.type) &&
      !el.hasAttribute('data-no-restore')
    );
  }
  return false;
};

export const capturableFields = (root: ParentNode): FieldEl[] =>
  Array.from(root.querySelectorAll('input, select, textarea')).filter(isCapturable);

/** 擷取面板目前輸入。radio 只記選中的那顆；checkbox 記勾選狀態。 */
export const captureGenericInputs = (root: ParentNode): GenericRestoreEntry[] => {
  const fields = capturableFields(root);
  const entries: GenericRestoreEntry[] = [];
  fields.forEach((el, index) => {
    if (entries.length >= MAX_ENTRIES) return;
    if (el instanceof HTMLInputElement && el.type === 'radio') {
      if (el.checked && el.name) entries.push([`r:${el.name}=${el.value}`, true]);
      return;
    }
    const key = el.id ? `i:${el.id}` : el.name ? `n:${el.name}` : `x:${index}`;
    if (el instanceof HTMLInputElement && el.type === 'checkbox') {
      entries.push([key, el.checked]);
      return;
    }
    const value = String(el.value ?? '').slice(0, MAX_VALUE_LENGTH);
    entries.push([key, value]);
  });
  return entries;
};

export const encodeGenericInputs = (entries: GenericRestoreEntry[]): string => {
  const json = JSON.stringify(entries);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const decodeGenericInputs = (encoded: string): GenericRestoreEntry[] | null => {
  try {
    if (!encoded || encoded.length > MAX_ENCODED_LENGTH) return null;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(parsed)) return null;
    const entries: GenericRestoreEntry[] = [];
    for (const item of parsed.slice(0, MAX_ENTRIES)) {
      if (!Array.isArray(item) || item.length !== 2) continue;
      const [key, value] = item;
      if (typeof key !== 'string' || !/^[inxr]:/.test(key)) continue;
      if (typeof value !== 'string' && typeof value !== 'boolean') continue;
      entries.push([key, typeof value === 'string' ? value.slice(0, MAX_VALUE_LENGTH) : value]);
    }
    return entries.length ? entries : null;
  } catch {
    return null;
  }
};

/**
 * 把面板輸入附到存檔連結上。已有 tc_in、抓不到欄位、或編碼太長時原樣回傳
 * （文案誠實度由 restoreLinkLabel 依最終連結判斷）。
 */
export const appendGenericRestore = (href: string, root: ParentNode | null): string => {
  if (!href || !root) return href;
  try {
    const url = new URL(href, 'https://taicalc.com');
    if (url.searchParams.has(GENERIC_RESTORE_PARAM)) return href;
    const entries = captureGenericInputs(root);
    if (!entries.length) return href;
    const encoded = encodeGenericInputs(entries);
    if (encoded.length > MAX_ENCODED_LENGTH) return href;
    url.searchParams.set(GENERIC_RESTORE_PARAM, encoded);
    return `${url.pathname}${url.search}`;
  } catch {
    return href;
  }
};

const NON_RESTORE_PARAMS = new Set([
  'tab', 'mode', 'ref',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
]);

/** 連結是否帶有能還原輸入的參數（分享參數／tc_in／scenario 等；分頁籤不算）。 */
export const hasRestoreParams = (href?: string): boolean => {
  if (!href) return false;
  try {
    const url = new URL(href, 'https://taicalc.com');
    return Array.from(url.searchParams.keys()).some((key) => !NON_RESTORE_PARAMS.has(key));
  } catch {
    return false;
  }
};

/** /track 存檔連結文案：真的能還原才承諾還原，否則誠實降級。 */
export const restoreLinkLabel = (href?: string): string =>
  hasRestoreParams(href)
    ? '點回工具還原這次試算 →'
    : '開啟工具自己算（這筆只存結果數字）→';

const findField = (root: ParentNode, key: string, fields: FieldEl[]): FieldEl | null => {
  const [kind, rest] = [key.slice(0, 1), key.slice(2)];
  if (kind === 'i') {
    const el = root.querySelector(`#${CSS.escape(rest)}`);
    return el && isCapturable(el) ? el : null;
  }
  if (kind === 'n') {
    return fields.find((el) => el.name === rest) ?? null;
  }
  if (kind === 'x') {
    const index = Number(rest);
    return Number.isInteger(index) ? fields[index] ?? null : null;
  }
  if (kind === 'r') {
    const eq = rest.lastIndexOf('=');
    if (eq < 0) return null;
    const name = rest.slice(0, eq);
    const value = rest.slice(eq + 1);
    return (
      fields.find(
        (el) => el instanceof HTMLInputElement && el.type === 'radio' && el.name === name && el.value === value,
      ) ?? null
    );
  }
  return null;
};

/**
 * 把 tc_in 的值填回面板欄位並觸發 input／change（Vue v-model 靠這兩個事件同步）。
 * 回傳實際填入的欄位數。條件式欄位（選了某選項才出現）要等重繪，
 * 呼叫端可間隔再跑一次補齊。
 */
export const applyGenericRestore = (root: ParentNode, search: string): number => {
  const encoded = new URLSearchParams(search).get(GENERIC_RESTORE_PARAM);
  if (!encoded) return 0;
  const entries = decodeGenericInputs(encoded);
  if (!entries) return 0;
  const fields = capturableFields(root);
  let applied = 0;
  for (const [key, value] of entries) {
    const el = findField(root, key, fields);
    if (!el) continue;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
      const checked = value === true;
      if (el.checked !== checked) {
        el.checked = checked;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        applied++;
      }
      continue;
    }
    const text = String(value);
    if (el.value !== text) {
      // React 受控欄位（退休規劃）直接賦值不會更新 state，要用原生 setter
      const proto =
        el instanceof HTMLSelectElement
          ? HTMLSelectElement.prototype
          : el instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      applied++;
    }
  }
  return applied;
};
