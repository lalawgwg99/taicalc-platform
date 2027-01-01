import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * InlineCalc gift-cross-year 年度切換回歸（2027-01-01 巡檢第 3 組）：
 * 116 年起贈與稅免稅額每人 273 萬元（財政部 115/12/1 公告台財稅字第
 * 11504670220 號）。文章內嵌試算的「今年額度」必須用 273 萬，不得停留在
 * 2026 年的 244 萬；明年（117 年）未公告，暫以 273 萬估計須明示。
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('InlineCalc gift-cross-year 116 年切換', () => {
  const calc = read('src/components/InlineCalc.astro');

  it('今年額度用 273 萬，元件內不再出現 244 萬計算', () => {
    expect(calc).not.toContain('2440000');
    expect(calc).toContain('2730000 * donors');
  });

  it('明年額度未公告暫估有明示，不冒充已公告', () => {
    expect(calc).toContain('免稅額尚未公告');
  });
});
