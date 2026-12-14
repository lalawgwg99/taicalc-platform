import { describe, expect, it } from 'vitest';
import { toolCatalog } from './toolCatalog';
import { homeSearchSynonyms } from './homeSearchSynonyms';
import { calculateSalaryBreakdown } from '../utils/calculators/salary';
import { computeHeadline } from '../utils/calculators/lifeHeadline';

const OVERSEAS = '/tools/overseas-card-calculator';

describe('首頁搜尋同義詞字典', () => {
  it('每條映射的 href 都是 catalog 真工具', () => {
    const hrefs = new Set(toolCatalog.map((tool) => tool.href));
    for (const entry of homeSearchSynonyms) {
      expect(entry.keywords.length).toBeGreaterThan(0);
      expect(entry.hrefs.length).toBeGreaterThan(0);
      for (const href of entry.hrefs) expect(hrefs.has(href)).toBe(true);
    }
  });

  it('不含海外刷卡與訂閱管家', () => {
    const all = homeSearchSynonyms.flatMap((entry) => entry.hrefs);
    expect(all).not.toContain(OVERSEAS);
    expect(all.some((href) => href.includes('sub-tracker') || href.includes('subscription'))).toBe(false);
    const keywords = homeSearchSynonyms.flatMap((entry) => entry.keywords);
    expect(keywords.some((k) => k.includes('海外刷卡') || k.includes('訂閱') || k.includes('自動扣款'))).toBe(false);
  });

  it('每條關鍵字不為空、每條 href 不重複', () => {
    for (const entry of homeSearchSynonyms) {
      expect(new Set(entry.keywords).size).toBe(entry.keywords.length);
      expect(new Set(entry.hrefs).size).toBe(entry.hrefs.length);
      for (const k of entry.keywords) expect(k.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('首頁展示工具數', () => {
  it('扣掉海外刷卡後共 40 支（2026-12-14 長照專區 3 支搬入）', () => {
    const display = toolCatalog.filter((tool) => tool.href !== OVERSEAS);
    expect(display.length).toBe(40);
    expect(toolCatalog.length).toBe(41);
  });
});

describe('首頁即時算出的數字（115 年）', () => {
  it('月薪 45,000 無自提：實拿 43,145、勞健保合計 1,855', () => {
    const r = calculateSalaryBreakdown({ salary: 45000, bonusMonths: 0, pensionRate: 0 });
    expect(r.mNet).toBe(43145);
    expect(r.labor + r.health).toBe(1855);
  });

  it('人生模擬器範例：實質資產 8,482,434、每月可花 28,275', () => {
    const r = computeHeadline({
      age: 35, retireAge: 65, monthlyIncome: 50000, monthlySave: 15000,
      currentAssets: 0, targetSpend: 40000, annualReturn: 5, incomeGrowth: 2, inflation: 2,
    });
    expect(r.assetsReal).toBe(8482434);
    expect(r.monthlySpendable).toBe(28275);
  });
});
