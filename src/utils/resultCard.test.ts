import { describe, expect, it } from 'vitest';
import {
  RESULT_CARD_HEIGHT,
  RESULT_CARD_WIDTH,
  fitFontSize,
  normalizeCardDetails,
  wrapCardLines,
} from './resultCard';

// 假量測：每個字寬 = 字級（全形字近似），數字寬 = 字級 × 0.6
const measure = (text: string, size: number) =>
  [...text].reduce((sum, ch) => sum + (/[0-9$,.]/.test(ch) ? size * 0.6 : size), 0);

describe('resultCard 圖卡規格', () => {
  it('尺寸固定 1080×1350', () => {
    expect(RESULT_CARD_WIDTH).toBe(1080);
    expect(RESULT_CARD_HEIGHT).toBe(1350);
  });

  it('短數字用起始字級，長數字自動縮到塞得下', () => {
    const maxWidth = 1080 - 84 * 2;
    expect(fitFontSize(measure, '$751', maxWidth, 168, 52)).toBe(168);
    const long = '$123,456,789';
    const size = fitFontSize(measure, long, maxWidth, 168, 52);
    expect(size).toBeLessThan(168);
    expect(measure(long, size)).toBeLessThanOrEqual(maxWidth);
  });

  it('再長也不縮過最小字級', () => {
    expect(fitFontSize(measure, '$' + '9'.repeat(40), 912, 168, 52)).toBe(52);
  });

  it('白話句換行不超過 2 行，塞不下用省略號收尾', () => {
    const lines = wrapCardLines(measure, '一度電不是固定價：用得越多，後面的度數單價越高。', 912, 38, 2);
    expect(lines.length).toBeLessThanOrEqual(2);
    for (const line of lines) expect(measure(line, 38)).toBeLessThanOrEqual(912);

    const longLines = wrapCardLines(measure, '這是一句很長很長的話'.repeat(10), 912, 38, 2);
    expect(longLines).toHaveLength(2);
    expect(longLines[1].endsWith('…')).toBe(true);
  });

  it('明細最多 4 列，空列拿掉', () => {
    const details = normalizeCardDetails([
      { label: 'a', value: '1' },
      { label: '', value: '2' },
      { label: 'c', value: '3' },
      { label: 'd', value: '4' },
      { label: 'e', value: '5' },
      { label: 'f', value: '6' },
    ]);
    expect(details).toHaveLength(4);
    expect(details.map((d) => d.label)).toEqual(['a', 'c', 'd', 'e']);
  });
});
