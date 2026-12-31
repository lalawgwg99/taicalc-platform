import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 手機長頁優化回歸（2026-12-18）：五招的結構釘住，改版洗掉會紅。
 * ①吸底結果條（薪資專屬、其餘共用）②次要區頁籤一次一區（FAQ 在頁籤外保持可見）
 * ③六主力快速選項鈕＋進階收合 ④橫向滑卡 ⑤文章目錄錨點＋閱讀進度＋內嵌試算前段
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('手機長頁優化結構', () => {
  const toolLayout = read('src/layouts/ToolLayout.astro');

  it('吸底結果條：共用元件掛 ToolLayout，薪資頁用專屬條不重複', () => {
    expect(toolLayout).toContain('MobileResultBar');
    expect(toolLayout).toContain("currentPath !== '/tools/salary-calculator'");
    const bar = read('src/components/MobileResultBar.astro');
    expect(bar).toContain('mobile-result-bar');
    expect(bar).toContain('receipt-main-value');
    expect(read('src/components/calculators/SalaryCalculator.vue')).toContain('mobile-result-bar');
  });

  it('次要區頁籤：接著算/相關專欄/算法與來源，FAQ 在頁籤外保持可見', () => {
    expect(toolLayout).toContain('data-tool-more');
    for (const key of ['next', 'articles', 'source']) {
      expect(toolLayout).toContain(`data-more-panel="${key}"`);
    }
    // FAQ 區塊必須在 tool-more 之外（GEO 可見內容不可藏進頁籤）
    expect(toolLayout.indexOf('id="tool-faq"')).toBeGreaterThan(toolLayout.indexOf('data-more-panel="source"'));
    expect(toolLayout).toContain('geo-answer');
  });

  it('六主力快速選項鈕都在', () => {
    for (const f of [
      'SalaryCalculator', 'MortgageCalculator', 'LaborPensionCalculator',
      'RetirementCombinedCalculator', 'YearEndBonusCalculator', 'BirthBenefitsCalculator',
    ]) {
      expect(read(`src/components/calculators/${f}.vue`), f).toContain('quick-chip');
    }
  });

  it('進階預設收合：勞退投資節稅、年終進階、電費次要專區', () => {
    expect(read('src/components/calculators/LaborPensionCalculator.vue')).toContain('advanced-fold');
    expect(read('src/components/calculators/YearEndBonusCalculator.vue')).toContain('advanced-fold');
    const ec = read('src/pages/tools/electricity-calculator.astro');
    expect(ec.match(/ec-collapse/g)?.length).toBeGreaterThanOrEqual(7);
  });

  it('橫向滑卡：首頁/tools/分類/track/年度清單', () => {
    expect(read('src/pages/index.astro')).toContain('scroll-snap-type: x mandatory');
    expect(read('src/pages/tools/index.astro')).toContain('scroll-snap-type: x mandatory');
    expect(read('src/pages/category/[slug].astro')).toContain('scroll-snap-type: x mandatory');
    expect(read('src/pages/track.astro')).toContain('deadline-list');
    const annual = read('src/pages/annual-checklist.astro');
    expect(annual).toContain('annual-anchors');
    expect(annual).toContain('annual-list');
  });

  it('工具列表連結不可用 .book-tool（那是 ToolLayout 容器底色，會在米色卡上刷出白框）', () => {
    for (const f of ['src/pages/index.astro', 'src/pages/tools/index.astro', 'src/pages/category/[slug].astro']) {
      const src = read(f);
      expect(src, f).not.toContain('class="book-tool"');
      expect(src, f).toContain('class="book-tool-row"');
    }
  });

  it('文章：目錄錨點＋閱讀進度＋內嵌試算在封面之前＋封面懶載入', () => {
    const blog = read('src/pages/blog/[slug].astro');
    expect(blog).toContain('article-toc');
    expect(blog).toContain('data-reading-progress');
    expect(blog.indexOf('article-inline-front')).toBeLessThan(blog.indexOf('article-cover'));
    expect(blog).toContain('loading="lazy"');
  });
});
