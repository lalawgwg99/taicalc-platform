import { describe, expect, it } from 'vitest';
import { buildShareUrl, buildThreadsText, hasShareParams, MAX_SHARE_URL_LENGTH, readShareParams, THREADS_CTA } from './shareLink';

describe('buildShareUrl', () => {
  it('把輸入寫進參數，別人點開能重現', () => {
    const url = buildShareUrl('/tools/salary-calculator', [
      { key: 'salary', value: 45000 },
      { key: 'dep', value: 1 },
    ], { origin: 'https://taicalc.com' });
    expect(url).toBe('https://taicalc.com/tools/salary-calculator?salary=45000&dep=1');
  });

  it('空值不寫進連結', () => {
    const url = buildShareUrl('/tools/x', [
      { key: 'a', value: 1 },
      { key: 'b', value: '' },
      { key: 'c', value: null },
    ], { origin: '' });
    expect(url).toBe('/tools/x?a=1');
  });

  it('超過上限時從最後一欄開始捨棄，重要欄位留著', () => {
    const long = 'x'.repeat(500);
    const url = buildShareUrl('/tools/split-calculator', [
      { key: 'total', value: 3000 },
      { key: 'm', value: long },
      { key: 'fee', value: 10 },
      { key: 'mode', value: 'even' },
    ], { origin: 'https://taicalc.com', maxLength: 200 });
    expect(url.length).toBeLessThanOrEqual(MAX_SHARE_URL_LENGTH);
    expect(url).toContain('total=3000');
    expect(url).not.toContain('mode=even');
  });

  it('沒有瀏覽器時回相對路徑', () => {
    const url = buildShareUrl('/tools/x', [{ key: 'a', value: 1 }], { origin: '' });
    expect(url).toBe('/tools/x?a=1');
  });
});

describe('readShareParams', () => {
  const spec = {
    salary: { kind: 'number' as const, min: 0, max: 10000000 },
    months: { kind: 'int' as const, min: 0, max: 12 },
    summer: { kind: 'bool' as const },
    mode: { kind: 'enum' as const, allowed: ['total', 'monthly'] },
  };

  it('正常值讀回來，數字照實讀', () => {
    expect(readShareParams('?salary=45000&months=2', spec)).toEqual({ salary: 45000, months: 2 });
  });

  it('超出範圍箝制到邊界，不當掉', () => {
    expect(readShareParams('?salary=-5&months=99', spec)).toEqual({ salary: 0, months: 12 });
  });

  it('不是數字、空值直接忽略', () => {
    expect(readShareParams('?salary=abc&months=', spec)).toEqual({});
  });

  it('小數月數取整', () => {
    expect(readShareParams('?months=2.9', spec)).toEqual({ months: 2 });
  });

  it('bool 只認 1/0/true/false，其他忽略', () => {
    expect(readShareParams('?summer=1', spec)).toEqual({ summer: true });
    expect(readShareParams('?summer=0', spec)).toEqual({ summer: false });
    expect(readShareParams('?summer=yes', spec)).toEqual({});
  });

  it('enum 不在允許清單就忽略', () => {
    expect(readShareParams('?mode=hack', spec)).toEqual({});
    expect(readShareParams('?mode=monthly', spec)).toEqual({ mode: 'monthly' });
  });

  it('沒有問號前綴也能讀', () => {
    expect(readShareParams('salary=45000', spec)).toEqual({ salary: 45000 });
  });

  it('分帳連結來回：編碼再解碼，金額與模式一致', () => {
    const url = buildShareUrl('/tools/split-calculator', [
      { key: 'total', value: 3000 },
      { key: 'fee', value: 10 },
      { key: 'mode', value: 'weighted' },
    ], { origin: 'https://taicalc.com' });
    const back = readShareParams(new URL(url).search, {
      total: { kind: 'number', min: 0, max: 100000000 },
      fee: { kind: 'number', min: 0, max: 100 },
      mode: { kind: 'enum', allowed: ['even', 'weighted'] },
    });
    expect(back).toEqual({ total: 3000, fee: 10, mode: 'weighted' });
  });
});

describe('hasShareParams', () => {
  it('有任一分享參數就回 true', () => {
    expect(hasShareParams('?salary=45000', ['salary', 'dep'])).toBe(true);
    expect(hasShareParams('?foo=1', ['salary', 'dep'])).toBe(false);
    expect(hasShareParams('', ['salary'])).toBe(false);
  });
});

describe('buildThreadsText', () => {
  it('三行：體感句／結論句／固定句＋連結', () => {
    const url = 'https://taicalc.com/tools/electricity-calculator?kwh=400&sum=1';
    const text = buildThreadsText('夏天電費總是比想像中貴。', '一度電不是固定價，用越多、單價越高。', url);
    const lines = text.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('夏天電費總是比想像中貴。');
    expect(lines[1]).toBe('一度電不是固定價，用越多、單價越高。');
    expect(lines[2]).toBe(`${THREADS_CTA}：${url}`);
  });

  it('第三行固定句不含建議字眼', () => {
    expect(THREADS_CTA).toBe('我在 TaiCalc 算的，換你的數字試試');
    expect(THREADS_CTA).not.toContain('應該');
  });
});
