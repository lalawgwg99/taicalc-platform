import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calculateStockTrade, stockTaxRate } from './stockTrade';
import { calculateLongTermInvesting, clampReturnRate } from './longTermInvesting';

/**
 * 2027-01-02 巡檢第 5 組（投資）回歸測試：
 * 1. 債券 ETF 證交稅停徵至 2036-12-31（證券交易稅條例第 2 條之 1，
 *    2026-12-30 公布修正）：賣出稅率 0，一般 ETF 0.1%、股票 0.3% 不變。
 * 2. 長期投資年化報酬可填負數（最低 -99%），正確算出虧損情境期末值。
 * 3. v-model.number 金額欄守門（總監分派第 10 項）：本組 4 支工具的
 *    金額／股數欄不得用 v-model.number（千分位逗號會截斷，10,000→10），
 *    只准小數／次數／人數欄保留 .number（allowlist 寫死，新增要審）。
 */
describe('債券 ETF 證交稅停徵', () => {
  const base = { buyPrice: 100, sellPrice: 105, qty: 1000, discount: 6, minFee: 20 };
  it('稅率：債券ETF 0、ETF 0.1%、一般 0.3%、當沖 0.15%', () => {
    expect(stockTaxRate('bond-etf')).toBe(0);
    expect(stockTaxRate('etf')).toBe(0.001);
    expect(stockTaxRate('common')).toBe(0.003);
    expect(stockTaxRate('daytrade')).toBe(0.0015);
  });
  it('手算：買100賣105各1000股6折，債券ETF稅0、淨損益4,826', () => {
    // 買費 floor(100,000×0.1425%×0.6)=85；賣費 floor(105,000×0.1425%×0.6)=89
    const bond = calculateStockTrade({ ...base, stockType: 'bond-etf' });
    expect(bond.tax).toBe(0);
    expect(bond.profit).toBe(4826);
    expect(calculateStockTrade({ ...base, stockType: 'etf' }).profit).toBe(4721);
    expect(calculateStockTrade({ ...base, stockType: 'common' }).profit).toBe(4511);
  });
});

describe('長期投資負報酬率可填', () => {
  const base = {
    principal: 500000, monthly: 10000, years: 20,
    feeRate: 0.3, inflation: 2, shockYear: 5, drawdown: 30, feeA: 1.5, feeB: 0.25,
  };
  it('報酬 -5%：期末帳面約 1,633,644、換算今天的錢約 1,099,395（手算）', () => {
    const r = calculateLongTermInvesting({ ...base, returnRate: -5 });
    expect(Math.round(r.result.nominalValue)).toBe(1633644);
    expect(Math.round(r.result.realValue)).toBe(1099395);
    expect(r.result.netRate).toBeCloseTo(-0.053, 10);
    expect(Number.isFinite(r.shockResult)).toBe(true);
    expect(Number.isFinite(r.feeGross)).toBe(true);
  });
  it('報酬低於 -99% 夾到 -99%，不出現負資產或 NaN', () => {
    expect(clampReturnRate(-150)).toBe(-99);
    expect(clampReturnRate(150)).toBe(100);
    const r = calculateLongTermInvesting({ ...base, returnRate: -150 });
    expect(Math.round(r.result.nominalValue)).toBe(29528);
    expect(r.result.nominalValue).toBeGreaterThanOrEqual(0);
  });
  it('輸入中間狀態（只打負號）視為 0，不爆版', () => {
    expect(clampReturnRate('-' as unknown as number)).toBe(0);
    expect(clampReturnRate(Number.NaN)).toBe(0);
  });
  it('正報酬不回歸：預設 6% 期末 5,900,277', () => {
    const r = calculateLongTermInvesting({ ...base, returnRate: 6 });
    expect(Math.round(r.result.nominalValue)).toBe(5900277);
  });
});

describe('v-model.number 金額欄守門（第5組4支）', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // 只准這些小數／次數／人數欄保留 .number；金額、股數、價格欄一律
  // v-model＋moneyInput 正規化（逗號不截斷）。
  const allowlist: Record<string, string[]> = {
    'src/components/calculators/StockCalculator.vue': ['settings.discount'],
    'src/components/calculators/EtfDividendCalculator.vue': ['frequency'],
    'src/components/calculators/DividendTaxCalculator.vue': ['dependents', 'salaryEarners'],
    'src/components/calculators/LongTermInvesting.vue': [
      'returnRate', 'feeRate', 'inflation', 'exchangeRate',
      'shockYear', 'drawdown', 'feeA', 'feeB',
    ],
  };
  for (const [file, allowed] of Object.entries(allowlist)) {
    it(`${file} 的 .number 只在 allowlist 內`, () => {
      const src = read(file);
      const found = [...src.matchAll(/v-model\.number="([^"]+)"/g)].map((m) => m[1]);
      expect(found.sort()).toEqual([...allowed].sort());
    });
  }
});
