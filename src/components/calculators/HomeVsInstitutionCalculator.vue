<template>
  <div class="calculator-shell">
    <section class="calculator-card">
      <h2 class="care-h2">先選長輩的狀況</h2>

      <label class="calculator-label mt-5">失能等級（CMS）：{{ cmsLevel }} 級・{{ getCMSLevelName(cmsLevel) }}</label>
      <div class="grid grid-cols-8 gap-1.5">
        <button v-for="lv in [1, 2, 3, 4, 5, 6, 7, 8]" :key="lv" type="button" class="care-level"
          :class="{ 'care-chip-active': cmsLevel === lv }" @click="cmsLevel = lv">{{ lv }}</button>
      </div>
      <p class="care-hint">不知道等級？打 1966 請照管中心評估（前 5 分鐘免費）。1 級是未失能，不納入長照給付。</p>

      <div class="grid sm:grid-cols-2 gap-4 mt-5">
        <label class="block">
          <span class="calculator-label">收入身分（影響部分負擔）</span>
          <select v-model="incomeStatus" class="calculator-input w-full" style="min-height: 44px">
            <option value="general">第三類（一般戶）</option>
            <option value="mid-low">第二類（中低老人津貼／身障生活補助）</option>
            <option value="low">第一類（列冊低收、中低收）</option>
          </select>
        </label>
        <label class="block">
          <span class="calculator-label">交通接送分區（影響在宅交通部分負擔）</span>
          <select v-model="transportRegion" class="calculator-input w-full" style="min-height: 44px">
            <option v-for="(r, key) in TRANSPORT_REGIONS" :key="key" :value="key">
              {{ r.label }}（每月額度 ${{ fmt(r.monthlyQuota) }}）
            </option>
          </select>
        </label>
      </div>
      <p class="care-hint">列冊中低收入戶是第一類，免部分負擔；第二類是領中低收入老人津貼或身障生活補助的人（照顧部分負擔 5%）。</p>

      <div class="grid sm:grid-cols-2 gap-2 mt-4">
        <label class="care-check">
          <input type="checkbox" v-model="hasDisabilityCert" />
          <span>領有中度以上身心障礙證明<span class="care-hint">未達 CMS 4 級也可取得住宿補助資格</span></span>
        </label>
        <label class="care-check">
          <input type="checkbox" v-model="isExistingResident" />
          <span>2023 年 1 月 1 日前已入住機構的既有住民<span class="care-hint">未達 CMS 4 級者每月補助 $5,000</span></span>
        </label>
      </div>
    </section>

    <div class="grid lg:grid-cols-2 gap-6 items-start">
      <section class="calculator-card">
        <h2 class="care-h2">住在家裡（在宅）</h2>
        <p class="care-note">長照服務用到核定額度時的每月自付</p>

        <div class="mt-4 py-2 flex items-baseline justify-between gap-3 border-b border-paper-200">
          <div>
            <div class="text-sm">長照服務部分負擔</div>
            <div class="text-xs text-ink-400">照顧＋交通＋喘息三包，政府另補助 ${{ fmt(home.totalSubsidyMonthly) }}/月</div>
          </div>
          <div class="text-[15px] font-medium tabular-nums shrink-0">${{ fmt(home.outOfPocketMonthly) }}</div>
        </div>

        <div class="space-y-4 mt-4">
          <label class="block">
            <span class="calculator-label">耗材費（尿布、看護墊、濕紙巾等，元/月）</span>
            <input type="number" min="0" v-model.number="homeConsumables" class="calculator-input w-full" />
            <span class="care-hint">無官方標準，預設 $3,000 是常見估算，依實際用量改</span>
          </label>
          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="calculator-label">家人每月請假天數</span>
              <input type="number" min="0" max="31" v-model.number="leaveDays" class="calculator-input w-full" />
            </label>
            <label class="block">
              <span class="calculator-label">請假一天的薪資損失（元）</span>
              <input type="number" min="0" v-model.number="dailyWage" class="calculator-input w-full" />
            </label>
          </div>
          <div class="py-1 flex items-baseline justify-between gap-3">
            <div>
              <div class="text-sm">家人請假成本</div>
              <div class="text-xs text-ink-400">陪同就醫、照顧空窗、臨時狀況</div>
            </div>
            <div class="text-[15px] font-medium tabular-nums shrink-0">${{ fmt(leaveCost) }}</div>
          </div>
          <label class="block">
            <span class="calculator-label">其他自費（自費居服、送餐等，元/月）</span>
            <input type="number" min="0" v-model.number="homeOther" class="calculator-input w-full" />
          </label>
        </div>

        <div class="mt-5 pt-4 border-t-2 border-paper-200">
          <p class="text-sm font-semibold text-ink-400">在宅每月總自付</p>
          <p class="care-big">${{ fmt(homeTotal) }}</p>
          <p v-if="home.assistiveDeviceQuota > 0" class="care-hint">
            另有輔具及居家無障礙額度 ${{ fmt(home.assistiveDeviceQuota) }}（每 3 年，非每月，不併入上表）。
          </p>
        </div>
      </section>

      <section class="calculator-card">
        <h2 class="care-h2">入住住宿式機構</h2>
        <p class="care-note">護理之家、長照機構、老人福利機構（養護型）</p>

        <div class="space-y-4 mt-4">
          <label class="block">
            <span class="calculator-label">機構月費（照護費＋住房＋膳食，元/月）</span>
            <input type="number" min="0" v-model.number="facilityFee" class="calculator-input w-full" />
            <span class="care-hint">預設 $45,000 是全國平均估算，各機構與房型差異大，依實際報價改</span>
          </label>
          <div class="py-1 flex items-baseline justify-between gap-3">
            <div>
              <div class="text-sm">住宿式機構補助（每月）</div>
              <div class="text-xs text-ink-400">
                {{ institution.totalSubsidyMonthly > 0
                  ? `每月最高 $${fmt(institution.totalSubsidyMonthly)}，按月認列；以實際自付住宿費為上限`
                  : '不符合補助資格（需 CMS 4 級以上、中度以上身障證明，或既有住民）' }}
              </div>
            </div>
            <div class="text-[15px] font-medium tabular-nums shrink-0">-${{ fmt(subsidyApplied) }}</div>
          </div>
          <label class="block">
            <span class="calculator-label">機構另計自費（耗材、管路照護等，元/月）</span>
            <input type="number" min="0" v-model.number="facilityExtras" class="calculator-input w-full" />
            <span class="care-hint">簽約前要求書面明細；預設 $2,000 是估算，依實際改</span>
          </label>
        </div>

        <div class="mt-5 pt-4 border-t-2 border-paper-200">
          <p class="text-sm font-semibold text-ink-400">機構每月總自付</p>
          <p class="care-big">${{ fmt(facilityTotal) }}</p>
          <p class="care-hint">住宿補助一年分 2 期事後撥付，上表按月攤算方便比較；注意現金流，錢不是每月進來。</p>
        </div>
      </section>
    </div>

    <section class="calculator-card text-center">
      <p class="text-sm text-ink-400">{{ getIncomeStatusName(incomeStatus) }}・CMS {{ cmsLevel }} 級・{{ cheaperLabel }}</p>
      <p class="care-big" :data-mobile-result="cheaperLabel">每月差額 ${{ fmt(Math.abs(diff)) }}</p>
      <p class="care-note">每年約 ${{ fmt(Math.abs(diff) * 12) }}。這張表只比錢。夜間有沒有人能即時處理、長輩失能進程、家人能照顧多久，也要一起看；差距在 $5,000 以內時，把照顧品質與家人負荷算進去。</p>
      <p class="care-hint mt-3">實際金額以照管中心核定計畫、機構契約為準。政策資料版本：{{ CARE_POLICY_VERSION }}。</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  CARE_POLICY_VERSION,
  TRANSPORT_REGIONS,
  calculateCareBudget,
  getCMSLevelName,
  getIncomeStatusName,
  type IncomeStatus,
  type TransportRegion,
} from '../../utils/calculators/carePolicy';

const fmt = (n: number) => Math.round(n).toLocaleString('zh-TW');
const num = (v: number) => Math.max(0, Number(v) || 0);

const cmsLevel = ref(5);
const incomeStatus = ref<IncomeStatus>('general');
const transportRegion = ref<TransportRegion>('region1');
const hasDisabilityCert = ref(false);
const isExistingResident = ref(false);

const homeConsumables = ref(3000);
const leaveDays = ref(0);
const dailyWage = ref(1500);
const homeOther = ref(0);
const facilityFee = ref(45000);
const facilityExtras = ref(2000);

const home = computed(() =>
  calculateCareBudget(cmsLevel.value, incomeStatus.value, 'home-care', {
    transportRegion: transportRegion.value,
  }),
);
const institution = computed(() =>
  calculateCareBudget(cmsLevel.value, incomeStatus.value, 'institution', {
    isExistingResident: isExistingResident.value,
    hasModerateDisabilityCert: hasDisabilityCert.value,
  }),
);

const leaveCost = computed(
  () => Math.min(31, Math.max(0, Math.floor(Number(leaveDays.value) || 0))) * num(dailyWage.value),
);
const homeTotal = computed(
  () => home.value.outOfPocketMonthly + num(homeConsumables.value) + leaveCost.value + num(homeOther.value),
);
const subsidyApplied = computed(() =>
  Math.min(institution.value.totalSubsidyMonthly, num(facilityFee.value)),
);
const facilityTotal = computed(
  () => Math.max(0, num(facilityFee.value) - subsidyApplied.value) + num(facilityExtras.value),
);
const diff = computed(() => homeTotal.value - facilityTotal.value);
const cheaperLabel = computed(() =>
  diff.value > 0 ? '機構每月較省' : diff.value < 0 ? '在宅每月較省' : '兩邊相同',
);

// ── GA 事件（沿用 Layout 的 window.taicalcTrackEvent 漏斗慣例：
// tool_view→calculation_start→calculation_complete；/care 不在 /tools/ 底下，
// Layout 不會自動發 tool_view，故由此補發。參數只帶分類，不帶使用者輸入金額）──
const TOOL_ID = 'care-home-vs-institution';
const track = (eventName: string, params?: Record<string, string | number | boolean>) => {
  const fn = (window as unknown as { taicalcTrackEvent?: (n: string, p?: Record<string, string | number | boolean>) => void }).taicalcTrackEvent;
  fn?.(eventName, { tool_id: TOOL_ID, page_type: 'tool', ...params });
};
let calcStarted = false;
let completeTimer: ReturnType<typeof setTimeout> | undefined;
const watchInputs = (
  sources: Parameters<typeof watch>[0],
  params: () => Record<string, string | number | boolean>,
) => {
  watch(sources, () => {
    if (!calcStarted) {
      calcStarted = true;
      track('calculation_start');
    }
    clearTimeout(completeTimer);
    completeTimer = setTimeout(() => track('calculation_complete', params()), 800);
  });
};
onMounted(() => track('tool_view'));

watchInputs(
  [cmsLevel, incomeStatus, transportRegion, hasDisabilityCert, isExistingResident,
   homeConsumables, leaveDays, dailyWage, homeOther, facilityFee, facilityExtras],
  () => ({ cms_level: cmsLevel.value, income_status: incomeStatus.value, transport_region: transportRegion.value }),
);
</script>

<style scoped>
.care-h2 { font-size: 1.125rem; font-weight: 700; }
.care-note { font-size: 0.875rem; line-height: 1.7; color: #6b7280; }
.care-hint { display: block; margin-top: 0.25rem; font-size: 0.75rem; color: #9ca3af; line-height: 1.5; }
.care-level {
  min-height: 44px; border-radius: 0.5rem; border: 1px solid #E3DCCB;
  background: #fff; font-size: 0.875rem; font-weight: 600; cursor: pointer;
}
.care-chip-active { background: #1d4b34; color: #fff; border-color: #1d4b34; }
.care-check { display: flex; gap: 0.625rem; align-items: flex-start; cursor: pointer; font-size: 0.875rem; line-height: 1.6; }
.care-check input { margin-top: 0.25rem; width: 1.125rem; height: 1.125rem; flex-shrink: 0; }
.care-big { font-size: 2.5rem; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; margin-top: 0.25rem; }
</style>
