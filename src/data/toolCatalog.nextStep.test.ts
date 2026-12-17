import { describe, expect, it } from 'vitest';
import { getNextStep, nextSteps, toolCatalog } from './toolCatalog';

// 算完下一步（第一層第 13 項）：41 支人工配對表，全圖無循環（2026-12-17 新增生小孩三筆錢）。
// 終點有兩支不顯示下一步：/tools/retirement-planning 與債務雪球頁，
// 它們只當別人的終點；其餘 39 支各配一條。

const SINKS = new Set(['/tools/retirement-planning', '/tools/debt-snowball-avalanche-calculator']);
// GSC 90 天 0 點擊工具（2026-12-10 盤點）：每支至少要有一個入口
const ZERO_CLICK_TOOLS = [
  '/tools/rent-subsidy-calculator',
  '/tools/personal-loan-calculator',
  '/tools/aircon-sizing-calculator',
];
const BANNED_WORDS = ['你應該', '立即', '馬上', '限時', '優惠', '趕快', '不要錯過'];

describe('next steps', () => {
  it('covers all 41 tools: 39 with a next step, 2 sinks without one', () => {
    expect(toolCatalog).toHaveLength(41);
    for (const tool of toolCatalog) {
      if (SINKS.has(tool.href)) {
        expect(getNextStep(tool.href)).toBeUndefined();
      } else {
        expect(getNextStep(tool.href)).toBeDefined();
      }
    }
    expect(Object.keys(nextSteps)).toHaveLength(39);
  });

  it('every next step points at a real catalog tool, never at itself', () => {
    const hrefs = new Set(toolCatalog.map((tool) => tool.href));
    for (const [from, step] of Object.entries(nextSteps)) {
      expect(hrefs.has(from)).toBe(true);
      expect(hrefs.has(step.href)).toBe(true);
      expect(step.href).not.toBe(from);
      expect(getNextStep(from)?.label).toBe(
        toolCatalog.find((tool) => tool.href === step.href)?.label,
      );
    }
  });

  it('has no cycles: every chain terminates at a sink', () => {
    for (const tool of toolCatalog) {
      const seen = new Set<string>();
      let current: string | undefined = tool.href;
      while (current !== undefined) {
        expect(seen.has(current)).toBe(false);
        seen.add(current);
        if (SINKS.has(current)) break;
        current = nextSteps[current]?.href;
        expect(seen.size).toBeLessThanOrEqual(toolCatalog.length);
      }
      expect(current === undefined || SINKS.has(current)).toBe(true);
    }
  });

  it('has no two-step loops (A→B→A)', () => {
    for (const [from, step] of Object.entries(nextSteps)) {
      expect(nextSteps[step.href]?.href).not.toBe(from);
    }
  });

  it('gives every zero-click tool at least one inbound link', () => {
    const inbound = new Map<string, number>();
    for (const step of Object.values(nextSteps)) {
      inbound.set(step.href, (inbound.get(step.href) ?? 0) + 1);
    }
    for (const href of ZERO_CLICK_TOOLS) {
      expect(inbound.get(href) ?? 0).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps the copy one plain sentence, no salesy wording', () => {
    for (const step of Object.values(nextSteps)) {
      expect(step.text.length).toBeGreaterThan(0);
      expect(step.text.length).toBeLessThanOrEqual(60);
      expect(step.text.endsWith('。')).toBe(true);
      for (const word of BANNED_WORDS) {
        expect(step.text.includes(word)).toBe(false);
      }
    }
  });
});
