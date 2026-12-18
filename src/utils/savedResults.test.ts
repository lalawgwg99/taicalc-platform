import { describe, expect, it } from 'vitest';
import {
  SAVED_RESULTS_KEY,
  addSavedResult,
  loadSavedResults,
  removeSavedResult,
} from './savedResults';

const fakeStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  };
};

describe('savedResults', () => {
  it('存入後可讀回，含工具名、連結、日期與關鍵數字', () => {
    const s = fakeStorage();
    const r = addSavedResult(
      { toolName: '薪資實拿試算', href: '/tools/salary-calculator', metrics: [{ label: '實拿', value: '29,617 元' }] },
      s,
      new Date('2026-12-18T03:00:00Z'),
    );
    expect(r).toBe('saved');
    const list = loadSavedResults(s);
    expect(list).toHaveLength(1);
    expect(list[0].toolName).toBe('薪資實拿試算');
    expect(list[0].href).toBe('/tools/salary-calculator');
    expect(list[0].date).toBe('2026-12-18T03:00:00.000Z');
    expect(list[0].metrics[0].value).toBe('29,617 元');
  });

  it('同一工具同一組數字不重複存', () => {
    const s = fakeStorage();
    const entry = { toolName: '房貸試算', href: '/tools/mortgage-calculator', metrics: [{ label: '月付', value: '30,000 元' }] };
    expect(addSavedResult(entry, s)).toBe('saved');
    expect(addSavedResult(entry, s)).toBe('exists');
    expect(loadSavedResults(s)).toHaveLength(1);
  });

  it('儲存被擋時回 failed，不假裝成功', () => {
    const s = {
      getItem: () => null,
      setItem: () => { throw new Error('blocked'); },
    };
    expect(addSavedResult({ toolName: 'x', metrics: [] }, s)).toBe('failed');
    expect(addSavedResult({ toolName: 'x', metrics: [] }, null)).toBe('failed');
  });

  it('刪除指定一筆，其餘保留；舊格式（無 href）也讀得到', () => {
    const s = fakeStorage();
    s.map.set(SAVED_RESULTS_KEY, JSON.stringify([
      { toolName: '舊紀錄', date: '2026-12-01T00:00:00.000Z', metrics: [{ label: 'a', value: '1' }] },
      { toolName: '新紀錄', href: '/tools/x', date: '2026-12-18T00:00:00.000Z', metrics: [] },
    ]));
    const after = removeSavedResult(0, s);
    expect(after).toHaveLength(1);
    expect(after[0].toolName).toBe('新紀錄');
    expect(loadSavedResults(s)).toHaveLength(1);
  });

  it('壞資料回空清單不丟錯', () => {
    const s = fakeStorage();
    s.map.set(SAVED_RESULTS_KEY, '{not json');
    expect(loadSavedResults(s)).toEqual([]);
  });
});
