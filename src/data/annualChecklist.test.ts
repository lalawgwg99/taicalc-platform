import { describe, expect, it } from 'vitest';
import {
  ANNUAL_CHECKLIST,
  ANNUAL_CHECKLIST_PARAM_VERSION,
  ANNUAL_PENDING_SUMMARY,
  buildAnnualChecklistCopyText,
} from './annualChecklist';
import {
  MINIMUM_WAGE_2027,
  MINIMUM_HOURLY_WAGE_2027,
  LABOR_INSURANCE_GRADES_2027,
  LABOR_INSURANCE_MAX,
} from './calculators/taiwanInsurance';
import { BASIC_LIVING_EXPENSE_PER_PERSON, EXEMPTION_PER_PERSON } from './calculators/taiwanIncomeTax';
import { WITHHOLD_THRESHOLD } from '../utils/calculators/yearEndBonus';
import { DEADLINES } from '../utils/deadlines';
import { platformGovernance } from './regulatoryMetadata';
import { toolCatalog } from './toolCatalog';

describe('annualChecklist', () => {
  it('六筆齊全、id 不重複、每筆連一支工具', () => {
    expect(ANNUAL_CHECKLIST).toHaveLength(6);
    expect(new Set(ANNUAL_CHECKLIST.map((i) => i.id)).size).toBe(6);
    for (const item of ANNUAL_CHECKLIST) {
      expect(item.toolHref).toMatch(/^\/tools\//);
      expect(item.changeLine.length).toBeGreaterThan(10);
      expect(item.impactLine.length).toBeGreaterThan(10);
    }
  });

  it('不進 toolCatalog、工具數維持 42', () => {
    expect(toolCatalog).toHaveLength(42);
    expect(toolCatalog.some((t) => t.href === '/annual-checklist')).toBe(false);
  });

  it('顯示值與引擎常數一致（防漂移）', () => {
    const all = ANNUAL_CHECKLIST.map((i) => `${i.changeLine} ${i.impactLine} ${i.copyLine}`).join('\n');
    expect(all).toContain(MINIMUM_WAGE_2027.toLocaleString('zh-TW'));
    expect(all).toContain(String(MINIMUM_HOURLY_WAGE_2027));
    expect(all).toContain(LABOR_INSURANCE_MAX.toLocaleString('zh-TW'));
    expect(all).toContain(BASIC_LIVING_EXPENSE_PER_PERSON.toLocaleString('zh-TW'));
    expect(all).toContain(EXEMPTION_PER_PERSON.toLocaleString('zh-TW'));
    expect(all).toContain(WITHHOLD_THRESHOLD.toLocaleString('zh-TW'));
    expect(LABOR_INSURANCE_GRADES_2027).toHaveLength(10);
    expect(LABOR_INSURANCE_GRADES_2027[0]).toBe(MINIMUM_WAGE_2027);
  });

  it('實拿錨點含草案成分處必標暫估', () => {
    const wage = ANNUAL_CHECKLIST.find((i) => i.id === 'minimum-wage-2027');
    expect(wage?.impactLine).toContain('29,617');
    expect(wage?.impactLine).toContain('暫估');
    const labor = ANNUAL_CHECKLIST.find((i) => i.id === 'labor-insurance-2027');
    expect(labor?.impactLine).toContain('少約 40 元');
    expect(labor?.impactLine).toContain('少約 55 元');
    expect(labor?.impactLine).toContain('暫估');
  });

  it('健保筆待公告：無 ics、不給確定實拿', () => {
    const health = ANNUAL_CHECKLIST.find((i) => i.id === 'health-insurance-grades-2027');
    expect(health?.status).toBe('pending');
    expect(health?.ics).toBeUndefined();
    expect(health?.whenLine).toContain('待公告');
  });

  it('116 扣繳表已發布口徑，不得再寫待公告（2026-12-28 稽核）', () => {
    const all = JSON.stringify(ANNUAL_CHECKLIST) + ANNUAL_PENDING_SUMMARY + buildAnnualChecklistCopyText();
    expect(all).not.toContain('116 年度起扣點待公告');
    expect(all).not.toContain('116 年度扣繳起扣點');
    expect(all).toContain('116 年度扣繳稅額表已發布');
  });

  it('待公告彙總：健保與國保待公告、就保已正式發布', () => {
    expect(ANNUAL_PENDING_SUMMARY).toContain('健保');
    expect(ANNUAL_PENDING_SUMMARY).toContain('國民年金');
    expect(ANNUAL_PENDING_SUMMARY).toContain('就業保險投保上限分級表已');
    expect(ANNUAL_PENDING_SUMMARY).toContain('50,600');
  });

  it('報稅 ics 與 deadlines 共用 id，不重複建事件', () => {
    const tax = ANNUAL_CHECKLIST.find((i) => i.id === 'income-tax-2027');
    expect(tax?.ics?.id).toBe('income-tax-2027');
    expect(tax?.ics?.date).toBe(DEADLINES.find((d) => d.id === 'income-tax-2027')?.date);
    expect(tax?.ics?.kind).toBe('deadline');
  });

  it('effective 筆日期 2027-01-01、年終筆無 ics（不編造期限）', () => {
    const effective = ANNUAL_CHECKLIST.filter((i) => i.ics?.kind === 'effective');
    expect(effective.map((i) => i.id).sort()).toEqual([
      'labor-insurance-2027',
      'labor-pension-2027',
      'minimum-wage-2027',
    ]);
    for (const item of effective) expect(item.ics?.date).toBe('2027-01-01');
    expect(ANNUAL_CHECKLIST.find((i) => i.id === 'year-end-bonus-withholding')?.ics).toBeUndefined();
  });

  it('複製文字：六筆＋待公告行，不帶草案數字', () => {
    const text = buildAnnualChecklistCopyText();
    expect(text).toContain('2027 年度必算清單');
    for (let n = 1; n <= 6; n += 1) expect(text).toContain(`${n}. `);
    expect(text).toContain('待正式公告：健保分級表');
    // 草案數字不得進複製文字
    expect(text).not.toContain('29,617');
    expect(text).toContain('taicalc.com/annual-checklist');
  });

  it('參數版本讀中央治理', () => {
    expect(ANNUAL_CHECKLIST_PARAM_VERSION).toBe(platformGovernance.version);
  });
});
