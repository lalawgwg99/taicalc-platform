import { describe, expect, it } from 'vitest';
import {
  SAVED_RESULTS_KEY,
  addSavedResult,
  loadSavedResults,
  removeSavedResult,
  toRelativeToolHref,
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
  it('存入後可讀回，含工具名、含參數還原連結、輸入條件摘要、日期與關鍵數字', () => {
    const s = fakeStorage();
    const r = addSavedResult(
      {
        toolName: '薪資實拿試算',
        href: '/tools/salary-calculator?salary=55000&bonus=2&pen=6',
        summary: '月薪 $55,000・年終 2 個月・自提 6%',
        metrics: [
          { label: '每月實拿', value: '$49,472' },
          { label: '整年總共', value: '$703,664' },
        ],
      },
      s,
      new Date('2026-12-18T03:00:00Z'),
    );
    expect(r).toBe('saved');
    const list = loadSavedResults(s);
    expect(list).toHaveLength(1);
    expect(list[0].toolName).toBe('薪資實拿試算');
    expect(list[0].href).toBe('/tools/salary-calculator?salary=55000&bonus=2&pen=6');
    expect(list[0].summary).toBe('月薪 $55,000・年終 2 個月・自提 6%');
    expect(list[0].date).toBe('2026-12-18T03:00:00.000Z');
    expect(list[0].metrics[0].value).toBe('$49,472');
  });

  it('toRelativeToolHref 保留查詢參數並將完整網址轉為站內相對路徑', () => {
    expect(
      toRelativeToolHref('https://taicalc.com/tools/birth-benefits-calculator?salary=52000&babies=2'),
    ).toBe('/tools/birth-benefits-calculator?salary=52000&babies=2');
    expect(toRelativeToolHref('/tools/retirement-combined-calculator?age=40&ret=65')).toBe(
      '/tools/retirement-combined-calculator?age=40&ret=65',
    );
    expect(toRelativeToolHref('//evil.example.com/x')).toBeUndefined();
  });

  it('同一工具同一組數字與條件不重複存；輸入條件不同則可另存', () => {
    const s = fakeStorage();
    const entry = {
      toolName: '房貸試算',
      href: '/tools/mortgage-calculator?amount=1000&years=30',
      summary: '貸款 1,000 萬・30 年期',
      metrics: [{ label: '月付', value: '30,000 元' }],
    };
    expect(addSavedResult(entry, s)).toBe('saved');
    expect(addSavedResult(entry, s)).toBe('exists');
    expect(
      addSavedResult(
        { ...entry, summary: '貸款 1,200 萬・40 年期', href: '/tools/mortgage-calculator?amount=1200&years=40' },
        s,
      ),
    ).toBe('saved');
    expect(loadSavedResults(s)).toHaveLength(2);
  });

  it('清理多餘換行與空白，避免 /track 明細斷行亂掉', () => {
    const s = fakeStorage();
    addSavedResult(
      {
        toolName: '年終獎金試算',
        summary: '年終總額   $120,000\n・投保 $50,600',
        metrics: [
          { label: '實拿\n年終', value: '$\n114,000' },
        ],
      },
      s,
    );
    const saved = loadSavedResults(s)[0];
    expect(saved.summary).toBe('年終總額 $120,000 ・投保 $50,600');
    expect(saved.metrics[0]).toEqual({ label: '實拿 年終', value: '$ 114,000' });
  });

  it('儲存被擋時回 failed，不假裝成功', () => {
    const s = {
      getItem: () => null,
      setItem: () => { throw new Error('blocked'); },
    };
    expect(addSavedResult({ toolName: 'x', metrics: [] }, s)).toBe('failed');
    expect(addSavedResult({ toolName: 'x', metrics: [] }, null)).toBe('failed');
  });

  it('刪除指定一筆，其餘保留；舊格式（無 href / summary）也讀得到', () => {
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

  it('元素形狀損毀逐筆丟棄，不拋錯（2026-12-28 稽核）', () => {
    const s = fakeStorage();
    s.map.set(SAVED_RESULTS_KEY, JSON.stringify([null, { toolName: 'x', date: '2026-12-28', metrics: 'abc' }, { toolName: '好', date: '2026-12-28', metrics: [{ label: 'a', value: '1' }, null] }, { toolName: '好2', date: '2026-12-28', metrics: [] }]));
    expect(loadSavedResults(s).map((r) => r.toolName)).toEqual(['好2']);
    expect(() => addSavedResult({ toolName: '新', metrics: [{ label: 'a', value: '1' }] }, s)).not.toThrow();
  });
});
