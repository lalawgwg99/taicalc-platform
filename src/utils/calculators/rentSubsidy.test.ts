import { describe, expect, it } from 'vitest';
import {
  RENT_SUBSIDY_COUNTIES,
  calculateRentSubsidy,
  childrenMultiplier,
  type RentSubsidyInput,
} from './rentSubsidy';

// 115 年度（2026）300 億元中央擴大租金補貼：參數對國土管理署作業規定
// （115 年 1 月 9 日修正，國署住字第 1151002186 號）附表一～五核實。

const base: RentSubsidyInput = {
  countyId: 'taipei',
  familySize: 2,
  applicantAge: 30,
  familyMonthlyIncome: 100000,
  monthlyRent: 15000,
  lowIncome: 'none',
  newlywed: 'none',
  minorChildren: 0,
  legalHousing: true,
};

describe('calculateRentSubsidy', () => {
  it('台北一般 2 人家庭每人所得 50,000 → 第二級 5,000', () => {
    const r = calculateRentSubsidy(base);
    expect(r.eligible).toBe(true);
    expect(r.tier).toBe(2);
    expect(r.baseAmount).toBe(5000);
    expect(r.multiplier).toBe(1);
    expect(r.monthlySubsidy).toBe(5000);
    expect(r.annualSubsidy).toBe(60000);
    expect(r.rentAfterSubsidy).toBe(10000);
  });

  it('台北低收 2 人 → 第一級基準 8,000，經濟弱勢 1.4 倍後上限 11,200', () => {
    const r = calculateRentSubsidy({ ...base, lowIncome: 'low', monthlyRent: 20000 });
    expect(r.tier).toBe(1);
    expect(r.baseAmount).toBe(8000);
    expect(r.multiplier).toBe(1.4);
    expect(r.multiplierLabel).toBe('經濟弱勢');
    expect(r.monthlySubsidy).toBe(11200);
  });

  it('中低收需 3 人以上才第一級；2 人中低收為第二級', () => {
    const two = calculateRentSubsidy({ ...base, lowIncome: 'midLow' });
    expect(two.tier).toBe(2);
    const three = calculateRentSubsidy({ ...base, lowIncome: 'midLow', familySize: 3, familyMonthlyIncome: 120000 });
    expect(three.tier).toBe(1);
    expect(three.baseAmount).toBe(8000);
  });

  it('單身青年 30 歲台北 → 第三級 3,000×1.2＝3,600', () => {
    const r = calculateRentSubsidy({ ...base, familySize: 1, familyMonthlyIncome: 50000, monthlyRent: 12000 });
    expect(r.tier).toBe(3);
    expect(r.baseAmount).toBe(3000);
    expect(r.multiplier).toBe(1.2);
    expect(r.multiplierLabel).toBe('單身青年');
    expect(r.monthlySubsidy).toBe(3600);
  });

  it('單身 40 歲 → 第二級且無單身青年加碼', () => {
    const r = calculateRentSubsidy({ ...base, familySize: 1, applicantAge: 40, familyMonthlyIncome: 50000 });
    expect(r.tier).toBe(2);
    expect(r.multiplier).toBe(1);
    expect(r.monthlySubsidy).toBe(5000);
  });

  it('單身低收 1 人 → 具經濟弱勢不得第三級，為第二級×1.4', () => {
    const r = calculateRentSubsidy({ ...base, familySize: 1, familyMonthlyIncome: 30000, lowIncome: 'low' });
    expect(r.tier).toBe(2);
    expect(r.multiplier).toBe(1.4);
    expect(r.monthlySubsidy).toBe(7000);
  });

  it('新婚倍數依登記日期：2025 年底前 1.3、2026 年起 1.5', () => {
    const before = calculateRentSubsidy({ ...base, newlywed: 'before2026' });
    expect(before.monthlySubsidy).toBe(6500);
    const after = calculateRentSubsidy({ ...base, newlywed: 'after2026' });
    expect(after.monthlySubsidy).toBe(7500);
  });

  it('育有 2 名未成年子女：2025 前出生 1.6 倍、2026 後新生兒 2.5 倍（擇高於社會弱勢 1.2）', () => {
    const input = { ...base, familySize: 4, familyMonthlyIncome: 160000, minorChildren: 2, monthlyRent: 25000 };
    const before = calculateRentSubsidy(input);
    expect(before.tier).toBe(2);
    expect(before.multiplier).toBe(1.6);
    expect(before.monthlySubsidy).toBe(8000);
    const after = calculateRentSubsidy({ ...input, newbornAfter2026: true });
    expect(after.multiplier).toBe(2.5);
    expect(after.monthlySubsidy).toBe(12500);
  });

  it('育兒倍數逾 3 人遞增：舊制每增 +0.2、新生兒檔每增 +0.5', () => {
    expect(childrenMultiplier(1, false)).toBe(1.4);
    expect(childrenMultiplier(3, false)).toBe(1.8);
    expect(childrenMultiplier(4, false)).toBe(2.0);
    expect(childrenMultiplier(1, true)).toBe(2);
    expect(childrenMultiplier(3, true)).toBe(3);
    expect(childrenMultiplier(4, true)).toBe(3.5);
    expect(childrenMultiplier(0, true)).toBe(1);
  });

  it('加碼擇高不疊加：新婚 1.5＋育 1 子 1.4 → 採 1.5', () => {
    const r = calculateRentSubsidy({ ...base, familySize: 3, familyMonthlyIncome: 120000, newlywed: 'after2026', minorChildren: 1, monthlyRent: 20000 });
    expect(r.multiplier).toBe(1.5);
    expect(r.monthlySubsidy).toBe(7500);
  });

  it('所得超門檻 → 不符合並顯示差距；婚育家庭改用 3.5 倍門檻', () => {
    const over = calculateRentSubsidy({ ...base, familyMonthlyIncome: 130000 }); // 每人 65,000
    expect(over.eligible).toBe(false);
    expect(over.incomeOk).toBe(false);
    expect(over.incomeLimit).toBe(61137);
    expect(over.reasons.some((x) => x.code === 'income')).toBe(true);
    expect(over.monthlySubsidy).toBe(0);
    expect(over.potentialMonthly).toBe(5000);

    const marriageChild = calculateRentSubsidy({ ...base, familySize: 3, familyMonthlyIncome: 195000, minorChildren: 1 }); // 每人 65,000 < 71,327
    expect(marriageChild.incomeLimit).toBe(71327);
    expect(marriageChild.eligible).toBe(true);
  });

  it('門檻邊界：「應低於」等於門檻不符合，低 1 元符合', () => {
    const equal = calculateRentSubsidy({ ...base, familySize: 1, applicantAge: 45, familyMonthlyIncome: 61137 });
    expect(equal.incomeOk).toBe(false);
    const below = calculateRentSubsidy({ ...base, familySize: 1, applicantAge: 45, familyMonthlyIncome: 61136 });
    expect(below.incomeOk).toBe(true);
  });

  it('租金低於補助上限 → 以實際租金核計', () => {
    const r = calculateRentSubsidy({ ...base, monthlyRent: 4000 });
    expect(r.monthlyCap).toBe(5000);
    expect(r.monthlySubsidy).toBe(4000);
    expect(r.cappedByRent).toBe(true);
    expect(r.rentAfterSubsidy).toBe(0);
  });

  it('租金超過附表二上限 → 不符合；等於上限符合', () => {
    const over = calculateRentSubsidy({ ...base, monthlyRent: 56000 });
    expect(over.eligible).toBe(false);
    expect(over.rentCapOk).toBe(false);
    expect(over.reasons.some((x) => x.code === 'rentCap')).toBe(true);
    const equal = calculateRentSubsidy({ ...base, monthlyRent: 55000 });
    expect(equal.rentCapOk).toBe(true);
  });

  it('非合法住宅 → 2026 新案不符合', () => {
    const r = calculateRentSubsidy({ ...base, legalHousing: false });
    expect(r.eligible).toBe(false);
    expect(r.reasons.some((x) => x.code === 'legalHousing')).toBe(true);
  });

  it('未滿 18 歲 → 不符合', () => {
    const r = calculateRentSubsidy({ ...base, applicantAge: 17 });
    expect(r.eligible).toBe(false);
    expect(r.reasons.some((x) => x.code === 'age')).toBe(true);
  });

  it('新北分區：核心區第三級 2,400×1.2＝2,880；偏遠區 2,000×1.2＝2,400', () => {
    const core = calculateRentSubsidy({ ...base, countyId: 'new-taipei', zoneIndex: 0, familySize: 1, familyMonthlyIncome: 40000, monthlyRent: 10000 });
    expect(core.baseAmount).toBe(2400);
    expect(core.monthlySubsidy).toBe(2880);
    const remote = calculateRentSubsidy({ ...base, countyId: 'new-taipei', zoneIndex: 1, familySize: 1, familyMonthlyIncome: 40000, monthlyRent: 10000 });
    expect(remote.baseAmount).toBe(2000);
    expect(remote.monthlySubsidy).toBe(2400);
  });

  it('高雄市區第二級 3,600、租金上限 40,000', () => {
    const r = calculateRentSubsidy({ ...base, countyId: 'kaohsiung', zoneIndex: 0, familyMonthlyIncome: 90000 });
    expect(r.baseAmount).toBe(3600);
    expect(r.county.rentCap).toBe(40000);
  });

  it('金門、連江婚育門檻為官方 50,194（非媒體誤植 51,940）', () => {
    const kinmen = RENT_SUBSIDY_COUNTIES.find((c) => c.id === 'kinmen');
    expect(kinmen?.incomeLimit3).toBe(43023);
    expect(kinmen?.incomeLimit35).toBe(50194);
  });

  it('縣市表完整性：22 縣市、所得門檻與 3.5 倍關係一致（四捨五入容差 1 元）', () => {
    expect(RENT_SUBSIDY_COUNTIES).toHaveLength(22);
    for (const c of RENT_SUBSIDY_COUNTIES) {
      expect(Math.abs(c.incomeLimit35 - (c.incomeLimit3 / 3) * 3.5)).toBeLessThanOrEqual(1);
      expect(c.zones.length).toBeGreaterThanOrEqual(1);
      for (const z of c.zones) {
        expect(z.amounts[0]).toBeGreaterThan(z.amounts[1]);
        expect(z.amounts[1]).toBeGreaterThan(z.amounts[2]);
      }
    }
  });

  it('防呆：人數 0 箝制為 1、負數與 NaN 不產生 NaN 結果', () => {
    const r = calculateRentSubsidy({ ...base, familySize: 0, familyMonthlyIncome: -5000, monthlyRent: Number.NaN });
    expect(r.familySize).toBe(1);
    expect(Number.isFinite(r.monthlySubsidy)).toBe(true);
    expect(r.monthlySubsidy).toBe(0);
  });

  it('所得 0 → 符合所得門檻', () => {
    const r = calculateRentSubsidy({ ...base, familyMonthlyIncome: 0 });
    expect(r.incomeOk).toBe(true);
    expect(r.eligible).toBe(true);
  });
});

describe('116 年度（2027）', () => {
  it('所得門檻提高：台北每人 62,000 一般家庭 2026 超標、2027 符合', async () => {
    const { calculateRentSubsidy: calc } = await import('./rentSubsidy');
    const input = { ...base, familyMonthlyIncome: 124000 };
    expect(calc(input).incomeOk).toBe(false);
    const r27 = calc({ ...input, year: 2027 });
    expect(r27.incomeLimit).toBe(62232);
    expect(r27.incomeOk).toBe(true);
    expect(r27.monthlySubsidy).toBe(5000);
  });
  it('同址戶數上限：50㎡→7 戶、10 坪(33.06㎡)→4 戶', async () => {
    const { sameAddressHouseholdCap } = await import('./rentSubsidy');
    expect(sameAddressHouseholdCap(50)).toBe(7);
    expect(sameAddressHouseholdCap(33.05785)).toBe(4);
    expect(sameAddressHouseholdCap(0)).toBe(0);
  });

  it('收入/租金 Infinity 或負數不判符合；整數欄無條件捨去（2026-12-28 稽核）', () => {
    expect(calculateRentSubsidy({ ...base, familyMonthlyIncome: Infinity }).eligible).toBe(false);
    expect(calculateRentSubsidy({ ...base, familyMonthlyIncome: -99999 }).eligible).toBe(false);
    expect(calculateRentSubsidy({ ...base, monthlyRent: Infinity }).eligible).toBe(false);
    expect(calculateRentSubsidy({ ...base, familySize: 1, applicantAge: 17.6 }).eligible).toBe(false);
    const r = calculateRentSubsidy({ ...base, monthlyRent: 100.5 });
    expect(r.monthlySubsidy).toBeLessThanOrEqual(100);
  });
});

describe('巡檢 2026-12-31：快篩資格接判定', () => {
  it('有自有住宅（noOwnHouse=false）→ 不符合、補助 0', () => {
    const r = calculateRentSubsidy({ ...base, noOwnHouse: false });
    expect(r.eligible).toBe(false);
    expect(r.monthlySubsidy).toBe(0);
    expect(r.reasons.some((x) => x.code === 'ownHouse')).toBe(true);
  });
  it('重複領其他住宅補貼（noDuplicateSubsidy=false）→ 不符合、補助 0', () => {
    const r = calculateRentSubsidy({ ...base, noDuplicateSubsidy: false });
    expect(r.eligible).toBe(false);
    expect(r.monthlySubsidy).toBe(0);
    expect(r.reasons.some((x) => x.code === 'duplicateSubsidy')).toBe(true);
  });
});

describe('巡檢 2027-01-01 第4組：負租金／負所得不顯示天文數字', () => {
  it('負租金 → 不符合、理由明示負數、不出現 MAX_SAFE_INTEGER', () => {
    const r = calculateRentSubsidy({ ...base, monthlyRent: -1 });
    expect(r.eligible).toBe(false);
    expect(r.monthlySubsidy).toBe(0);
    const text = r.reasons.map((x) => x.text).join(' ');
    expect(text).toContain('負數');
    expect(text).not.toContain('9,007,199,254,740,991');
    expect(r.potentialMonthly).toBeLessThan(1_000_000);
    expect(r.rentAfterSubsidy).toBeLessThan(1_000_000);
  });
  it('負所得 → 不符合、理由明示負數、每人所得不顯示天文數字', () => {
    const r = calculateRentSubsidy({ ...base, familyMonthlyIncome: -50000 });
    expect(r.eligible).toBe(false);
    const text = r.reasons.map((x) => x.text).join(' ');
    expect(text).toContain('負數');
    expect(text).not.toContain('9,007,199,254,740,991');
    expect(Math.abs(r.perCapitaIncome)).toBeLessThan(1_000_000);
  });
});
