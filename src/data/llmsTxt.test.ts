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

  it('42 支工具全列、每支都有直達連結', () => {
    expect(toolCatalog.length).toBe(42);
    expect(txt).toContain('共 42 支');
    for (const tool of toolCatalog) {
      expect(txt, tool.href).toContain(`https://taicalc.com${tool.href})`);
    }
  });

  it('含文章內嵌試算、2027 新制與健保生效口徑', () => {
    expect(txt).toContain('文章內嵌試算');
    expect(txt).toContain('https://taicalc.com/blog/a-post');
    expect(txt).toContain('30,900');
    expect(txt).toContain('116 年 1 月 1 日起生效（57 級）');
    expect(txt).not.toContain('草案');
    expect(txt).toContain('/annual-checklist');
  });
});
