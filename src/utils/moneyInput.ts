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

/** 監看金額 ref：字串輸入即時正規化為數字（逗號不截斷）。 */
export function normalizeMoneyRef(r: Ref<number>): void {
  watch(r, (v) => {
    if (typeof v !== 'string') return;
    r.value = parseMoneyInput(v);
  });
}

/** 監看物件欄位（如 settings.minFee、records[i].price）：同上。 */
export function normalizeMoneyField<T extends Record<string, unknown>>(obj: T, key: keyof T): void {
  watch(
    () => obj[key],
    (v) => {
      if (typeof v !== 'string') return;
      (obj as Record<string, unknown>)[key as string] = parseMoneyInput(v);
    }
  );
}
