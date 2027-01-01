import { describe, expect, it } from 'vitest';
import { parseMoneyInput } from './moneyInput';

// 2026-12-28 巡檢第 5 組：四支投資工具金額欄 v-model.number 遇千分位逗號截斷
// （etf 股數填 10,000 實領變 $20、應 $19,578）。本測試鎖住正規化行為。
describe('parseMoneyInput', () => {
  it('千分位逗號不截斷', () => {
    expect(parseMoneyInput('10,000')).toBe(10000);
    expect(parseMoneyInput('1,000,000')).toBe(1000000);
    expect(parseMoneyInput('200,000')).toBe(200000);
  });
  it('全形數字與全形逗號', () => {
    expect(parseMoneyInput('１０，０００')).toBe(10000);
  });
  it('小數保留、空格去除', () => {
    expect(parseMoneyInput(' 1,234.5 ')).toBe(1234.5);
  });
  it('空值／負數／亂碼歸 0', () => {
    expect(parseMoneyInput('')).toBe(0);
    expect(parseMoneyInput('-500')).toBe(0);
    expect(parseMoneyInput('abc')).toBe(0);
    expect(parseMoneyInput(null)).toBe(0);
  });
  it('數字原樣（負數歸 0）', () => {
    expect(parseMoneyInput(10000)).toBe(10000);
    expect(parseMoneyInput(-1)).toBe(0);
  });
});

import { isMoneyInputIntermediate } from './moneyInput';
describe('巡檢 2027-01-01 第4組：逐字輸入小數點／負號不被吃掉', () => {
  it('打到小數點當下（900000.）是中間狀態，不可轉成整數吃掉小數點', () => {
    expect(isMoneyInputIntermediate('900000.')).toBe(true);
    expect(isMoneyInputIntermediate('1800.')).toBe(true);
    expect(isMoneyInputIntermediate('-')).toBe(true);
    expect(isMoneyInputIntermediate('-.')).toBe(true);
  });
  it('完整數字不是中間狀態，照常轉換', () => {
    expect(isMoneyInputIntermediate('900000.5')).toBe(false);
    expect(isMoneyInputIntermediate('-1')).toBe(false);
    expect(parseMoneyInput('900000.5')).toBe(900000.5);
    expect(parseMoneyInput('-1')).toBe(0);
  });
});
