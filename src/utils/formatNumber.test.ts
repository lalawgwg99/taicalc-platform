import { describe, expect, it } from 'vitest';
import { formatThousands, parseThousands } from './formatNumber';

describe('formatThousands', () => {
  it('一般金額加千分位', () => {
    expect(formatThousands(1234567)).toBe('1,234,567');
    expect(formatThousands(-1234.5)).toBe('-1,234.5');
    expect(formatThousands(null)).toBe('');
    expect(formatThousands(Infinity)).toBe('');
  });

  it('1e21 不顯示科學記號', () => {
    expect(formatThousands(1e21)).toBe('1,000,000,000,000,000,000,000');
    expect(formatThousands(1.5e21)).toBe('1,500,000,000,000,000,000,000');
  });

  it('parseThousands 解析千分位與非法輸入', () => {
    expect(parseThousands('1,234,567')).toBe(1234567);
    expect(parseThousands('')).toBeNull();
    expect(parseThousands('abc')).toBeNull();
  });
});
