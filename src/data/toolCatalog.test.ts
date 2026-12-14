import { describe, expect, it } from 'vitest';
import { toolCatalog, homeToolGroups } from './toolCatalog';

describe('首頁情境分類', () => {
  it('每一支工具恰好出現在一個情境區，不可遺漏、不可重複', () => {
    const grouped = homeToolGroups.flatMap((group) => group.hrefs);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(toolCatalog.map((tool) => tool.href).sort());
  });

  it('情境區的連結全部是 catalog 裡的真工具，標題不重複、每區不為空', () => {
    const hrefs = new Set(toolCatalog.map((tool) => tool.href));
    homeToolGroups.forEach((group) => {
      expect(group.hrefs.length).toBeGreaterThan(0);
      group.hrefs.forEach((href) => expect(hrefs.has(href)).toBe(true));
    });
    expect(new Set(homeToolGroups.map((group) => group.title)).size).toBe(homeToolGroups.length);
  });

  it('退休金合併試算在退休規劃區、人生模擬器已下架不在任何區', () => {
    const retire = homeToolGroups.find((group) => group.title === '退休規劃');
    expect(retire?.hrefs).toContain('/tools/retirement-combined-calculator');
    expect(homeToolGroups.flatMap((group) => group.hrefs)).not.toContain('/tools/life-simulator');
    expect(toolCatalog.map((tool) => tool.href)).not.toContain('/tools/life-simulator');
  });

  it('7 個 slug 唯一且與分組一一對應', () => {
    expect(homeToolGroups.length).toBe(7);
    const slugs = homeToolGroups.map((group) => group.slug);
    expect(new Set(slugs).size).toBe(7);
    expect([...slugs].sort()).toEqual(
      ['buy-house', 'rent-life', 'salary-tax', 'income-debt', 'invest', 'retire', 'family'].sort(),
    );
  });
});
