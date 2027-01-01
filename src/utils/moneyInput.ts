// 金額欄輸入正規化：使用者貼上千分位逗號（10,000）或全形數字時，
// v-model.number 的 parseFloat 會在逗號處截斷（10,000→10），算出錯誤結果。
// 金額／股數欄改用 v-model（字串）＋本模組 watch，轉回數字再進計算。
import { watch, type Ref } from 'vue';

/** 把使用者輸入（可能含逗號、全形數字、空格）轉成非負數字；空值／無法解析歸 0。 */
export function parseMoneyInput(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(0, v) : 0;
  if (typeof v !== 'string') return 0;
  const cleaned = v
    .replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10))
    .replace(/[,，\s]/g, '');
  if (cleaned === '' || cleaned === '-') return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

/** 逐字輸入的中間狀態（打到小數點、只打了負號）：不可立刻轉數字，
 * 否則小數點被吃掉、下一位數字接上整數放大 10 倍（900000.5→9000005），
 * 負號被吃掉變正數（-1→1）。2027-01-01 巡檢第 4 組。 */
export function isMoneyInputIntermediate(v: unknown): boolean {
  if (typeof v !== 'string') return false;
  const s = v.replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10)).replace(/[,，\s]/g, '');
  return s === '-' || s === '-.' || /^-?\d+\.$/.test(s);
}

/** 監看金額 ref：字串輸入即時正規化為數字（逗號不截斷）。 */
export function normalizeMoneyRef(r: Ref<number>): void {
  watch(r, (v) => {
    if (typeof v !== 'string' || isMoneyInputIntermediate(v)) return;
    r.value = parseMoneyInput(v);
  });
}

/** 監看物件欄位（如 settings.minFee、records[i].price）：同上。 */
export function normalizeMoneyField<T extends Record<string, unknown>>(obj: T, key: keyof T): void {
  watch(
    () => obj[key],
    (v) => {
      if (typeof v !== 'string' || isMoneyInputIntermediate(v)) return;
      (obj as Record<string, unknown>)[key as string] = parseMoneyInput(v);
    }
  );
}
