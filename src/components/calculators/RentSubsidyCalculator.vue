<template>
  <div class="calculator-shell">
    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機置頂，主數字＝每月補助估計 -->
      <aside class="order-1 lg:order-2">
        <div class="lg:sticky lg:top-6">
          <p class="text-sm font-medium text-ink-500">每月補助估計</p>
          <p class="mt-1 text-xs text-ink-400">
            <template v-if="result.eligible">依目前填寫條件估計符合資格，實際以主管機關核定為準</template>
            <template v-else>依目前填寫條件估計不符合資格，原因如下</template>
          </p>
          <div aria-live="polite" class="mt-3">
            <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight tabular-nums" :class="result.eligible ? 'text-ink-800' : 'text-ink-400'">{{ fmtMoney(result.monthlySubsidy) }}</span>
            <span class="ml-1 text-sm text-ink-500">/ 月</span>
          </div>

          <template v-if="result.eligible">
            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">補貼級別</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.tierLabel }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">基準金額（{{ result.zone.label }}）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.baseAmount) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">加碼倍數（{{ result.multiplierLabel }}）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.multiplier }} 倍</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">每月補貼上限</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.monthlyCap) }}</span>
              </div>
              <p v-if="result.cappedByRent" class="text-xs leading-relaxed text-ink-500">補貼以實際租金核計：你的月租金低於上限，所以實領以租金金額為準。</p>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">一年補助合計（×12 個月）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.annualSubsidy) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">補貼後每月自付租金</span>
                <span class="whitespace-nowrap text-lg font-bold text-amber-700 tabular-nums">{{ fmtMoney(result.rentAfterSubsidy) }}</span>
              </div>
              <p class="text-xs leading-relaxed text-ink-400">所得對照：每人每月平均所得 {{ fmtMoney(result.perCapitaIncome) }}，低於{{ result.county.label }}門檻 {{ fmtMoney(result.incomeLimit) }}（{{ result.marriageChildFamily ? '婚育家庭 3.5 倍' : '一般 3 倍' }}）。</p>
            </div>
          </template>

          <template v-else>
            <div class="mt-6 space-y-3 border-t border-paper-300 pt-5">
              <p class="text-sm font-semibold text-ink-700">不符合原因</p>
              <ul class="space-y-2">
                <li v-for="reason in result.reasons" :key="reason.code" class="text-sm leading-relaxed text-ink-600">{{ reason.text }}</li>
              </ul>
              <p v-if="result.rentCapOk && result.potentialMonthly > 0" class="text-xs leading-relaxed text-ink-500">
                若上述條件調整後符合資格，依目前級別（{{ result.tierLabel }}）與加碼（{{ result.multiplierLabel }} {{ result.multiplier }} 倍）估計，每月約可領
                <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.potentialMonthly) }}</span>。
              </p>
            </div>
          </template>

          <div v-if="result.eligible" class="mt-6 space-y-4 border-t border-paper-300 pt-5">
            <p class="text-sm font-semibold text-ink-700">反推給你看</p>
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-sm text-ink-600">家庭月收入上限（須低於）</span>
              <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.maxFamilyMonthlyIncome) }}</span>
            </div>
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-sm text-ink-600">月租至少多少才領滿上限</span>
              <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.monthlyCap) }}</span>
            </div>
            <p class="text-sm font-semibold text-ink-700">領補貼＋報稅扣租金，兩個一起算</p>
            <p class="text-xs leading-relaxed text-ink-500">不用二選一：補貼照領，報稅時租金特別扣除額（每戶上限 18 萬元）申報金額先減掉已領補貼。選你的邊際稅率看合計省多少。</p>
            <div class="flex flex-wrap gap-2" role="group" aria-label="邊際稅率">
              <button v-for="rate in [0.05, 0.12, 0.2]" :key="rate" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="taxRate === rate ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="taxRate = rate">{{ rate * 100 }}%</button>
            </div>
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-sm text-ink-600">一年補貼＋省稅合計</span>
              <span class="whitespace-nowrap text-lg font-bold text-amber-700 tabular-nums">{{ fmtMoney(combinedBenefit) }}</span>
            </div>
            <p class="text-xs leading-relaxed text-ink-400">補貼 {{ fmtMoney(result.annualSubsidy) }}＋省稅 {{ fmtMoney(taxSaving) }}（可扣租金 {{ fmtMoney(deductibleRent) }}×{{ taxRate * 100 }}%）。稅率 20% 以上有排富限制、可能不能扣租金，實際以報稅規定為準。</p>
          </div>

          <div class="mt-6 border-t border-paper-300 pt-5">
            <p class="text-sm font-semibold text-ink-700">申請文件清單</p>
            <ul class="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-600">
              <li>定期租賃契約（承租人＝申請人，載明出租人姓名、地址、租金、期限）</li>
              <li>本人金融機構帳戶證明（存摺封面）</li>
              <li>孕有胎兒：1 個月內醫療證明；弱勢身分：證明文件影本</li>
              <li>線上申請免附申請書；紙本郵寄／臨櫃才要申請書簽名或蓋章</li>
            </ul>
            <button type="button" class="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 underline-offset-4 hover:underline" @click="downloadIcs">下載申請期限提醒（.ics）→</button>
          </div>

          <div class="mt-6 border-t border-paper-300 pt-5">
            <a href="https://has.nlma.gov.tw/house300e/" target="_blank" rel="noopener" class="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 underline-offset-4 hover:underline" @click="onApplyClick">前往國土管理署線上申請 →</a>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">{{ year === 2027 ? '116 年度受理 2027 年 1 月 1 日上午 9 時至 12 月 31 日下午 5 時，計畫 74 萬戶；2026 年舊戶多由系統直接帶入，租約消滅 3 個月內補新租約。' : '115 年度受理至 2026 年 12 月 31 日下午 5 時，隨到隨辦，計畫 75 萬戶額滿即停止受理。' }}申請不需房東同意，租約也不必附房東身分證字號。</p>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-4 gap-y-1">
            <a href="/tools/rent-deduction-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">租金特別扣除額（報稅省多少）→</a>
            <a href="/tools/parental-benefit-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">育兒津貼與育嬰留停 →</a>
          </div>

          <div class="mt-3">
            <SnapshotButton tool-name="租屋補助試算" :metrics="snapshotMetrics" />
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">{{ year === 2027 ? '本試算依 116 年度公告（國署住字第 1151195952 號）與作業規定附表估計' : '本試算依 115 年度作業規定估計' }}：家庭成員（申請人、配偶、未成年子女、受監護人）須均無自有住宅且未重複接受其他住宅補貼；所得以財稅機關最近一年度資料審查。實際資格與金額以主管機關核定為準。</p>
        </div>
      </aside>

      <!-- 輸入 -->
      <div class="order-2 lg:order-1">
        <p class="text-sm leading-relaxed text-ink-500">以下為範例數字，請改成你的租屋地點與家庭狀況。所得門檻與金額依國土管理署 116 年度公告，預設以 2027 年申請試算。</p>

        <section class="mt-6">
          <h3 class="calculator-section-title">先快篩：3 題判能不能領</h3>
          <div class="mt-4 grid gap-3">
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
              <input v-model="screenNoHouse" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
              <span class="text-sm text-ink-700">家庭成員都沒有自有住宅（父母有房不算）</span>
            </label>
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
              <input v-model="screenNoDuplicate" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
              <span class="text-sm text-ink-700">沒有同時領其他政府住宅補貼／社宅補助</span>
            </label>
            <p class="text-sm leading-relaxed" :class="screenOk ? 'font-semibold text-brand-700' : 'text-ink-600'">{{ screenOk ? '快篩通過：再往下填所得與租金，馬上看每月領多少。' : '快篩未過：上面兩項與下方「合法住宅」都要符合，才有資格。' }}</p>
          </div>
          <div class="mt-5 flex flex-wrap gap-2" role="group" aria-label="申請年度">
            <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="year === 2026 ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="year = 2026">2026 年申請（115 年度）</button>
            <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="year === 2027 ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="year = 2027">2027 年申請（116 年度新制）</button>
          </div>
          <p v-if="year === 2027" class="mt-2 text-xs leading-relaxed text-ink-400">2027 年所得門檻提高（台北一般家庭每人每月低於 62,232 元），金額與加碼不變；新增同一地址核定戶數上限，分租套房往下算。</p>
        </section>

        <section class="mt-6">
          <h3 class="calculator-section-title">01 租屋地點</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rs-county" class="calculator-label">租賃房屋所在縣市</label>
              <select id="rs-county" v-model="countyId" class="input-clean min-h-[44px]" @change="onCountyChange">
                <option v-for="c in counties" :key="c.id" :value="c.id">{{ c.label }}</option>
              </select>
            </div>
            <div v-if="districtOptions.length">
              <label for="rs-district" class="calculator-label">行政區</label>
              <select id="rs-district" v-model="district" class="input-clean min-h-[44px]">
                <option v-for="d in districtOptions" :key="d.name" :value="d.name">{{ d.name }}</option>
              </select>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">{{ selectedCounty.label }}分區金額不同，選行政區會自動對應分區（目前：{{ result.zone.label }}，第二級 {{ fmtMoney(result.zone.amounts[1]) }}）。</p>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 家庭與所得</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rs-size" class="calculator-label">家庭成員人數</label>
              <input id="rs-size" v-model.number="familySize" type="number" min="1" max="20" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">家庭成員＝申請人、配偶、未成年子女（含胎兒）、受監護人；父母不計入。</p>
            </div>
            <div>
              <label for="rs-age" class="calculator-label">申請人年齡</label>
              <input id="rs-age" v-model.number="applicantAge" type="number" min="0" max="120" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">未滿 40 歲單身適用第三級與單身青年 1.2 倍加碼。</p>
            </div>
            <div>
              <label for="rs-income" class="calculator-label">家庭每月總收入（元）</label>
              <input id="rs-income" v-model.number="familyMonthlyIncome" type="number" min="0" step="1000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">換算每人每月 {{ fmtMoney(result.perCapitaIncome) }}；{{ selectedCounty.label }}門檻 {{ fmtMoney(result.incomeLimit) }}（{{ result.marriageChildFamily ? '婚育家庭 3.5 倍' : '一般 3 倍' }}），須低於門檻。官方以最近一年度綜所稅各類所得總額審查。</p>
            </div>
            <div>
              <label for="rs-rent" class="calculator-label">每月租金（元）</label>
              <input id="rs-rent" v-model.number="monthlyRent" type="number" min="0" step="500" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">{{ selectedCounty.label }}每月租金上限 {{ fmtMoney(selectedCounty.rentCap) }}，超過即不符合資格；補貼以實際租金核計，不會超過租金。</p>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">03 身分與加碼</h3>
          <div class="mt-4 grid gap-5">
            <div>
              <span class="calculator-label">低收入戶／中低收入戶</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="低收中低收身分">
                <button v-for="opt in lowIncomeOptions" :key="opt.value" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="lowIncome === opt.value ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="lowIncome = opt.value">{{ opt.label }}</button>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">家庭 2 人以上含低收、或 3 人以上含中低收 → 第一級；經濟弱勢另有 1.4 倍加碼（擇高不疊加）。</p>
            </div>

            <div>
              <span class="calculator-label">新婚家庭（結婚 2 年內）</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="新婚狀態">
                <button v-for="opt in newlywedOptions" :key="opt.value" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="newlywed === opt.value ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="newlywed = opt.value">{{ opt.label }}</button>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">2025 年底前登記結婚加碼 1.3 倍；2026 年起登記 1.5 倍。新婚與育兒家庭所得門檻放寬為 3.5 倍。</p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="rs-children" class="calculator-label">未成年子女人數（含胎兒）</label>
                <input id="rs-children" v-model.number="minorChildren" type="number" min="0" max="10" step="1" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">加碼：1 人 1.4 倍、2 人 1.6 倍、3 人 1.8 倍，超過 3 人每多 1 人再加 0.2 倍。</p>
              </div>
              <div class="flex items-end">
                <label class="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
                  <input v-model="newbornAfter2026" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
                  <span class="text-sm leading-snug text-ink-700">2026 年起有新生兒出生<span class="mt-0.5 block text-xs text-ink-400">加碼提高：1 人 2 倍、2 人 2.5 倍、3 人 3 倍，超過每多 1 人加 0.5 倍</span></span>
                </label>
              </div>
            </div>

            <div v-if="year === 2027">
              <label for="rs-area" class="calculator-label">同一地址房屋稅籍總面積（平方公尺，分租才填）</label>
              <input id="rs-area" v-model.number="taxAreaSqm" type="number" min="0" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">2027 年新增：同一地址最高核定 {{ sameAddressCap }} 戶（面積÷6.88 取整數；1 坪約 3.31㎡）。同址申請超過上限、協調不成，整批駁回；2026 年舊戶原租約期間不受限。</p>
            </div>

            <div class="grid gap-3">
              <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
                <input v-model="socialWeak" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
                <span class="text-sm leading-snug text-ink-700">具社會弱勢身分（1.2 倍加碼）<span class="mt-0.5 block text-xs text-ink-400">身心障礙者、65 歲以上申請人、原住民、遊民、特殊境遇家庭、災民、家暴或性侵害受害者等；育有未成年子女 2 人以上依法亦屬社會弱勢，系統自動計入。</span></span>
              </label>
              <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
                <input v-model="legalHousing" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
                <span class="text-sm leading-snug text-ink-700">承租處為合法住宅<span class="mt-0.5 block text-xs text-ink-400">有房屋稅籍（住家用稅率），或已保存登記且登記用途含住／套房／公寓／宿舍；頂加、違建不算。2026 年新申請案必須符合。</span></span>
              </label>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import {
  RENT_SUBSIDY_COUNTIES,
  calculateRentSubsidy,
  sameAddressHouseholdCap,
  type LowIncomeStatus,
  type NewlywedStatus,
} from '../../utils/calculators/rentSubsidy';

const counties = RENT_SUBSIDY_COUNTIES;

const countyId = ref('taipei');
const district = ref('');
const familySize = ref(2);
const applicantAge = ref(30);
const familyMonthlyIncome = ref(100000);
const monthlyRent = ref(15000);
const lowIncome = ref<LowIncomeStatus>('none');
const newlywed = ref<NewlywedStatus>('none');
const minorChildren = ref(0);
const newbornAfter2026 = ref(false);
const socialWeak = ref(false);
const legalHousing = ref(true);
const year = ref<2026 | 2027>(2027);
const screenNoHouse = ref(true);
const screenNoDuplicate = ref(true);
const taxRate = ref(0.05);
const taxAreaSqm = ref(50);

const lowIncomeOptions: { value: LowIncomeStatus; label: string }[] = [
  { value: 'none', label: '無' },
  { value: 'low', label: '低收入戶' },
  { value: 'midLow', label: '中低收入戶' },
];

const newlywedOptions: { value: NewlywedStatus; label: string }[] = [
  { value: 'none', label: '非新婚' },
  { value: 'before2026', label: '2025 年底前登記' },
  { value: 'after2026', label: '2026 年起登記' },
];

const selectedCounty = computed(() => counties.find((c) => c.id === countyId.value) ?? counties[0]);

const districtOptions = computed(() =>
  selectedCounty.value.zones.flatMap((zone, zoneIndex) =>
    (zone.districts ?? []).map((name) => ({ name, zoneIndex })),
  ),
);

const zoneIndex = computed(() => {
  const found = districtOptions.value.find((d) => d.name === district.value);
  return found ? found.zoneIndex : 0;
});

const onCountyChange = () => {
  district.value = districtOptions.value[0]?.name ?? '';
};

const num = (value: unknown) => {
  const parsed = Number(value);
  // 1e999 等非有限值不可歸零（會誤判符合資格，2026-12-28 稽核）；交 util 以超限處理
  return Number.isNaN(parsed) ? 0 : parsed;
};

const screenOk = computed(() => screenNoHouse.value && screenNoDuplicate.value && legalHousing.value);
const sameAddressCap = computed(() => sameAddressHouseholdCap(num(taxAreaSqm.value)));

const result = computed(() => calculateRentSubsidy({
  year: year.value,
  countyId: countyId.value,
  zoneIndex: zoneIndex.value,
  familySize: num(familySize.value),
  applicantAge: num(applicantAge.value),
  familyMonthlyIncome: num(familyMonthlyIncome.value),
  monthlyRent: num(monthlyRent.value),
  lowIncome: lowIncome.value,
  newlywed: newlywed.value,
  minorChildren: num(minorChildren.value),
  newbornAfter2026: newbornAfter2026.value,
  socialWeak: socialWeak.value,
  legalHousing: legalHousing.value,
  noOwnHouse: screenNoHouse.value,
  noDuplicateSubsidy: screenNoDuplicate.value,
}));

const deductibleRent = computed(() => Math.min(180000, Math.max(0, num(monthlyRent.value) * 12 - result.value.annualSubsidy)));
const taxSaving = computed(() => Math.round(deductibleRent.value * taxRate.value));
const combinedBenefit = computed(() => result.value.annualSubsidy + taxSaving.value);

const downloadIcs = () => {
  const y = year.value;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TaiCalc//rent-subsidy//ZH', 'BEGIN:VEVENT',
    `UID:rent-subsidy-${y}@taicalc.com`, `DTSTAMP:${y}0101T010000Z`,
    `DTSTART:${y}0101T010000Z`, `DTEND:${y}0101T020000Z`,
    `SUMMARY:${y} 年租屋補助申請（300 億租金補貼，隨到隨辦）`,
    `DESCRIPTION:受理至 ${y} 年 12 月 31 日下午 5 時，額滿即止。線上申請 https://has.nlma.gov.tw/house300e/`,
    'BEGIN:VALARM', 'TRIGGER:-P3D', 'ACTION:DISPLAY', 'DESCRIPTION:租屋補助申請提醒', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url; a.download = `rent-subsidy-${y}.ics`; a.click();
  URL.revokeObjectURL(url);
};

const fmtMoney = (value: number) => `$${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')}`;

const snapshotMetrics = computed(() => [
  { label: '每月補助估計', value: fmtMoney(result.value.monthlySubsidy) },
  { label: '補貼級別', value: result.value.tierLabel },
  { label: '加碼倍數', value: `${result.value.multiplier} 倍（${result.value.multiplierLabel}）` },
  { label: '一年補助合計', value: fmtMoney(result.value.annualSubsidy) },
  { label: '資格估計', value: result.value.eligible ? '符合' : '不符合' },
]);

const onApplyClick = () => {
  try {
    if (typeof window !== 'undefined' && typeof (window as any).taicalcTrackEvent === 'function') {
      (window as any).taicalcTrackEvent('rent_subsidy_apply_click', { tool_id: 'rent-subsidy-calculator' });
    }
  } catch (e) { /* 追蹤失敗不影響試算 */ }
};
</script>
