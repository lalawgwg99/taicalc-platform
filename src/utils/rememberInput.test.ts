import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllRemembered,
  clearRemembered,
  createSaveGate,
  loadRemembered,
  REMEMBER_PREFIX,
  saveRemembered,
  storageAvailable,
  summarizeRemembered,
} from './rememberInput';

/** node 環境沒有 localStorage，用記憶體版代替（行為與瀏覽器一致）。 */
function memoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    key(i: number) {
      return [...store.keys()][i] ?? null;
    },
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  } as Storage;
}

const SALARY_SPEC = {
  salary: { kind: 'number' as const, min: 0, max: 10000000 },
  bonus: { kind: 'number' as const, min: 0, max: 24 },
  pen: { kind: 'number' as const, min: 0, max: 6 },
  dep: { kind: 'int' as const, min: 0, max: 3 },
  status: { kind: 'enum' as const, allowed: ['single', 'married'] },
};

describe('storageAvailable', () => {
  it('localStorage 能用時回 true', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(storageAvailable()).toBe(true);
  });

  it('localStorage 拋錯時（無痕／LINE 內建瀏覽器）回 false、不拋錯', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {},
    });
    expect(storageAvailable()).toBe(false);
  });
});

describe('saveRemembered / loadRemembered', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
  });

  it('存了再讀，數字原樣回來', () => {
    saveRemembered('salary', { salary: 45000, bonus: 2, pen: 0, dep: 1 }, 2026);
    const got = loadRemembered('salary', SALARY_SPEC, { currentRateYear: 2026 });
    expect(got?.values).toEqual({ salary: 45000, bonus: 2, pen: 0, dep: 1 });
    expect(got?.rateYear).toBe(2026);
    expect(got?.rateChanged).toBe(false);
  });

  it('布林/陣列/null 異形值不當數字還原（2026-12-28 稽核）', () => {
    saveRemembered('salary', { salary: true, bonus: null, pen: [], dep: 1 });
    const got = loadRemembered('salary', SALARY_SPEC);
    expect(got?.values).toEqual({ dep: 1 });
  });

  it('沒存過回 null，工具留著預設值', () => {
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
  });

  it('存檔壞掉（JSON 解析失敗）回 null、不當掉', () => {
    localStorage.setItem(`${REMEMBER_PREFIX}salary`, '{壞掉');
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
  });

  it('竄改值被箝制或忽略：超過上限的扣回上限、不是數字的丟掉、列舉外的丟掉', () => {
    saveRemembered('salary', { salary: 999999999, bonus: 'abc', pen: 200, dep: 99, status: 'other' });
    const got = loadRemembered('salary', SALARY_SPEC);
    expect(got?.values.salary).toBe(10000000);
    expect(got?.values).not.toHaveProperty('bonus');
    expect(got?.values.pen).toBe(6);
    expect(got?.values.dep).toBe(3);
    expect(got?.values).not.toHaveProperty('status');
  });

  it('整數欄位無條件捨去小數', () => {
    saveRemembered('salary', { dep: 2.9 });
    expect(loadRemembered('salary', SALARY_SPEC)?.values.dep).toBe(2);
  });

  it('全部欄位都不合格回 null', () => {
    saveRemembered('salary', { bonus: 'abc', status: 'other' });
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
  });

  it('localStorage 不可用時存取都靜默、不拋錯', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('denied');
      },
      getItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
      key: () => null,
      length: 0,
    });
    expect(() => saveRemembered('salary', { salary: 1 })).not.toThrow();
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
    expect(() => clearRemembered('salary')).not.toThrow();
  });
});

describe('2027 費率年份', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
  });

  it('存檔年份與當下年份不同時 rateChanged 為 true，數字照樣沿用', () => {
    saveRemembered('salary', { salary: 45000 }, 2026);
    const got = loadRemembered('salary', SALARY_SPEC, { currentRateYear: 2027 });
    expect(got?.rateChanged).toBe(true);
    expect(got?.values.salary).toBe(45000);
  });

  it('年份相同時 rateChanged 為 false', () => {
    saveRemembered('salary', { salary: 45000 }, 2027);
    expect(loadRemembered('salary', SALARY_SPEC, { currentRateYear: 2027 })?.rateChanged).toBe(false);
  });

  it('舊版存檔沒有年份時不誤判 rateChanged', () => {
    localStorage.setItem(`${REMEMBER_PREFIX}salary`, JSON.stringify({ v: 1, values: { salary: 45000 } }));
    expect(loadRemembered('salary', SALARY_SPEC, { currentRateYear: 2027 })?.rateChanged).toBe(false);
  });
});

describe('舊版 key 搬家', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
  });

  it('舊 key 讀到就搬到新 key、刪掉舊 key，數字不丟', () => {
    localStorage.setItem('taicalc_salary_inputs', JSON.stringify({ salary: 45000, bonus: 2 }));
    const got = loadRemembered('salary', SALARY_SPEC, {
      legacyKey: 'taicalc_salary_inputs',
      currentRateYear: 2026,
    });
    expect(got?.values).toEqual({ salary: 45000, bonus: 2 });
    expect(localStorage.getItem(`${REMEMBER_PREFIX}salary`)).toContain('45000');
    expect(localStorage.getItem('taicalc_salary_inputs')).toBeNull();
  });

  it('新 key 優先，舊 key 有東西也不覆蓋', () => {
    saveRemembered('salary', { salary: 60000 });
    localStorage.setItem('taicalc_salary_inputs', JSON.stringify({ salary: 45000 }));
    expect(loadRemembered('salary', SALARY_SPEC, { legacyKey: 'taicalc_salary_inputs' })?.values.salary).toBe(60000);
    expect(localStorage.getItem('taicalc_salary_inputs')).not.toBeNull();
  });

  it('舊 key 內容壞掉時回 null、不影響新 key', () => {
    localStorage.setItem('taicalc_salary_inputs', '{壞掉');
    expect(loadRemembered('salary', SALARY_SPEC, { legacyKey: 'taicalc_salary_inputs' })).toBeNull();
  });
});

describe('clearRemembered / clearAllRemembered', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
  });

  it('清掉一支工具後再讀回 null，其他工具不受影響', () => {
    saveRemembered('salary', { salary: 45000 });
    saveRemembered('electricity', { kwh: 400 });
    clearRemembered('salary');
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
    expect(loadRemembered('electricity', { kwh: { kind: 'number' as const } })?.values.kwh).toBe(400);
  });

  it('清掉時連舊版 key 一起清，避免舊數字下次搬回來', () => {
    localStorage.setItem('taicalc_salary_inputs', JSON.stringify({ salary: 45000 }));
    clearRemembered('salary', 'taicalc_salary_inputs');
    expect(localStorage.getItem('taicalc_salary_inputs')).toBeNull();
  });

  it('clearAllRemembered 只清 taicalc:last: 開頭的 key', () => {
    saveRemembered('salary', { salary: 45000 });
    localStorage.setItem('other_app_key', 'keep');
    clearAllRemembered();
    expect(loadRemembered('salary', SALARY_SPEC)).toBeNull();
    expect(localStorage.getItem('other_app_key')).toBe('keep');
  });
});

describe('createSaveGate', () => {
  it('程式改動跳過一次存檔，之後使用者輸入正常存', () => {
    const gate = createSaveGate();
    gate.beginProgrammatic();
    expect(gate.shouldSave()).toBe(false);
    expect(gate.shouldSave()).toBe(true);
  });

  it('程式改動沒觸發 watcher 時，sync() 對齊、不誤跳下一次輸入', () => {
    const gate = createSaveGate();
    gate.beginProgrammatic();
    gate.sync();
    expect(gate.shouldSave()).toBe(true);
  });

  it('沒程式改動時每次都存', () => {
    const gate = createSaveGate();
    expect(gate.shouldSave()).toBe(true);
    expect(gate.shouldSave()).toBe(true);
  });
});

describe('summarizeRemembered', () => {
  it('組成「月薪 45,000、年終 2 個月」', () => {
    expect(
      summarizeRemembered([
        { label: '月薪', value: 45000 },
        { label: '年終', value: 2, format: (v) => `${v} 個月` },
      ]),
    ).toBe('月薪 45,000、年終 2 個月');
  });

  it('空值欄位跳過，全部空就回空字串（工具不顯示提示）', () => {
    expect(summarizeRemembered([{ label: '月薪', value: null }, { label: '年終', value: '' }])).toBe('');
    expect(summarizeRemembered([{ label: '每月', value: 400, format: (v) => `${v} 度` }])).toBe('每月 400 度');
  });

  it('json 欄位（如分帳成員數）用自訂格式', () => {
    expect(summarizeRemembered([{ label: '總額', value: 3600 }, { label: '共', value: 4, format: (v) => `${v} 人` }])).toBe(
      '總額 3,600、共 4 人',
    );
  });
});
