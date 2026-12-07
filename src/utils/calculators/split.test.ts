import { describe, expect, it } from 'vitest';

import { computeSplitSettlement } from './split';

// 手算驗算：
// 案例 1：總額 1,200、3 人平分、A 先付 1,200 → B、C 各轉 A 400
// 案例 2：總額 1,200、權重 2/1/1、A 先付 1,200 → 應付 600/300/300，B、C 各轉 A 300
// 案例 3：總額 1,000、3 人平分、A 先付 1,000 → 應付 334/333/333（零頭 1 元由 A 多付），B、C 各轉 A 333
// 案例 4（未付店家）：總額 1,200、A 先付 600、B/C 0 → 應付各 400；B 先轉 A 200（A 結清），
//   B 餘額 200、C 400 直接付店家，未付 600（貪婪配對的分配，每人淨支出仍等於應付）
// 案例 5（多付 bug）：總額 1,200、A 付 1,000、B 付 1,200、C 付 0（已付合計 2,200，多付 1,000）
//   → 應付各 400；C 轉 B 400；店家找錢：B 400、A 600；overpaid = 1,000
// 案例 6（總額 0 但有人已付）：總額 0、A 付 500、B 付 0 → 店家找 A 500，overpaid = 500，不可顯示結清
// 案例 7（全結清）：總額 900、3 人各付 300 → 無轉帳，unpaid = overpaid = 0
describe('computeSplitSettlement', () => {
  it('案例 1：平分，B、C 各轉 A 400', () => {
    const r = computeSplitSettlement({
      grandTotal: 1200,
      mode: 'even',
      members: [
        { name: 'A', paid: 1200, weight: 1 },
        { name: 'B', paid: 0, weight: 1 },
        { name: 'C', paid: 0, weight: 1 },
      ],
    });
    expect(r.shares.map((s) => s.shouldPay)).toEqual([400, 400, 400]);
    expect(r.transactions).toEqual([
      { from: 'B', to: 'A', amount: 400 },
      { from: 'C', to: 'A', amount: 400 },
    ]);
    expect(r.unpaid).toBe(0);
    expect(r.overpaid).toBe(0);
    expect(r.remainder).toBeNull();
  });

  it('案例 2：權重 2/1/1，應付 600/300/300', () => {
    const r = computeSplitSettlement({
      grandTotal: 1200,
      mode: 'weighted',
      members: [
        { name: 'A', paid: 1200, weight: 2 },
        { name: 'B', paid: 0, weight: 1 },
        { name: 'C', paid: 0, weight: 1 },
      ],
    });
    expect(r.shares.map((s) => s.shouldPay)).toEqual([600, 300, 300]);
    expect(r.transactions).toEqual([
      { from: 'B', to: 'A', amount: 300 },
      { from: 'C', to: 'A', amount: 300 },
    ]);
  });

  it('案例 3：零頭 1 元由第一位成員多付，應付合計等於總額', () => {
    const r = computeSplitSettlement({
      grandTotal: 1000,
      mode: 'even',
      members: [
        { name: 'A', paid: 1000, weight: 1 },
        { name: 'B', paid: 0, weight: 1 },
        { name: 'C', paid: 0, weight: 1 },
      ],
    });
    expect(r.shares.map((s) => s.shouldPay)).toEqual([334, 333, 333]);
    expect(r.remainder).toEqual({ amount: 1, names: ['A'] });
    expect(r.transactions).toEqual([
      { from: 'B', to: 'A', amount: 333 },
      { from: 'C', to: 'A', amount: 333 },
    ]);
  });

  it('案例 4：已付不足，未付部分轉給店家', () => {
    const r = computeSplitSettlement({
      grandTotal: 1200,
      mode: 'even',
      members: [
        { name: 'A', paid: 600, weight: 1 },
        { name: 'B', paid: 0, weight: 1 },
        { name: 'C', paid: 0, weight: 1 },
      ],
    });
    expect(r.unpaid).toBe(600);
    expect(r.overpaid).toBe(0);
    expect(r.transactions).toEqual([
      { from: 'B', to: 'A', amount: 200 },
      { from: 'B', to: '店家', amount: 200 },
      { from: 'C', to: '店家', amount: 400 },
    ]);
  });

  it('案例 5：已付超過總額，多付部分由店家找錢給多付者', () => {
    const r = computeSplitSettlement({
      grandTotal: 1200,
      mode: 'even',
      members: [
        { name: 'A', paid: 1000, weight: 1 },
        { name: 'B', paid: 1200, weight: 1 },
        { name: 'C', paid: 0, weight: 1 },
      ],
    });
    expect(r.totalPaid).toBe(2200);
    expect(r.overpaid).toBe(1000);
    expect(r.unpaid).toBe(0);
    expect(r.transactions).toEqual([
      { from: 'C', to: 'B', amount: 400 },
      { from: '店家', to: 'B', amount: 400 },
      { from: '店家', to: 'A', amount: 600 },
    ]);
    // 每人淨支出 = 已付 − 收回 + 轉出，必須等於應付
    const net = new Map(r.shares.map((s) => [s.name, s.paid]));
    for (const tx of r.transactions) {
      if (net.has(tx.from)) net.set(tx.from, (net.get(tx.from) ?? 0) + tx.amount);
      if (net.has(tx.to)) net.set(tx.to, (net.get(tx.to) ?? 0) - tx.amount);
    }
    for (const s of r.shares) expect(net.get(s.name)).toBe(s.shouldPay);
  });

  it('案例 6：總額 0 但有人已付，店家全額找錢', () => {
    const r = computeSplitSettlement({
      grandTotal: 0,
      mode: 'even',
      members: [
        { name: 'A', paid: 500, weight: 1 },
        { name: 'B', paid: 0, weight: 1 },
      ],
    });
    expect(r.overpaid).toBe(500);
    expect(r.transactions).toEqual([{ from: '店家', to: 'A', amount: 500 }]);
  });

  it('案例 7：全結清無轉帳', () => {
    const r = computeSplitSettlement({
      grandTotal: 900,
      mode: 'even',
      members: [
        { name: 'A', paid: 300, weight: 1 },
        { name: 'B', paid: 300, weight: 1 },
        { name: 'C', paid: 300, weight: 1 },
      ],
    });
    expect(r.transactions).toEqual([]);
    expect(r.unpaid).toBe(0);
    expect(r.overpaid).toBe(0);
  });
});

describe('2026-12-07 稽核回歸', () => {
  it('權重 0 代表不用付（被請客），不轉成 1', () => {
    const r = computeSplitSettlement({ grandTotal: 1000, mode: 'weighted', members: [
      { name: 'A', paid: 1000, weight: 1 }, { name: 'B', paid: 0, weight: 0 },
    ] });
    expect(r.shares.map((s) => s.shouldPay)).toEqual([1000, 0]);
    expect(r.transactions).toEqual([]);
  });

  it('全員權重 0 退回均分', () => {
    const r = computeSplitSettlement({ grandTotal: 900, mode: 'weighted', members: [
      { name: 'A', paid: 900, weight: 0 }, { name: 'B', paid: 0, weight: 0 }, { name: 'C', paid: 0, weight: 0 },
    ] });
    expect(r.shares.map((s) => s.shouldPay)).toEqual([300, 300, 300]);
    expect(r.transactions).toHaveLength(2);
    expect(r.transactions.every((tx) => tx.amount === 300 && tx.to === 'A')).toBe(true);
  });

  it('負總額與負已付箝制為 0', () => {
    const r = computeSplitSettlement({ grandTotal: -1000, mode: 'even', members: [
      { name: 'A', paid: -500, weight: 1 }, { name: 'B', paid: 100, weight: 1 },
    ] });
    expect(r.grandTotal).toBe(0);
    expect(r.totalPaid).toBe(100);
    expect(r.overpaid).toBe(100);
    expect(r.transactions).toEqual([{ from: '店家', to: 'B', amount: 100 }]);
  });

  it('同名成員加序號，不出現自我轉帳', () => {
    const r = computeSplitSettlement({ grandTotal: 1000, mode: 'even', members: [
      { name: 'A', paid: 1000, weight: 1 }, { name: 'A', paid: 0, weight: 1 },
    ] });
    expect(r.shares.map((s) => s.name)).toEqual(['A', 'A #2']);
    expect(r.transactions).toEqual([{ from: 'A #2', to: 'A', amount: 500 }]);
  });
});
