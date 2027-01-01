<template>
  <div class="calculator-shell">
    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機置頂，主數字＝建議冷氣能力區間 -->
      <aside class="order-1 lg:order-2">
        <div class="lg:sticky lg:top-6">
          <p class="text-sm font-medium text-ink-500">建議冷氣能力</p>
          <p class="mt-1 text-xs text-ink-400">每坪 0.5–0.6 kW 經驗值估計，選購以額定冷氣能力 kW 為準</p>
          <div aria-live="polite" class="mt-3">
            <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight tabular-nums" :class="result.hasInput ? 'text-ink-800' : 'text-ink-400'">{{ fmtKw(result.rangeLowKw) }}–{{ fmtKw(result.rangeHighKw) }}</span>
            <span class="ml-1 text-sm text-ink-500">kW</span>
          </div>
          <p v-if="result.hasInput" class="mt-2 text-sm text-ink-600 tabular-nums">
            約 <strong class="text-ink-800 whitespace-nowrap">{{ result.rangeLowRt }}–{{ result.rangeHighRt }} 噸</strong>
            <template v-if="result.suggestedSizeKw">；建議先看 <strong class="text-ink-800 whitespace-nowrap">{{ result.suggestedSizeKw }} kW 級</strong>（約 {{ result.suggestedSizeRt }} 噸）</template>
          </p>
          <p v-else class="mt-2 text-sm text-ink-400">填房間坪數就會算出建議能力區間。</p>
          <p v-if="result.oversize" class="mt-2 text-sm leading-relaxed text-amber-800">這個坪數超過單台常見最大級距（10.0 kW），建議評估兩台或多聯式，並請空調技師現場計算熱負載，不要只照坪數買。</p>

          <template v-if="result.hasInput">
            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">1 級機型年耗電估計</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmt(result.grade1YearKwh) }} 度</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">1 級年電費估計</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.grade1YearCost) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">對 3 級機型一年省</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmt(result.savedKwhPerYear) }} 度／{{ fmtMoney(result.savedCostPerYear) }}</span>
              </div>
              <p class="text-xs leading-relaxed text-ink-400">以建議級距 {{ result.energyCapacityKw }} kW、2025 年 1 級門檻 CSPF {{ result.cspfGrade1 }} 與 3 級下限 {{ result.cspfGrade3 }} 估計，年運轉 {{ fmt(result.annualHours) }} 小時（{{ result.hoursPerDay }} 小時×{{ result.monthsPerYear }} 個月×30 天）；實際機型 CSPF 更高時更省電，標示年耗電以 1,200 小時為基準。老定頻舊機實際耗電通常比 3 級估計更高，換機精算見電費頁。</p>
            </div>

            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <p class="text-sm font-semibold text-ink-700">買 1 級機可省（補助＋退稅）</p>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">住宅家電汰舊換新節能補助</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.subsidy ? fmtMoney(result.subsidy) : '—' }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">節能電器貨物稅退稅（{{ result.energyCapacityKw }} kW 級）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.taxRefund) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">合計可省</span>
                <span class="whitespace-nowrap text-lg font-bold text-amber-700 tabular-nums">{{ fmtMoney(result.totalSavings) }}</span>
              </div>
              <div v-if="result.netPrice !== null" class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">補助後淨價（機型 {{ fmtMoney(result.modelPrice) }}）</span>
                <span class="whitespace-nowrap text-lg font-bold text-amber-700 tabular-nums">{{ fmtMoney(result.netPrice) }}</span>
              </div>
              <p class="text-xs leading-relaxed text-ink-400">節能補助購買與回收期限已截止（2026/12/31 前完成者 2027/1/31 前申請，額度有限、不保證領到）；2027 年新買只剩退稅。退稅 1/2 級皆可，依選購機型額定能力（未達 3.6 kW 退 1,600 元、3.6 kW 以上退 2,000 元），購買後 6 個月內申請。淨價未含安裝與舊機回收費用。</p>
            </div>
          </template>

          <!-- 分潤版位（比照電費頁：揭露文＋rel sponsored nofollow＋點擊追蹤） -->
          <div class="mt-6 border-t border-paper-300 pt-5" ref="affiliateSection">
            <p class="text-xs font-semibold text-[#7A5C1E]">節能補助購買期限至 2026/12/31，額度有限</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">以下為推廣連結，透過連結購買我們可能獲得分潤，不影響你的價格；試算結果與補助資格以官方公告為準。</p>
            <div class="mt-3 grid gap-3" data-affiliate-section="aircon_sizing_result">
              <a :href="AFFILIATE_LINKS.shopee" rel="sponsored nofollow noopener" target="_blank"
                class="block text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                data-affiliate-slot data-partner-id="aircon-sizing" data-partner-placement="aircon_sizing_result"
                data-offer-type="appliance" data-partner-status="active"
>
                <span class="block text-sm font-semibold text-ink-700">蝦皮商城：1 級能效冷氣</span>
                <span class="mt-1 block text-xs leading-relaxed text-ink-500">照建議級距挑 1 級能效機型，下單前先到補助專屬網站確認型號在補助名單內。</span>
                <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>前往選購</span>
              </a>
              <a href="https://home365.taicalc.com/models?utm_source=taicalc&utm_medium=crosslink&utm_campaign=aircon" rel="sponsored nofollow noopener" target="_blank"
                class="block text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                data-affiliate-slot data-partner-id="home365-models" data-partner-placement="aircon_sizing_result"
                data-offer-type="appliance" data-partner-status="active"
>
                <span class="block text-sm font-semibold text-ink-700">Home365 型號庫：冷氣型號與價格對照</span>
                <span class="mt-1 block text-xs leading-relaxed text-ink-500">本站長的家電型號庫，逐台整理冷氣型號、能效與總持有成本，挑機前先對照。</span>
                <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>前往查看</span>
              </a>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-4 gap-y-1">
            <a href="/tools/electricity-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">電費試算與換機省多少 →</a>
          </div>

          <div class="mt-3">
            <SnapshotButton tool-name="冷氣選購試算" :metrics="snapshotMetrics" />
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">每坪 0.5–0.6 kW 為常見經驗值、非官方標準；挑高、鐵皮屋、大面玻璃或人多熱源多的空間，建議請技師現場評估。實際冷房效果與耗電依機型標示、安裝條件與使用習慣為準。</p>
        </div>
      </aside>

      <!-- 輸入 -->
      <div class="order-2 lg:order-1">
        <p class="text-sm leading-relaxed text-ink-500">以下為範例數字，請改成你的房間狀況。坪數填冷氣實際要負責的連通空間（長×寬公尺×0.3025），不要只抄權狀坪數。</p>

        <section class="mt-6">
          <h3 class="calculator-section-title">01 房間大小與類型</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="ac-ping" class="calculator-label">房間坪數（坪）</label>
              <input id="ac-ping" v-model.number="ping" type="number" min="0" max="100" step="0.5" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">客餐廳連通、開放式廚房、走道口等冷風會到的範圍一起算。坪數上限 100 坪，超過按 100 坪計算。</p>
            </div>
            <div>
              <span class="calculator-label">房間類型</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="房間類型">
                <button v-for="opt in roomOptions" :key="opt.value" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="roomType === opt.value ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="roomType = opt.value">{{ opt.label }}</button>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">客廳人多、熱源多，能力需求×1.1；開放式空間連通範圍大，×1.2。</p>
            </div>
          </div>

          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
              <input v-model="westSun" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
              <span class="text-sm leading-snug text-ink-700">西曬<span class="mt-0.5 block text-xs text-ink-400">下午太陽直射房間，需求+20%</span></span>
            </label>
            <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
              <input v-model="topFloor" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
              <span class="text-sm leading-snug text-ink-700">頂樓<span class="mt-0.5 block text-xs text-ink-400">屋頂日曬蓄熱，需求+20%</span></span>
            </label>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 使用習慣（算年耗電）</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="ac-hours" class="calculator-label">每天開幾小時</label>
              <input id="ac-hours" v-model.number="hoursPerDay" type="number" min="0" max="24" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">能源標示的年耗電以一年 1,200 小時為基準（約每天 8 小時×5 個月）。每天最多 24 小時，超過按 24 小時計算。</p>
            </div>
            <div>
              <label for="ac-months" class="calculator-label">一年開幾個月</label>
              <input id="ac-months" v-model.number="monthsPerYear" type="number" min="0" max="12" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">電費以夏月（6～9 月）為主計價：使用月份中最多 4 個月用夏月費率。一年最多 12 個月，超過按 12 個月計算。</p>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">03 價格與補助（選填）</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="ac-price" class="calculator-label">看中的機型價格（元）</label>
              <input id="ac-price" v-model.number="modelPrice" type="number" min="0" step="1000" placeholder="例：30000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">填了就即時算補助後淨價；不填只顯示補助與退稅可省金額。</p>
            </div>
            <div class="flex items-end">
              <label class="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl border border-paper-300 bg-white px-3 py-2">
                <input v-model="tradeIn" type="checkbox" class="h-5 w-5 shrink-0 accent-brand-600" />
                <span class="text-sm leading-snug text-ink-700">2026 年已購買並回收舊機（申請補助對照）<span class="mt-0.5 block text-xs text-ink-400">購買與回收期限已於 2026/12/31 截止；2027 年新買不適用 3,000 元補助，只剩貨物稅退稅</span></span>
              </label>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import { calculateAirconSizing, type AirconRoomType } from '../../utils/calculators/airconSizing';

// 分潤連結集中管理（與電費頁 ApplianceReplacementSavings 同一條蝦皮連結，
// partner-id 以 aircon-sizing 區分 GA 來源）。
// shopee：聯盟網 Affiliates.One（2026-12-07 開通）。
const AFFILIATE_LINKS = {
  shopee: 'https://vbshoptrax.com/track/clicks/5282/c627c2bc9b0727d9fc8dec23d62e9e44256645c863b2a0f90262ba0771401de3c021e7e5593c99616c?t=https%253A%252F%252Fshopee.tw%252Fsearch%253Fkeyword%253D%25E4%25B8%2580%25E7%25B4%259A%25E8%2583%25BD%25E6%2595%2588%25E5%2586%25B7%25E6%25B0%25A3',
};

const ping = ref(5);
const roomType = ref<AirconRoomType>('bedroom');
const westSun = ref(false);
const topFloor = ref(false);
const hoursPerDay = ref(8);
const monthsPerYear = ref(5);
const modelPrice = ref<number | null>(null);
const tradeIn = ref(false);

const roomOptions: Array<{ value: AirconRoomType; label: string }> = [
  { value: 'bedroom', label: '臥室' },
  { value: 'living', label: '客廳' },
  { value: 'open', label: '開放式' },
];

const result = computed(() => calculateAirconSizing({
  ping: Number(ping.value) || 0,
  roomType: roomType.value,
  westSun: westSun.value,
  topFloor: topFloor.value,
  hoursPerDay: Number(hoursPerDay.value) || 0,
  monthsPerYear: Number(monthsPerYear.value) || 0,
  modelPrice: Number(modelPrice.value) || 0,
  tradeIn: tradeIn.value,
}));

const fmt = (n: number) => Math.round(n).toLocaleString('zh-TW');
const fmtMoney = (n: number) => `$${fmt(n)}`;
const fmtKw = (n: number) => n.toFixed(1);

const snapshotMetrics = computed(() => [
  { label: '建議冷氣能力', value: `${fmtKw(result.value.rangeLowKw)}–${fmtKw(result.value.rangeHighKw)} kW（約 ${result.value.rangeLowRt}–${result.value.rangeHighRt} 噸）` },
  { label: '建議級距', value: result.value.suggestedSizeKw ? `${result.value.suggestedSizeKw} kW 級` : '建議兩台或多聯式' },
  { label: '1 級年電費估計', value: fmtMoney(result.value.grade1YearCost) },
  { label: '補助＋退稅可省', value: fmtMoney(result.value.totalSavings) },
]);

// ── 分潤版位追蹤（沿用 Layout 的 window.taicalcTrackEvent 橋接，與電費頁同一組事件） ──
const affiliateSection = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

const track = (name: string, params: Record<string, unknown>) => {
  try {
    if (typeof window !== 'undefined' && typeof (window as any).taicalcTrackEvent === 'function') {
      (window as any).taicalcTrackEvent(name, params);
    }
  } catch (e) { /* 追蹤失敗不影響試算 */ }
};

// partner_click 由 Layout 全域 listener 依 data-partner-id 送出（兩版位皆為 <a>），元件內不重複送。

onMounted(() => {
  if (!affiliateSection.value) return;
  let seen = false;
  const fireView = () => {
    if (seen) return;
    seen = true;
    track('affiliate_section_view', { section: 'aircon_sizing_result', tool_id: 'aircon-sizing-calculator' });
  };
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          fireView();
          observer?.disconnect();
        }
      });
    }, { threshold: 0.3 });
    observer.observe(affiliateSection.value);
  }
  // 備援：部分環境 IntersectionObserver 不觸發時，以捲動位置判斷曝光（只送一次）
  const checkVisible = () => {
    if (seen || !affiliateSection.value) return;
    const r = affiliateSection.value.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.85 && r.bottom > 0) fireView();
  };
  window.addEventListener('scroll', checkVisible, { passive: true });
  window.addEventListener('resize', checkVisible);
  setTimeout(checkVisible, 800);
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', checkVisible);
    window.removeEventListener('resize', checkVisible);
  });
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>
