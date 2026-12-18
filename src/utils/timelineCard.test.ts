import { describe, expect, it } from 'vitest';
import { buildTimelineModel, retirementHref } from './timeline';
import { cardDataFromModel, layoutTimelineCard, timelineCardFilename, TIMELINE_CARD_MAX_HEIGHT } from './timelineCard';

describe('layoutTimelineCard', () => {
  it('五節點總高不超上限、節點 y 嚴格遞增不重疊', () => {
    const nodes = Array.from({ length: 5 }, (_, i) => ({ label: `節點${i}`, value: '$1,000', note: '註記' }));
    const layout = layoutTimelineCard(nodes);
    expect(layout.height).toBeLessThanOrEqual(TIMELINE_CARD_MAX_HEIGHT);
    expect(layout.rowHeight).toBeGreaterThanOrEqual(150);
    for (let i = 1; i < layout.dotYs.length; i++) {
      expect(layout.dotYs[i] - layout.dotYs[i - 1]).toBe(layout.rowHeight);
    }
    expect(layout.footerLineY).toBeGreaterThan(layout.dotYs[layout.dotYs.length - 1]);
    expect(layout.brandY).toBeLessThan(layout.height);
  });

  it('節點很多時縮行距不裁字、總高仍有上限', () => {
    const nodes = Array.from({ length: 12 }, (_, i) => ({ label: `節點${i}`, value: '$1,000' }));
    const layout = layoutTimelineCard(nodes);
    expect(layout.height).toBeLessThanOrEqual(TIMELINE_CARD_MAX_HEIGHT + 12 * 0);
    expect(layout.rowHeight).toBeGreaterThanOrEqual(150);
  });

  it('單節點版面成立', () => {
    const layout = layoutTimelineCard([{ label: '現在', value: '$48,070' }]);
    expect(layout.dotYs).toHaveLength(1);
    expect(layout.height).toBeGreaterThan(layout.dotYs[0]);
  });
});

describe('cardDataFromModel', () => {
  it('完整模型產五節點、缺口為唯一大字、假設明標', () => {
    const model = buildTimelineModel({
      records: [
        {
          toolName: '退休金合併試算',
          href: retirementHref({
            currentAge: 45,
            retirementAge: 65,
            laborInsuranceYears: 10,
            averageInsuredSalary: 45800,
            laborPensionClaimAge: 65,
            laborSavingsMonthlyWage: 50000,
            laborSavingsYears: 10,
            laborSavingsSelfRate: 0,
            nationalPensionYears: 5,
            targetMonthlyExpense: 50000,
            annualReturnRate: 4,
          }),
          date: '2026-12-18T00:00:00.000Z',
          metrics: [],
        },
        {
          toolName: '薪資實拿試算',
          href: '/tools/salary-calculator?salary=50000&bonus=2&pen=0&dep=0&exp=25000',
          date: '2026-12-18T00:00:00.000Z',
          metrics: [],
        },
      ],
    });
    const data = cardDataFromModel(model, new Date(2026, 11, 18), 'TW-2026.12');
    expect(data.nodes).toHaveLength(5);
    expect(data.nodes.filter((n) => n.emphasis)).toHaveLength(1);
    expect(data.nodes[4].value).toContain('每月還差');
    expect(data.assumptionLine).toContain('報酬率假設 4%');
    expect(data.assumptionLine).toContain('勞保局核定');
    expect(data.dateLine).toContain('TW-2026.12');
  });

  it('檔名格式', () => {
    expect(timelineCardFilename(new Date(2026, 11, 18))).toBe('taicalc-timeline-20261218.png');
  });
});
