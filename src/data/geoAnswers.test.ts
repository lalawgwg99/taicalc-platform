import { describe, expect, it } from 'vitest';
import { geoAnswers } from './geoAnswers';
import { toolCatalog } from './toolCatalog';
import { calculateSalaryBreakdown, calculateSalaryBreakdown2027 } from '../utils/calculators/salary';
import { calculatePayment } from '../utils/calculators/mortgage';
import { calcElectricityCostSummary, SUMMER_ELECTRICITY_RATES, NON_SUMMER_ELECTRICITY_RATES } from '../utils/calculators/electricity';
import { calculateIncomeTax } from '../utils/calculators/incomeTax';
import { calculateNationalPension } from '../utils/calculators/nationalPension';

const fmt = (n: number) => n.toLocaleString('en-US');

describe('geoAnswers 結論句數字與引擎一致', () => {
  it('每句都對應 toolCatalog 裡的真工具、且含數字', () => {
    const hrefs = new Set(toolCatalog.map((t) => t.href));
    for (const [href, text] of Object.entries(geoAnswers)) {
      expect(hrefs.has(href), href).toBe(true);
      expect(/\d/.test(text), href).toBe(true);
    }
    expect(Object.keys(geoAnswers).length).toBeGreaterThanOrEqual(12);
  });

  it('薪資：50,000 實拿與 2027 最低工資實拿', () => {
    const a = geoAnswers['/tools/salary-calculator'];
    expect(a).toContain(fmt(calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0 }).mNet));
    expect(a).toContain(fmt(calculateSalaryBreakdown2027({ salary: 30900, bonusMonths: 0, pensionRate: 0 }).mNet));
  });

  it('所得稅：單身 60 萬與 120 萬稅額', () => {
    const base = { filingStatus: 'single' as const, deductionType: 'standard' as const, dividendTaxMode: 'combined' as const };
    const a = geoAnswers['/tools/income-tax-calculator'];
    expect(a).toContain(fmt(calculateIncomeTax({ ...base, salaryIncome: 600000 }).netTax));
    expect(a).toContain(fmt(calculateIncomeTax({ ...base, salaryIncome: 1200000 }).netTax));
    expect(calculateIncomeTax({ ...base, salaryIncome: 464000 }).netTax).toBe(0);
  });

  it('房貸：1,000 萬 2.5% 30 年月付', () => {
    expect(geoAnswers['/tools/mortgage-calculator']).toContain(fmt(Math.round(calculatePayment(2.5, 360, 10000000).toNumber())));
  });

  it('電費：300 度夏月/非夏月、500 度夏月', () => {
    const a = geoAnswers['/tools/electricity-calculator'];
    expect(a).toContain(fmt(calcElectricityCostSummary(300, SUMMER_ELECTRICITY_RATES).totalCost));
    expect(a).toContain(fmt(calcElectricityCostSummary(300, NON_SUMMER_ELECTRICITY_RATES).totalCost));
    expect(a).toContain(fmt(calcElectricityCostSummary(500, SUMMER_ELECTRICITY_RATES).totalCost));
  });

  it('國保：20 年 A 式、30 年 B 式', () => {
    const a = geoAnswers['/tools/national-pension-calculator'];
    expect(a).toContain(fmt(calculateNationalPension(20).monthly));
    expect(a).toContain(fmt(calculateNationalPension(30).monthly));
  });

  it('勞保年金公式：45,800×35×1.55%', () => {
    expect(Math.round(45800 * 35 * 0.0155)).toBe(24847);
    expect(geoAnswers['/tools/labor-insurance-pension-calculator']).toContain('24,847');
  });
});
