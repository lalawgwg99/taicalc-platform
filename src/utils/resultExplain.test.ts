import { describe, expect, it } from 'vitest';
import { buildShareSummary } from './resultExplain';

describe('buildShareSummary', () => {
  it('含工具名、輸入、結果、參數年度、假設與網址，貼 LINE 可讀', () => {
    const text = buildShareSummary({
      toolName: '薪資實拿試算',
      inputSummary: '月薪 $50,000・年終 2 個月',
      metrics: [
        { label: '每月實拿', value: '$48,070' },
        { label: '整年總共', value: '$676,840' },
      ],
      assumption: '未扣年度所得稅，年終另外算。',
      version: 'TW-2026.12',
      dataYear: '2026 年度',
      url: 'https://taicalc.com/tools/salary-calculator',
    });
    expect(text).toContain('TaiCalc｜薪資實拿試算');
    expect(text).toContain('輸入：月薪 $50,000・年終 2 個月');
    expect(text).toContain('結果：每月實拿 $48,070；整年總共 $676,840');
    expect(text).toContain('參數：2026 年度（TW-2026.12）');
    expect(text).toContain('假設：未扣年度所得稅，年終另外算。');
    expect(text).toContain('https://taicalc.com/tools/salary-calculator');
  });

  it('參數版本讀傳入值不寫死：換 2027 版摘要跟著換', () => {
    const text = buildShareSummary({
      toolName: '房貸試算',
      metrics: [{ label: '每個月要繳', value: '$36,000' }],
      version: 'TW-2027.01',
      dataYear: '2027 年度',
    });
    expect(text).toContain('參數：2027 年度（TW-2027.01）');
    expect(text).not.toContain('2026');
  });

  it('空輸入與空指標不留空行，指標最多 6 筆', () => {
    const text = buildShareSummary({
      toolName: '勞退試算',
      inputSummary: '  ',
      metrics: [
        { label: '', value: '$1' },
        ...Array.from({ length: 8 }, (_, i) => ({ label: `項目${i}`, value: `$${i}` })),
      ],
      version: 'TW-2026.12',
      dataYear: '2026 年度',
    });
    expect(text).not.toContain('輸入：');
    expect(text).not.toContain('\n\n');
    expect(text).toContain('項目5 $5');
    expect(text).not.toContain('項目6');
  });
});
