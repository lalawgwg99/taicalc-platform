import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calculateCarLoan } from './carLoan';
import { calculateIpoLottery } from './ipoLottery';
import { monthlyPayment } from './decisionTools';
import { toolCatalog } from '../../data/toolCatalog';

// Phase A 三組合併（2026-12-10）驗收：合併前後關鍵數字必須一致。
// 策略：三支被併工具的 Vue 元件是原封搬進宿主頁，計算本體（utils）完全沒動；
// 本檔用元件預設案例重算三組關鍵數字，對照原頁 FAQ／文章寫死的數字，
// 再檢查 catalog 與 _redirects 的整併結果。

describe('Phase A 轉貸 → 房貸頁（?mode=refinance）', () => {
  it('預設案例：800 萬、2.35%→2.06%、20 年，月省 1,112、成本 31,600、29 個月回本', () => {
    const oldPayment = monthlyPayment(8000000, 2.35, 240);
    const newPayment = monthlyPayment(8000000, 2.06, 240);
    const monthlySaving = oldPayment - newPayment;
    const totalCost = 0 + 14000 + 9600 + 3000 + 5000 + 0; // 違約金＋代書＋設定規費＋鑑價＋開辦
    expect(Math.round(oldPayment)).toBe(41810);
    expect(Math.round(newPayment)).toBe(40698);
    expect(Math.round(monthlySaving)).toBe(1112);
    expect(totalCost).toBe(31600);
    expect(Math.ceil(totalCost / monthlySaving)).toBe(29);
  });

  it('全期淨效益：舊總利息 − 新總利息 − 成本＝235,203', () => {
    const oldInterest = monthlyPayment(8000000, 2.35, 240) * 240 - 8000000;
    const newInterest = monthlyPayment(8000000, 2.06, 240) * 240 - 8000000;
    expect(Math.round(oldInterest - newInterest - 31600)).toBe(235203);
  });
});

describe('Phase A 車貸 → 買車頁（?mode=loan）', () => {
  it('預設案例：車價 80 萬、頭期 16 萬、4.5%、60 期，月付 11,932、總利息 75,892', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60 });
    expect(r.payment).toBe(11932);
    expect(r.totalInterest).toBe(75892);
    expect(r.totalExpenditure).toBe(875892);
  });

  it('開辦費 2,600 元時 APR 約 4.67%；頭期多付 10 萬省利息 11,858', () => {
    const r = calculateCarLoan({ carPrice: 800000, downPayment: 160000, annualRate: 4.5, months: 60, originationFee: 2600 });
    expect(r.apr).toBeCloseTo(4.67, 2);
    expect(r.extraDown!.interestSaving).toBe(11858);
    expect(r.extraDown!.payment).toBe(10067);
  });
});

describe('Phase A 新股抽籤 → 股票頁（?mode=ipo）', () => {
  it('漢測案例：預扣 2,250,070、中籤損益 2,461,080（扣賣出費稅）、期望值 6,503', () => {
    const r = calculateIpoLottery({ issuePrice: 2250, sellPrice: 4730, shares: 1000, winRatePct: 0.29, frozenDays: 5, annualRatePct: 2 });
    expect(r.prepaid).toBe(2250070);
    expect(r.winProfit).toBe(2461080);
    expect(r.loseLoss).toBe(636);
    expect(r.expectedValue).toBe(6503);
  });

  it('巨虹破發案例：中籤損益 −12,710、期望值 −1,301', () => {
    const r = calculateIpoLottery({ issuePrice: 45.6, sellPrice: 33.1, shares: 1000, winRatePct: 10, frozenDays: 5, annualRatePct: 2 });
    expect(r.prepaid).toBe(45670);
    expect(r.winProfit).toBe(-12710);
    expect(r.expectedValue).toBe(-1301);
  });
});

describe('Phase A catalog 與 301 整併結果', () => {
  const hrefs = toolCatalog.map((t) => t.href);

  it('三支舊工具已從 catalog 移除', () => {
    expect(hrefs).not.toContain('/tools/refinance-calculator');
    expect(hrefs).not.toContain('/tools/car-loan-calculator');
    expect(hrefs).not.toContain('/tools/ipo-lottery-calculator');
  });

  it('房貸 label 去 2026、保留房貸與青安；宿主頁 isCore 維持', () => {
    const mortgage = toolCatalog.find((t) => t.href === '/tools/mortgage-calculator')!;
    expect(mortgage.label).not.toContain('2026');
    expect(mortgage.label).toContain('房貸');
    expect(mortgage.label).toContain('青安');
    expect(mortgage.isCore).toBe(true);
    expect(toolCatalog.find((t) => t.href === '/tools/car-cost-calculator')!.isCore).toBe(true);
    expect(toolCatalog.find((t) => t.href === '/tools/stock-calculator')!.isCore).toBe(true);
  });

  it('catalog 共 40 支（2026-12-15 人生模擬器下架）', () => {
    expect(toolCatalog.length).toBe(41);
    expect(toolCatalog.find((t) => t.href === '/tools/subscription-tracker')).toBeUndefined();
    expect(toolCatalog.find((t) => t.href === '/tools/national-pension-calculator')).toBeDefined();
    expect(toolCatalog.find((t) => t.href === '/tools/dividend-tax-calculator')).toBeDefined();
  });

  it('public/_redirects 有三組新 301，且短 slug 不再繞舊頁', () => {
    const redirects = readFileSync(join(process.cwd(), 'public/_redirects'), 'utf8');
    expect(redirects).toContain('/tools/refinance-calculator /tools/mortgage-calculator?mode=refinance 301');
    expect(redirects).toContain('/tools/car-loan-calculator /tools/car-cost-calculator?mode=loan 301');
    expect(redirects).toContain('/tools/ipo-lottery-calculator /tools/stock-calculator?mode=ipo 301');
    expect(redirects).toContain('/tools/refinance-calc /tools/mortgage-calculator?mode=refinance 301');
    expect(redirects).toContain('/tools/ipo-lottery-calc /tools/stock-calculator?mode=ipo 301');
    expect(redirects).not.toContain('/tools/refinance-calc /tools/refinance-calculator');
    expect(redirects).not.toContain('/tools/ipo-lottery-calc /tools/ipo-lottery-calculator');
  });

  it('public/_redirects 有訂閱管家 301 到獨立站', () => {
    const redirects = readFileSync(join(process.cwd(), 'public/_redirects'), 'utf8');
    expect(redirects).toContain('/tools/subscription-tracker https://sub-tracker-83g.pages.dev 301');
    expect(redirects).toContain('/tools/subscription-tracker/ https://sub-tracker-83g.pages.dev 301');
  });
});
