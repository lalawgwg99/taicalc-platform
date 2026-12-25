import { describe, expect, it } from 'vitest';
import { getRelatedTools, relatedToolsMap, toolCatalog } from './toolCatalog';

// 「順便一起算」逐支對題（2026-12-25）：41 支各配 4 支，不推自己、連結都存在。
// 已知錯題釘死：care 不推育兒、股票/ETF 不推信貸、租屋補助不推房貸/買車。
describe('related tools 逐支對題', () => {
  it('41 支都有配對表、每支 4 個真工具且不含自己', () => {
    const hrefs = new Set(toolCatalog.map((tool) => tool.href));
    expect(Object.keys(relatedToolsMap)).toHaveLength(toolCatalog.length);
    for (const tool of toolCatalog) {
      const related = getRelatedTools(tool.href);
      expect(related, tool.href).toHaveLength(4);
      for (const item of related) {
        expect(hrefs.has(item.href), `${tool.href} -> ${item.href}`).toBe(true);
        expect(item.href).not.toBe(tool.href);
      }
      expect(new Set(related.map((item) => item.href)).size).toBe(4);
    }
  });

  it('care 三頁互推＋家人分攤，不推育兒', () => {
    const childcare = [
      '/tools/birth-benefits-calculator',
      '/tools/childcare-benefit-calculator',
      '/tools/parental-benefit-calculator',
      '/tools/parental-leave-benefit-calculator',
    ];
    for (const care of ['/care/foreign-caregiver', '/care/institution-subsidy', '/care/home-vs-institution']) {
      const hrefs = getRelatedTools(care).map((tool) => tool.href);
      for (const bad of childcare) expect(hrefs, care).not.toContain(bad);
      expect(hrefs).toContain('/tools/split-calculator');
      expect(hrefs.filter((href) => href.startsWith('/care/'))).toHaveLength(2);
    }
  });

  it('股票/ETF 推股利課稅與配息，不推信貸', () => {
    const stock = getRelatedTools('/tools/stock-calculator').map((tool) => tool.href);
    expect(stock).toContain('/tools/dividend-tax-calculator');
    expect(stock).toContain('/tools/etf-dividend-calculator');
    expect(stock).not.toContain('/tools/personal-loan-calculator');
    const etf = getRelatedTools('/tools/etf-dividend-calculator').map((tool) => tool.href);
    expect(etf).toContain('/tools/dividend-tax-calculator');
    expect(etf).not.toContain('/tools/personal-loan-calculator');
  });

  it('租屋補助推租金扣除與分帳，不推房貸/買車', () => {
    const hrefs = getRelatedTools('/tools/rent-subsidy-calculator').map((tool) => tool.href);
    expect(hrefs).toContain('/tools/rent-deduction-calculator');
    expect(hrefs).toContain('/tools/split-calculator');
    expect(hrefs).not.toContain('/tools/mortgage-calculator');
    expect(hrefs).not.toContain('/tools/car-cost-calculator');
  });
});
