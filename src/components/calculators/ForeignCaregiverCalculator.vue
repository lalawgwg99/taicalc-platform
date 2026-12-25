<template>
  <div class="calculator-shell">
    <section class="calculator-card">
      <h2 class="care-h2">一、資格自測：能不能申請？</h2>
      <p class="care-note">
        申請外籍家庭看護工，審查對象是被看護者。雇主須是配偶、直系血親、三親等內旁系血親、一親等姻親等法定親屬。
      </p>

      <label class="calculator-label mt-5">被看護者年齡</label>
      <div class="flex flex-wrap gap-2">
        <button v-for="o in ageOptions" :key="o.v" type="button" class="care-chip"
          :class="{ 'care-chip-active': ageBand === o.v }" @click="ageBand = o.v">{{ o.t }}</button>
      </div>

      <label class="calculator-label mt-5">被看護者是否罹患癌症？</label>
      <div class="flex flex-wrap gap-2">
        <button v-for="o in cancerOptions" :key="o.v" type="button" class="care-chip"
          :class="{ 'care-chip-active': cancer === o.v }" @click="cancer = o.v">{{ o.t }}</button>
      </div>

      <label class="care-check mt-5">
        <input type="checkbox" v-model="otherExempt" />
        <span>有以下任一情形：全癱無法自行下床／過去 1 年曾聘僱看護或中階技術看護／領有特定身心障礙證明／已連續使用長照照顧服務 6 個月以上</span>
      </label>

      <div class="care-result-note" :class="eligibility.kind === 'exempt' ? 'care-ok' : 'care-warn'">
        <p class="font-bold text-[15px]">{{ eligibility.title }}</p>
        <p class="mt-1 text-sm leading-relaxed">{{ eligibility.body }}</p>
        <p class="mt-2 text-xs opacity-70">自測結果僅供初步判斷，資格認定以勞動部勞動力發展署公告與審查為準。</p>
      </div>
    </section>

    <div class="calc-two-col">
      <section class="calculator-card">
        <h2 class="care-h2">二、費用試算：雇主每月要付多少？</h2>
        <p class="care-note">
          不含食宿（雇主須提供）。就業安定費：雇主或被看護者符合低收、中低收或領取身障生活補助等弱勢條件者可免繳。
        </p>

        <div class="grid sm:grid-cols-2 gap-4 mt-5">
          <label class="block">
            <span class="calculator-label">月薪（元）</span>
            <input type="number" min="0" v-model.number="monthlyWage" class="calculator-input w-full" />
            <span class="care-hint">家事移工月薪自 2022 年 8 月 10 日起為 20,000 元，可依契約改</span>
          </label>
          <label class="block">
            <span class="calculator-label">每月加班天數（休假日出勤）</span>
            <select v-model.number="overtimeDays" class="calculator-input w-full" style="min-height: 44px">
              <option v-for="d in [0, 1, 2, 3, 4, 5]" :key="d" :value="d">
                {{ d }} 天{{ d === 4 ? '（休假全月未休，常見情形）' : d === 0 ? '（休假都有休）' : '' }}
              </option>
            </select>
            <span class="care-hint">休假日出勤以月薪 ÷ 30 計，或改給補休</span>
          </label>
        </div>

        <label class="care-check mt-4">
          <input type="checkbox" v-model="useAgency" />
          <span>委託仲介辦理（自行向直接聘僱聯合服務中心辦理可取消勾選）</span>
        </label>

        <div class="mt-5 divide-y divide-paper-200">
          <div v-for="row in costRows" :key="row.label" class="py-2.5 flex items-baseline justify-between gap-3">
            <div>
              <div class="text-sm">{{ row.label }}</div>
              <div class="text-xs text-ink-400 leading-snug">{{ row.note }}</div>
            </div>
            <div class="text-[15px] font-medium tabular-nums shrink-0">${{ fmt(row.value) }}</div>
          </div>
        </div>

        <p class="care-note mt-4">
          移工自己負擔的仲介服務費（第 1 年每月上限 1,800 元、第 2 年 1,700 元、第 3 年起 1,500 元）由移工依其與仲介的契約給付，雇主不得代扣、也不得出錢代付再從薪資扣回。仲介超收可撥 1955 檢舉。
        </p>
      </section>

      <section class="calculator-card calc-result-col">
        <p class="text-sm font-semibold text-ink-400">每月固定支出</p>
        <p class="care-big" data-mobile-result="每月固定支出">${{ fmt(result.monthlyTotal) }}</p>
        <p class="care-note">月薪 {{ fmt(monthlyWage) }}＋加班費 {{ fmt(result.overtimePay) }}＋就業安定費 2,000＋健保 1,428＋職災約 56＋意外險月攤約 33{{ useAgency ? '＋仲介服務費月攤約 167' : '' }}。</p>

        <div class="mt-6 pt-5 border-t border-paper-200">
          <p class="text-sm font-semibold text-ink-400">第一年總成本（含一次性仲介費）</p>
          <p class="care-big-sm">${{ fmt(result.firstYearTotal) }}</p>
          <label v-if="useAgency" class="block mt-3">
            <span class="calculator-label">一次性登記費＋介紹費（元）</span>
            <input type="number" min="0" v-model.number="agencyIntroFee" class="calculator-input w-full" />
            <span class="care-hint">法定上限為移工第一個月薪資 ${{ fmt(monthlyWage) }}</span>
          </label>
        </div>

        <p class="care-note mt-5">
          請了外籍看護，長照照顧額度只剩 30%（不是歸零），2025 年 9 月 1 日起這 30% 也能用日間照顧與家庭托顧；交通、輔具、喘息不打折。看護休假沒人接手時，可申請短期替代照顧加擴大喘息，合計每年最高 52 日，打 1966 申請（前 5 分鐘免費）。
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  FOREIGN_CAREGIVER_2026,
  FOREIGN_CAREGIVER_ESTIMATES,
  calcForeignCaregiverCost,
} from '../../utils/calculators/carePolicy';

const fmt = (n: number) => Math.round(n).toLocaleString('zh-TW');

type AgeBand = '80+' | '70-79' | 'under70';
type CancerStage = 'none' | 'stage2' | 'stage4';

const ageBand = ref<AgeBand>('80+');
const cancer = ref<CancerStage>('none');
const otherExempt = ref(false);

const ageOptions = [
  { v: '80+' as AgeBand, t: '80 歲以上' },
  { v: '70-79' as AgeBand, t: '70–79 歲' },
  { v: 'under70' as AgeBand, t: '未滿 70 歲' },
];
const cancerOptions = [
  { v: 'none' as CancerStage, t: '無' },
  { v: 'stage2' as CancerStage, t: '二期或三期' },
  { v: 'stage4' as CancerStage, t: '四期以上' },
];

const eligibility = computed(() => {
  if (ageBand.value === '80+') {
    return {
      kind: 'exempt',
      title: '免評：年齡符合 2025 年新制',
      body: '年滿 80 歲，依就業服務法第 46 條修正（2025 年 8 月 1 日施行），免醫療機構專業評估（免巴氏量表）。仍要完成國內求才、取得勞動部招募許可；新制輕重分流、重症優先，一般案件依序處理，等待可能比重症久。',
    };
  }
  if (cancer.value === 'stage4') {
    return {
      kind: 'exempt',
      title: '免評：重症擴大免評對象',
      body: '癌症第 4 期以上（不分年齡）屬勞動部重症免評對象，可用 1 年內有效的現有證明申請，免巴氏量表評估，案件優先處理。',
    };
  }
  if (ageBand.value === '70-79' && cancer.value === 'stage2') {
    return {
      kind: 'exempt',
      title: '免評：70–79 歲癌症二期以上',
      body: '依 2025 年 8 月 1 日新制免醫療機構專業評估。申請時檢附癌症診斷證明，再完成國內求才與招募許可。',
    };
  }
  if (otherExempt.value) {
    return {
      kind: 'exempt',
      title: '免評：符合其他免評情形',
      body: '可用現有證明申請，免赴醫院做巴氏量表評估。其中「過去 1 年曾聘僱」指外籍看護或中階技術看護，「連續使用長照照顧服務 6 個月以上」須經評估 CMS 2 級以上，身心障礙證明須為公告類別。實際認定以勞動力發展署與各縣市照管中心為準。',
    };
  }
  const threshold =
    ageBand.value === '80+'
      ? '80–84 歲：巴氏量表 60 分以下；85 歲以上：未滿 100 分（輕度依賴）即可。'
      : '未滿 80 歲：巴氏量表 35 分以下，或經醫療團隊判定有全日照護需求。';
  return {
    kind: 'barthel',
    title: '需要巴氏量表評估',
    body: `不符合免評條件，要到醫院由醫療團隊開立「病症暨失能診斷證明書」。通過門檻：${threshold}評估後向照管中心辦理國內推介，再向勞動部申請招募許可。`,
  };
});

const monthlyWage = ref<number>(FOREIGN_CAREGIVER_2026.contractMonthlyWage);
const overtimeDays = ref(4);
const agencyIntroFee = ref(20000);
const useAgency = ref(true);

const result = computed(() =>
  calcForeignCaregiverCost({
    monthlyWage: Math.max(0, Number(monthlyWage.value) || 0),
    overtimeDays: overtimeDays.value,
    useAgency: useAgency.value,
    agencyIntroFee: Math.max(0, Number(agencyIntroFee.value) || 0),
  }),
);

const costRows = computed(() => [
  { label: '月薪（勞動契約）', value: Math.max(0, Number(monthlyWage.value) || 0), note: '家事移工月薪基準 20,000 元，依契約可加給' },
  { label: `加班費（${overtimeDays.value} 天 × $${fmt(result.value.overtimeDaily)}）`, value: result.value.overtimePay, note: '每 7 日休 1 日為契約常見約定；休假日出勤以月薪 ÷ 30 計，或改給補休' },
  { label: '就業安定費', value: FOREIGN_CAREGIVER_2026.employmentStabilityFee, note: '家庭看護工雇主每月 2,000 元，勞動部按季寄發繳款單' },
  { label: '健保費（雇主負擔）', value: FOREIGN_CAREGIVER_2026.employerNhiEstimate, note: '115 年投保金額 29,500 元級距估算，移工自付 458 元另由其薪資負擔' },
  { label: '職災保險費（估算）', value: FOREIGN_CAREGIVER_ESTIMATES.occupationalInsuranceMonthly, note: '雇主依法須投保，費率 0.18%，約 56 元/月，以勞保局繳費單為準' },
  { label: '意外險（月攤）', value: result.value.accidentMonthly, note: '勞動契約要求投保 30 萬元以上意外險，年費約 355–495 元，預設以 400 元/年估算' },
  { label: '仲介服務費（月攤）', value: result.value.agencyServiceMonthly, note: useAgency.value ? '法定上限每年 2,000 元，不得預收' : '自行直聘，無仲介服務費' },
]);

// ── GA 事件（沿用 Layout 的 window.taicalcTrackEvent 漏斗慣例：
// tool_view→calculation_start→calculation_complete；/care 不在 /tools/ 底下，
// Layout 不會自動發 tool_view，故由此補發。參數只帶分類，不帶使用者輸入金額）──
const TOOL_ID = 'care-foreign-caregiver';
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
  [ageBand, cancer, otherExempt, monthlyWage, overtimeDays, useAgency, agencyIntroFee],
  () => ({ age_band: ageBand.value, eligibility: eligibility.value.kind, use_agency: useAgency.value }),
);
</script>

<style scoped>
.care-h2 { font-size: 1.125rem; font-weight: 700; margin-bottom: 0.5rem; }
.care-note { font-size: 0.875rem; line-height: 1.7; color: #6b7280; }
.care-hint { display: block; margin-top: 0.25rem; font-size: 0.75rem; color: #9ca3af; line-height: 1.5; }
.care-chip {
  min-height: 44px; padding: 0.5rem 1rem; border-radius: 999px;
  border: 1px solid #E3DCCB; background: #fff; font-size: 0.875rem; font-weight: 600; cursor: pointer;
}
.care-chip-active { background: #1d4b34; color: #fff; border-color: #1d4b34; }
.care-check { display: flex; gap: 0.625rem; align-items: flex-start; cursor: pointer; font-size: 0.875rem; line-height: 1.6; }
.care-check input { margin-top: 0.25rem; width: 1.125rem; height: 1.125rem; flex-shrink: 0; }
.care-result-note { margin-top: 1.25rem; border-radius: 0.75rem; padding: 1rem; }
.care-ok { background: #EEF7F1; }
.care-warn { background: #FFFDF7; }
.care-big { font-size: 2.75rem; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; margin: 0.25rem 0 0.5rem; }
.care-big-sm { font-size: 2rem; font-weight: 800; line-height: 1.2; font-variant-numeric: tabular-nums; margin-top: 0.25rem; }
</style>
