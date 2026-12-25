<template>
  <div class="calculator-shell">
    <div class="calc-two-col">
      <div class="space-y-6">
        <section class="calculator-card">
          <h2 class="care-h2">1. 入住機構類型（115 年度方案指定範圍）</h2>
          <div class="grid sm:grid-cols-2 gap-2 mt-4">
            <button v-for="item in institutions" :key="item.value" type="button" class="care-option"
              :class="{ 'care-option-active': institution === item.value }"
              @click="institution = item.value">{{ item.label }}</button>
          </div>
        </section>

        <section class="calculator-card">
          <h2 class="care-h2">2. 住民資格（擇一）</h2>
          <div class="grid sm:grid-cols-2 gap-2 mt-4">
            <button v-for="item in qualifies" :key="item.value" type="button" class="care-option"
              :class="{ 'care-option-active': qualify === item.value }"
              @click="qualify = item.value">
              <span class="block font-semibold">{{ item.label }}</span>
              <span class="block text-xs text-ink-400 mt-0.5">{{ item.hint }}</span>
            </button>
          </div>
        </section>

        <section class="calculator-card">
          <h2 class="care-h2">3. 所得身分（點你的身分看提醒）</h2>
          <div class="flex flex-wrap gap-2 mt-4">
            <button v-for="item in incomes" :key="item.value" type="button" class="care-chip"
              :class="{ 'care-chip-active': income === item.value }"
              @click="income = item.value">{{ item.label }}</button>
          </div>
          <p class="care-note mt-3">
            所得身分不影響這筆補助的金額（112 年起取消排富）。
            <template v-if="income !== 'general'">
              提醒：中低、低收入戶另有縣市安置補助；若已領「失能老人機構公費安置費補助」，同一月份只能擇一領，請洽戶籍地區公所。
            </template>
          </p>
        </section>

        <section class="calculator-card">
          <h2 class="care-h2">4. 費用與月數</h2>
          <div class="grid sm:grid-cols-2 gap-4 mt-4">
            <label class="block">
              <span class="calculator-label">機構月費（每月實際自付住宿費，元）</span>
              <input type="text" inputmode="decimal" v-model="feeText" @blur="feeText = clampFee(feeText)"
                class="calculator-input w-full" />
              <span class="care-hint">預設 45,000 元是平均參考值，依契約自付金額改。補助以實際自付額為上限，月費低於補助時只補到月費。</span>
            </label>
            <label class="block">
              <span class="calculator-label">認列月數（0–12 個月）</span>
              <input type="text" inputmode="decimal" v-model="monthsText" @blur="monthsText = clampMonths(monthsText)"
                class="calculator-input w-full" />
              <span class="care-hint">按月認列：當月入住達該月天數二分之一以上算 1 個月，未滿不算；住院保留床位原則上算持續入住，但當月住院達二分之一以上，該月不算。</span>
            </label>
          </div>
          <label v-if="qualify !== 'existing'" class="care-check mt-4">
            <input type="checkbox" v-model="transition" />
            <span><strong>符合 115 年度過渡保障：</strong>114 年度曾核定領取 12 萬元，且 115 年 1–8 月實際入住累計達 180 日。1–8 月保障 12 萬元，9 月起按月認列（全年上限 18 萬元）。</span>
          </label>
          <p v-if="transition && qualify !== 'existing' && monthsNum < 8" class="care-warn-box">
            提醒：過渡保障要 115 年 1–8 月累計入住達 180 日才適用。認列未滿 8 個月時按實際月數計（每月 15,000 元），不直接算 12 萬元。
          </p>
        </section>
      </div>

      <section class="calculator-card calc-result-col">
        <h2 class="care-h2">試算結果（115 年度現制）</h2>
        <template v-if="!result.eligible">
          <div class="care-warn-box">
            <strong>目前條件不符合本方案補助。</strong>
            <p class="mt-1">{{ result.ineligibleReason }}</p>
            <p class="mt-2">全年自付總額：{{ fmt(result.selfPayTotal) }}（月費 {{ fmt(feeNum) }} × {{ monthsNum }} 個月），補助 0 元。</p>
          </div>
        </template>
        <template v-else>
          <p class="text-sm font-semibold text-ink-400 mt-4">每年補助金額（上限內）</p>
          <p class="care-big" data-mobile-result="每年補助金額">{{ fmt(result.annualSubsidy) }}</p>
          <p class="care-note">每月補助 {{ fmt(result.monthlySubsidy) }} × {{ monthsNum }} 個月，全年上限 {{ fmt(result.annualCap) }}，並以實際自付總額 {{ fmt(result.selfPayTotal) }} 為上限。</p>

          <div class="mt-6 pt-5 border-t border-paper-200">
            <p class="text-sm font-semibold text-ink-400">每月實付缺口（月費 − 月補助）</p>
            <p class="care-big-sm">{{ fmt(result.monthlyGap) }}</p>
            <p class="care-note">全年實付缺口 {{ fmt(result.annualGap) }}（自付總額 {{ fmt(result.selfPayTotal) }} − 補助 {{ fmt(result.annualSubsidy) }}）。</p>
          </div>

          <p v-if="transition && qualify !== 'existing'" class="care-note mt-4">
            已套用過渡保障：1–8 月保障 {{ fmt(120000) }}，9 月起按月認列，全年上限 {{ fmt(180000) }}，最多補到實際自付總額。
          </p>
          <p class="care-note mt-4">
            提醒：補助分兩期事後撥付，不是每月進帳，注意現金流。身心障礙者若已領身障住宿式照顧費用補助，可另申請每月 5,000 元加碼；同一月份只能擇一領，加碼不併入本試算。領住宿補助的月份，不得再併用長照四包錢（含喘息）。
          </p>
        </template>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  calcInstitutionSubsidy,
  type InstitutionType,
  type QualifyType,
} from '../../utils/calculators/carePolicy';

const fmt = (n: number) => `NT$${n.toLocaleString('zh-TW')}`;

const institutions: { value: InstitutionType; label: string }[] = [
  { value: 'nursing', label: '一般護理之家' },
  { value: 'psychiatric', label: '精神護理之家' },
  { value: 'elderly', label: '老人福利機構（除安養床外）' },
  { value: 'disability', label: '身心障礙福利機構' },
  { value: 'veterans', label: '榮譽國民之家（自費養護床）' },
  { value: 'ltc', label: '住宿式長照機構' },
  { value: 'other', label: '其他（安養床等未列入類型）' },
];

const qualifies: { value: QualifyType; label: string; hint: string }[] = [
  { value: 'cms4', label: 'CMS 第 4 級以上', hint: '經照管中心評估達 4 級以上' },
  { value: 'disability', label: '身障證明中度以上', hint: '中度以上身心障礙證明' },
  { value: 'existing', label: '既有住民', hint: '112 年 1 月 1 日前已入住、未達 4 級；已達 4 級或有身障證明，改選前兩項（補助較高）' },
  { value: 'none', label: '以上皆非', hint: '未評估、未達 4 級、也無身障證明' },
];

const incomes = [
  { value: 'general', label: '一般戶' },
  { value: 'midlow', label: '中低收入戶' },
  { value: 'low', label: '低收入戶' },
];

const institution = ref<InstitutionType>('nursing');
const qualify = ref<QualifyType>('cms4');
const income = ref('general');
const feeText = ref('45000');
const monthsText = ref('12');
const transition = ref(false);

const feeNum = computed(() => {
  const n = Number(feeText.value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
});
const monthsNum = computed(() =>
  Math.min(12, Math.max(0, Math.floor(Number(monthsText.value) || 0))),
);

const clampFee = (v: string) => {
  if (v === '') return '';
  const n = Number(v);
  return Number.isFinite(n) ? String(Math.max(0, Math.floor(n))) : '0';
};
const clampMonths = (v: string) => {
  if (v === '') return '';
  const n = Number(v);
  return Number.isFinite(n) ? String(Math.max(0, Math.min(12, Math.floor(n)))) : '0';
};

const result = computed(() =>
  calcInstitutionSubsidy({
    institution: institution.value,
    qualify: qualify.value,
    monthlyFee: feeNum.value,
    months: monthsNum.value,
    transition: transition.value && qualify.value !== 'existing',
  }),
);

// ── GA 事件（沿用 Layout 的 window.taicalcTrackEvent 漏斗慣例：
// tool_view→calculation_start→calculation_complete；/care 不在 /tools/ 底下，
// Layout 不會自動發 tool_view，故由此補發。參數只帶分類，不帶使用者輸入金額）──
const TOOL_ID = 'care-institution-subsidy';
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
  [institution, qualify, income, feeText, monthsText, transition],
  () => ({ institution_type: institution.value, qualify_type: qualify.value, income_status: income.value }),
);
</script>

<style scoped>
.care-h2 { font-size: 1.125rem; font-weight: 700; }
.care-note { font-size: 0.875rem; line-height: 1.7; color: #6b7280; }
.care-hint { display: block; margin-top: 0.25rem; font-size: 0.75rem; color: #9ca3af; line-height: 1.5; }
.care-chip {
  min-height: 44px; padding: 0.5rem 1rem; border-radius: 999px;
  border: 1px solid #E3DCCB; background: #fff; font-size: 0.875rem; font-weight: 600; cursor: pointer;
}
.care-chip-active { background: #1d4b34; color: #fff; border-color: #1d4b34; }
.care-option {
  min-height: 44px; text-align: left; padding: 0.75rem 1rem; border-radius: 0.75rem;
  border: 1px solid #E3DCCB; background: #fff; font-size: 0.875rem; cursor: pointer; line-height: 1.5;
}
.care-option-active { border-color: #1d4b34; background: #EEF7F1; font-weight: 600; }
.care-check { display: flex; gap: 0.625rem; align-items: flex-start; cursor: pointer; font-size: 0.875rem; line-height: 1.6; }
.care-check input { margin-top: 0.25rem; width: 1.125rem; height: 1.125rem; flex-shrink: 0; }
.care-warn-box { margin-top: 1rem; border-radius: 0.75rem; padding: 1rem; background: #FFFDF7; font-size: 0.875rem; line-height: 1.7; }
.care-big { font-size: 2.75rem; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; margin: 0.25rem 0 0.5rem; }
.care-big-sm { font-size: 2rem; font-weight: 800; line-height: 1.2; font-variant-numeric: tabular-nums; margin-top: 0.25rem; }
</style>
