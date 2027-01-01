import { fin, money } from './decisionTools';

// 租屋補助試算：115 年度（2026）「300 億元中央擴大租金補貼」。
// 參數來源（2026-12-07 查證）：內政部國土管理署「三百億元中央擴大租金補貼
// 專案計畫作業規定」115 年 1 月 9 日修正（國署住字第 1151002186 號，行政院
// 公報第 032 卷第 006 期）附表一（所得基準）、附表二（每月租金上限）、
// 附表三（經濟或社會弱勢身分）、附表四（每月租金補貼金額表）、附表五
// （金額加碼表）；115 年度計畫 75 萬戶、受理 115/1/1 9:00–12/31 17:00
// 隨到隨辦（115 年度問與答）。115 年起新申請案不再接受無房屋稅籍之
// 未保存登記建物（國署住字第 1140002567 號函），舊戶同址續領至 115 年
// 補貼期間結束。
//
// 關鍵規則（作業規定）：
// - 第四點：家庭成員平均每人每月所得應「低於」最低生活費 3 倍；
//   新婚家庭或育有未成年子女（胎兒）家庭低於 3.5 倍（附表一）。
//   所得＝財稅機關最近一年度綜所稅各類所得給付總額合計（含分離課稅）。
// - 第五點：房屋須具房屋稅籍且按住家用稅率課徵房屋稅，或已保存登記
//   建物登記主要用途含「住／農舍／套房／公寓／宿舍」；每月租金不得
//   超過附表二租金上限。
// - 第九點：以實際租金金額核計，每戶每月最高補貼金額如附表四及附表五
//   → 補貼＝min（實際租金，級別金額上限×加碼倍數）。
// - 附表五註 1：同時符合二種以上加碼身分者，擇高補貼（不疊加）。

export interface RentSubsidyZone {
  label: string;
  districts?: string[];
  // [第一級, 第二級, 第三級] 每月補貼金額上限
  amounts: [number, number, number];
}

export interface RentSubsidyCounty {
  id: string;
  label: string;
  // 附表一：每人每月平均所得應低於（3 倍 / 婚育 3.5 倍）
  incomeLimit3: number;
  incomeLimit35: number;
  // 附表二：每月租金上限（超過即不符合）
  rentCap: number;
  zones: RentSubsidyZone[];
}

// 附表一備註：金門、連江 3.5 倍官方金額為 50,194 元（最低生活費 14,341×3.5
// 四捨五入）；部分媒體彙整誤植 51,940，以作業規定附表一為準。
const OTHER_INCOME = { incomeLimit3: 46545, incomeLimit35: 54303 };
const OTHER_AMOUNTS: [number, number, number] = [3600, 3200, 2000];
const METRO_AMOUNTS: [number, number, number] = [5000, 4000, 2400];
const MID_AMOUNTS: [number, number, number] = [4000, 3600, 2200];

export const RENT_SUBSIDY_COUNTIES: RentSubsidyCounty[] = [
  {
    id: 'taipei', label: '臺北市', incomeLimit3: 61137, incomeLimit35: 71327, rentCap: 55000,
    zones: [{ label: '臺北市', amounts: [8000, 5000, 3000] }],
  },
  {
    id: 'new-taipei', label: '新北市', incomeLimit3: 50700, incomeLimit35: 59150, rentCap: 45000,
    zones: [
      {
        label: '核心區（18 區）', amounts: METRO_AMOUNTS,
        districts: ['三重區', '土城區', '中和區', '永和區', '汐止區', '板橋區', '新店區', '新莊區', '蘆洲區', '八里區', '三峽區', '五股區', '林口區', '泰山區', '淡水區', '深坑區', '樹林區', '鶯歌區'],
      },
      {
        label: '偏遠區（11 區）', amounts: OTHER_AMOUNTS,
        districts: ['三芝區', '平溪區', '石門區', '石碇區', '坪林區', '金山區', '烏來區', '貢寮區', '瑞芳區', '萬里區', '雙溪區'],
      },
    ],
  },
  {
    id: 'taoyuan', label: '桃園市', incomeLimit3: 50304, incomeLimit35: 58688, rentCap: 45000,
    zones: [{ label: '桃園市', amounts: METRO_AMOUNTS }],
  },
  {
    id: 'taichung', label: '臺中市', incomeLimit3: 48231, incomeLimit35: 56270, rentCap: 45000,
    zones: [
      {
        label: '市區（17 區）', amounts: METRO_AMOUNTS,
        districts: ['中區', '北區', '北屯區', '西區', '西屯區', '東區', '南區', '南屯區', '大里區', '大雅區', '潭子區', '龍井區', '豐原區', '大甲區', '太平區', '沙鹿區', '烏日區'],
      },
      {
        label: '其他區（12 區）', amounts: OTHER_AMOUNTS,
        districts: ['東勢區', '神岡區', '大安區', '大肚區', '外埔區', '石岡區', '后里區', '和平區', '梧棲區', '清水區', '新社區', '霧峰區'],
      },
    ],
  },
  {
    id: 'tainan', label: '臺南市', incomeLimit3: 46545, incomeLimit35: 54303, rentCap: 40000,
    zones: [
      {
        label: '市區（19 區）', amounts: MID_AMOUNTS,
        districts: ['中西區', '北區', '安平區', '東區', '南區', '永康區', '善化區', '新市區', '安南區', '仁德區', '安定區', '西港區', '佳里區', '柳營區', '麻豆區', '新化區', '新營區', '歸仁區', '鹽水區'],
      },
      {
        label: '其他區（18 區）', amounts: OTHER_AMOUNTS,
        districts: ['下營區', '將軍區', '學甲區', '關廟區', '七股區', '大內區', '山上區', '六甲區', '北門區', '左鎮區', '玉井區', '白河區', '官田區', '東山區', '南化區', '後壁區', '楠西區', '龍崎區'],
      },
    ],
  },
  {
    id: 'kaohsiung', label: '高雄市', incomeLimit3: 48120, incomeLimit35: 56140, rentCap: 40000,
    zones: [
      {
        label: '市區（30 區）', amounts: MID_AMOUNTS,
        districts: ['小港區', '旗津區', '大社區', '大寮區', '大樹區', '仁武區', '岡山區', '林園區', '梓官區', '鳥松區', '茄萣區', '湖內區', '路竹區', '旗山區', '鳳山區', '橋頭區', '燕巢區', '三民區', '左營區', '前金區', '前鎮區', '苓雅區', '新興區', '楠梓區', '鼓山區', '鹽埕區', '永安區', '阿蓮區', '美濃區', '彌陀區'],
      },
      {
        label: '偏遠區（8 區）', amounts: OTHER_AMOUNTS,
        districts: ['內門區', '六龜區', '田寮區', '甲仙區', '杉林區', '那瑪夏區', '茂林區', '桃源區'],
      },
    ],
  },
  { id: 'keelung', label: '基隆市', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '基隆市', amounts: OTHER_AMOUNTS }] },
  { id: 'hsinchu-city', label: '新竹市', ...OTHER_INCOME, rentCap: 45000, zones: [{ label: '新竹市', amounts: METRO_AMOUNTS }] },
  { id: 'hsinchu-county', label: '新竹縣', ...OTHER_INCOME, rentCap: 45000, zones: [{ label: '新竹縣', amounts: METRO_AMOUNTS }] },
  { id: 'miaoli', label: '苗栗縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '苗栗縣', amounts: OTHER_AMOUNTS }] },
  { id: 'changhua', label: '彰化縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '彰化縣', amounts: OTHER_AMOUNTS }] },
  { id: 'nantou', label: '南投縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '南投縣', amounts: OTHER_AMOUNTS }] },
  { id: 'yunlin', label: '雲林縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '雲林縣', amounts: OTHER_AMOUNTS }] },
  { id: 'chiayi-city', label: '嘉義市', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '嘉義市', amounts: OTHER_AMOUNTS }] },
  { id: 'chiayi-county', label: '嘉義縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '嘉義縣', amounts: OTHER_AMOUNTS }] },
  { id: 'pingtung', label: '屏東縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '屏東縣', amounts: OTHER_AMOUNTS }] },
  { id: 'yilan', label: '宜蘭縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '宜蘭縣', amounts: OTHER_AMOUNTS }] },
  { id: 'hualien', label: '花蓮縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '花蓮縣', amounts: OTHER_AMOUNTS }] },
  { id: 'taitung', label: '臺東縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '臺東縣', amounts: OTHER_AMOUNTS }] },
  { id: 'penghu', label: '澎湖縣', ...OTHER_INCOME, rentCap: 39000, zones: [{ label: '澎湖縣', amounts: OTHER_AMOUNTS }] },
  { id: 'kinmen', label: '金門縣', incomeLimit3: 43023, incomeLimit35: 50194, rentCap: 39000, zones: [{ label: '金門縣', amounts: OTHER_AMOUNTS }] },
  { id: 'lienchiang', label: '連江縣', incomeLimit3: 43023, incomeLimit35: 50194, rentCap: 39000, zones: [{ label: '連江縣', amounts: OTHER_AMOUNTS }] },
];

export type LowIncomeStatus = 'none' | 'low' | 'midLow';
// 新婚家庭（申請日前 2 年內結婚）：登記日期分檔（附表五）
export type NewlywedStatus = 'none' | 'before2026' | 'after2026';

export type RentSubsidyYear = 2026 | 2027;

// 116 年度（2027）附表一所得基準（國署住字第 1151195952 號公告，
// 115/10/13）：最低生活費調整，臺北/新北/桃園/臺中/高雄/金門連江提高，
// 臺南與其餘縣市不變。金額級距（附表五）、租金上限（附表二）、加碼
// 倍數（附表六）與 115 年度相同；116 年新增同一租賃地址核定戶數上限
// （房屋稅籍總面積÷6.88㎡取整數），計畫戶數 74 萬戶。
export const RENT_SUBSIDY_2027_INCOME: Record<string, { incomeLimit3: number; incomeLimit35: number }> = {
  taipei: { incomeLimit3: 62232, incomeLimit35: 72604 },
  'new-taipei': { incomeLimit3: 53250, incomeLimit35: 62125 },
  taoyuan: { incomeLimit3: 51558, incomeLimit35: 60151 },
  taichung: { incomeLimit3: 49293, incomeLimit35: 57509 },
  kaohsiung: { incomeLimit3: 50910, incomeLimit35: 59395 },
  kinmen: { incomeLimit3: 45519, incomeLimit35: 53106 },
  lienchiang: { incomeLimit3: 45519, incomeLimit35: 53106 },
};

// 同一租賃地址最高核定戶數（116 年起）：稅籍總面積（㎡）÷6.88，無條件捨去
export function sameAddressHouseholdCap(taxAreaSqm: number): number {
  const area = fin(taxAreaSqm);
  return area > 0 ? Math.floor(area / 6.88) : 0;
}

export interface RentSubsidyInput {
  // 申請年度：2026（115 年度，預設）或 2027（116 年度）
  year?: RentSubsidyYear;
  countyId: string;
  zoneIndex?: number;
  familySize: number;
  applicantAge: number;
  // 家庭月總收入（工具換算每人每月；官方以最近一年度綜所稅所得總額÷12÷人數審查）
  familyMonthlyIncome: number;
  monthlyRent: number;
  lowIncome: LowIncomeStatus;
  newlywed: NewlywedStatus;
  minorChildren: number;
  // 115 年 1 月 1 日後（含）有新生兒出生（附表五高倍數檔）
  newbornAfter2026?: boolean;
  // 社會弱勢身分（附表三：身心障礙、65 歲以上申請人、原住民、遊民、特殊境遇家庭、
  // 災民、家暴或性侵害受害者等；育有未成年子女 2 人以上依法亦屬社會弱勢，自動計入）
  socialWeak?: boolean;
  // 合法住宅：有房屋稅籍（住家用稅率）或已保存登記且登記用途含住／套房／公寓／宿舍
  legalHousing: boolean;
  // 快篩：家庭成員均無自有住宅（未傳視為符合，維持舊呼叫相容）
  noOwnHouse?: boolean;
  // 快篩：未同時領取其他住宅補貼（未傳視為符合）
  noDuplicateSubsidy?: boolean;
}

export interface RentSubsidyReason {
  code: 'age' | 'income' | 'rentCap' | 'legalHousing' | 'ownHouse' | 'duplicateSubsidy';
  text: string;
}

const clampInt = (value: number, min: number, max: number) => {
  const n = Math.floor(fin(value));
  return Math.min(max, Math.max(min, n));
};

// 育有未成年子女（胎兒）加碼倍數（附表五）
export function childrenMultiplier(children: number, newbornAfter2026: boolean): number {
  const n = clampInt(children, 0, 10);
  if (n === 0) return 1;
  if (newbornAfter2026) {
    // 115/1/1 後有新生兒出生：1 人 2 倍、2 人 2.5 倍、3 人 3 倍，逾 3 人每增 +0.5
    return n <= 3 ? [2, 2.5, 3][n - 1] : 3 + (n - 3) * 0.5;
  }
  // 114/12/31 前育有：1 人 1.4 倍、2 人 1.6 倍、3 人 1.8 倍，逾 3 人每增 +0.2
  return n <= 3 ? [1.4, 1.6, 1.8][n - 1] : 1.8 + (n - 3) * 0.2;
}

export function calculateRentSubsidy(input: RentSubsidyInput) {
  const year: RentSubsidyYear = input.year === 2027 ? 2027 : 2026;
  const baseCounty = RENT_SUBSIDY_COUNTIES.find((c) => c.id === input.countyId) ?? RENT_SUBSIDY_COUNTIES[0];
  const county = year === 2027 && RENT_SUBSIDY_2027_INCOME[baseCounty.id]
    ? { ...baseCounty, ...RENT_SUBSIDY_2027_INCOME[baseCounty.id] }
    : baseCounty;
  const zoneIndex = clampInt(input.zoneIndex ?? 0, 0, county.zones.length - 1);
  const zone = county.zones[zoneIndex];

  const familySize = clampInt(input.familySize, 1, 20);
  const applicantAge = clampInt(input.applicantAge, 0, 120);
  // 非有限/負數收入與租金不得歸零判符合資格（2026-12-28 稽核），
  // 但也不可把哨兵值 MAX_SAFE_INTEGER 顯示給客人（2027-01-01 巡檢第 4 組）：
  // 標記無效、判定不符合、理由明示負數，顯示數值夾回合理範圍。
  const incomeInvalid = !(Number.isFinite(input.familyMonthlyIncome) && input.familyMonthlyIncome >= 0);
  const rentInvalid = !(Number.isFinite(input.monthlyRent) && input.monthlyRent >= 0);
  const familyMonthlyIncome = incomeInvalid ? 0 : input.familyMonthlyIncome;
  const monthlyRent = rentInvalid ? 0 : input.monthlyRent;
  const minorChildren = clampInt(input.minorChildren, 0, 10);
  const newbornAfter2026 = Boolean(input.newbornAfter2026);

  const economicWeak = input.lowIncome === 'low' || input.lowIncome === 'midLow';
  // 附表三：育有未成年子女（胎兒）2 人以上亦屬社會弱勢
  const socialWeak = Boolean(input.socialWeak) || minorChildren >= 2;

  // 所得門檻：新婚或育有未成年子女（胎兒）家庭適用 3.5 倍，其餘 3 倍
  const marriageChildFamily = input.newlywed !== 'none' || minorChildren > 0;
  const incomeLimit = marriageChildFamily ? county.incomeLimit35 : county.incomeLimit3;
  const perCapitaIncome = familyMonthlyIncome / familySize;
  // 作業規定用語為「應低於」：等於門檻即不符合
  const incomeOk = !incomeInvalid && perCapitaIncome < incomeLimit;
  // 符合所得門檻的家庭月總收入上限（需嚴格低於）
  const maxFamilyMonthlyIncome = incomeLimit * familySize;

  const rentCapOk = !rentInvalid && monthlyRent <= county.rentCap;
  const ageOk = applicantAge >= 18;
  const legalOk = Boolean(input.legalHousing);
  const ownHouseOk = input.noOwnHouse !== false;
  const duplicateOk = input.noDuplicateSubsidy !== false;

  const reasons: RentSubsidyReason[] = [];
  if (!ageOk) {
    reasons.push({ code: 'age', text: '申請人須年滿 18 歲（已成年）；未成年僅限安置結束無法返家等特殊情形。' });
  }
  if (incomeInvalid) {
    reasons.push({ code: 'income', text: '家庭月總收入不可為負數，請填 0 以上的金額再試算。' });
  } else if (!incomeOk) {
    reasons.push({
      code: 'income',
      text: `每人每月平均所得 ${money(perCapitaIncome).toLocaleString('zh-TW')} 元，未低於${county.label}門檻 ${incomeLimit.toLocaleString('zh-TW')} 元（${marriageChildFamily ? '婚育家庭 3.5 倍' : '一般 3 倍'}），超出 ${money(perCapitaIncome - incomeLimit).toLocaleString('zh-TW')} 元；家庭月總收入需低於 ${maxFamilyMonthlyIncome.toLocaleString('zh-TW')} 元。`,
    });
  }
  if (rentInvalid) {
    reasons.push({ code: 'rentCap', text: '每月租金不可為負數，請填 0 以上的金額再試算。' });
  } else if (!rentCapOk) {
    reasons.push({
      code: 'rentCap',
      text: `每月租金 ${monthlyRent.toLocaleString('zh-TW')} 元超過${county.label}租金上限 ${county.rentCap.toLocaleString('zh-TW')} 元，依規定不符合申請資格。`,
    });
  }
  if (!legalOk) {
    reasons.push({
      code: 'legalHousing',
      text: '2026 年新申請案承租處須為合法住宅（有房屋稅籍，或已保存登記且登記用途含住／套房／公寓／宿舍）；頂樓加蓋、違建等無稅籍未保存登記建物不符合。2025 年已領取的舊戶同址續租可領至 2026 年底。',
    });
  }

  if (!ownHouseOk) {
    reasons.push({
      code: 'ownHouse',
      text: '家庭成員持有自有住宅者不符合申請資格（須家庭成員均無自有住宅）。',
    });
  }
  if (!duplicateOk) {
    reasons.push({
      code: 'duplicateSubsidy',
      text: '已同時領取其他住宅補貼者不得重複申請本補貼。',
    });
  }

  const eligible = ageOk && incomeOk && rentCapOk && legalOk && ownHouseOk && duplicateOk;

  // 級別（附表四）：第一級＝2 人以上含低收入戶，或 3 人以上含中低收入戶；
  // 第三級＝家庭成員 1 人、未滿 40 歲、未具經濟或社會弱勢身分；其餘第二級。
  let tier: 1 | 2 | 3 = 2;
  if ((familySize >= 2 && input.lowIncome === 'low') || (familySize >= 3 && input.lowIncome === 'midLow')) {
    tier = 1;
  } else if (familySize === 1 && applicantAge < 40 && !economicWeak && !socialWeak) {
    tier = 3;
  }
  const baseAmount = zone.amounts[tier - 1];

  // 加碼倍數（附表五）：同時符合二種以上身分者擇高，不疊加
  const candidates: { label: string; value: number }[] = [];
  if (familySize === 1 && applicantAge >= 18 && applicantAge < 40) {
    candidates.push({ label: '單身青年', value: 1.2 });
  }
  if (input.newlywed === 'before2026') candidates.push({ label: '新婚家庭（2025 年底前登記）', value: 1.3 });
  if (input.newlywed === 'after2026') candidates.push({ label: '新婚家庭（2026 年起登記）', value: 1.5 });
  if (minorChildren > 0) {
    candidates.push({
      label: newbornAfter2026 ? '育有未成年子女（2026 年後新生兒）' : '育有未成年子女',
      value: childrenMultiplier(minorChildren, newbornAfter2026),
    });
  }
  if (economicWeak) candidates.push({ label: '經濟弱勢', value: 1.4 });
  if (socialWeak) candidates.push({ label: '社會弱勢', value: 1.2 });

  const applied = candidates.reduce<{ label: string; value: number }>(
    (best, c) => (c.value > best.value ? c : best),
    { label: '無加碼', value: 1 },
  );
  const multiplier = applied.value;

  const monthlyCap = money(baseAmount * multiplier);
  // 以實際租金核計：補貼不超過實際租金
  const potentialMonthly = Math.min(Math.floor(monthlyRent), monthlyCap);
  const monthlySubsidy = eligible ? potentialMonthly : 0;

  return {
    year,
    eligible,
    reasons,
    county,
    zone,
    zoneIndex,
    familySize,
    applicantAge,
    minorChildren,
    marriageChildFamily,
    incomeLimit,
    perCapitaIncome: money(perCapitaIncome),
    maxFamilyMonthlyIncome: money(maxFamilyMonthlyIncome),
    incomeOk,
    rentCapOk,
    tier,
    tierLabel: ['第一級', '第二級', '第三級'][tier - 1],
    baseAmount,
    multiplier,
    multiplierLabel: applied.label,
    multiplierCandidates: candidates,
    monthlyCap,
    potentialMonthly: money(potentialMonthly),
    monthlySubsidy: money(monthlySubsidy),
    annualSubsidy: money(monthlySubsidy * 12),
    rentAfterSubsidy: money(Math.max(0, monthlyRent - monthlySubsidy)),
    cappedByRent: monthlyRent < monthlyCap,
  };
}
