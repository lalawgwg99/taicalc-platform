import { describe, expect, it } from 'vitest';
import {
  DIVIDEND_CREDIT_CAP_DIVIDEND,
  calculateDividendCredit,
  calculateDividendProgressiveTax,
  calculateDividendTax,
} from './dividendTax';

// 數字來源：所得稅法第 15 條第 4、5 項（合併 8.5% 抵減、上限 8 萬元；分離 28%）；
// 115 年度級距：財政部台財稅字第 11404664070 號公告；
// 114 年度級距：財政部台財稅字第 11304670610 號公告＋財政部稅務入口網速算公式。
// 手算對照（115 年度）：
// - 其他淨額 50 萬、股利 10 萬：不含股利稅 25,000；併入後淨額 60 萬稅 30,000，
//   抵減 8,500，合併總稅 21,500；分離 25,000＋28,000＝53,000；合併省 31,500。
// - 其他淨額 500 萬、股利 100 萬：不含股利稅 1,069,900；併入後淨額 600 萬稅
//   1,450,900，抵減封頂 80,000，合併總稅 1,370,900；分離 1,069,900＋280,000
//   ＝1,349,900；分離省 21,000（股利在合併下實質稅率 30.1%＞28%）。
describe('calculateDividendTax', () => {
  it('115 年度基本案例：合併省 31,500，股利實質稅率為負（抵減大於推升的稅）', () => {
    const r = calculateDividendTax(100_000, 500_000, '115');
    expect(r.combinedTaxableIncome).toBe(600_000);
    expect(r.combinedBaseTax).toBe(30_000);
    expect(r.dividendCredit).toBe(8_500);
    expect(r.creditCapped).toBe(false);
    expect(r.combinedTotalTax).toBe(21_500);
    expect(r.separateOtherTax).toBe(25_000);
    expect(r.separateDividendTax).toBe(28_000);
    expect(r.separateTotalTax).toBe(53_000);
    expect(r.saving).toBe(31_500);
    expect(r.recommendation).toBe('combined');
    expect(r.combinedDividendTax).toBe(-3_500);
    expect(r.combinedDividendRate).toBeCloseTo(-0.035, 8);
    expect(r.marginalRateBefore).toBe(0.05);
    expect(r.marginalRateAfter).toBe(0.05);
    expect(r.bracketJumped).toBe(false);
  });

  it('抵減上限 8 萬元邊界：股利 90 萬抵 76,500；941,176 元抵滿 8 萬元；再多也不超過', () => {
    expect(calculateDividendCredit(900_000)).toBe(76_500);
    expect(calculateDividendCredit(941_176)).toBe(79_999); // 無條件捨去：941,176×8.5%=79,999.96→79,999
    expect(calculateDividendCredit(941_177)).toBe(80_000);
    expect(calculateDividendCredit(2_000_000)).toBe(80_000);
    expect(DIVIDEND_CREDIT_CAP_DIVIDEND).toBe(941_177);
    expect(calculateDividendTax(900_000, 500_000, '115').creditCapped).toBe(false);
    expect(calculateDividendTax(1_000_000, 500_000, '115').creditCapped).toBe(true);
  });

  it('跳級情境：其他淨額 60 萬（5%）＋股利 50 萬 → 併入後跳到 12%，仍合併省 123,200', () => {
    const r = calculateDividendTax(500_000, 600_000, '115');
    expect(r.marginalRateBefore).toBe(0.05);
    expect(r.marginalRateAfter).toBe(0.12);
    expect(r.bracketJumped).toBe(true);
    expect(r.combinedBaseTax).toBe(89_300);
    expect(r.dividendCredit).toBe(42_500);
    expect(r.combinedTotalTax).toBe(46_800);
    expect(r.separateTotalTax).toBe(170_000);
    expect(r.saving).toBe(123_200);
    expect(r.recommendation).toBe('combined');
    expect(r.combinedDividendTax).toBe(16_800);
    expect(r.combinedDividendRate).toBeCloseTo(0.0336, 8);
  });

  it('分離勝出情境：其他淨額 500 萬、股利 100 萬，跳到 40%，分離省 21,000', () => {
    const r = calculateDividendTax(1_000_000, 5_000_000, '115');
    expect(r.marginalRateBefore).toBe(0.3);
    expect(r.marginalRateAfter).toBe(0.4);
    expect(r.bracketJumped).toBe(true);
    expect(r.combinedBaseTax).toBe(1_450_900);
    expect(r.combinedTotalTax).toBe(1_370_900);
    expect(r.separateTotalTax).toBe(1_349_900);
    expect(r.saving).toBe(-21_000);
    expect(r.recommendation).toBe('separate');
    expect(r.combinedDividendTax).toBe(301_000);
    expect(r.combinedDividendRate).toBeCloseTo(0.301, 8);
  });

  it('破除 94 萬迷思：股利 100 萬已抵滿 8 萬，合併仍省 190,400', () => {
    const r = calculateDividendTax(1_000_000, 1_000_000, '115');
    expect(r.creditCapped).toBe(true);
    expect(r.combinedTotalTax).toBe(166_900);
    expect(r.separateTotalTax).toBe(357_300);
    expect(r.saving).toBe(190_400);
    expect(r.recommendation).toBe('combined');
  });

  it('114 年度級距：其他淨額 50 萬、股利 10 萬，合併省 30,800（非 115 年的 31,500）', () => {
    const r = calculateDividendTax(100_000, 500_000, '114');
    expect(r.combinedBaseTax).toBe(30_700);
    expect(r.combinedTotalTax).toBe(22_200);
    expect(r.separateTotalTax).toBe(53_000);
    expect(r.saving).toBe(30_800);
    expect(r.recommendation).toBe('combined');
  });

  it('114 年度速算公式對上財政部公告數字：淨額 133 萬稅 118,300、498 萬稅 1,080,300', () => {
    expect(calculateDividendProgressiveTax(1_330_000, '114')).toBe(118_300);
    expect(calculateDividendProgressiveTax(4_980_000, '114')).toBe(1_080_300);
  });

  it('115 年度速算公式對上財政部公告數字：淨額 61 萬稅 30,500、138 萬稅 122,900、519 萬稅 1,126,900', () => {
    expect(calculateDividendProgressiveTax(610_000, '115')).toBe(30_500);
    expect(calculateDividendProgressiveTax(1_380_000, '115')).toBe(122_900);
    expect(calculateDividendProgressiveTax(5_190_000, '115')).toBe(1_126_900);
  });

  it('股利為 0 時兩路稅額相同、平手', () => {
    const r = calculateDividendTax(0, 800_000, '115');
    expect(r.combinedTotalTax).toBe(53_300);
    expect(r.separateTotalTax).toBe(53_300);
    expect(r.saving).toBe(0);
    expect(r.recommendation).toBe('tie');
  });

  it('無其他所得、股利 10 萬：抵減 8,500 大於級距稅 5,000，抵減有餘退稅 3,500、省 31,500', () => {
    // 所得稅法第 15 條第 4 項：可抵減稅額抵減應納稅額後仍有餘額，可以退稅
    // （財政部稅務入口網）。合併總稅額為負數＝退稅，不可歸零。
    const r = calculateDividendTax(100_000, 0, '115');
    expect(r.combinedBaseTax).toBe(5_000);
    expect(r.combinedTotalTax).toBe(-3_500);
    expect(r.separateTotalTax).toBe(28_000);
    expect(r.saving).toBe(31_500);
    expect(r.recommendation).toBe('combined');
  });

  it('股利 50 萬、其他淨額 10 萬：級距稅 30,000、抵減 42,500，合併退稅 12,500', () => {
    const r = calculateDividendTax(500_000, 100_000, '115');
    expect(r.combinedTotalTax).toBe(-12_500);
    expect(r.combinedDividendTax).toBe(-17_500);
    expect(r.separateTotalTax).toBe(145_000);
    expect(r.saving).toBe(157_500);
  });

  it('無效或負數輸入視為 0，不穿透計算', () => {
    expect(calculateDividendTax(NaN, 500_000, '115').dividendIncome).toBe(0);
    expect(calculateDividendTax(-100_000, -50_000, '115').combinedTotalTax).toBe(0);
    expect(calculateDividendTax(100_000, 500_000, '115').taxYear).toBe('115');
  });
});

// 黃金測試（2026-12-24 新增，期望值手算、非工具輸出）：
// 翻盤門檻手算（115 年度）：其他淨額 100 萬，股利 D 大到併入淨額進 40% 級距後
// 合併總稅＝0.4×(100萬＋D)−949,100−80,000；分離總稅＝77,300＋0.28D。
// 兩式相等：0.12D＝706,300 → D＝5,886,666.7，應納稅額元以下無條件捨去（申報書明文）後
// D＝5,886,670 起分離開始贏。淨額 300 萬同理
// 0.12D＝299,000 → 約 249 萬；400 萬約 166 萬，與提案門檻表一致。
// 年薪換算手算：單身年薪 100 萬−免稅 101,000−標扣 136,000−薪扣 227,000＝536,000。
// 夫妻雙薪年薪合計 200 萬扶養 1 人：200萬−303,000−272,000−454,000＝971,000。
import { dividendFlipThreshold, estimateOtherNetFromSalary } from './dividendTax';
describe('dividendFlipThreshold 黃金門檻', () => {
  it('其他淨額 100 萬：股利 5,886,670 元起分開贏', () => {
    expect(dividendFlipThreshold(1_000_000, '115')).toBe(5_886_670);
    expect(calculateDividendTax(5_886_669, 1_000_000, '115').saving).toBeGreaterThanOrEqual(0);
    expect(calculateDividendTax(5_886_670, 1_000_000, '115').saving).toBeLessThan(0);
  });
  it('其他淨額 300 萬／400 萬門檻約 249 萬／166 萬', () => {
    expect(dividendFlipThreshold(3_000_000, '115')).toBe(2_491_673);
    expect(dividendFlipThreshold(4_000_000, '115')).toBe(1_658_335);
  });
  it('邊際稅率已 40%（淨額逾 519 萬）門檻 0', () => {
    expect(dividendFlipThreshold(5_200_000, '115')).toBe(0);
  });
  it('股利 0 兩種一樣；抵減剛好吃滿 941,177 元封頂 8 萬', () => {
    expect(calculateDividendTax(0, 800_000, '115').saving).toBe(0);
    expect(calculateDividendCredit(941_177)).toBe(80_000);
    expect(calculateDividendTax(941_177, 0, '115').combinedTotalTax).toBe(-9_759);
  });
  it('範例：淨額 100 萬、股利 100 萬合併省 190,400', () => {
    const r = calculateDividendTax(1_000_000, 1_000_000, '115');
    expect(r.combinedTotalTax).toBe(166_900);
    expect(r.separateTotalTax).toBe(357_300);
    expect(r.saving).toBe(190_400);
  });
});
describe('estimateOtherNetFromSalary', () => {
  it('單身年薪 100 萬淨額 536,000', () => {
    expect(estimateOtherNetFromSalary({ annualSalary: 1_000_000, married: false, dependents: 0, salaryEarners: 1 })).toBe(536_000);
  });
  it('夫妻雙薪 200 萬扶養 1 人淨額 971,000；低薪不為負', () => {
    expect(estimateOtherNetFromSalary({ annualSalary: 2_000_000, married: true, dependents: 1, salaryEarners: 2 })).toBe(971_000);
    expect(estimateOtherNetFromSalary({ annualSalary: 400_000, married: false, dependents: 0, salaryEarners: 1 })).toBe(0);
  });
});
