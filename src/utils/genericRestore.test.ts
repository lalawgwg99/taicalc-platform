import { describe, expect, it } from 'vitest';
import {
  appendGenericRestore,
  decodeGenericInputs,
  encodeGenericInputs,
  hasRestoreParams,
  restoreLinkLabel,
} from './genericRestore';

describe('genericRestore 編碼', () => {
  it('中文與布林值來回不遺失', () => {
    const entries: [string, string | boolean][] = [
      ['i:salary', '45,000'],
      ['n:city', '台北市'],
      ['i:agree', true],
      ['r:mode=loan', true],
    ];
    expect(decodeGenericInputs(encodeGenericInputs(entries))).toEqual(entries);
  });

  it('壞掉的編碼回 null，不拋錯', () => {
    expect(decodeGenericInputs('!!!not-base64!!!')).toBeNull();
    expect(decodeGenericInputs('')).toBeNull();
  });
});

describe('hasRestoreParams／restoreLinkLabel 誠實文案', () => {
  it('帶分享參數或 tc_in 才承諾還原', () => {
    expect(hasRestoreParams('/tools/salary-calculator?salary=45000')).toBe(true);
    expect(hasRestoreParams('/tools/stock-calculator?tc_in=abc')).toBe(true);
    expect(restoreLinkLabel('/tools/salary-calculator?salary=45000')).toContain('還原這次試算');
  });

  it('無參數、只有分頁籤或 utm 的舊紀錄不承諾還原', () => {
    expect(hasRestoreParams('/tools/stock-calculator')).toBe(false);
    expect(hasRestoreParams('/tools/mortgage-calculator?tab=compare')).toBe(false);
    expect(hasRestoreParams('/tools/stock-calculator?utm_source=line')).toBe(false);
    expect(hasRestoreParams(undefined)).toBe(false);
    expect(restoreLinkLabel('/tools/stock-calculator')).toContain('開啟工具自己算');
  });
});

describe('appendGenericRestore', () => {
  it('抓不到欄位時原樣回傳（文案會自動降級）', () => {
    const emptyRoot = { querySelectorAll: () => [] } as unknown as ParentNode;
    expect(appendGenericRestore('/tools/stock-calculator', emptyRoot)).toBe('/tools/stock-calculator');
    expect(appendGenericRestore('/tools/stock-calculator', null)).toBe('/tools/stock-calculator');
  });
});
