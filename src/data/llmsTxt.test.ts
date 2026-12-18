import { describe, expect, it } from 'vitest';
import { buildLlmsTxt } from './llmsTxt';
import { toolCatalog } from './toolCatalog';

describe('buildLlmsTxt', () => {
  const txt = buildLlmsTxt(
    toolCatalog,
    [
      { id: 'a-post', title: '甲文', date: '2026-12-18', inlineCalcType: 'nhi' },
      { id: 'b-post', title: '乙文', date: '2026-12-01' },
    ],
    '2026-12-18',
  );

  it('41 支工具全列、每支都有直達連結', () => {
    expect(toolCatalog.length).toBe(41);
    expect(txt).toContain('共 41 支');
    for (const tool of toolCatalog) {
      expect(txt, tool.href).toContain(`https://taicalc.com${tool.href})`);
    }
  });

  it('含文章內嵌試算、2027 新制與待公告明標', () => {
    expect(txt).toContain('文章內嵌試算');
    expect(txt).toContain('https://taicalc.com/blog/a-post');
    expect(txt).toContain('30,900');
    expect(txt).toContain('正式公告未發布');
    expect(txt).toContain('/annual-checklist');
  });
});
