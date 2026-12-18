// 工具分享／還原參數規格（單一來源）：工具頁 onMounted 與 /track 缺口時間軸
// 共用同一份，工具改參數時時間軸不會默默算錯（階段三規格 §2.2）。
import type { ParamSpec } from './shareLink';

/** 薪資實拿：A 組 salary/bonus/pen/dep/exp；比較模式另帶 B 組（時間軸只吃 A 組）。 */
export const SALARY_SHARE_SPEC: Record<string, ParamSpec> = {
  salary: { kind: 'number', min: 0, max: 10000000 },
  bonus: { kind: 'number', min: 0, max: 24 },
  pen: { kind: 'number', min: 0, max: 6 },
  dep: { kind: 'int', min: 0, max: 3 },
  exp: { kind: 'number', min: 0, max: 100000000 },
  mode: { kind: 'enum', allowed: ['single', 'compare'] },
  s2: { kind: 'number', min: 0, max: 10000000 },
  b2: { kind: 'number', min: 0, max: 24 },
  p2: { kind: 'number', min: 0, max: 6 },
  d2: { kind: 'int', min: 0, max: 3 },
};

/** 退休金合併：14 個完整輸入參數，與 restoreHref 一一對應。 */
export const RETIREMENT_COMBINED_SHARE_SPEC: Record<string, ParamSpec> = {
  age: { kind: 'int', min: 0, max: 100 },
  ret: { kind: 'int', min: 0, max: 100 },
  liy: { kind: 'number', min: 0, max: 60 },
  avg: { kind: 'number', min: 0, max: 1000000 },
  claim: { kind: 'int', min: 60, max: 70 },
  wage: { kind: 'number', min: 0, max: 10000000 },
  lsy: { kind: 'number', min: 0, max: 60 },
  self: { kind: 'number', min: 0, max: 6 },
  bal: { kind: 'number', min: 0, max: 100000000 },
  npy: { kind: 'number', min: 0, max: 40 },
  npa: { kind: 'bool' },
  target: { kind: 'number', min: 0, max: 10000000 },
  roi: { kind: 'number', min: 0, max: 20 },
  work: { kind: 'bool' },
};
