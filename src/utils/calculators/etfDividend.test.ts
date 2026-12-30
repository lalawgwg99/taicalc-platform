import { describe, expect, it } from 'vitest';
import { calculateEtfDividend } from './etfDividend';

// 手算：0050 一張 1,000 股、每股配 1.6 元 → 配息 1,600，未滿 2 萬不扣補充保費。
describe('ETF 配息邊界（2026-12-30 巡檢）', () => {
  it('0050 一張配 1.6 元：實拿 1,600', () => {
    const r = calculateEtfDividend({ shares: 1000, dividendPerShare: 1.6, frequency: 2, price: 90 });
    expect(r.totalDividend).toBe(1600); expect(r.suppFee).toBe(0); expect(r.netDividend).toBe(1600);
  });
  it('配息次數異常值箝制為合法次數，不凍結、不放大', () => {
    const r = calculateEtfDividend({ shares: 1000, dividendPerShare: 1.6, frequency: 999999 });
    expect(r.annualDividend).toBe(1600);
  });
  it('超大股數／配息箝制後結果有限', () => {
    const r = calculateEtfDividend({ shares: 1e15, dividendPerShare: 1e6, frequency: 12, price: 1e9 });
    expect(Number.isFinite(r.annualNet)).toBe(true);
    expect(r.suppFee).toBe(211000);
  });
});
