import { describe, expect, it } from 'vitest';

import {
  IPO_FIXED_FEE,
  calculateBreakEvenSellPrice,
  calculateExpectedValue,
  calculateIpoLottery,
  calculateLoseLoss,
  calculateOpportunityCost,
  calculatePrepaidAmount,
  calculateSellFee,
  calculateSellTax,
  calculateSpread,
  calculateWinProfit,
  getVerdict,
} from './ipoLottery';

// 手算驗算（2026-12-24 巡檢修正：未中籤退 50 元郵寄工本費、僅 20 元處理費不退，
// 證交所公開申購作業核實；中籤損益加扣賣出手續費 0.1425%×6 折與證交稅 0.3%，元以下捨去）：
// 案例 1 熱門檔（漢測，承銷價 2,250、賣出 4,730、中籤率 0.29%）：
//   預扣 2,250,070；機會成本 616；價差 2,480,000；
//   賣出手續費 floor(4,730,000×0.1425%×0.6)=4,044；證交稅 floor(4,730,000×0.3%)=14,190；
//   中籤損益 2,480,000−70−4,044−14,190−616＝2,461,080；未中籤損失 20＋616＝636；
//   期望值 0.29%×2,461,080−99.71%×636＝7,137.13−634.16＝6,503
// 案例 2 破發檔（巨虹，承銷價 45.6、賣出 33.1、中籤率 10%）：
//   預扣 45,670；機會成本 13；價差 −12,500；手續費 floor(33,100×0.1425%×0.6)=28；
//   證交稅 floor(33,100×0.3%)=99；中籤損益 −12,500−70−28−99−13＝−12,710；
//   未中籤損失 33；期望值 10%×(−12,710)−90%×33＝−1,271−29.7＝−1,301
// 案例 3 一般檔（承銷價 100、賣出 110、中籤率 3%）：
//   機會成本 27；價差 10,000；手續費 94；證交稅 330；
//   中籤損益 10,000−70−94−330−27＝9,479；未中籤損失 47；
//   期望值 3%×9,479−97%×47＝284.37−45.59＝239
// 案例 4 邊際偏負（承銷價 100、賣出 101、中籤率 1%）：
//   價差 1,000；手續費 86；證交稅 303；中籤損益 1,000−70−86−303−27＝514；
//   未中籤損失 47；期望值 1%×514−99%×47＝5.14−46.53＝−41
// 損益平衡賣出價＝(承銷價＋(70＋機會成本)÷股數)÷(1−0.1425%×0.6−0.3%)，進位到分：
//   案例 1：2,259.40；案例 2：45.86；案例 3：100.49
describe('calculatePrepaidAmount', () => {
  it('申購通知實例：90 元×1,000 股→90,070；252 元×1,000 股→252,070；35.15 元×3,000 股→105,520', () => {
    expect(calculatePrepaidAmount(90, 1000)).toBe(90070);
    expect(calculatePrepaidAmount(252, 1000)).toBe(252070);
    expect(calculatePrepaidAmount(35.15, 3000)).toBe(105520);
  });

  it('手續費固定 70 元（20 元處理費＋50 元郵寄工本費）', () => {
    expect(IPO_FIXED_FEE).toBe(70);
  });

  it('0、負數、NaN 只剩 70 元手續費', () => {
    expect(calculatePrepaidAmount(0, 1000)).toBe(70);
    expect(calculatePrepaidAmount(-100, 1000)).toBe(70);
    expect(calculatePrepaidAmount(NaN, 1000)).toBe(70);
  });
});

describe('calculateSpread / calculateOpportunityCost', () => {
  it('案例 1：漢測價差 2,480,000；機會成本 616', () => {
    expect(calculateSpread(2250, 4730, 1000)).toBe(2480000);
    expect(calculateOpportunityCost(2250070, 5, 2)).toBe(616);
  });

  it('案例 2：巨虹價差 −12,500（破發）；機會成本 13', () => {
    expect(calculateSpread(45.6, 33.1, 1000)).toBe(-12500);
    expect(calculateOpportunityCost(45670, 5, 2)).toBe(13);
  });

  it('凍結 0 天或利率 0%，機會成本為 0', () => {
    expect(calculateOpportunityCost(100070, 0, 2)).toBe(0);
    expect(calculateOpportunityCost(100070, 5, 0)).toBe(0);
  });
});

describe('calculateSellFee / calculateSellTax', () => {
  it('案例 1：手續費 4,044（6 折）；證交稅 14,190', () => {
    expect(calculateSellFee(4730, 1000)).toBe(4044);
    expect(calculateSellTax(4730, 1000)).toBe(14190);
  });

  it('無折扣（10 折）手續費 6,740；折扣填 0 視為無折扣', () => {
    expect(calculateSellFee(4730, 1000, 10)).toBe(6740);
    expect(calculateSellFee(4730, 1000, 0)).toBe(6740);
  });

  it('小金額最低手續費 20 元；賣出金額 0 時手續費與稅皆 0', () => {
    expect(calculateSellFee(10, 1000)).toBe(20);
    expect(calculateSellFee(0, 1000)).toBe(0);
    expect(calculateSellTax(0, 1000)).toBe(0);
  });
});

describe('calculateWinProfit / calculateLoseLoss', () => {
  it('案例 1：中籤損益 2,461,080；未中籤損失 636（50 元郵寄工本費退回）', () => {
    expect(calculateWinProfit(2480000, 616, 4044, 14190)).toBe(2461080);
    expect(calculateLoseLoss(616)).toBe(636);
  });

  it('案例 2：中籤損益 −12,710（抽中反而賠）；未中籤損失 33', () => {
    expect(calculateWinProfit(-12500, 13, 28, 99)).toBe(-12710);
    expect(calculateLoseLoss(13)).toBe(33);
  });

  it('案例 3：中籤損益 9,479；未中籤損失 47', () => {
    expect(calculateWinProfit(10000, 27, 94, 330)).toBe(9479);
    expect(calculateLoseLoss(27)).toBe(47);
  });
});

describe('calculateExpectedValue', () => {
  it('案例 1：漢測期望值 6,503', () => {
    expect(calculateExpectedValue(0.29, 2461080, 636)).toBe(6503);
  });

  it('案例 2：巨虹期望值 −1,301', () => {
    expect(calculateExpectedValue(10, -12710, 33)).toBe(-1301);
  });

  it('案例 3：一般檔期望值 239；案例 4：邊際偏負 −41', () => {
    expect(calculateExpectedValue(3, 9479, 47)).toBe(239);
    expect(calculateExpectedValue(1, 514, 47)).toBe(-41);
  });

  it('邊界：中籤率 0% 期望值＝−未中籤損失；100% 期望值＝中籤損益；超界夾制', () => {
    expect(calculateExpectedValue(0, 9479, 47)).toBe(-47);
    expect(calculateExpectedValue(100, 9479, 47)).toBe(9479);
    expect(calculateExpectedValue(150, 9479, 47)).toBe(9479);
    expect(calculateExpectedValue(-5, 9479, 47)).toBe(-47);
  });
});

describe('calculateIpoLottery 整合', () => {
  it('案例 1 漢測：期望值 6,503，結論值得抽', () => {
    const r = calculateIpoLottery({
      issuePrice: 2250, shares: 1000, sellPrice: 4730,
      winRatePct: 0.29, frozenDays: 5, annualRatePct: 2,
    });
    expect(r).toEqual({
      prepaid: 2250070,
      spread: 2480000,
      opportunityCost: 616,
      sellFee: 4044,
      sellTax: 14190,
      winProfit: 2461080,
      loseLoss: 636,
      expectedValue: 6503,
      breakEvenSellPrice: 2259.4,
      verdict: 'worth',
    });
  });

  it('案例 2 巨虹：期望值 −1,301，結論不值得抽', () => {
    const r = calculateIpoLottery({
      issuePrice: 45.6, shares: 1000, sellPrice: 33.1,
      winRatePct: 10, frozenDays: 5, annualRatePct: 2,
    });
    expect(r).toEqual({
      prepaid: 45670,
      spread: -12500,
      opportunityCost: 13,
      sellFee: 28,
      sellTax: 99,
      winProfit: -12710,
      loseLoss: 33,
      expectedValue: -1301,
      breakEvenSellPrice: 45.86,
      verdict: 'not-worth',
    });
  });

  it('頁面預設（承銷 100、賣出 120、中籤率 5%）：中籤 19,441、未中籤 −47、期望值 927', () => {
    const r = calculateIpoLottery({
      issuePrice: 100, shares: 1000, sellPrice: 120,
      winRatePct: 5, frozenDays: 5, annualRatePct: 2,
    });
    expect(r.winProfit).toBe(19441);
    expect(r.loseLoss).toBe(47);
    expect(r.expectedValue).toBe(927);
    expect(r.verdict).toBe('worth');
  });

  it('案例 4 邊際偏負：期望值 −41，結論不值得抽', () => {
    const r = calculateIpoLottery({
      issuePrice: 100, shares: 1000, sellPrice: 101,
      winRatePct: 1, frozenDays: 5, annualRatePct: 2,
    });
    expect(r.expectedValue).toBe(-41);
    expect(r.verdict).toBe('not-worth');
  });
});

describe('calculateBreakEvenSellPrice', () => {
  it('案例 1：2,259.40；案例 2：45.86；案例 3：100.49（含賣出費稅）', () => {
    expect(calculateBreakEvenSellPrice(2250, 1000, 616)).toBe(2259.4);
    expect(calculateBreakEvenSellPrice(45.6, 1000, 13)).toBe(45.86);
    expect(calculateBreakEvenSellPrice(100, 1000, 27)).toBe(100.49);
  });

  it('賣在損益平衡價時中籤損益不為負（進位到分，只差零頭）', () => {
    const be = calculateBreakEvenSellPrice(100, 1000, 27);
    const winProfit = calculateWinProfit(
      calculateSpread(100, be, 1000), 27,
      calculateSellFee(be, 1000), calculateSellTax(be, 1000),
    );
    expect(winProfit).toBeGreaterThanOrEqual(0);
    expect(winProfit).toBeLessThanOrEqual(20);
  });

  it('股數為 0 時回傳承銷價（無意義的邊界，不報錯）', () => {
    expect(calculateBreakEvenSellPrice(100, 0, 27)).toBe(100);
  });
});

describe('getVerdict', () => {
  it('大於 0 值得抽、等於 0 邊際、小於 0 不值得抽', () => {
    expect(getVerdict(1)).toBe('worth');
    expect(getVerdict(0)).toBe('marginal');
    expect(getVerdict(-1)).toBe('not-worth');
  });
});
