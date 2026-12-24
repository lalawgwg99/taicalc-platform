import { describe, expect, it } from 'vitest';
import { compareSnowballAvalanche, MAX_MONTHS, type SnowballDebtInput } from './debtSnowball';

// 預設範例：信用卡循環 150,000／15%／3,000；信貸 60,000／8%／5,000；車貸 300,000／5%／8,000；每月多還 5,000。
// 餘額最小（信貸）與利率最高（卡費）不是同一筆，兩法分叉：雪崩省利息、雪球第一筆早還清。
const exampleDebts: SnowballDebtInput[] = [
  { name: '信用卡循環', balance: 150000, annualRate: 15, minPayment: 3000 },
  { name: '信用貸款', balance: 60000, annualRate: 8, minPayment: 5000 },
  { name: '車貸', balance: 300000, annualRate: 5, minPayment: 8000 },
];

// 結果相同範例：卡費餘額改 80,000、信貸餘額改 200,000——餘額最小（卡費）與利率最高（卡費）是同一筆，兩法順序相同、結果一致。
const sameResultDebts: SnowballDebtInput[] = [
  { name: '信用卡循環', balance: 80000, annualRate: 15, minPayment: 3000 },
  { name: '信用貸款', balance: 200000, annualRate: 8, minPayment: 5000 },
  { name: '車貸', balance: 300000, annualRate: 5, minPayment: 8000 },
];

describe('debtSnowball 引擎', () => {
  it('預設範例：27 個月、雪球總利息 46,077 元，各筆 19／7／27 個月還清', () => {
    const result = compareSnowballAvalanche(exampleDebts, 5000);
    // 人工驗算：雪球先攻信貸（60,000 元、每月 5,000 最低＋5,000 多還，對 400 元利息），約 7 個月還清；
    // 接手卡費（150,000 元、每月 13,000 元，對約 1,875 元利息），約 19 個月還清；車貸最後每月 21,000 元，27 個月收尾。
    expect(result.snowball.months).toBe(27);
    expect(result.snowball.totalInterest).toBe(46077);
    expect(result.snowball.totalPaid).toBe(556077);
    expect(result.snowball.payoffMonths).toEqual([19, 7, 27]);
    expect(result.snowball.exceededLimit).toBe(false);
    expect(result.snowball.growingDebts).toEqual([]);
  });

  it('預設範例：兩法分叉，雪崩省 1,362 元利息，雪球第一筆早 6 個月還清', () => {
    const result = compareSnowballAvalanche(exampleDebts, 5000);
    expect(result.identical).toBe(false);
    expect(result.snowball.months).toBe(27);
    expect(result.snowball.totalInterest).toBe(46077);
    expect(result.avalanche.months).toBe(27);
    expect(result.avalanche.totalInterest).toBe(44715);
    expect(result.avalanche.payoffMonths).toEqual([18, 13, 27]);
    expect(result.interestSaved).toBe(1362);
    expect(result.firstPayoffGapMonths).toBe(6);
  });

  it('結果相同範例：31 個月、總利息 50,291 元，兩法順序相同、結果完全一致', () => {
    const result = compareSnowballAvalanche(sameResultDebts, 5000);
    expect(result.snowball.months).toBe(31);
    expect(result.snowball.totalInterest).toBe(50291);
    expect(result.snowball.totalPaid).toBe(630291);
    expect(result.snowball.payoffMonths).toEqual([11, 24, 31]);
    expect(result.identical).toBe(true);
    expect(result.interestSaved).toBe(0);
    expect(result.firstPayoffGapMonths).toBe(0);
    expect(result.avalanche.months).toBe(result.snowball.months);
    expect(result.avalanche.totalInterest).toBe(result.snowball.totalInterest);
    expect(result.avalanche.totalPaid).toBe(result.snowball.totalPaid);
    expect(result.avalanche.payoffMonths).toEqual(result.snowball.payoffMonths);
  });

  it('雪崩總利息永遠不比雪球多（多組合成皆成立）', () => {
    const cases: Array<{ debts: SnowballDebtInput[]; extra: number }> = [
      { debts: exampleDebts, extra: 5000 },
      { debts: exampleDebts, extra: 0 },
      { debts: exampleDebts, extra: 20000 },
      {
        debts: [
          { name: 'A', balance: 50000, annualRate: 20, minPayment: 2000 },
          { name: 'B', balance: 50000, annualRate: 3, minPayment: 2000 },
          { name: 'C', balance: 120000, annualRate: 12, minPayment: 4000 },
        ],
        extra: 3000,
      },
      {
        debts: [
          { name: 'A', balance: 10000, annualRate: 15, minPayment: 1000 },
          { name: 'B', balance: 90000, annualRate: 6, minPayment: 3000 },
          { name: 'C', balance: 90000, annualRate: 18, minPayment: 3000 },
          { name: 'D', balance: 200000, annualRate: 4, minPayment: 6000 },
        ],
        extra: 8000,
      },
    ];
    for (const { debts, extra } of cases) {
      const result = compareSnowballAvalanche(debts, extra);
      expect(result.avalanche.totalInterest).toBeLessThanOrEqual(result.snowball.totalInterest);
      expect(result.snowball.exceededLimit).toBe(false);
      expect(result.avalanche.exceededLimit).toBe(false);
    }
  });

  it('雪球第一筆還清月永遠不比雪崩晚', () => {
    const result = compareSnowballAvalanche(exampleDebts, 5000);
    const firstSnowball = Math.min(...result.snowball.payoffMonths.filter((m): m is number => m !== null));
    const firstAvalanche = Math.min(...result.avalanche.payoffMonths.filter((m): m is number => m !== null));
    expect(firstSnowball).toBe(7);
    expect(firstAvalanche).toBe(13);
    expect(firstSnowball).toBeLessThanOrEqual(firstAvalanche);
  });

  it('還款順序：預設範例雪球先還信貸、雪崩先還卡費；結果相同範例兩法相同', () => {
    const example = compareSnowballAvalanche(exampleDebts, 5000);
    expect(example.snowballOrder).toEqual(['信用貸款', '信用卡循環', '車貸']);
    expect(example.avalancheOrder).toEqual(['信用卡循環', '信用貸款', '車貸']);
    const sameResult = compareSnowballAvalanche(sameResultDebts, 5000);
    expect(sameResult.snowballOrder).toEqual(['信用卡循環', '信用貸款', '車貸']);
    expect(sameResult.avalancheOrder).toEqual(['信用卡循環', '信用貸款', '車貸']);
  });

  it('只有一筆債務：兩法結果相同', () => {
    const result = compareSnowballAvalanche(
      [{ name: '信貸', balance: 100000, annualRate: 12, minPayment: 10000 }],
      0,
    );
    expect(result.identical).toBe(true);
    expect(result.snowball.months).toBeGreaterThan(0);
    expect(result.snowball.payoffMonths).toEqual([result.snowball.months]);
    expect(result.snowball.totalPaid).toBe(100000 + result.snowball.totalInterest);
  });

  it('最低應繳付不出利息：標出成長債務；完全付不出時 600 個月上限明確警告', () => {
    const growing = compareSnowballAvalanche(
      [{ name: '信用卡循環', balance: 100000, annualRate: 15, minPayment: 1000 }],
      0,
    );
    // 首月利息 1,250 元＞最低應繳 1,000 元，餘額越滾越大，600 個月也還不完
    expect(growing.snowball.growingDebts).toEqual(['信用卡循環']);
    expect(growing.snowball.exceededLimit).toBe(true);
    expect(growing.snowball.months).toBe(MAX_MONTHS);
    expect(growing.snowball.payoffMonths).toEqual([null]);
  });

  it('利率 0、最低應繳 0：利息為 0，不可誤報「付不出利息、越滾越大」', () => {
    const result = compareSnowballAvalanche(
      [{ name: '親友借款', balance: 100000, annualRate: 0, minPayment: 0 }],
      5000,
    );
    expect(result.snowball.growingDebts).toEqual([]);
    expect(result.avalanche.growingDebts).toEqual([]);
    expect(result.snowball.months).toBe(20);
    expect(result.snowball.totalInterest).toBe(0);
  });

  it('最低應繳為 0 的筆數：多還金額仍會輪到它，不會卡死', () => {
    const result = compareSnowballAvalanche(
      [
        { name: '信用卡循環', balance: 20000, annualRate: 15, minPayment: 0 },
        { name: '信貸', balance: 50000, annualRate: 8, minPayment: 5000 },
      ],
      5000,
    );
    expect(result.snowball.exceededLimit).toBe(false);
    expect(result.snowball.months).toBeGreaterThan(0);
    expect(result.snowball.payoffMonths.every((m) => m !== null)).toBe(true);
  });

  it('餘額為 0 的筆數不參與計算', () => {
    const result = compareSnowballAvalanche(
      [
        { name: '已還清', balance: 0, annualRate: 15, minPayment: 0 },
        { name: '信貸', balance: 60000, annualRate: 8, minPayment: 5000 },
      ],
      1000,
    );
    expect(result.snowball.payoffMonths).toEqual([null, result.snowball.months]);
    expect(result.snowball.totalPaid).toBe(60000 + result.snowball.totalInterest);
  });
});

describe('巡檢回歸 2026-12-16', () => {
  it('每月多還為 NaN（清空欄位）不卡死、不產生 NaN 結果', () => {
    const result = compareSnowballAvalanche(
      [{ name: '信貸', balance: 60000, annualRate: 8, minPayment: 5000 }],
      Number.NaN,
    );
    expect(result.snowball.exceededLimit).toBe(false);
    expect(Number.isFinite(result.snowball.totalInterest)).toBe(true);
    expect(result.snowball.payoffMonths[0]).toBe(result.snowball.months);
  });
});
