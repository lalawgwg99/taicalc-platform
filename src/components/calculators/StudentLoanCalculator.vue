<template>
  <div class="calculator-shell">
    <div class="calc-two-col">
    <div>
    <section class="calculator-card">
      <div>
        <label for="slAmountInput" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          申貸總額（元）
        </label>
        <div class="relative">
          <input
            id="slAmountInput"
            type="text" inputmode="numeric"
            v-model="totalAmount"
            @blur="totalAmount = Math.max(0, Math.floor(Number(totalAmount) || 0))"
            class="w-full bg-white border border-ink-100 rounded-xl py-3 px-4 text-gray-900 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder-ink-300"
          />
          <span class="absolute right-4 top-4 text-ink-400 font-medium">元</span>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">
          <button
            v-for="preset in amountPresets"
            :key="preset.value"
            type="button"
            @click="totalAmount = preset.value"
            :class="['sl-chip', totalAmount === preset.value ? 'sl-chip-active' : '']"
          >
            {{ preset.label }}
          </button>
        </div>
        <p class="mt-2 text-xs text-ink-400">全部學期加起來的金額，不是單一學期。公立大學 4 年約 29 萬、私立 4 年約 40 萬。</p>
      </div>

      <div class="mt-6">
        <label for="slSemestersSelect" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          申貸學期數
        </label>
        <select
          id="slSemestersSelect"
          v-model.number="semesters"
          class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
          style="min-height: 44px !important"
        >
          <option v-for="n in 12" :key="n" :value="n">
            {{ n }} 學期（還 {{ n }} 年／{{ n * 12 }} 期）
          </option>
        </select>
        <p class="mt-2 text-xs text-ink-400">一學期還一年：貸 8 學期＝還 8 年、96 期。研究所以上可貸更多學期，期數跟著加。</p>
      </div>

      <div class="mt-6">
        <label for="slRateInput" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          學生負擔年利率（%）
        </label>
        <div class="relative">
          <input
            id="slRateInput"
            type="text" inputmode="decimal"
            v-model.number="annualRatePct"
            @blur="annualRatePct = Math.min(20, Math.max(0, Number(annualRatePct) || 0))"
            class="w-full bg-white border border-ink-100 rounded-lg py-3 px-4 text-gray-900 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
          />
          <span class="absolute right-4 top-4 text-ink-400 font-medium">%</span>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">
          <button type="button" @click="annualRatePct = 0.9" :class="['sl-chip', annualRatePct === 0.9 ? 'sl-chip-active' : '']">
            現行 0.9%
          </button>
          <button type="button" @click="annualRatePct = 1.775" :class="['sl-chip', annualRatePct === 1.775 ? 'sl-chip-active' : '']">
            舊制 1.775%
          </button>
        </div>
        <p class="mt-2 text-xs text-ink-400">2026/8/1 起政府多補貼 1%，學生負擔利率從 1.775% 降到 0.775%；2026/12/23 中華郵政一年期定儲機動利率調升到 1.81%，現行學生負擔利率跟著變 0.9%（1.81＋0.15－銀行吸收 0.06－政府補貼 1）。在學期間利息政府全額負擔，不用自己繳。</p>
      </div>

      <div class="mt-6">
        <label for="slGraduationInput" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          畢業日期
        </label>
        <input
          id="slGraduationInput"
          type="date"
          v-model="graduationDate"
          class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
          style="min-height: 44px !important"
        />
        <p class="mt-2 text-xs text-ink-400">還沒畢業就填預計畢業那天；休學、退學、服役或實習期滿也從那天起算。</p>
      </div>

      <div class="mt-6">
        <label for="slGraceSelect" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          寬限期
        </label>
        <select
          id="slGraceSelect"
          v-model="grace"
          class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
          style="min-height: 44px !important"
        >
          <option value="current">畢業後滿 2 年再還（現行，2026/8/1 起）</option>
          <option value="previous">畢業後滿 1 年再還（2025 年 6 月前畢業）</option>
          <option value="working">在職專班（畢業隔天就開始還）</option>
        </select>
        <p class="mt-2 text-xs text-ink-400">寬限期內免還本息；繼續升學、服役或實習，起算日再往後延，記得先通知承貸銀行。</p>
      </div>
    </section>
    </div>

    <div class="calc-result-col">
    <section class="receipt-card">
      <div class="receipt-head">
        <p class="receipt-title">每月應還本息</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">一學期還一年</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-end justify-between mb-6 pb-6 border-b border-paper-100">
        <div>
          <p class="text-xs text-ink-400 font-semibold uppercase tracking-wider mb-1">還款開始後每月繳</p>
          <p aria-live="polite" class="receipt-main-value text-5xl font-bold tracking-tight whitespace-nowrap">
            <span class="text-2xl text-ink-400 mr-1">$</span>{{ summary.monthlyPayment.toLocaleString() }}
          </p>
          <p class="mt-2 text-xs text-ink-400">
            {{ summary.semesters }} 學期・{{ summary.months }} 期（{{ summary.years }} 年）・年利率 {{ summary.annualRatePct }}%
          </p>
          <p class="mt-2 text-xs text-ink-400">
            {{ summary.repaymentStart }} 開始還，{{ summary.payoffDate }} 還清
          </p>
        </div>
      </div>

      <!-- 判斷句＋假設（2026-12-21 設計課守則）：利息佔本金%、還清時間，心算替客人做完 -->
      <div v-if="summary.principal > 0" class="pb-4 mb-4 border-b border-paper-100" :data-mobile-verdict="`利息佔本金 ${(summary.totalInterest / summary.principal * 100).toFixed(1)}%`">
        <p class="text-[17px] leading-snug font-bold text-ink-800">借 ${{ summary.principal.toLocaleString() }} 還 {{ summary.years }} 年，利息共 ${{ summary.totalInterest.toLocaleString() }}，約佔本金 {{ (summary.totalInterest / summary.principal * 100).toFixed(1) }}%，{{ summary.payoffDate }} 還清。</p>
        <p class="text-[13px] text-ink-500 mt-1">假設：年利率 {{ summary.annualRatePct }}%、寬限期 {{ summary.graceYears }} 年、一學期還一年。</p>
      </div>

      <div class="space-y-3 mb-6">
        <div class="flex justify-between text-xs text-ink-400">
          <span>申貸總額（本金）</span>
          <span class="font-bold text-ink-600">$ {{ summary.principal.toLocaleString() }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>總利息（{{ summary.months }} 期）</span>
          <span class="font-bold text-ink-600">$ {{ summary.totalInterest.toLocaleString() }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>本息合計</span>
          <span class="font-bold text-ink-600">$ {{ summary.totalPayment.toLocaleString() }}</span>
        </div>
        <div v-if="summary.annualRatePct <= 1.775" class="flex justify-between text-xs text-ink-400 pt-2 border-t border-paper-100">
          <span>舊制 1.775% 月付（對照）</span>
          <span class="font-bold text-ink-600">$ {{ summary.atPreviousRate.monthlyPayment.toLocaleString() }}</span>
        </div>
        <div v-if="summary.annualRatePct < 1.775" class="flex justify-between text-xs text-ink-400">
          <span>新制每月少繳</span>
          <span class="font-bold text-ink-600">$ {{ (summary.atPreviousRate.monthlyPayment - summary.monthlyPayment).toLocaleString() }}</span>
        </div>
      </div>

      <div class="border-l-2 border-[#A58436] pl-3 py-1 text-sm text-ink-600 font-medium flex gap-2 items-start">
        <span>🎓</span>
        <span>
          寬限期 {{ summary.graceYears }} 年內不用還本息，{{ summary.repaymentStart }} 才開始繳第一期。
          還款日前先對一次帳單，金額以承貸銀行通知為準。
        </span>
      </div>
      <p class="mt-4 text-xs text-ink-400 leading-relaxed">
        試算結果僅供參考，實際月付以承貸銀行通知為準。利率會隨中華郵政一年期定儲機動利率調整。
      </p>
    </section>
    </div>
    </div>

    <section class="calculator-card scroll-mt-[160px]" id="relief" aria-label="三種救急方案對照">
      <h2 class="sl-h2">還不出來怎麼辦：三種救急方案</h2>
      <p class="sl-lead">月付繳不出來先別硬撐，三種都是向承貸銀行申請的正式管道（臺銀／北富銀／高雄銀依學校所在地），不要放到逾期。</p>
      <div class="grid gap-4 md:grid-cols-3">
        <div v-for="option in reliefOptions" :key="option.name" class="sl-relief-card">
          <p class="sl-relief-name">{{ option.name }}</p>
          <p class="sl-relief-big">
            <span class="text-base text-ink-400 mr-1">$</span>{{ option.monthlyDuring.toLocaleString() }}
            <span class="sl-relief-unit">／月</span>
          </p>
          <p class="sl-relief-sub">救急期間每月繳</p>
          <dl class="sl-relief-rows">
            <div><dt>結束後月付</dt><dd>$ {{ option.monthlyAfter.toLocaleString() }}／月</dd></div>
            <div><dt>最長</dt><dd>{{ option.maxYearsLabel }}</dd></div>
            <div><dt>總利息</dt><dd>{{ option.totalInterestLabel }}</dd></div>
          </dl>
          <p class="sl-relief-note">{{ option.note }}</p>
        </div>
      </div>
      <p class="text-xs text-ink-400 mt-4">只繳息、緩繳期間貸款期限順延；三種方案都可能要連帶保證人一起簽名，申請前先問承貸分行。資料來源：臺灣銀行就學貸款寬緩措施、教育部作業要點十八。</p>
    </section>

    <footer class="border-t border-[#E3DCCB] pt-4 text-xs text-ink-400">
      <p class="font-bold text-ink-500 mb-2">資料版本與說明</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-ink-400">
        <div class="md:col-span-2">利率與寬限期依教育部就學貸款辦法（115/6/10 修正、115/8/1 施行）與國發會人口對策新戰略措施 8：現行學生負擔利率 0.9%（2026/12/23 起）、寬限期 2 年。</div>
        <div class="md:col-span-2">月付四捨五入至元，總利息＝月付×期數−本金，與銀行逐月四捨五入一致；實際以承貸銀行通知為準。</div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { normalizeMoneyRef } from '../../utils/moneyInput';
import {
  CURRENT_STUDENT_LOAN_RATE_PCT,
  calcStudentLoan
} from '../../utils/calculators/studentLoan';

const amountPresets = [
  { label: '公立 4 年 29 萬', value: 290000 },
  { label: '私立 4 年 40 萬', value: 400000 },
  { label: '60 萬', value: 600000 }
];

const totalAmount = ref(290000);
// 金額欄千分位逗號不截斷（2027-01-02 巡檢第 6 組）：290,000 不可變 290
normalizeMoneyRef(totalAmount);
const semesters = ref(8);
const annualRatePct = ref(CURRENT_STUDENT_LOAN_RATE_PCT);
const graduationDate = ref('2026-06-30');
const grace = ref('current');

const summary = computed(() =>
  calcStudentLoan({
    totalAmount: Number(totalAmount.value) || 0,
    semesters: Number(semesters.value) || 8,
    annualRatePct: Number(annualRatePct.value) || 0,
    graduationDate: graduationDate.value || '2026-06-30',
    grace: grace.value
  })
);

const reliefOptions = computed(() => {
  const r = summary.value.relief;
  return [
    {
      name: r.interestOnly.name,
      monthlyDuring: r.interestOnly.monthlyDuring,
      monthlyAfter: r.interestOnly.monthlyAfter,
      maxYearsLabel: `${r.interestOnly.maxYears} 年`,
      totalInterestLabel:
        r.interestOnly.totalInterestAfter === null
          ? '多付＝只繳息年數 × 每年利息'
          : `$ ${r.interestOnly.totalInterestAfter.toLocaleString()}`,
      note: r.interestOnly.note
    },
    {
      name: r.lowIncomeDeferral.name,
      monthlyDuring: r.lowIncomeDeferral.monthlyDuring,
      monthlyAfter: r.lowIncomeDeferral.monthlyAfter,
      maxYearsLabel: `${r.lowIncomeDeferral.maxYears} 年`,
      totalInterestLabel:
        r.lowIncomeDeferral.totalInterestAfter === null
          ? '—'
          : `$ ${r.lowIncomeDeferral.totalInterestAfter.toLocaleString()}（不變）`,
      note: r.lowIncomeDeferral.note
    },
    {
      name: r.extended.name,
      monthlyDuring: r.extended.monthlyDuring,
      monthlyAfter: r.extended.monthlyAfter,
      maxYearsLabel: `共 ${r.extended.maxYears} 年`,
      totalInterestLabel:
        r.extended.totalInterestAfter === null
          ? '—'
          : `$ ${r.extended.totalInterestAfter.toLocaleString()}（多付 $${(r.extended.totalInterestAfter - summary.value.totalInterest).toLocaleString()}）`,
      note: r.extended.note
    }
  ];
});

onMounted(() => {
  try {
    const saved = localStorage.getItem('taicalc_student_loan_inputs');
    if (!saved) return;
    const data = JSON.parse(saved);
    if (Number.isFinite(Number(data.totalAmount))) totalAmount.value = Math.max(0, Number(data.totalAmount));
    if (Number.isFinite(Number(data.semesters))) semesters.value = Math.min(12, Math.max(1, Number(data.semesters)));
    if (Number.isFinite(Number(data.annualRatePct))) annualRatePct.value = Math.min(20, Math.max(0, Number(data.annualRatePct)));
    if (typeof data.graduationDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.graduationDate)) graduationDate.value = data.graduationDate;
    if (data.grace === 'current' || data.grace === 'previous' || data.grace === 'working') grace.value = data.grace;
  } catch (_) {}
});

watch([totalAmount, semesters, annualRatePct, graduationDate, grace], () => {
  try {
    localStorage.setItem('taicalc_student_loan_inputs', JSON.stringify({
      totalAmount: totalAmount.value,
      semesters: semesters.value,
      annualRatePct: annualRatePct.value,
      graduationDate: graduationDate.value,
      grace: grace.value
    }));
  } catch (_) {}
});
</script>

<style scoped>
.sl-chip {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #57534e;
  background: #fff;
  border: 1px solid #E3DCCB;
  border-radius: 9999px;
  cursor: pointer;
}
.sl-chip-active {
  color: #1D4B34;
  border-color: #1D4B34;
  background: #EEF7F1;
}
.sl-h2 {
  font-family: "Noto Serif TC", "Songti TC", "PMingLiU", serif;
  font-size: 1.625rem;
  font-weight: 700;
  color: #1C1B1A;
  margin: 0 0 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #E3DCCB;
}
.sl-lead { font-size: 0.9rem; color: #57534e; line-height: 1.7; margin: 0 0 1rem; }
.sl-relief-card {
  padding: 1.25rem 1rem;
  border-top: 2px solid #A58436;
  background: #FDFCF8;
}
.sl-relief-name { font-size: 1rem; font-weight: 700; color: #1C1B1A; margin: 0 0 0.5rem; }
.sl-relief-big {
  font-family: "Noto Serif TC", "Songti TC", "PMingLiU", serif;
  font-size: 2.5rem;
  font-weight: 700;
  color: #1C1B1A;
  margin: 0;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.sl-relief-unit { font-size: 1rem; font-weight: 600; color: #5C665D; }
.sl-relief-sub { font-size: 0.8rem; color: #78716c; margin: 0.25rem 0 1rem; }
.sl-relief-rows { margin: 0 0 1rem; font-size: 0.875rem; line-height: 1.7; }
.sl-relief-rows div {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.375rem 0;
  border-top: 1px solid #EEE7D7;
}
.sl-relief-rows dt { color: #78716c; flex-shrink: 0; }
.sl-relief-rows dd { margin: 0; font-weight: 600; color: #44403c; text-align: right; }
.sl-relief-note { font-size: 0.85rem; color: #57534e; line-height: 1.7; margin: 0; }
</style>
