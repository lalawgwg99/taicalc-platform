import { describe, expect, it } from 'vitest';
import { toolCatalog, homeToolGroups } from './toolCatalog';

describe('首頁 7 類場景分類', () => {
  it('每一支工具恰好出現在一類，不可遺漏、不可重複', () => {
    const grouped = homeToolGroups.flatMap((group) => group.hrefs);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual(toolCatalog.map((tool) => tool.href).sort());
  });

  it('分類的連結全部是 catalog 裡的真工具，標題不重複、每區不為空', () => {
    const hrefs = new Set(toolCatalog.map((tool) => tool.href));
    homeToolGroups.forEach((group) => {
      expect(group.hrefs.length).toBeGreaterThan(0);
      group.hrefs.forEach((href) => expect(hrefs.has(href)).toBe(true));
    });
    expect(new Set(homeToolGroups.map((group) => group.title)).size).toBe(homeToolGroups.length);
  });

  it('退休規劃與退休金合併試算在退休規劃類、人生模擬器已下架不在任何區', () => {
    const retire = homeToolGroups.find((group) => group.title === '退休規劃');
    expect(retire?.hrefs).toContain('/tools/retirement-planning');
    expect(retire?.hrefs).toContain('/tools/retirement-combined-calculator');
    expect(homeToolGroups.flatMap((group) => group.hrefs)).not.toContain('/tools/life-simulator');
    expect(toolCatalog.map((tool) => tool.href)).not.toContain('/tools/life-simulator');
  });

  it('7 個 slug 唯一且與分組一一對應', () => {
    expect(homeToolGroups.length).toBe(7);
    const slugs = homeToolGroups.map((group) => group.slug);
    expect(new Set(slugs).size).toBe(7);
    expect([...slugs].sort()).toEqual(
      ['work', 'tax', 'retire', 'housing', 'money', 'family', 'life'].sort(),
    );
  });
});

describe('分類名統一', () => {
  it('每支工具的 category 與所屬分類 title 一致，audience 標籤齊全', async () => {
    const { toolCatalog: catalog, homeToolGroups: groups } = await import('./toolCatalog');
    const groupOf = new Map(groups.flatMap((g) => g.hrefs.map((h) => [h, g.title] as const)));
    catalog.forEach((tool) => {
      expect(tool.category).toBe(groupOf.get(tool.href));
      expect(tool.audience?.length).toBeGreaterThan(0);
    });
  });
});
