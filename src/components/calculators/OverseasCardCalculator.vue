<script setup lang="ts">
import { computed, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import { calculateOverseasCardRows, type OverseasDestination } from '../../utils/calculators/overseasCard';

// 負數寫「−NT$」不寫「NT$-」（2026-12-21 巡檢第7組實測：手續費率填 99% 時淨回饋顯示 NT$-47,850）
const formatTWD = (n: number) => {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? '−NT$' : 'NT$') + Math.abs(v).toLocaleString('zh-TW');
};

const destinations: { value: OverseasDestination; label: string }[] = [
  { value: 'jp', label: '日本' },
  { value: 'kr', label: '韓國' },
  { value: 'th', label: '泰國' },
  { value: 'other', label: '其他國家' },
];

const amount = ref(50000);
const destination = ref<OverseasDestination>('jp');
const feeRate = ref(1.5);

// 卡片資料與計算邏輯在 utils/calculators/overseasCard 純函式
// （目的地篩選、回饋／手續費四捨五入、淨回饋排序都在那邊）。
const rows = computed(() => calculateOverseasCardRows({
  amount: amount.value,
  destination: destination.value,
  feeRate: feeRate.value,
}));

const best = computed(() => rows.value[0]);
const globalOnly = computed(() => destination.value === 'other');
// 快照用箝制後金額：金額填負數時計算已歸零，快照卻照印原始負數（2026-11-16 稽核）
const safeAmount = computed(() => (Number.isFinite(Number(amount.value)) ? Math.max(Number(amount.value), 0) : 0));
// 費率欄清空時計算視同 0%，畫面要講清楚而非靜默（2026-11-16 稽核）
const feeEmpty = computed(() => feeRate.value === null || feeRate.value === '' || Number.isNaN(Number(feeRate.value)));
</script>

<template>
  <div class="calculator-shell">
    <section class="calculator-card" aria-label="海外刷卡淨回饋試算器">
      <div class="calculator-toolbar">
        <div>
          <h2>輸入消費金額與目的地</h2>
          <p>淨回饋＝回饋 − 手續費；回饋率取常態可達水準。</p>
        </div>
        <SnapshotButton
          tool-name="海外刷卡淨回饋試算"
          :metrics="[
            { label: '海外消費金額', value: formatTWD(safeAmount) },
            { label: '淨回饋最高', value: best ? `${best.bank} ${best.name} ${formatTWD(best.net)}` : '—' },
          ]"
        />
      </div>

      <div class="mt-4 border-l-2 border-[#A58436] pl-4 py-1">
        <p class="text-sm font-semibold text-ink-700">⚠️ 出國刷卡永遠選當地貨幣結帳</p>
        <p class="mt-1 text-xs leading-5 text-ink-400">選台幣就是 DCC：匯率由收單行決定，加價常達 4% 以上。</p>
      </div>

      <div class="calculator-grid">
        <label class="field field--result">
          <span>海外消費金額（新台幣）</span>
          <input v-model.number="amount" type="number" min="0" step="1000" inputmode="numeric" />
          <small>帳單若是外幣，請先換算成台幣。</small>
        </label>
        <label class="field">
          <span>海外交易手續費率（%）</span>
          <input v-model.number="feeRate" type="number" min="0" max="5" step="0.1" inputmode="decimal" />
          <small>多數銀行收 1.5%（發卡組織 1%＋銀行 0.5%）。<span v-if="feeEmpty">尚未填寫費率，目前以 0% 試算。</span></small>
        </label>
        <div class="field" style="grid-column: 1 / -1;">
          <span>目的地</span>
          <div class="flex flex-wrap gap-2" role="group" aria-label="目的地">
            <button v-for="d in destinations" :key="d.value" type="button" class="seg-btn" :class="{ 'seg-btn-active': destination === d.value }" @click="destination = d.value">{{ d.label }}</button>
          </div>
        </div>
      </div>

      <div v-if="best && amount > 0" class="summary-strip" aria-live="polite">
        <span class="summary-main">淨回饋最高：<strong>{{ best.bank }} {{ best.name }}</strong></span>
        <span>回饋 {{ formatTWD(best.rebate) }} − 手續費 {{ formatTWD(best.fee) }}<strong data-mobile-result="淨回饋最高">{{ best.net >= 0 ? '淨拿回' : '最少虧損' }} {{ formatTWD(Math.abs(best.net)) }}（{{ best.netRate.toFixed(1) }}%）</strong></span>
      </div>

      <p v-if="globalOnly" class="mt-4 border-l-2 border-[#A58436] pl-4 py-1 text-sm leading-6 text-ink-700">此目的地只列不限國家的卡片。</p>

      <div class="calc-cards" role="list">
        <article v-for="(row, i) in rows" :key="row.name" class="calc-card" :class="{ 'calc-card--best': i === 0 }" role="listitem">
          <div class="calc-card-head">
            <strong>{{ row.bank }} {{ row.name }}</strong>
            <span class="calc-card-scope">{{ row.scopes.includes('global') ? '不限國家' : '限定國家專屬' }}</span>
            <span v-if="i === 0" class="calc-card-badge">淨回饋最高</span>
          </div>
          <div class="calc-card-net">淨回饋 <strong>{{ formatTWD(row.net) }}</strong><span>淨 {{ row.netRate.toFixed(1) }}%</span></div>
          <div class="calc-card-math">回饋率 {{ row.rate.toFixed(1) }}%・回饋 {{ formatTWD(row.rebate) }}・手續費 −{{ formatTWD(row.fee) }}</div>
          <p class="calc-card-note">{{ row.note }}</p>
        </article>
      </div>

      <p class="mt-4 text-sm leading-6 text-[var(--color-muted)]">
        資料 2026-10-22，來源：各銀行官網與新聞稿彙整。權益每季調整，以官網最新公告為準；點數以 1 點 ≈ 1 元估算。
      </p>
    </section>
  </div>
</template>
