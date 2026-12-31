import { describe, expect, it } from 'vitest';

import { calculateInsurancePremiums } from './insurance';

// 2026-11-17 逐元手算核實：月薪 35,000 對應勞保／健保級距皆 36,300。
// 勞保費率 12.5%（11.5%＋就保 1%）、健保 5.17%、雇主健保按平均眷口 1.56 人計（健保署自 113 年起 0.56 人）。
describe('calculateInsurancePremiums', () => {
  it('月薪 35000：勞工 944＋563＝1507，雇主 3303＋1757＋2178＝7238', () => {
    const r = calculateInsurancePremiums({ salary: 35000, role: 'employee', dependents: 0 });
    expect(r.laborBracket).toBe(36300);
    expect(r.healthBracket).toBe(36300);
    expect(r.pensionBasis).toBe(36300);
    expect(r.workerLabor).toBe(944);
    expect(r.workerHealth).toBe(563);
    expect(r.workerTotal).toBe(1507);
    expect(r.employerLabor).toBe(3303);
    expect(r.employerHealth).toBe(1757);
    expect(r.employerPension).toBe(2178);
    expect(r.employerTotal).toBe(7238);
  });

  it('月薪 30900（基本工資）：勞工 804＋479＝1283，雇主 2812＋1495＋1854＝6161', () => {
    const r = calculateInsurancePremiums({ salary: 30900, role: 'employee', dependents: 0 });
    expect(r.laborBracket).toBe(30900);
    expect(r.healthBracket).toBe(30900);
    expect(r.workerLabor).toBe(804);
    expect(r.workerHealth).toBe(479);
    expect(r.workerTotal).toBe(1283);
    expect(r.employerLabor).toBe(2812);
    expect(r.employerHealth).toBe(1495);
    expect(r.employerPension).toBe(1854);
    expect(r.employerTotal).toBe(6161);
  });

  it('月薪 0（未填）：保費與級距全歸零，不顯示最低級距保費', () => {
    const r = calculateInsurancePremiums({ salary: 0, role: 'employee', dependents: 2 });
    expect(r.workerTotal).toBe(0);
    expect(r.employerTotal).toBe(0);
    expect(r.laborBracket).toBe(0);
    expect(r.healthBracket).toBe(0);
    expect(r.pensionBasis).toBe(0);
  });
});
