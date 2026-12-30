import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * InlineCalc etf-dividend 配息頻率回歸（2026-12-30，00406A 月配文審核放行條件）：
 * frontmatter inlineCalc.freq 必須一路傳到完整版試算連結，月配文 freq=12、
 * 未填 freq 的舊文（0050）維持 freq=2；月配文 hint/note 不得出現 0050 字樣。
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('InlineCalc etf-dividend freq', () => {
  const schema = read('src/content.config.ts');
  const slugPage = read('src/pages/blog/[slug].astro');
  const calc = read('src/components/InlineCalc.astro');
  const monthly = read('src/content/blog/2026-00406a-dividend-calculator-guide.md');
  const legacy = read('src/content/blog/2026-0050-dividend-calculator-guide.md');

  it('schema 與 slug 頁傳遞 freq（1/2/4/12 選填）', () => {
    expect(schema).toContain('freq: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(12)]).optional()');
    expect(slugPage).toContain('freq={post.data.inlineCalc.freq}');
  });

  it('兩處完整版連結都用 freq，預設維持 2（0050 舊文不受影響）', () => {
    expect(calc).toContain('freq?: number');
    expect(calc).toContain('const etfFreq =');
    expect(calc).toContain('&freq=${etfFreq}');
    expect(calc).toContain("data-freq={type === 'etf-dividend' ? etfFreq : undefined}");
    expect(calc).toContain("'&freq=' + freq");
    expect(calc).not.toContain("&freq=2`");
    expect(calc).not.toContain("&freq=2';");
    // 0050 舊文不填 freq，走預設 2
    expect(legacy).not.toMatch(/^\s+freq:/m);
  });

  it('月配文 freq=12、內文連結帶 freq=12、第二格 step 0.001', () => {
    expect(monthly).toMatch(/^\s+freq: 12$/m);
    expect(monthly.match(/\/tools\/etf-dividend-calculator\?sh=10000&dps=0\.138&freq=12/g)).toHaveLength(2);
    expect(calc).toContain("second: { inputLabel: '這次每股配息', unit: '元', defaultValue: 1, step: '0.001' }");
  });

  it('有填 freq 時 hint/note 改組字，不帶 0050 字樣', () => {
    expect(calc).toContain('const hint =');
    expect(calc).toContain('const note =');
    expect(calc).toContain('<p class="inline-calc-hint">{hint}</p>');
    expect(calc).toContain('<p class="inline-calc-note">{note}</p>');
  });
});
