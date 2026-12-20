import { describe, expect, it } from 'vitest';
import {
  calculateStockBreakeven,
  calculateStockDca,
  calculateStockTrade,
} from './stockTrade';
import { calculateEtfDividend } from './etfDividend';
import { calculateLongTermInvesting, feeCompareFutureValue } from './longTermInvesting';
import { calculateOverseasCardRows } from './overseasCard';

// 黃金測試（抽純函式批次 B）：stock／etf-dividend／long-term-investing／overseas-card
// 四支原無純函式工具，計算邏輯自元件抽出後以手算黃金值鎖定，行為零改變。
// 每組數字皆手算驗證（推導寫在各 describe 上方），不是抄程式輸出。

// ── stock（預設 6 折、最低手續費 20 元）─────────────────────────────
// 手續費＝金額 × 0.1425% × 0.6 無條件捨去，低於 20 元以 20 元計。
// 買 100 × 1000 股：買進 100,000，手續費 floor(85.5)＝85，成本 100,085。
// 賣 105 × 1000 股：賣出 105,000，手續費 floor(89.775)＝89。
// - 一般稅 0.3%：稅 315，損益 105,000−89−315−100,085＝4,511；
//   報酬率 4,511÷100,085＝4.507…% → 4.51。
// - ETF 稅 0.1%：稅 105，損益 105,000−89−105−100,085＝4,721。
// - 當沖稅 0.15%：稅 floor(157.5)＝157，損益 105,000−89−157−100,085＝4,669。
// 小額最低費：買 10 × 100 股＝1,000，手續費 max(20, floor(0.855))＝20，成本 1,020；
// 賣 11 × 100 股＝1,100，手續費 20、稅 floor(3.3)＝3，損益 1,100−20−3−1,020＝57。
// 損益兩平（買 100 × 1000 股、一般）：賣 100.48 → 100,480−85−301＝100,094 ≥ 成本
// 100,085；賣 100.47 → 100,470−85−301＝100,084 < 成本，故兩平價 100.48。
// 均價：100×1000（成本 100,085）＋95×1000（95,000＋floor(81.225)＝95,081）
// ＝總成本 195,166、2,000 股、均價 97.583。
describe('stockTrade 黃金值', () => {
  it('一般：買100賣105×1000股，profit 4511', () => {
    const r = calculateStockTrade({ buyPrice: 100, sellPrice: 105, qty: 1000 });
    expect(r.profit).toBe(4511);
    expect(r.roi).toBe('4.51');
    expect(r.totalBuyCost).toBe(100085);
    expect(r.totalSellRevenue).toBe(104596);
    expect(r.totalFee).toBe(174);
    expect(r.tax).toBe(315);
  });

  it('ETF 型：稅 0.1%，profit 4721', () => {
    const r = calculateStockTrade({ buyPrice: 100, sellPrice: 105, qty: 1000, stockType: 'etf' });
    expect(r.tax).toBe(105);
    expect(r.profit).toBe(4721);
  });

  it('當沖：稅 0.15% 無條件捨去，profit 4669', () => {
    const r = calculateStockTrade({ buyPrice: 100, sellPrice: 105, qty: 1000, stockType: 'daytrade' });
    expect(r.tax).toBe(157);
    expect(r.profit).toBe(4669);
  });

  it('小額最低手續費：買10賣11×100股，買賣各收 20 元，profit 57', () => {
    const r = calculateStockTrade({ buyPrice: 10, sellPrice: 11, qty: 100 });
    expect(r.totalFee).toBe(40);
    expect(r.tax).toBe(3);
    expect(r.profit).toBe(57);
  });

  it('邊界：0 股不收最低費 profit 0；損益兩平 100.48；均價 97.583', () => {
    const zero = calculateStockTrade({ buyPrice: 100, sellPrice: 105, qty: 0 });
    expect(zero.profit).toBe(0);
    expect(zero.totalFee).toBe(0);
    expect(zero.roi).toBe('0.00');
    expect(calculateStockBreakeven({ buyPrice: 100, qty: 1000 })).toBe(100.48);
    const dca = calculateStockDca([
      { price: 100, qty: 1000 },
      { price: 95, qty: 1000 },
    ]);
    expect(dca.totalQty).toBe(2000);
    expect(dca.totalCost).toBe(195166);
    expect(dca.avgPrice).toBeCloseTo(97.583, 10);
    expect(dca.breakeven).toBe(97.97);
  });
});

// ── etf-dividend（補充保費 2.11%，單次滿 2 萬才扣，計費上限 1,000 萬）──
// 1000 股 × 1.5 元＝1,500，未達門檻不扣，季配一年 1,500×4＝6,000。
// 20000 股 × 1 元＝20,000，剛好達門檻：補充保費 20,000×2.11%＝422，實拿 19,578。
// 19999 股 × 1 元＝19,999，差 1 元未達門檻，不扣。
// 上限：10,000,000 股 × 2 元＝20,000,000，計費以 10,000,000 封頂：
// 補充保費 10,000,000×2.11%＝211,000（不是 422,000），實拿 19,789,000。
// 配息率：股價 30 元、每股年配 1.5×4＝6 元，6÷30＝20.00%；總市值 1000×30＝30,000。
describe('etfDividend 黃金值', () => {
  it('1000股×1.5元季配：net 1500、年 6000', () => {
    const r = calculateEtfDividend({ shares: 1000, dividendPerShare: 1.5, frequency: 4, price: 30 });
    expect(r.totalDividend).toBe(1500);
    expect(r.suppFee).toBe(0);
    expect(r.netDividend).toBe(1500);
    expect(r.annualDividend).toBe(6000);
    expect(r.annualNet).toBe(6000);
    expect(r.annualYield).toBe('20.00');
    expect(r.totalValue).toBe(30000);
  });

  it('20000股×1元剛達門檻：補充保費 422', () => {
    const r = calculateEtfDividend({ shares: 20000, dividendPerShare: 1, frequency: 1 });
    expect(r.totalDividend).toBe(20000);
    expect(r.suppFee).toBe(422);
    expect(r.netDividend).toBe(19578);
    expect(r.annualYield).toBeNull();
  });

  it('19999股×1元差1元未達門檻：不扣', () => {
    const r = calculateEtfDividend({ shares: 19999, dividendPerShare: 1, frequency: 1 });
    expect(r.totalDividend).toBe(19999);
    expect(r.suppFee).toBe(0);
    expect(r.netDividend).toBe(19999);
  });

  it('計費上限：配息 2000 萬，補充保費封頂 211000', () => {
    const r = calculateEtfDividend({ shares: 10000000, dividendPerShare: 2, frequency: 1 });
    expect(r.totalDividend).toBe(20000000);
    expect(r.suppFee).toBe(211000);
    expect(r.netDividend).toBe(19789000);
  });
});

// ── long-term-investing（有效年利率，月利率 (1+r)^(1/12)−1）──────────
// 本金 50 萬、月投 1 萬、20 年、報酬 6%、費用 0.3% → 淨報酬 5.7%。
// 閉式手算：1.057^20≈3.030399，月利率 1.057^(1/12)−1≈0.46302%。
// 期末＝500,000×3.030399 ＋ 10,000×(3.030399−1)÷0.0046302
//     ≈1,515,199 ＋ 4,385,077 ＝ 5,900,277（精確 5,900,276.72）。
// 總投入＝500,000＋10,000×240＝2,900,000。
// 實質（通膨 2%）：5,900,276.72÷1.02^20（1.485947）≈3,970,717。
// 費用吃掉＝無費用（6%）期末 − 淨（5.7%）期末 ≈ 237,677。
// 0 報酬：月投 1 萬 × 120 個月＝1,200,000，複利增益 0。
// 費用 A/B 驗證（2026-12-20 巡檢口徑）：本金 100 萬、月投 1 萬、報酬 7%、
// 30 年、費率 1.5%（淨 5.5%）→ 13,893,208；費率 0.25%（淨 6.75%）
// → 18,265,719；差額 4,372,511。
describe('longTermInvesting 黃金值', () => {
  it('本金50萬月投1萬20年報酬6費用0.3通膨2：nominal 約 5900277', () => {
    const r = calculateLongTermInvesting({
      principal: 500000, monthly: 10000, years: 20,
      returnRate: 6, feeRate: 0.3, inflation: 2,
      shockYear: 5, drawdown: 30, feeA: 1.5, feeB: 0.25,
    });
    expect(r.result.netRate).toBeCloseTo(0.057, 12);
    expect(r.result.contributions).toBe(2900000);
    expect(Math.round(r.result.nominalValue)).toBe(5900277);
    expect(Math.round(r.result.realValue)).toBe(3970717);
    expect(Math.round(r.result.feeImpact)).toBe(237677);
    expect(r.shockResult).toBeLessThan(r.result.realValue);
    expect(r.feeDiffAB).toBeGreaterThan(0);
  });

  it('0報酬月投1萬10年：nominal 1200000，複利增益 0', () => {
    const r = calculateLongTermInvesting({
      principal: 0, monthly: 10000, years: 10,
      returnRate: 0, feeRate: 0, inflation: 0,
    });
    expect(r.result.nominalValue).toBe(1200000);
    expect(r.result.contributions).toBe(1200000);
    expect(r.result.realValue).toBe(1200000);
    expect(r.result.compoundGain).toBe(0);
  });

  it('費用A/B閉式：淨5.5%→13893208、淨6.75%→18265719、差 4372511', () => {
    const a = feeCompareFutureValue({ principal: 1000000, monthly: 10000, ratePct: 5.5, years: 30 });
    const b = feeCompareFutureValue({ principal: 1000000, monthly: 10000, ratePct: 6.75, years: 30 });
    expect(Math.round(a)).toBe(13893208);
    expect(Math.round(b)).toBe(18265719);
    expect(Math.round(b - a)).toBe(4372511);
  });

  it('邊界：年數箝制主流程60／比較50；全0輸入期末 0', () => {
    const capped = calculateLongTermInvesting({
      principal: 0, monthly: 0, years: 100, returnRate: 6, feeRate: 0.3, inflation: 2,
    });
    expect(capped.calcYears).toBe(60);
    expect(capped.compareYears).toBe(50);
    expect(capped.result.nominalValue).toBe(0);
    expect(capped.result.realValue).toBe(0);
  });
});

// ── overseas-card（手續費率 1.5%，回饋／手續費各自四捨五入到元）──────
// 日本 50,000：最佳一卡通聯名卡 3.5% 回饋 1,750 − 手續費 750 ＝ 淨 1,000（淨率 2.0%）；
// 日本列全部 10 張（不限國家 6 ＋ 日韓／日本限定 4）。
// 其他國家 50,000：只列不限國家 6 張，最佳 Richart 3.3% 回饋 1,650 − 750 ＝ 900。
// 泰國 50,000：不限國家 6 ＋ J 卡（日韓泰）＝7 張，最佳仍 Richart 900。
// 0 金額：每張回饋／手續費／淨回饋皆 0；負金額箝制為 0，同樣全 0。
describe('overseasCard 黃金值', () => {
  it('50000日本：最佳一卡通聯名卡 net 1000，共10張', () => {
    const rows = calculateOverseasCardRows({ amount: 50000, destination: 'jp', feeRate: 1.5 });
    expect(rows).toHaveLength(10);
    expect(rows[0].name).toBe('一卡通聯名卡');
    expect(rows[0].rebate).toBe(1750);
    expect(rows[0].fee).toBe(750);
    expect(rows[0].net).toBe(1000);
    expect(rows[0].netRate).toBeCloseTo(2.0, 10);
  });

  it('50000其他國家：最佳 Richart net 900，只列不限國家6張', () => {
    const rows = calculateOverseasCardRows({ amount: 50000, destination: 'other', feeRate: 1.5 });
    expect(rows).toHaveLength(6);
    expect(rows[0].name).toBe('Richart 卡（玩旅刷）');
    expect(rows[0].net).toBe(900);
    expect(rows.every((r) => r.scopes.includes('global'))).toBe(true);
  });

  it('50000泰國：7張（多J卡），最佳仍 900', () => {
    const rows = calculateOverseasCardRows({ amount: 50000, destination: 'th', feeRate: 1.5 });
    expect(rows).toHaveLength(7);
    expect(rows[0].net).toBe(900);
    expect(rows.some((r) => r.name === 'J 卡')).toBe(true);
  });

  it('邊界：0金額與負金額箝制，net 全 0', () => {
    const zero = calculateOverseasCardRows({ amount: 0, destination: 'jp', feeRate: 1.5 });
    expect(zero[0].net).toBe(0);
    expect(zero.every((r) => r.net === 0 && r.rebate === 0 && r.fee === 0)).toBe(true);
    const negative = calculateOverseasCardRows({ amount: -50000, destination: 'jp', feeRate: 1.5 });
    expect(negative.every((r) => r.net === 0)).toBe(true);
  });
});
