<template>
  <div class="calculator-shell">
    <div class="calculator-card">
      <div class="calc-two-col">
      <div>
      <div class="mb-5 flex gap-2" role="group" aria-label="輸入方式">
        <button type="button" @click="mode = 'salary'"
          :class="mode === 'salary' ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
          class="min-h-[44px] flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition">用月薪換算級距</button>
        <button type="button" @click="mode = 'average'"
          :class="mode === 'average' ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
          class="min-h-[44px] flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition">直接填平均月投保薪資</button>
      </div>

      <div class="grid gap-5">
        <div>
          <label for="pl-salary" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            {{ mode === 'salary' ? '你的月薪（稅前，NT$）' : '留停前 6 個月平均月投保薪資（NT$）' }}
          </label>
          <input id="pl-salary" type="text" inputmode="decimal" v-model="selfInput"
            class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all" />
          <p v-if="mode === 'salary'" class="mt-1.5 text-[11px] text-ink-400">
            對應投保級距 ${{ fmt(selfResolved.averageSalary) }}，以此為平均月投保薪資試算（假設前 6 個月同級距）。
            <span v-if="selfResolved.capped" class="font-medium text-[#B3261E]">就保投保薪資上限 45,800 元，已按上限計算。</span>
            <span v-if="selfResolved.floored">月薪低於最低級距 29,500 元，已按最低級距計算；部分工時請改用「直接填平均月投保薪資」。</span>
          </p>
          <p v-else class="mt-1.5 text-[11px] text-ink-400">
            前 6 個月月投保薪資合計 ÷ 6。投保薪資查勞保局 e 化服務系統。
            <span v-if="selfResolved.capped" class="font-medium text-[#B3261E]">就保投保薪資上限 45,800 元，已按上限計算。</span>
          </p>
        </div>

        <div>
          <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">你預計請領月數（現行最長 6 個月）</p>
          <div class="flex gap-1.5" role="group" aria-label="請領月數">
            <button v-for="m in 6" :key="m" type="button" @click="selfMonths = m"
              :class="selfMonths === m ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
              class="min-h-[44px] flex-1 rounded-xl px-1 py-2 text-sm font-semibold transition">{{ m }} 月</button>
          </div>
          <p class="mt-1.5 text-[11px] text-ink-400">未滿 1 個月以 30 日為 1 個月按比例發給；2026 年起另可按日申請（每人最多 30 日）。本工具以整月試算，按日請領請按月薪÷30×日數換算。</p>
        </div>

        <div>
          <label class="flex min-h-[44px] items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" v-model="bothParents" class="accent-[#1D4B34]" />
            配偶也會請領（雙親可同時或分別請領）
          </label>
        </div>

        <template v-if="bothParents">
          <div>
            <label for="pl-spouse-salary" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
              {{ mode === 'salary' ? '配偶月薪（稅前，NT$）' : '配偶平均月投保薪資（NT$）' }}
            </label>
            <input id="pl-spouse-salary" type="text" inputmode="decimal" v-model="spouseInput"
              class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all" />
            <p v-if="mode === 'salary'" class="mt-1.5 text-[11px] text-ink-400">對應投保級距 ${{ fmt(spouseResolved.averageSalary) }}。</p>
          </div>
          <div>
            <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">配偶預計請領月數</p>
            <div class="flex gap-1.5" role="group" aria-label="配偶請領月數">
              <button v-for="m in 6" :key="m" type="button" @click="spouseMonths = m"
                :class="spouseMonths === m ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
                class="min-h-[44px] flex-1 rounded-xl px-1 py-2 text-sm font-semibold transition">{{ m }} 月</button>
            </div>
          </div>
        </template>
      </div>

      <div class="mt-6 border-t border-[#E3DCCB] pt-4 text-[13px] leading-6 text-ink-500">
        <p class="font-semibold text-ink-700">請領資格（就業保險法）</p>
        <p>就業保險年資合計滿 1 年、子女滿 3 歲前、依性別平等工作法辦妥育嬰留職停薪並親自撫育。同時撫育 2 名以上未滿 3 歲子女，津貼以發給 1 人為限；父母同為被保險人可同時請領，同一子女各最長 6 個月。</p>
        <p class="mt-2">跟托育補助的差別：育嬰留停津貼是「留停期間」的薪資補貼；送公托或準公共托育領的是托育補助、自行照顧領育兒津貼，三者用途不同，留停津貼可與育兒津貼同時領。</p>
      </div>
      </div>

      <div class="calc-result-col">
      <div class="calculator-subcard md:p-6" aria-live="polite">
        <div class="text-center mb-6">
          <p class="text-xs text-ink-400 font-bold uppercase tracking-wider mb-2">你每月可領（津貼＋補助）</p>
          <p class="receipt-main-value">
            <span class="text-2xl text-ink-400 align-top mr-1">$</span>{{ fmt(result.self.monthlyTotal) }}
          </p>
          <p class="mt-2 text-xs text-ink-400">平均月投保薪資 ${{ fmt(result.self.appliedSalary) }} × 80%</p>
        </div>

        <dl class="grid gap-2 text-sm">
          <div class="flex items-baseline justify-between gap-3">
            <dt class="text-ink-500">就保津貼 60%</dt>
            <dd class="font-semibold text-ink-700">${{ fmt(result.self.monthlyBenefit) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3">
            <dt class="text-ink-500">政府薪資補助 20%（免申請、合併發給）</dt>
            <dd class="font-semibold text-ink-700">${{ fmt(result.self.monthlySubsidy) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 border-t border-[#E3DCCB] pt-2">
            <dt class="text-ink-500">你請領 {{ result.self.months }} 個月總額</dt>
            <dd class="font-bold text-ink-800">${{ fmt(result.self.total) }}</dd>
          </div>
          <template v-if="result.spouse">
            <div class="flex items-baseline justify-between gap-3">
              <dt class="text-ink-500">配偶每月（${{ fmt(result.spouse.appliedSalary) }} × 80%）</dt>
              <dd class="font-semibold text-ink-700">${{ fmt(result.spouse.monthlyTotal) }}</dd>
            </div>
            <div class="flex items-baseline justify-between gap-3">
              <dt class="text-ink-500">配偶請領 {{ result.spouse.months }} 個月總額</dt>
              <dd class="font-semibold text-ink-700">${{ fmt(result.spouse.total) }}</dd>
            </div>
            <div class="flex items-baseline justify-between gap-3 border-t border-[#E3DCCB] pt-2">
              <dt class="text-ink-500">雙親合計</dt>
              <dd class="font-bold text-ink-800">${{ fmt(result.combinedTotal) }}</dd>
            </div>
          </template>
        </dl>

        <div v-if="result.newSystemPreview" class="mt-5 border-t border-[#E3DCCB] pt-4">
          <p class="text-xs font-bold uppercase tracking-wider text-[#7A5C1E]">2027 新制預估（6+3）</p>
          <p class="mt-1.5 text-[13px] leading-6 text-ink-500">
            新制已三讀通過，行政院 2026 年 12 月 16 日發布施行令、2027 年 1 月 1 日施行。施行後雙親各領滿 6 個月，可各再領 3 個月：你們合計最高可領
            <strong class="text-ink-800">${{ fmt(result.newSystemPreview.combinedTotal) }}</strong>
            （你多領 ${{ fmt(result.newSystemPreview.selfExtraTotal) }}、配偶多領 ${{ fmt(result.newSystemPreview.spouseExtraTotal) }}）。
          </p>
        </div>
        <div v-else class="mt-5 border-t border-[#E3DCCB] pt-4">
          <p class="text-xs font-bold uppercase tracking-wider text-[#7A5C1E]">2027 新制（6+3）</p>
          <p class="mt-1.5 text-[13px] leading-6 text-ink-500">新制已三讀通過，行政院 2026 年 12 月 16 日發布施行令、2027 年 1 月 1 日施行。施行後須雙親各領滿 6 個月，才可各再領 3 個月；單方請領上限仍為 6 個月。勾選「配偶也會請領」可看雙親 18 個月的預估總額。</p>
        </div>

        <p class="mt-5 text-xs leading-5 text-ink-400">金額為試算，實際以勞保局核定為準。提前復職計至復職前 1 日，未滿 1 個月以 30 日為 1 個月按比例計算。</p>
      </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { normalizeMoneyRef } from '../../utils/moneyInput';
import {
  calculateParentalLeaveBenefit,
  resolveAverageInsuredSalary,
} from '../../utils/calculators/parentalLeaveBenefit';

const mode = ref('salary');
const selfInput = ref(45800);
const spouseInput = ref(36300);
// 千分位逗號不截斷（2026-12-29 巡檢第8組：填 45,800 被當 45 元）
for (const r of [selfInput, spouseInput]) normalizeMoneyRef(r);
const selfMonths = ref(6);
const spouseMonths = ref(6);
const bothParents = ref(false);

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('zh-TW');
const num = (v) => Math.max(Number(v) || 0, 0);

const selfResolved = computed(() => resolveAverageInsuredSalary({
  mode: mode.value,
  salary: num(selfInput.value),
  averageSalary: num(selfInput.value),
}));
const spouseResolved = computed(() => resolveAverageInsuredSalary({
  mode: mode.value,
  salary: num(spouseInput.value),
  averageSalary: num(spouseInput.value),
}));

const result = computed(() => calculateParentalLeaveBenefit({
  self: { averageSalary: selfResolved.value.averageSalary, months: selfMonths.value },
  spouse: bothParents.value
    ? { averageSalary: spouseResolved.value.averageSalary, months: spouseMonths.value }
    : null,
}));
</script>
