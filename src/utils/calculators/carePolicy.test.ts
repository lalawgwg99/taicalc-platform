import { describe, expect, it } from 'vitest';
import {
  calculateCareBudget,
  calcForeignCaregiverCost,
  calcInstitutionSubsidy,
  copayAmount,
} from './carePolicy';

// 數字紅線（CarePilot 法規核實版，2026-12-09）：搬家後逐筆對照，不可漂移。
describe('長照四包錢紅線', () => {
  it('CMS4 第三類居家照顧：照顧包自付 2,972、補助 15,608', () => {
    expect(copayAmount(18580, 0.16)).toBe(2972);
    expect(18580 - copayAmount(18580, 0.16)).toBe(15608);
  });

  it('CMS4 第三類交通第一區＋喘息：總額補助 19,048、自付 3,907', () => {
    const r = calculateCareBudget(4, 'general', 'home-care', { transportRegion: 'region1' });
    expect(r.totalSubsidyMonthly).toBe(19048);
    expect(r.outOfPocketMonthly).toBe(3907);
  });

  it('身分別自付比率：第一類 0%、第二類照顧 5%、第三類 16%', () => {
    const low = calculateCareBudget(4, 'low', 'home-care');
    expect(low.outOfPocketMonthly).toBe(0);
    const midLow = calculateCareBudget(4, 'mid-low', 'home-care');
    // 照顧 floor(18580*0.05)=929、交通 floor(1680*0.10)=168、喘息 floor(2695*0.05)=134
    expect(midLow.outOfPocketMonthly).toBe(929 + 168 + 134);
  });

  it('聘外籍看護第一包剩 30%，不是歸零', () => {
    const r = calculateCareBudget(5, 'general', 'foreign-caregiver');
    // 第一包額度 24100*0.3=7230，自付 floor(7230*0.16)=1156，補助 6074
    expect(r.totalSubsidyMonthly).toBeGreaterThan(6074);
    expect(r.outOfPocketMonthly).toBeGreaterThan(1156);
  });

  it('CMS1 未失能：額度 0，不納入給付', () => {
    const r = calculateCareBudget(1, 'general', 'home-care');
    expect(r.totalSubsidyMonthly).toBe(0);
    expect(r.outOfPocketMonthly).toBe(0);
  });
});

describe('外籍看護雇主成本', () => {
  it('預設情境每月 26,352 元', () => {
    const r = calcForeignCaregiverCost({
      monthlyWage: 20000,
      overtimeDays: 4,
      useAgency: true,
      agencyIntroFee: 20000,
    });
    expect(Math.round(r.monthlyTotal)).toBe(26352);
    expect(r.overtimeDaily).toBe(667);
    expect(r.overtimePay).toBe(2668);
  });
});

describe('住宿式機構補助', () => {
  it('CMS4 以上每月 15,000、年上限 180,000', () => {
    const r = calcInstitutionSubsidy({
      institution: 'nursing',
      qualify: 'cms4',
      monthlyFee: 45000,
      months: 12,
      transition: false,
    });
    expect(r.monthlySubsidy).toBe(15000);
    expect(r.annualSubsidy).toBe(180000);
    expect(r.monthlyGap).toBe(30000);
  });

  it('補助以實際自付為上限，月費低於補助只補到月費', () => {
    const r = calcInstitutionSubsidy({
      institution: 'ltc',
      qualify: 'disability',
      monthlyFee: 10000,
      months: 12,
      transition: false,
    });
    expect(r.annualSubsidy).toBe(120000);
  });

  it('過渡保障月數未滿 8 個月按實際月數，不直接給 12 萬', () => {
    const r = calcInstitutionSubsidy({
      institution: 'nursing',
      qualify: 'cms4',
      monthlyFee: 45000,
      months: 3,
      transition: true,
    });
    expect(r.annualSubsidy).toBe(45000);
  });

  it('既有住民每月 5,000、年上限 60,000', () => {
    const r = calcInstitutionSubsidy({
      institution: 'elderly',
      qualify: 'existing',
      monthlyFee: 45000,
      months: 12,
      transition: false,
    });
    expect(r.annualSubsidy).toBe(60000);
  });
});
