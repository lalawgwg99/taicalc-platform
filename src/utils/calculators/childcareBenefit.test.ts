import { describe, expect, it } from 'vitest';
import {
  BIRTH_SUBSIDY_PER_CHILD,
  calcChildMonthly,
  calcChildcareBenefit,
  calcChildLifetime,
  CHILD_ALLOWANCE_MONTHLY,
  GROWTH_MONTHLY,
  KINDERGARTEN_FEE_MONTHLY,
  PUBLIC_CARE_MONTHLY,
  QUASI_CARE_MONTHLY,
} from './childcareBenefit';

const newbornFirst = { ageYears: 0, birthOrder: 1, care0to2: 'self' as const, kindergarten: 'public' as const };

describe('育兒補助總額：成長津貼常數', () => {
  it('0–18 歲每月 5,000 元；出生領滿 18 歲＝108 萬（現金 72 萬＋專戶本金 36 萬）', () => {
    expect(GROWTH_MONTHLY).toBe(5000);
    const lifetime = calcChildLifetime(newbornFirst, 'plan2027');
    expect(lifetime.growthCashTotal).toBe(720000); // 5,000×72＋2,500×144
    expect(lifetime.growthEscrowTotal).toBe(360000); // 2,500×144
    expect(lifetime.growthTotal).toBe(1080000);
  });

  it('6 歲後半發半存：每月現金 2,500、存專戶 2,500', () => {
    const monthly = calcChildMonthly({ ...newbornFirst, ageYears: 8 }, 'plan2027');
    expect(monthly.growthCash).toBe(2500);
    expect(monthly.growthEscrow).toBe(2500);
    expect(monthly.netMonthly).toBe(2500);
  });

  it('現行制 2026 不含成長津貼：各年齡現金與專戶皆為 0', () => {
    expect(calcChildMonthly(newbornFirst, 'current2026').growthCash).toBe(0);
    expect(calcChildMonthly({ ...newbornFirst, ageYears: 8 }, 'current2026').growthCash).toBe(0);
    expect(calcChildMonthly({ ...newbornFirst, ageYears: 8 }, 'current2026').growthEscrow).toBe(0);
    expect(calcChildLifetime(newbornFirst, 'current2026').growthTotal).toBe(0);
  });
});

describe('育兒補助總額：每月可領（成長津貼可疊加）', () => {
  it('0 歲第 1 胎自己帶：成長 5,000＋育兒津貼 5,000＝10,000／月', () => {
    const monthly = calcChildMonthly(newbornFirst, 'plan2027');
    expect(monthly.growthCash).toBe(5000);
    expect(monthly.allowance).toBe(5000);
    expect(monthly.allowanceLabel).toContain('育兒津貼');
    expect(monthly.kindergartenFee).toBe(0);
    expect(monthly.netMonthly).toBe(10000);
  });

  it('0 歲第 1 胎送準公托：成長 5,000＋托育補助 13,000＝18,000／月', () => {
    const monthly = calcChildMonthly({ ...newbornFirst, care0to2: 'quasi' }, 'plan2027');
    expect(monthly.allowance).toBe(13000);
    expect(monthly.netMonthly).toBe(18000);
  });

  it('0 歲第 2 胎送公托：成長 5,000＋托育補助 8,000＝13,000／月', () => {
    const monthly = calcChildMonthly(
      { ageYears: 0, birthOrder: 2, care0to2: 'public', kindergarten: 'public' },
      'plan2027',
    );
    expect(monthly.allowance).toBe(8000);
    expect(monthly.netMonthly).toBe(13000);
  });

  it('2 歲第 1 胎讀公立：成長 5,000－月繳 1,000＝淨領 4,000／月，不領津貼', () => {
    const monthly = calcChildMonthly({ ...newbornFirst, ageYears: 2 }, 'plan2027');
    expect(monthly.allowance).toBe(0);
    expect(monthly.kindergartenFee).toBe(1000);
    expect(monthly.netMonthly).toBe(4000);
  });

  it('3 歲第 2 胎讀非營利：月繳 1,000；第 3 胎讀準公共：月繳 1,000；第 3 胎讀公立：免費', () => {
    expect(
      calcChildMonthly({ ageYears: 3, birthOrder: 2, care0to2: 'self', kindergarten: 'nonprofit' }, 'plan2027').kindergartenFee,
    ).toBe(1000);
    expect(
      calcChildMonthly({ ageYears: 4, birthOrder: 3, care0to2: 'self', kindergarten: 'quasi' }, 'plan2027').kindergartenFee,
    ).toBe(1000);
    expect(
      calcChildMonthly({ ageYears: 4, birthOrder: 3, care0to2: 'self', kindergarten: 'public' }, 'plan2027').kindergartenFee,
    ).toBe(0);
  });

  it('2–6 歲私幼或在家：領育兒津貼 5,000–7,000，不繳月費', () => {
    const monthly = calcChildMonthly({ ...newbornFirst, ageYears: 3, kindergarten: 'private' }, 'plan2027');
    expect(monthly.allowance).toBe(5000);
    expect(monthly.kindergartenFee).toBe(0);
    expect(monthly.netMonthly).toBe(10000);
  });

  it('兩名子女每月合計：0 歲第 1 胎自己帶＋3 歲第 2 胎讀非營利＝淨領 14,000／月', () => {
    const summary = calcChildcareBenefit({
      version: 'plan2027',
      children: [
        newbornFirst,
        { ageYears: 3, birthOrder: 2, care0to2: 'self', kindergarten: 'nonprofit' },
      ],
    });
    expect(summary.monthly.growthCash).toBe(10000);
    expect(summary.monthly.growthEscrow).toBe(0);
    expect(summary.monthly.allowance).toBe(5000);
    expect(summary.monthly.kindergartenFee).toBe(1000);
    expect(summary.monthly.netMonthly).toBe(14000);
  });
});

describe('育兒補助總額：互斥規則', () => {
  it('育兒津貼與托育補助只能擇一：自己帶就是 5,000，不會再加托育補助', () => {
    const monthly = calcChildMonthly(newbornFirst, 'plan2027');
    expect(monthly.allowance).toBe(CHILD_ALLOWANCE_MONTHLY[0]);
    expect(monthly.allowance).not.toBe(CHILD_ALLOWANCE_MONTHLY[0] + PUBLIC_CARE_MONTHLY[0]);
  });

  it('讀公立／非營利／準公共的月份不領育兒津貼：津貼 0、只剩月繳', () => {
    for (const kindergarten of ['public', 'nonprofit', 'quasi'] as const) {
      const monthly = calcChildMonthly({ ...newbornFirst, ageYears: 5, kindergarten }, 'plan2027');
      expect(monthly.allowance).toBe(0);
      expect(monthly.kindergartenFee).toBe(KINDERGARTEN_FEE_MONTHLY[kindergarten][0]);
    }
  });

  it('托育補助依胎次：第 1／2／3 名準公共 13,000／14,000／15,000', () => {
    expect(QUASI_CARE_MONTHLY).toEqual([13000, 14000, 15000]);
    expect(PUBLIC_CARE_MONTHLY).toEqual([7000, 8000, 9000]);
    expect(CHILD_ALLOWANCE_MONTHLY).toEqual([5000, 6000, 7000]);
  });
});

describe('育兒補助總額：一生總額（出生→18 歲）', () => {
  it('標準情境第 1 胎自己帶＋讀公立：全部領到 130 萬、扣月繳淨領 1,252,000', () => {
    const lifetime = calcChildLifetime(newbornFirst, 'plan2027');
    expect(lifetime.growthTotal).toBe(1080000);
    expect(lifetime.allowanceTotal).toBe(120000); // 5,000×24 月；2–6 歲讀公立不領
    expect(lifetime.birthSubsidy).toBe(BIRTH_SUBSIDY_PER_CHILD); // 2026/1/1 後出生 10 萬
    expect(lifetime.kindergartenFeeTotal).toBe(48000); // 1,000×48 月
    expect(lifetime.totalReceived).toBe(1300000);
    expect(lifetime.netLifetime).toBe(1252000);
  });

  it('0 歲第 1 胎送準公托＋私幼：津貼／補助累計 552,000，全部領到 1,732,000', () => {
    const lifetime = calcChildLifetime(
      { ageYears: 0, birthOrder: 1, care0to2: 'quasi', kindergarten: 'private' },
      'plan2027',
    );
    expect(lifetime.allowanceTotal).toBe(312000 + 240000); // 13,000×24＋5,000×48
    expect(lifetime.kindergartenFeeTotal).toBe(0);
    expect(lifetime.totalReceived).toBe(1080000 + 552000 + 100000);
    expect(lifetime.netLifetime).toBe(1732000);
  });

  it('0 歲第 2 胎送公托＋準公共：補助 192,000、月繳 96,000、淨領 1,276,000', () => {
    const lifetime = calcChildLifetime(
      { ageYears: 0, birthOrder: 2, care0to2: 'public', kindergarten: 'quasi' },
      'plan2027',
    );
    expect(lifetime.allowanceTotal).toBe(192000); // 8,000×24；2–6 歲讀準公共不領
    expect(lifetime.kindergartenFeeTotal).toBe(96000); // 2,000×48
    expect(lifetime.totalReceived).toBe(1080000 + 192000 + 100000);
    expect(lifetime.netLifetime).toBe(1276000);
  });

  it('生育補助只計 0 歲子女：8 歲孩子一生總額不含 10 萬', () => {
    const lifetime = calcChildLifetime({ ...newbornFirst, ageYears: 8 }, 'plan2027');
    expect(lifetime.birthSubsidy).toBe(0);
    expect(lifetime.totalReceived).toBe(1080000 + 120000);
    expect(lifetime.netLifetime).toBe(1152000);
  });

  it('現行制一生總額：成長 0、津貼 12 萬＋生育 10 萬－月繳 4.8 萬＝淨領 172,000', () => {
    const lifetime = calcChildLifetime(newbornFirst, 'current2026');
    expect(lifetime.growthTotal).toBe(0);
    expect(lifetime.totalReceived).toBe(220000);
    expect(lifetime.netLifetime).toBe(172000);
  });
});

describe('育兒補助總額：輸入防呆', () => {
  it('年齡夾在 0–17 歲、胎次第 3 名以上皆按第 3 名費率', () => {
    const monthly = calcChildMonthly(
      { ageYears: 25, birthOrder: 9, care0to2: 'self', kindergarten: 'public' },
      'plan2027',
    );
    expect(monthly.ageYears).toBe(17);
    expect(monthly.birthOrder).toBe(3);
    expect(monthly.growthCash).toBe(2500);
    expect(monthly.growthEscrow).toBe(2500);
  });

  it('沒填子女時用預設新生兒第 1 胎；子女數最多算 4 名', () => {
    const fallback = calcChildcareBenefit({ version: 'plan2027', children: [] });
    expect(fallback.childrenCount).toBe(1);
    expect(fallback.monthly.netMonthly).toBe(10000);
    const many = calcChildcareBenefit({
      version: 'plan2027',
      children: [1, 2, 3, 4, 5].map((birthOrder) => ({
        ageYears: 0,
        birthOrder,
        care0to2: 'self' as const,
        kindergarten: 'public' as const,
      })),
    });
    expect(many.childrenCount).toBe(4);
  });
});
