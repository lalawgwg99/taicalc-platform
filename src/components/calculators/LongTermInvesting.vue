<template>
  <section class="grid gap-4 lg:grid-cols-[1.08fr_.92fr]">
    <div class="pt-1">
      <div class="mb-6 flex items-start gap-3">
        <span class="grid h-10 w-10 place-items-center bg-[#A58436] text-sm font-bold text-white">01</span>
        <div><h2 class="text-lg font-semibold text-ink-700">你的長期投入計畫</h2><p class="mt-1 text-sm text-ink-500">所有數字都是假設；先用保守條件看自己能否持續。</p></div>
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <label>現在已投入多少（元）<input v-model="principal" type="text" inputmode="decimal" min="0" class="input-clean" /><small>沒有就填 0</small></label>
        <label>每月願意投入（元）<input v-model="monthly" type="text" inputmode="decimal" min="0" class="input-clean" /><small>填扣除生活費後仍可持續的金額</small></label>
        <label>預計投資幾年<input v-model="years" type="text" inputmode="decimal" min="1" max="60" class="input-clean" /><small>例如：退休前剩 20 年（上限 60 年，超過按 60 年計算）</small></label>
      </div>
      <div class="mt-6 border-l-2 border-[#A58436] pl-4 py-1">
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><strong class="text-sm text-ink-700">不知道報酬要填多少？</strong><p class="mt-1 text-xs text-ink-500">先選一個估算情境，之後隨時可以修改。</p></div><div class="grid grid-cols-3 gap-2"><button v-for="preset in plans" :key="preset.id" type="button" @click="applyPlan(preset.id)" :class="selectedPlan === preset.id ? 'text-ink-800 border-[#A58436]' : 'text-ink-400 border-transparent'" class="border-b-2 px-1 py-2 min-h-[44px] text-xs font-semibold">{{ preset.label }}</button></div></div>
        <p class="mt-3 text-[11px] leading-5 text-ink-500">這些是方便試算的假設，不是對任何 ETF、股票或市場的預測。</p>
      </div>
      <details class="mt-5 border-t border-[#E3DCCB] pt-4">
        <summary class="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-ink-700">進階設定：報酬、費用、通膨與既有持股</summary>
        <p class="mt-2 text-xs leading-5 text-ink-500">若你不確定，保持目前情境即可；所有數字都可日後再調整。</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-3">
          <label>年化報酬假設（%，可填負數）<input v-model.number="returnRate" type="text" inputmode="decimal" step="0.1" class="input-clean" /><small>想看虧損情境可填 -5 這類負數（最低 -99%）</small></label>
          <label>每年總費用率（%）<input v-model.number="feeRate" type="text" inputmode="decimal" min="0" step="0.01" class="input-clean" /></label>
          <label>年通膨率（%）<input v-model.number="inflation" type="text" inputmode="decimal" min="0" step="0.1" class="input-clean" /></label>
        </div>
        <div class="mt-5 border-t border-[#E3DCCB] pt-4">
        <div class="flex items-center justify-between gap-3"><div><strong class="text-sm text-ink-700">持有標的快速換算</strong><p class="mt-1 text-xs text-ink-500">輸入成交價與股數，換算為起始資金；不抓即時報價。</p></div><span class="text-[11px] font-semibold text-[#7A5C1E]">非推薦</span></div>
        <div class="mt-3 grid gap-3 sm:grid-cols-4">
          <label>標的<select v-model="selectedAsset" class="input-clean" @change="applyAsset"><option v-for="asset in assets" :key="asset.id" :value="asset.id">{{ asset.label }}</option></select></label>
          <label>每股價格（{{ activeAsset.currency }}）<input v-model="unitPrice" type="text" inputmode="decimal" min="0" step="0.01" class="input-clean" /></label>
          <label>持有股數<input v-model="shares" type="text" inputmode="decimal" min="0" step="1" class="input-clean" /></label>
          <label v-if="activeAsset.currency === 'USD'">美元匯率<input v-model.number="exchangeRate" type="text" inputmode="decimal" min="0" step="0.01" class="input-clean" /></label>
        </div>
        <button type="button" class="mt-3 px-0 py-2 min-h-[44px] text-xs font-semibold text-[#1D4B34] hover:underline transition" @click="useHoldingValue">帶入起始資金<br /><span class="whitespace-nowrap">{{ money(holdingValue) }}</span></button>
        </div>
      </details>
    </div>
    <aside class="border-t border-[#E3DCCB] pt-5 sm:pt-7">
      <p class="text-xs font-semibold tracking-[.12em] text-[#7A5C1E]">換算成今天的錢</p>
      <p class="receipt-main-value whitespace-nowrap" aria-live="polite">{{ money(result.realValue) }}</p>
      <p class="mt-2 text-sm leading-6 text-ink-400">用今天的錢來算；不是保證未來帳戶有這麼多。</p>
      <div class="mt-6 grid grid-cols-2 gap-3">
        <div v-for="item in metrics" :key="item.label" class="border-t border-[#E3DCCB] pt-3"><p class="text-xs text-ink-400">{{ item.label }}</p><strong class="mt-1 block whitespace-nowrap text-lg text-ink-800">{{ item.value }}</strong></div>
      </div>
      <div class="mt-5 border-t border-[#E3DCCB] pt-4">
        <div class="flex items-end justify-between gap-4"><div><p class="text-xs text-ink-400">如果利息都沒有再投入</p><strong class="mt-1 block whitespace-nowrap text-xl text-ink-800">{{ money(result.simpleValue) }}</strong></div><div class="text-right"><p class="text-xs text-ink-400">利息再投入，幫你多賺的</p><strong class="mt-1 block whitespace-nowrap text-lg text-[#1D4B34]">{{ money(result.compoundGain) }}</strong></div></div>
        <p class="mt-2 text-[11px] leading-5 text-ink-400">單利：利息不滾進本金；複利：利息繼續滾，越滾越多。</p>
      </div>
      <div class="mt-5 border-t border-[#E3DCCB] pt-4">
        <p class="text-xs font-semibold text-ink-700">如果中間遇到大跌，會變怎樣</p>
        <p class="mt-2 text-sm leading-6 text-ink-500">第 {{ Math.round(safe(shockYear)) }} 年跌 {{ Math.min(100, safe(drawdown)) }}% 後，照樣每月投，最後大概是 <strong>{{ money(shockResult) }}</strong>。</p>
        <div class="mt-3 flex gap-2"><label class="flex-1 text-xs text-ink-400">第幾年跌<input v-model.number="shockYear" type="text" inputmode="decimal" min="1" :max="years" class="mt-1 w-full min-h-[44px] border-0 border-b border-[#E3DCCB] rounded-none bg-transparent px-0 py-2.5 text-ink-800" /></label><label class="flex-1 text-xs text-ink-400">跌多少 %<input v-model.number="drawdown" type="text" inputmode="decimal" min="0" max="100" class="mt-1 w-full min-h-[44px] border-0 border-b border-[#E3DCCB] rounded-none bg-transparent px-0 py-2.5 text-ink-800" /></label></div>
      </div>
      <div class="mt-5 border-t border-[#E3DCCB] pt-4">
        <p class="text-xs font-semibold text-ink-700">費用 A／B 比較</p>
        <p class="mt-2 text-sm leading-6 text-ink-500">同樣條件，只差每年收費，看看 {{ compareYears }} 年差多少錢。</p>
        <div class="mt-4 grid grid-cols-2 gap-3">
          <label class="text-xs text-ink-400">方案 A 費用率（%）<input v-model.number="feeA" type="text" inputmode="decimal" min="0" step="0.01" class="mt-1 w-full min-h-[44px] border-0 border-b border-[#E3DCCB] rounded-none bg-transparent px-0 py-2.5 text-ink-800" /></label>
          <label class="text-xs text-ink-400">方案 B 費用率（%）<input v-model.number="feeB" type="text" inputmode="decimal" min="0" step="0.01" class="mt-1 w-full min-h-[44px] border-0 border-b border-[#E3DCCB] rounded-none bg-transparent px-0 py-2.5 text-ink-800" /></label>
        </div>
        <p class="mt-4 text-center text-xs text-ink-400">{{ compareYears }} 年後，A 比 B {{ feeDiffAB >= 0 ? '少' : '多' }}</p>
        <p class="receipt-main-value whitespace-nowrap text-center">{{ money(feeDiffAbs) }}</p>
        <p class="mt-2 text-center text-xs leading-5 text-ink-400">同樣本金、同樣報酬假設，只差費用率 {{ feeLabel(feeA) }} 與 {{ feeLabel(feeB) }}</p>
        <div class="mt-5 grid grid-cols-1 gap-3 border-t border-[#E3DCCB] pt-4 text-center sm:grid-cols-3 sm:gap-4">
          <div>
            <p class="text-xs text-ink-400">零費用（假設 {{ returnLabel(returnRate) }}）</p>
            <p class="mt-1 whitespace-nowrap text-lg font-bold text-ink-600">{{ money(feeGross) }}</p>
          </div>
          <div>
            <p class="text-xs text-ink-400">方案 A（費用 {{ feeLabel(feeA) }}）</p>
            <p class="mt-1 whitespace-nowrap text-lg font-bold text-red-600">{{ money(feeAValue) }}</p>
            <p class="mt-0.5 text-[11px] text-ink-400">被費用吃掉 {{ money(feeGross - feeAValue) }}</p>
          </div>
          <div>
            <p class="text-xs text-ink-400">方案 B（費用 {{ feeLabel(feeB) }}）</p>
            <p class="mt-1 whitespace-nowrap text-lg font-bold text-[#1D4B34]">{{ money(feeBValue) }}</p>
            <p class="mt-0.5 text-[11px] text-ink-400">被費用吃掉 {{ money(feeGross - feeBValue) }}</p>
          </div>
        </div>
        <div class="mt-5 border-t border-[#E3DCCB] pt-4">
          <p class="text-xs font-semibold text-ink-700">不同年數的 A／B 期末差額</p>
          <div class="mt-3 grid grid-cols-3 gap-3 text-center">
            <div v-for="row in feeHorizonRows" :key="row.y" class="border-t border-[#E3DCCB] pt-3">
              <p class="text-[11px] text-ink-400">{{ row.y }} 年</p>
              <p class="mt-1 whitespace-nowrap text-base font-bold text-ink-700">{{ money(row.diff) }}</p>
            </div>
          </div>
          <p class="mt-3 text-[11px] leading-5 text-ink-400">差額隨年數放大；三格固定以 10／20／30 年計算，與上方年數欄位無關。</p>
        </div>
        <p class="mt-3 text-[11px] leading-5 text-ink-400">報酬為假設、未計稅與手續費；實際報酬逐年波動，費用率以各基金最新月報為準。</p>
        <div class="mt-4 flex justify-center">
          <SnapshotButton
            tool-name="長期投資試算-費用比較"
            :metrics="[
              { label: '本金', value: money(Math.min(1e12, safe(principal))) },
              { label: '費用率 A／B', value: `${feeLabel(feeA)}／${feeLabel(feeB)}` },
              { label: `${compareYears} 年差額`, value: money(feeDiffAbs) },
            ]"
          />
        </div>
      </div>
      <div class="mt-5 flex justify-center">
        <SnapshotButton
          tool-name="長期投資試算"
          :metrics="[
            { label: '換算成今天的錢', value: money(result.realValue) },
            { label: '期滿時帳面總額', value: money(result.nominalValue) },
            { label: '總共投入', value: money(result.contributions) },
          ]"
        />
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { normalizeMoneyRef } from '../../utils/moneyInput';
import SnapshotButton from '../SnapshotButton.vue';
import { calculateLongTermInvesting, capped, safe } from '../../utils/calculators/longTermInvesting';

const principal = ref(500000), monthly = ref(10000), years = ref(20), returnRate = ref(6), feeRate = ref(0.3), inflation = ref(2), shockYear = ref(5), drawdown = ref(30), selectedPlan = ref('middle');
const plans = [
  { id: 'careful', label: '保守估算', returnRate: 4, feeRate: 0.3, inflation: 2 },
  { id: 'middle', label: '中性估算', returnRate: 6, feeRate: 0.3, inflation: 2 },
  { id: 'growth', label: '成長估算', returnRate: 8, feeRate: 0.3, inflation: 2 },
] as const;
const applyPlan = (id: typeof plans[number]['id']) => { const plan = plans.find((item) => item.id === id); if (!plan) return; selectedPlan.value = id; returnRate.value = plan.returnRate; feeRate.value = plan.feeRate; inflation.value = plan.inflation; };
const assets = [
  { id: 'custom-tw', label: '自訂台灣標的', currency: 'TWD' },
  { id: '0050', label: '0050 元大台灣50 ETF', currency: 'TWD' },
  { id: '006208', label: '006208 富邦台50 ETF', currency: 'TWD' },
  { id: '2330', label: '2330 台積電', currency: 'TWD' },
  { id: 'custom-us', label: '自訂美國標的', currency: 'USD' },
  { id: 'VT', label: 'VT 全球股票 ETF', currency: 'USD' },
  { id: 'VTI', label: 'VTI 美國全市場 ETF', currency: 'USD' },
  { id: 'VOO', label: 'VOO S&P 500 ETF', currency: 'USD' },
  { id: 'AAPL', label: 'AAPL Apple', currency: 'USD' },
] as const;
const selectedAsset = ref('custom-tw'), unitPrice = ref(0), shares = ref(0), exchangeRate = ref(32);
// 金額欄逗號正規化（2026-12-28 巡檢：本金填 1,000,000 被截斷成 1）
for (const r of [principal, monthly, years, unitPrice, shares]) normalizeMoneyRef(r);
const activeAsset = computed(() => assets.find((item) => item.id === selectedAsset.value) ?? assets[0]);
const holdingValue = computed(() => capped(unitPrice.value, 1e7) * capped(shares.value, 1e9) * (activeAsset.value.currency === 'USD' ? capped(exchangeRate.value, 1000) : 1));
const applyAsset = () => { unitPrice.value = 0; };
const useHoldingValue = () => { principal.value = Math.round(holdingValue.value); window.taicalcTrackEvent?.('asset_preset_apply', { asset: selectedAsset.value }); };
// 計算邏輯在 utils/calculators/longTermInvesting 純函式（有效年利率月換算、
// 上限箝制、單利對照、大跌情境、費用 A/B 比較都在那邊），元件只傳輸入、顯示結果。
const feeA = ref(1.5), feeB = ref(0.25);
const lt = computed(() => calculateLongTermInvesting({
  principal: principal.value, monthly: monthly.value, years: years.value,
  returnRate: returnRate.value, feeRate: feeRate.value, inflation: inflation.value,
  shockYear: shockYear.value, drawdown: drawdown.value, feeA: feeA.value, feeB: feeB.value,
}));
const result = computed(() => lt.value.result);
const shockResult = computed(() => lt.value.shockResult);
const compareYears = computed(() => lt.value.compareYears);
const feeLabel = (v: number | string | null) => (v === null || v === '' || !Number.isFinite(Number(v)) ? '未填' : `${Math.max(0, Number(v))}%`);
// 報酬率可為負（最低 -99%，與 longTermInvesting.clampReturnRate 同口徑），標籤不可夾成 0%
const returnLabel = (v: number | string | null) => (v === null || v === '' || !Number.isFinite(Number(v)) ? '未填' : `${Math.min(100, Math.max(-99, Number(v)))}%`);
const feeGross = computed(() => lt.value.feeGross);
const feeAValue = computed(() => lt.value.feeAValue);
const feeBValue = computed(() => lt.value.feeBValue);
const feeDiffAB = computed(() => lt.value.feeDiffAB);
const feeDiffAbs = computed(() => lt.value.feeDiffAbs);
const feeHorizonRows = computed(() => lt.value.feeHorizonRows);

const money = (value: number) => Number.isFinite(value) ? new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'TWD', maximumFractionDigits: 0 }).format(value) : '—';
const percent = (value: number) => `${(value * 100).toFixed(2)}%`;
const metrics = computed(() => [
  { label: '投入本金', value: money(result.value.contributions) },
  { label: '期滿時帳面總額', value: money(result.value.nominalValue) },
  { label: '扣掉費用後，平均每年賺', value: percent(result.value.netRate) },
  { label: '這些年手續費總共吃掉', value: money(result.value.feeImpact) },
]);
</script>
