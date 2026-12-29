<template>
  <div class="calculator-shell">
    <div class="calc-two-col">
    <div>
    <section class="calculator-card">
      <div class="seg-control mb-6">
        <button
          @click="supplier = 'taiwan'"
          :class="['seg-btn', supplier === 'taiwan' ? 'seg-btn-active' : '']"
        >
          台水（台北市以外）
        </button>
        <button
          @click="supplier = 'taipei'"
          :class="['seg-btn', supplier === 'taipei' ? 'seg-btn-active' : '']"
        >
          北水（台北市）
        </button>
      </div>

      <div class="seg-control mb-6">
        <button
          @click="cycle = 'bimonthly'"
          :class="['seg-btn', cycle === 'bimonthly' ? 'seg-btn-active' : '']"
        >
          兩個月抄表一次
        </button>
        <button
          @click="cycle = 'monthly'"
          :class="['seg-btn', cycle === 'monthly' ? 'seg-btn-active' : '']"
        >
          每月抄表
        </button>
      </div>

      <div>
        <label for="waterUsageInput" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          {{ cycle === 'bimonthly' ? '兩個月用水度數 (度)' : '每月用水度數 (度)' }}
        </label>
        <div class="relative">
          <input
            id="waterUsageInput"
            type="text" inputmode="decimal"
            v-model="usage"
            @blur="usage = Number.isFinite(Number(usage)) ? Math.max(0, Number(usage)) : 0"
            class="w-full bg-white border border-ink-100 rounded-xl py-3 px-4 text-gray-900 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder-ink-300"
          />
          <span class="absolute right-4 top-4 text-ink-400 font-medium">度</span>
        </div>

        <label for="waterUsageRange" class="sr-only">調整度數</label>
        <input
          id="waterUsageRange"
          type="range"
          :value="Number(usage) || 0"
          @input="usage = Number($event.target.value)"
          min="0"
          :max="cycle === 'bimonthly' ? 200 : 100"
          step="1"
          class="w-full mt-6 accent-amber-500 cursor-pointer"
        />
        <div class="flex justify-between text-[11px] text-ink-400 mt-1 font-mono">
          <span>0</span><span>{{ cycle === 'bimonthly' ? 100 : 50 }}</span><span>{{ cycle === 'bimonthly' ? 200 : 100 }}</span>
        </div>
        <p class="mt-2 text-xs text-ink-400">帳單上的「實用度數」直接填。1 度水＝1 立方公尺＝1,000 公升。</p>
      </div>

      <div class="mt-6">
        <label for="meterSelect" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          水表口徑
        </label>
        <select
          id="meterSelect"
          v-model.number="meterMm"
          class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 min-h-[44px]"
        >
          <option v-for="mm in meterOptions" :key="mm" :value="mm">
            {{ mm }} mm（基本費 {{ supplier === 'taipei' ? taipeiBasicFee[mm] : taiwanBasicFee[mm] }} 元/月）
          </option>
        </select>
        <p class="mt-2 text-xs text-ink-400">一般住家多為 13 或 20 mm，口徑寫在水表與帳單上。基本費不用水也要繳。</p>
      </div>

      <div class="mt-6 space-y-4">
        <label class="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input type="checkbox" v-model="sewerConnected" @change="sewerTouched = true" class="w-5 h-5 accent-amber-500 shrink-0" />
          <span class="text-sm text-ink-600">有接污水下水道（每度 5 元）</span>
        </label>
        <div v-if="sewerConnected" class="pl-8">
          <label for="sewerRateInput" class="block text-xs font-semibold text-ink-400 mb-2">污水下水道每度單價（元）</label>
          <input
            id="sewerRateInput"
            type="text" inputmode="decimal"
            v-model.number="sewerRate"
            @blur="sewerRate = Number.isFinite(Number(sewerRate)) ? Math.max(0, Number(sewerRate)) : 0"
            class="w-full bg-white border border-ink-100 rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <p class="mt-2 text-xs text-ink-400">台北市 5 元／度；其他縣市依公告單價，可照帳單改。</p>
        </div>
        <div>
          <label for="cleaningRateInput" class="block text-xs font-semibold text-ink-400 mb-2">代徵清除處理費每度單價（元）</label>
          <input
            id="cleaningRateInput"
            type="text" inputmode="decimal"
            v-model.number="cleaningRate"
            @blur="cleaningRate = Number.isFinite(Number(cleaningRate)) ? Math.max(0, Number(cleaningRate)) : 0"
            placeholder="0"
            class="w-full bg-white border border-ink-100 rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <p class="mt-2 text-xs text-ink-400">各縣市不同，照帳單上的單價填：台北市隨袋徵收 0 元；新北市中和、永和、新店、三重、蘆洲、汐止 3.7 元。不知道就填 0。</p>
        </div>
      </div>
    </section>

    </div>
    <div class="calc-result-col">
    <section class="receipt-card">
      <div class="receipt-head">
        <p class="receipt-title">{{ cycle === 'bimonthly' ? '預估水費（一期兩個月）' : '預估水費（每月）' }}</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">用越多越貴</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-end justify-between mb-6 pb-6 border-b border-paper-100">
        <div>
          <p class="text-xs text-ink-400 font-semibold uppercase tracking-wider mb-1">{{ cycle === 'bimonthly' ? '一期應繳總額' : '每月應繳總額' }}</p>
          <p aria-live="polite"
            class="receipt-main-value text-4xl sm:text-5xl font-bold tracking-tight whitespace-nowrap"
          >
            <span class="text-2xl text-ink-400 mr-1">$</span>{{ summary.total.toLocaleString() }}
          </p>
          <p v-if="cycle === 'bimonthly'" class="mt-2 text-xs text-ink-400">
            平均每月約 ${{ summary.monthlyAverage.toLocaleString() }}
          </p>
          <p class="mt-2 text-xs text-ink-400">
            {{ supplier === 'taiwan' ? '台水' : '北水' }}・{{ cycle === 'bimonthly' ? '兩個月抄表' : '每月抄表' }}・{{ meterMm }} mm 水表
          </p>
        </div>
        <div class="text-right">
          <p class="text-xs text-ink-400 mb-1">平均一度</p>
          <p class="text-xl font-bold text-ink-600 font-mono">{{ summary.usageM3 > 0 ? '$' + (summary.total / summary.usageM3).toFixed(2) : '—' }}</p>
        </div>
      </div>

      <!-- 判斷句＋假設（2026-12-21 設計課守則）：攤到每月與一天，心算替客人做完 -->
      <div v-if="summary.usageM3 > 0" class="pb-4 mb-4 border-b border-paper-100" :data-mobile-verdict="`一天約 $${Math.round(summary.monthlyAverage / 30).toLocaleString()}`">
        <p class="text-[17px] leading-snug font-bold text-ink-800">{{ cycle === 'bimonthly' ? '兩個月' : '每月' }}用 {{ trimNum(summary.usageM3) }} 度，平均每月 ${{ summary.monthlyAverage.toLocaleString() }}、一天約 ${{ Math.round(summary.monthlyAverage / 30).toLocaleString() }}。</p>
        <p class="text-[13px] text-ink-500 mt-1">假設：{{ supplier === 'taiwan' ? '台水' : '北水' }}、{{ meterMm }} mm 水表{{ sewerConnected ? '、含污水下水道費' : '、未接污水下水道' }}。</p>
      </div>

      <div class="space-y-3 mb-6">
        <div v-for="(tier, i) in summary.tiers" :key="i" class="relative">
          <div class="flex justify-between text-xs text-ink-400 mb-1 font-medium">
            <span>{{ tier.label }}</span>
            <span class="whitespace-nowrap shrink-0">
              {{ trimNum(tier.m3) }}度 × ${{ tier.rate }} = <span class="font-bold text-ink-600">${{ trimNum(tier.cost) }}</span>
            </span>
          </div>
          <div class="h-2.5 bg-paper-100 rounded-full overflow-hidden border border-ink-100">
            <div
              class="h-full rounded-full transition-all duration-500"
              :class="i === summary.tiers.length - 1 && summary.tiers.length > 1 ? 'bg-red-500' : 'bg-brand-400'"
              :style="{ width: (tier.cost / Math.max(1, summary.usageCharge) * 100) + '%' }"
            ></div>
          </div>
        </div>
        <div class="flex justify-between text-xs text-ink-400 pt-2 border-t border-paper-100">
          <span>用水費小計</span>
          <span class="font-bold text-ink-600">$ {{ trimNum(summary.usageCharge) }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>基本費（{{ meterMm }} mm{{ cycle === 'bimonthly' ? ' × 2 個月' : '' }}）</span>
          <span class="font-bold text-ink-600">$ {{ trimNum(summary.basicFee) }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>水源保育與回饋費</span>
          <span class="font-bold text-ink-600">$ {{ trimNum(summary.rebateFee) }}</span>
        </div>
        <div v-if="sewerConnected" class="flex justify-between text-xs text-ink-400">
          <span>污水下水道使用費（{{ trimNum(safeSewerRate) }} 元/度）</span>
          <span class="font-bold text-ink-600">$ {{ trimNum(summary.sewerFee) }}</span>
        </div>
        <div v-if="safeCleaningRate > 0" class="flex justify-between text-xs text-ink-400">
          <span>代徵清除處理費（{{ trimNum(safeCleaningRate) }} 元/度）</span>
          <span class="font-bold text-ink-600">$ {{ trimNum(summary.cleaningFee) }}</span>
        </div>
      </div>

      <div
        class="border-l-2 border-[#A58436] pl-3 py-1 text-sm text-ink-600 font-medium flex gap-2 items-start"
      >
        <span>💧</span>
        <span v-if="summary.tierStatus.degreesToNext !== null">
          你家落在{{ summary.tierStatus.label }}，再多用
          <span class="font-bold">{{ trimNum(summary.tierStatus.degreesToNext) }} 度</span>就跳下一段，
          到時每度從 ${{ currentTierRate }} 變 ${{ summary.tierStatus.nextRate }}。
          現在每多用 1 度，帳單約多 ${{ trimNum(summary.marginalPerM3) }}。
        </span>
        <span v-else>
          已經在最高一段，每度 ${{ currentTierRate }}。每省 1 度，帳單少約 ${{ trimNum(summary.marginalPerM3) }}。
        </span>
      </div>
      <p class="mt-4 text-xs text-ink-400 leading-relaxed">
        試算結果僅供參考，實際以帳單為準。水價研議中，現行費率未變（中央社 2026/12/9）。
      </p>
    </section>
    </div>
    </div>

    <section class="calculator-card scroll-mt-[160px]" id="rate-table">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-ink-400 text-xs border-b border-ink-100">
              <th class="text-left font-medium py-2 pr-2">台水（台北市以外）</th>
              <th class="text-right font-medium py-2">每度單價</th>
            </tr>
          </thead>
          <tbody class="text-ink-700">
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第一段 1~10 度</td><td class="text-right tabular-nums">$7.35</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第二段 11~30 度</td><td class="text-right tabular-nums">$9.45</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第三段 31~50 度</td><td class="text-right tabular-nums">$11.55</td></tr>
            <tr><td class="py-2 pr-2">第四段 51 度以上</td><td class="text-right tabular-nums">$12.075</td></tr>
          </tbody>
        </table>
      </div>
      <div class="overflow-x-auto mt-6">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-ink-400 text-xs border-b border-ink-100">
              <th class="text-left font-medium py-2 pr-2">北水（台北市）</th>
              <th class="text-right font-medium py-2">每度單價</th>
            </tr>
          </thead>
          <tbody class="text-ink-700">
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第一級 1~20 度</td><td class="text-right tabular-nums">$5.00</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第二級 21~60 度</td><td class="text-right tabular-nums">$6.70</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第三級 61~200 度</td><td class="text-right tabular-nums">$8.50</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">第四級 201~1,000 度</td><td class="text-right tabular-nums">$14.00</td></tr>
            <tr><td class="py-2 pr-2">第五級 1,001 度以上</td><td class="text-right tabular-nums">$20.00</td></tr>
          </tbody>
        </table>
      </div>
      <p class="text-sm text-ink-600 leading-relaxed mt-4">
        兩個月抄表一次的用戶，級距上限加倍（台水 20／60／100 度、北水 40／120／400／2,000 度），基本費也收兩個月。
      </p>
      <p class="text-xs text-ink-400 mt-2">費率皆內含 5% 營業稅。台水現行費率自民國 83 年迄今未變；北水現行費率自 105 年 3 月 1 日起實施。</p>
    </section>

    <footer class="border-t border-[#E3DCCB] pt-4 text-xs text-ink-400">
      <p class="font-bold text-ink-500 mb-2">資料版本與說明</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-ink-400">
        <div class="md:col-span-2">台水費率與計費公式依台灣自來水公司官網公告；北水費率依臺北自來水事業處官網公告（105/3/1 起實施）。</div>
        <div class="md:col-span-2">代徵清除處理費與污水下水道使用費各縣市公告不同，本頁由使用者自填、不寫死；實際以帳單為準。</div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import {
  DEFAULT_SEWER_RATE_PER_M3,
  TAIPEI_BASIC_FEE_MONTHLY,
  TAIPEI_METER_OPTIONS,
  TAIWAN_BASIC_FEE_MONTHLY,
  TAIWAN_METER_OPTIONS,
  calcWaterBill
} from '../../utils/calculators/waterBill';
import { normalizeMoneyRef } from '../../utils/moneyInput';

// 去掉浮點數尾巴：3.450000000000003 → 3.45
const trimNum = (n) => {
  const r = Math.round(Number(n) * 1000) / 1000;
  return Number.isInteger(r) ? r.toString() : r.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
};

const supplier = ref('taiwan');
const cycle = ref('bimonthly');
const usage = ref(40);
// 千分位逗號不截斷（2026-12-29 巡檢第7組：填 1,000 被當 1 度）
normalizeMoneyRef(usage);
const meterMm = ref(20);
// 台水多數縣市未接污水或單價不同，預設不勾避免高估；北水（台北市 5 元/度）預設勾。
// 使用者手動切換後不再覆寫（2026-12-29 總監分派第 11 項）。
const sewerConnected = ref(false);
let sewerTouched = false;
const sewerRate = ref(DEFAULT_SEWER_RATE_PER_M3);
const cleaningRate = ref(0);

const taiwanBasicFee = TAIWAN_BASIC_FEE_MONTHLY;
const taipeiBasicFee = TAIPEI_BASIC_FEE_MONTHLY;
const meterOptions = computed(() =>
  supplier.value === 'taipei' ? TAIPEI_METER_OPTIONS : TAIWAN_METER_OPTIONS
);

// 換供水單位時，口徑選項不同：若現有口徑不在新單位的選項內，回到 20 mm
watch(supplier, () => {
  if (!meterOptions.value.includes(meterMm.value)) meterMm.value = 20;
  if (!sewerTouched) sewerConnected.value = supplier.value === 'taipei';
});

const summary = computed(() =>
  calcWaterBill({
    supplier: supplier.value,
    cycle: cycle.value,
    usageM3: Number(usage.value) || 0,
    meterMm: meterMm.value,
    sewerConnected: sewerConnected.value,
    sewerRatePerM3: Number(sewerRate.value) || 0,
    cleaningRatePerM3: Number(cleaningRate.value) || 0
  })
);

// 標籤單價與 util 實際計費同箝制（0–100 元/度）：填 200 或 1e999 時標籤曾與實收不一致／顯示 Infinity（2026-12-25 巡檢第7組實測）
const safeRate = (v) => (Number.isFinite(Number(v)) ? Math.min(100, Math.max(0, Number(v))) : 0);
const safeSewerRate = computed(() => safeRate(sewerRate.value));
const safeCleaningRate = computed(() => safeRate(cleaningRate.value));

const currentTierRate = computed(() => {
  if (summary.value.tiers.length === 0) return supplier.value === 'taipei' ? 5 : 7.35;
  return summary.value.tiers[summary.value.tiers.length - 1].rate;
});

onMounted(() => {
  try {
    const saved = localStorage.getItem('taicalc_water_inputs');
    if (!saved) return;
    const data = JSON.parse(saved);
    if (data.supplier === 'taiwan' || data.supplier === 'taipei') supplier.value = data.supplier;
    if (data.cycle === 'monthly' || data.cycle === 'bimonthly') cycle.value = data.cycle;
    if (Number.isFinite(Number(data.usage))) usage.value = Math.max(0, Number(data.usage));
    if (Number.isFinite(Number(data.meterMm))) meterMm.value = Number(data.meterMm);
    if (typeof data.sewerConnected === 'boolean') { sewerConnected.value = data.sewerConnected; sewerTouched = true; }
    if (Number.isFinite(Number(data.sewerRate))) sewerRate.value = Math.max(0, Number(data.sewerRate));
    if (Number.isFinite(Number(data.cleaningRate))) cleaningRate.value = Math.max(0, Number(data.cleaningRate));
  } catch (_) {}
});

watch([supplier, cycle, usage, meterMm, sewerConnected, sewerRate, cleaningRate], () => {
  try {
    localStorage.setItem('taicalc_water_inputs', JSON.stringify({
      supplier: supplier.value,
      cycle: cycle.value,
      usage: usage.value,
      meterMm: meterMm.value,
      sewerConnected: sewerConnected.value,
      sewerRate: sewerRate.value,
      cleaningRate: cleaningRate.value
    }));
  } catch (_) {}
});
</script>
