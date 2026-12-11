<template>
  <div class="calculator-shell">
    <!-- 上次輸入（共用元件 LastInputNote）：只有還原到上次輸入時顯示 -->
    <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" @clear="clearRememberedInputs" />
    <!-- Global Settings -->
    <div
      class="calculator-card-tight transition-all"
      :class="{ 'opacity-100': showSettings, 'opacity-70': !showSettings }"
    >
      <button type="button" class="flex min-h-[44px] w-full items-center justify-between text-left" :aria-expanded="showSettings" aria-controls="stock-settings-panel" @click="showSettings = !showSettings">
        <h2 class="text-sm font-bold text-ink-500 flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
            />
            <circle cx="12" cy="12" r="3" />
          </svg>
          交易設定 (手續費折扣)
        </h2>
        <span class="text-xs text-ink-400 transform transition-transform" :class="{ 'rotate-180': showSettings }"
          >▼</span
        >
      </button>

      <div v-show="showSettings" id="stock-settings-panel" class="mt-4 grid grid-cols-2 gap-4 border-t border-[#E3DCCB] pt-4">
        <div>
          <label for="fld-264a73f6" class="block text-xs font-semibold text-ink-400 mb-1">券商折扣 (折)</label>
          <input id="fld-264a73f6"
            type="text" inputmode="decimal"
            v-model.number="settings.discount"
            step="0.1"
            aria-label="券商折扣"
            class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-3 px-0 text-ink-800 text-sm focus:outline-none focus:border-[#A58436]"
          />
          <p class="text-[11px] text-ink-400 mt-1">例：2.8折 輸入 2.8</p>
        </div>
        <div>
          <label for="fld-4b65b26b" class="block text-xs font-semibold text-ink-400 mb-1">最低手續費 ($)</label>
          <input id="fld-4b65b26b"
            type="text" inputmode="decimal"
            v-model.number="settings.minFee"
            aria-label="最低手續費"
            class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-3 px-0 text-ink-800 text-sm focus:outline-none focus:border-[#A58436]"
          />
        </div>
      </div>
    </div>

    <!-- 股票代碼查詢 -->
    <div class="calculator-card-tight">
      <h2 class="text-sm font-bold text-ink-500 mb-3 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        即時報價查詢
      </h2>
      <div class="flex gap-2">
        <input
          v-model="stockQuery"
          @keydown.enter="fetchStockPrice"
          type="text"
          maxlength="6"
          placeholder="輸入股票代碼，例如 2330"
          aria-label="股票代碼"
          class="flex-1 bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-3 px-0 text-ink-800 text-sm focus:outline-none focus:border-[#A58436]"
        />
        <button
          @click="fetchStockPrice"
          :disabled="stockLoading || !stockQuery.trim()"
          class="px-2 py-2 min-h-[44px] text-sm font-bold transition-all"
          :class="stockLoading || !stockQuery.trim()
            ? 'text-ink-400 cursor-not-allowed'
            : 'text-[#1D4B34] hover:underline'"
        >
          {{ stockLoading ? '查詢中…' : '查詢' }}
        </button>
      </div>

      <!-- 錯誤訊息 -->
      <div v-if="stockError" class="mt-2 flex items-center gap-2">
        <p class="text-xs text-red-500">{{ stockError }}</p>
        <button @click="fetchStockPrice" class="text-xs text-brand-700 underline underline-offset-2 shrink-0">再試一次</button>
      </div>

      <!-- 查詢結果 -->
      <div v-if="stockResult" class="mt-3 pt-3 border-t border-[#E3DCCB]">
        <div class="flex items-start justify-between mb-2">
          <div>
            <span class="text-sm font-bold text-ink-800">{{ stockResult.name }}</span>
            <span class="text-xs text-ink-400 ml-1.5">({{ stockResult.code }})</span>
          </div>
          <span v-if="!stockResult.isMarketOpen" class="text-[11px] text-[#7A5C1E]">收盤</span>
        </div>
        <div class="flex items-baseline gap-3">
          <span class="text-xl font-serif font-bold text-ink-800">${{ stockResult.price.toFixed(2) }}</span>
          <span
            class="text-sm font-medium tabular-nums whitespace-nowrap"
            :class="stockResult.change >= 0 ? 'text-red-500' : 'text-green-600'"
          >
            {{ stockResult.change >= 0 ? '▲' : '▼' }}
            {{ Math.abs(stockResult.change).toFixed(2) }}
            ({{ stockResult.changePercent >= 0 ? '+' : '' }}{{ stockResult.changePercent.toFixed(2) }}%)
          </span>
        </div>
        <p class="text-[11px] text-ink-400 mt-1">昨收 ${{ stockResult.yesterday.toFixed(2) }}</p>
        <div class="flex gap-2 mt-3">
          <button
            @click="buyPrice = stockResult.price; mode = 'profit'"
            class="flex-1 py-1.5 text-xs font-bold text-[#1D4B34] hover:underline transition-all"
          >套用為買入價</button>
          <button
            @click="sellPrice = stockResult.price; mode = 'profit'"
            class="flex-1 py-1.5 text-xs font-bold text-ink-500 hover:underline transition-all"
          >套用為賣出價</button>
        </div>
      </div>
    </div>

    <!-- Main Calc Card -->
    <div class="calculator-card-tight overflow-hidden">
      <!-- Tabs -->
      <div class="seg-control m-4 mb-0">
        <button
          @click="mode = 'profit'"
          :class="['seg-btn', mode === 'profit' ? 'seg-btn-active' : '']"
        >
          損益
        </button>
        <button
          @click="mode = 'breakeven'"
          :class="['seg-btn', mode === 'breakeven' ? 'seg-btn-active' : '']"
        >
          賣價
        </button>
        <button
          @click="mode = 'avg'"
          :class="['seg-btn', mode === 'avg' ? 'seg-btn-active' : '']"
        >
          均價
        </button>
      </div>

      <div class="p-4 md:p-6">
        <div class="calc-two-col">
        <div class="space-y-6">
        <!-- Common Inputs (Single Trade) -->
        <div class="space-y-4" v-show="mode !== 'avg'">
          <!-- Type Selection -->
          <div class="flex gap-2">
            <button
              v-for="type in stockTypes"
              :key="type.id"
              @click="stockType = type.id"
              class="flex-1 min-h-[44px] py-2 text-xs font-bold border-b-2 transition-all"
              :class="
                stockType === type.id
                  ? 'text-ink-800 border-[#A58436]'
                  : 'text-ink-400 border-transparent hover:text-ink-600'
              "
            >
              {{ type.label }}
            </button>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="fld-9d929244" class="block text-xs font-semibold text-ink-400 mb-1">買進價格</label>
              <input id="fld-9d929244"
                type="text" inputmode="decimal"
                v-model.number="buyPrice"
                step="0.1"
                aria-label="買進價格"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 text-xl font-serif font-bold focus:outline-none focus:border-[#A58436] transition-all"
              />
            </div>
            <div>
              <label for="fld-55ad9018" class="block text-xs font-semibold text-ink-400 mb-1">股數 (1張=1000)</label>
              <input id="fld-55ad9018"
                type="text" inputmode="decimal"
                v-model.number="qty"
                step="1000"
                aria-label="股數"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 text-xl font-serif font-bold focus:outline-none focus:border-[#A58436] transition-all"
              />
            </div>
          </div>

          <div v-show="mode === 'profit'">
            <label for="fld-b0836417" class="block text-xs font-semibold text-ink-400 mb-1">賣出價格</label>
            <input id="fld-b0836417"
              type="text" inputmode="decimal"
              v-model.number="sellPrice"
              step="0.1"
              aria-label="賣出價格"
              class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 text-xl font-serif font-bold focus:outline-none focus:border-[#A58436] transition-all"
            />
          </div>

          <!-- Dividend Section (Optional) -->
          <div v-show="mode === 'profit'" class="border-t border-[#E3DCCB] pt-4">
            <div
              class="flex items-center justify-between cursor-pointer mb-3"
              @click="showDividends = !showDividends"
            >
              <span class="text-sm font-bold text-ink-500 flex items-center gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M12 2v20" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                進階：股利/股息 (選填)
              </span>
              <span class="text-xs text-ink-400 transform transition-transform" :class="{ 'rotate-180': showDividends }"
                >▼</span
              >
            </div>

            <div v-show="showDividends" class="grid grid-cols-2 gap-4">
              <div>
                <label for="fld-effeee3e" class="block text-xs font-semibold text-ink-400 mb-1">現金股利 (元/股)</label>
                <input id="fld-effeee3e"
                  type="text" inputmode="decimal"
                  v-model.number="cashDividend"
                  step="0.1"
                  placeholder="0"
                  class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 font-bold focus:outline-none focus:border-[#A58436]"
                />
              </div>
              <div>
                <label for="fld-a6b43aab" class="block text-xs font-semibold text-ink-400 mb-1">股票股利 (元/股)</label>
                <input id="fld-a6b43aab"
                  type="text" inputmode="decimal"
                  v-model.number="stockDividend"
                  step="0.1"
                  placeholder="0"
                  class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 font-bold focus:outline-none focus:border-[#A58436]"
                />
                <p class="text-[11px] text-ink-400 mt-1">例如配 1元 = 每張配 100股</p>
              </div>
            </div>
          </div>
        </div>

        </div>
        <div class="calc-result-col">
        <!-- Single Trade Results -->
        <div v-if="mode === 'profit'" aria-live="polite" class="pt-4 border-t border-[#E3DCCB]">
          <div
            class="pt-2 text-center"
            :class="result.profit >= 0 ? '' : ''"
          >
            <p class="text-xs text-ink-400 uppercase tracking-wide mb-1">預估淨損益</p>
            <p
              class="receipt-main-value"
              :class="result.profit >= 0 ? 'text-red-500' : 'text-green-500'"
            >
              {{ result.profit >= 0 ? '+' : '' }}{{ fmt(result.profit) }}
            </p>
            <p class="text-sm font-medium mt-1" :class="result.profit >= 0 ? 'text-red-700' : 'text-green-700'">
              報酬率 {{ result.roi }}%
            </p>

            <!-- Detailed Breakdown -->
            <div class="mt-6 grid grid-cols-2 gap-4 text-left text-xs text-ink-400 border-t border-[#E3DCCB] pt-4">
              <div>
                <span class="block">買進總成本</span>
                <span class="font-bold text-ink-600">{{ fmt(result.totalBuyCost) }}</span>
              </div>
              <div>
                <span class="block">賣出總收入</span>
                <span class="font-bold text-ink-600">{{ fmt(result.totalSellRevenue) }}</span>
              </div>
              <div>
                <span class="block">手續費 (買+賣)</span>
                <span class="font-bold text-ink-600">{{ fmt(result.totalFee) }}</span>
              </div>
              <div>
                <span class="block">交易稅</span>
                <span class="font-bold text-ink-600">{{ fmt(result.tax) }}</span>
              </div>
              <div
                v-if="result.totalDividend > 0"
                class="col-span-2 border-l-2 border-[#A58436] pl-3 py-1 mt-1"
              >
                <span class="block text-ink-700">股利總收入 (現金+股票市值)</span>
                <span class="font-bold text-ink-700">+{{ fmt(result.totalDividend) }}</span>
              </div>
            </div>
            <!-- 結果分享（共用元件 ResultShare）：只接損益模式，連結帶買賣價、股數、類型、股利與手續費設定 -->
            <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
            <p class="text-[11px] text-ink-400 mt-2 text-left">你填的數字只存在這台裝置上，不會上傳。</p>
          </div>
        </div>

        <div v-else-if="mode === 'breakeven'" class="pt-4 border-t border-[#E3DCCB]">
          <div class="pt-2 text-center">
            <p class="text-xs text-ink-400 uppercase tracking-wide mb-1">賣多少才不賠</p>
            <p class="receipt-main-value">
              {{ fmt(breakevenPrice) }}
            </p>
            <p class="text-sm text-ink-400 mt-2">
              高於此價格賣出即獲利<br />
              <span class="text-xs opacity-70">(已含買賣手續費與交易稅)</span>
            </p>
          </div>
        </div>

        <!-- DCA / Avg Cost Mode -->
        <div v-else-if="mode === 'avg'" class="space-y-4">
          <div class="border-l-2 border-[#A58436] pl-4 py-1 flex gap-3 text-sm text-ink-700">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="flex-shrink-0 mt-0.5"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" x2="12" y1="16" y2="12" />
              <line x1="12" x2="12.01" y1="8" y2="8" />
            </svg>
            <p>分次買進的價格都填進來，自動幫你算平均成本跟賣多少才不賠。</p>
          </div>

          <div class="space-y-3">
            <div v-for="(rec, idx) in dcaRecords" :key="idx" class="flex gap-2 items-end">
              <div class="flex-1">
                <label for="fld-25e71ad5" class="block text-xs font-semibold text-ink-400 mb-1">買進價格</label>
                <input id="fld-25e71ad5"
                  type="text" inputmode="decimal"
                  v-model.number="rec.price"
                  placeholder="價格"
                  class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 font-bold focus:outline-none focus:border-[#A58436]"
                />
              </div>
              <div class="flex-1">
                <label for="fld-010ab26b" class="block text-xs font-semibold text-ink-400 mb-1">股數</label>
                <input id="fld-010ab26b"
                  type="text" inputmode="decimal"
                  v-model.number="rec.qty"
                  placeholder="股數"
                  class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2 px-0 text-ink-800 font-bold focus:outline-none focus:border-[#A58436]"
                />
              </div>
              <button
                @click="removeRecord(idx)"
                class="mb-1 p-2 text-ink-400 hover:text-red-500"
                title="刪除"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>
            <button
              @click="addRecord"
              class="w-full py-2 border-t border-[#E3DCCB] text-ink-400 hover:text-ink-600 font-medium text-sm transition-colors"
            >
              + 新增買入紀錄
            </button>
          </div>

          <div class="pt-4 border-t border-[#E3DCCB] grid grid-cols-2 gap-4">
            <div class="border-t border-[#E3DCCB] pt-3">
              <span class="block text-ink-400 text-xs mb-1">平均買進價</span>
              <span class="block text-2xl font-serif font-bold text-ink-800">{{ fmt(dcaResult.avgPrice) }}</span>
            </div>
            <div class="calculator-subcard">
              <span class="block text-ink-400 text-xs mb-1">累積總股數</span>
              <span class="block text-2xl font-serif font-bold text-ink-800">{{ fmt(dcaResult.totalQty) }}</span>
            </div>
            <div class="calculator-subcard">
              <span class="block text-ink-400 text-xs mb-1">總共花多少</span>
              <span class="block text-lg font-serif font-bold text-ink-800">{{ fmt(dcaResult.totalCost) }}</span>
            </div>
            <div class="border-t border-[#E3DCCB] pt-3">
              <span class="block text-ink-400 text-xs mb-1">賣多少才不賠</span>
              <span class="block text-lg font-serif font-bold text-ink-800">{{ fmt(dcaResult.breakeven) }}</span>
            </div>
          </div>
        </div>
        </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import ResultShare from '../ResultShare.vue';

const mode = ref('profit');
const showSettings = ref(false);

// ── 股票即時報價查詢 ────────────────────────────────────────────
const stockQuery = ref('');
const stockResult = ref(null);
const stockLoading = ref(false);
const stockError = ref('');

const fetchStockPrice = async () => {
  if (!stockQuery.value.trim()) return;
  stockLoading.value = true;
  stockError.value = '';
  stockResult.value = null;
  try {
    const res = await fetch(`/api/stock-price?code=${stockQuery.value.trim()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '查詢失敗');
    stockResult.value = data;
  } catch (e) {
    stockError.value = e.message;
  } finally {
    stockLoading.value = false;
  }
};

const settings = ref({
  discount: 6,
  minFee: 20,
});

const stockTypes = [
  { id: 'common', label: '一般', tax: 0.003 },
  { id: 'daytrade', label: '當沖', tax: 0.0015 },
  { id: 'etf', label: 'ETF', tax: 0.001 },
];
const stockType = ref('common');

const buyPrice = ref(100);
const sellPrice = ref(105);
const qty = ref(1000);

const showDividends = ref(false);
const cashDividend = ref(0);
const stockDividend = ref(0);

const dcaRecords = ref([
  { price: 100, qty: 1000 },
  { price: 95, qty: 1000 },
]);

// ── 記住上次輸入（共用模組 rememberInput）────────────────────────────
// URL 分享參數優先於 localStorage；帶參數開啟時不讀、不顯示提示。
// 只接損益模式（買賣價、股數、類型、股利、手續費設定）；均價紀錄與新股抽籤
// 維持既有邏輯、不進分享連結。股票沒有年度費率常數，不傳 rateYear。
const REMEMBER_KEY = 'stock';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示

const addRecord = () => dcaRecords.value.push({ price: '', qty: '' });
const removeRecord = (i) => dcaRecords.value.splice(i, 1);

const fmt = (n) => (n ? n.toLocaleString('zh-TW', { maximumFractionDigits: 2 }) : '0');

const userSettings = computed(() => {
  const d = parseFloat(settings.value.discount);
  return {
    discountFactor: (d || 10) / 10,
    minFee: parseInt(settings.value.minFee) || 0,
  };
});

const calculateFee = (amount) => {
  const rawFee = amount * 0.001425;
  const discountedFee = Math.floor(rawFee * userSettings.value.discountFactor);
  return Math.max(userSettings.value.minFee, discountedFee);
};

const result = computed(() => {
  const bp = buyPrice.value || 0;
  const sp = sellPrice.value || 0;
  const q = qty.value || 0;
  const taxRate = stockTypes.find((t) => t.id === stockType.value).tax;

  const buyAmt = bp * q;
  const buyFee = calculateFee(buyAmt);
  const totalBuyCost = buyAmt + buyFee;

  const totalCashDiv = cashDividend.value * q;
  const newShares = q * (stockDividend.value / 10);

  const totalQtySold = q + newShares;
  const realSellAmt = sp * totalQtySold;
  const realSellFee = calculateFee(realSellAmt);
  const realSellTax = Math.floor(realSellAmt * taxRate);
  const realTotalSellRevenue = realSellAmt - realSellFee - realSellTax;

  const realProfit = realTotalSellRevenue - totalBuyCost + totalCashDiv;
  const realRoi = totalBuyCost > 0 ? (realProfit / totalBuyCost) * 100 : 0;

  return {
    profit: realProfit,
    roi: realRoi.toFixed(2),
    totalBuyCost,
    totalSellRevenue: realTotalSellRevenue,
    totalFee: buyFee + realSellFee,
    tax: realSellTax,
    totalDividend: totalCashDiv + newShares * sp,
  };
});

const breakevenPrice = computed(() => {
  const bp = buyPrice.value || 0;
  const q = qty.value || 0;
  if (q === 0) return 0;
  const taxRate = stockTypes.find((t) => t.id === stockType.value).tax;
  const buyAmt = bp * q;
  const buyFee = calculateFee(buyAmt);
  const totalBuyCost = buyAmt + buyFee;
  const factor = 0.001425 * userSettings.value.discountFactor + taxRate;
  let estimatedPrice = totalBuyCost / (q * (1 - factor));
  return Math.ceil(estimatedPrice * 100) / 100;
});

const dcaResult = computed(() => {
  let totalQ = 0;
  let totalC = 0;

  dcaRecords.value.forEach((r) => {
    const p = Number(r.price) || 0;
    const q = Number(r.qty) || 0;
    if (q > 0) {
      const amt = p * q;
      const fee = calculateFee(amt);
      totalQ += q;
      totalC += amt + fee;
    }
  });

  const avg = totalQ > 0 ? totalC / totalQ : 0;
  const taxRate = stockTypes.find((t) => t.id === stockType.value).tax;
  const factor = 0.001425 * userSettings.value.discountFactor + taxRate;
  const be = totalQ > 0 ? totalC / (totalQ * (1 - factor)) : 0;

  return {
    totalQty: totalQ,
    totalCost: totalC,
    avgPrice: avg,
    breakeven: Math.ceil(be * 100) / 100,
  };
});

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
// 不帶 mode，不會跟新股抽籤（?mode=ipo）打架，點開就是股票損益模式。
// 手續費折扣與最低手續費一起帶，別人點開算出的損益才跟你一樣；
// 預設值（一般、股利 0、6 折、最低 20 元）不寫進連結，點開時用預設還原。
const shareUrl = computed(() => {
  const entries = [
    { key: 'buy', value: buyPrice.value || 0 },
    { key: 'sell', value: sellPrice.value || 0 },
    { key: 'qty', value: qty.value || 0 },
  ];
  if (stockType.value !== 'common') entries.push({ key: 'type', value: stockType.value });
  if (cashDividend.value) entries.push({ key: 'cashdiv', value: cashDividend.value });
  if (stockDividend.value) entries.push({ key: 'stockdiv', value: stockDividend.value });
  if (Number(settings.value.discount) !== 6) entries.push({ key: 'disc', value: settings.value.discount });
  if (Number(settings.value.minFee) !== 20) entries.push({ key: 'minfee', value: settings.value.minFee });
  return buildShareUrl('/tools/stock-calculator', entries);
});
const resultText = computed(() =>
  `【股票損益試算】買進 $${fmt(buyPrice.value || 0)}、賣出 $${fmt(sellPrice.value || 0)}、${fmt(qty.value || 0)} 股，扣手續費與證交稅後淨損益 ${result.value.profit >= 0 ? '+' : ''}$${fmt(result.value.profit)}（報酬率 ${result.value.roi}%）。`
);
// ── Threads 三行版：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('漲了 5%，不代表真的賺 5%。', '手續費買賣各收一次，賣出再加證交稅，損益平衡價先算清楚。', shareUrl.value));

onMounted(() => {
  rememberGate.beginProgrammatic();
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  if (typeof window !== 'undefined') {
    const p = readShareParams(window.location.search, {
      buy: { kind: 'number', min: 0, max: 100000 },
      sell: { kind: 'number', min: 0, max: 100000 },
      qty: { kind: 'int', min: 0, max: 10000000 },
      type: { kind: 'enum', allowed: ['common', 'daytrade', 'etf'] },
      cashdiv: { kind: 'number', min: 0, max: 1000 },
      stockdiv: { kind: 'number', min: 0, max: 1000 },
      disc: { kind: 'number', min: 0, max: 10 },
      minfee: { kind: 'number', min: 0, max: 10000 },
    });
    if (Object.keys(p).length > 0) {
      if (p.buy !== undefined) buyPrice.value = p.buy;
      if (p.sell !== undefined) sellPrice.value = p.sell;
      if (p.qty !== undefined) qty.value = p.qty;
      if (p.type !== undefined) stockType.value = p.type;
      if (p.cashdiv !== undefined) cashDividend.value = p.cashdiv;
      if (p.stockdiv !== undefined) stockDividend.value = p.stockdiv;
      if (p.cashdiv !== undefined || p.stockdiv !== undefined) showDividends.value = true;
      if (p.disc !== undefined) settings.value.discount = p.disc;
      if (p.minfee !== undefined) settings.value.minFee = p.minfee;
      loadDcaRecords();
      nextTick(() => rememberGate.sync());
      return; // skip localStorage
    }
  }
  // 2. 上次輸入（共用模組 rememberInput）
  const saved = loadRemembered(REMEMBER_KEY, {
    stockType: { kind: 'enum', allowed: ['common', 'daytrade', 'etf'] },
    buyPrice: { kind: 'number', min: 0, max: 100000 },
    sellPrice: { kind: 'number', min: 0, max: 100000 },
    qty: { kind: 'int', min: 0, max: 10000000 },
    cashDividend: { kind: 'number', min: 0, max: 1000 },
    stockDividend: { kind: 'number', min: 0, max: 1000 },
    discount: { kind: 'number', min: 0, max: 10 },
    minFee: { kind: 'number', min: 0, max: 10000 },
  });
  if (saved) {
    const d = saved.values;
    if (typeof d.stockType === 'string') stockType.value = d.stockType;
    if (typeof d.buyPrice === 'number') buyPrice.value = d.buyPrice;
    if (typeof d.sellPrice === 'number') sellPrice.value = d.sellPrice;
    if (typeof d.qty === 'number') qty.value = d.qty;
    if (typeof d.cashDividend === 'number') cashDividend.value = d.cashDividend;
    if (typeof d.stockDividend === 'number') stockDividend.value = d.stockDividend;
    if (cashDividend.value > 0 || stockDividend.value > 0) showDividends.value = true;
    if (typeof d.discount === 'number') settings.value.discount = d.discount;
    if (typeof d.minFee === 'number') settings.value.minFee = d.minFee;
    const summary = summarizeRemembered([
      { label: '買進', value: typeof d.buyPrice === 'number' && d.buyPrice > 0 ? d.buyPrice : null, format: (v) => `$${fmt(Number(v))}` },
      { label: '賣出', value: typeof d.sellPrice === 'number' && d.sellPrice > 0 ? d.sellPrice : null, format: (v) => `$${fmt(Number(v))}` },
      { label: '股數', value: typeof d.qty === 'number' && d.qty > 0 ? d.qty : null, format: (v) => `${Number(v).toLocaleString('en-US')} 股` },
    ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
  } else {
    // 還沒存過損益輸入的舊使用者：手續費設定沿用舊 key 還原
    const savedSettings = localStorage.getItem('taicalc_stock_settings');
    if (savedSettings) {
      try {
        settings.value = JSON.parse(savedSettings);
      } catch (e) {}
    }
  }
  loadDcaRecords();
  nextTick(() => rememberGate.sync());
});

function loadDcaRecords() {
  // 均價紀錄維持既有 localStorage 邏輯（不進分享連結、不隨清除鈕刪除）
  const savedRecords = localStorage.getItem('taicalc_stock_dca_records');
  if (savedRecords) {
    try {
      dcaRecords.value = JSON.parse(savedRecords);
    } catch (e) {}
  }
}

watch(
  dcaRecords,
  (newVal) => {
    try { localStorage.setItem('taicalc_stock_dca_records', JSON.stringify(newVal)); } catch (_) {}
  },
  { deep: true }
);

watch(
  [stockType, buyPrice, sellPrice, qty, cashDividend, stockDividend, () => settings.value.discount, () => settings.value.minFee],
  () => {
    // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
    if (!rememberGate.shouldSave()) return;
    // 舊版手續費設定 key 一併寫（舊使用者相容），同受 saveGate 守門
    try { localStorage.setItem('taicalc_stock_settings', JSON.stringify(settings.value)); } catch (_) {}
    saveRemembered(REMEMBER_KEY, {
      stockType: stockType.value,
      buyPrice: buyPrice.value,
      sellPrice: sellPrice.value,
      qty: qty.value,
      cashDividend: cashDividend.value,
      stockDividend: stockDividend.value,
      discount: settings.value.discount,
      minFee: settings.value.minFee,
    });
  }
);

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去。
// 均價紀錄是另一模式的資料，不在清除範圍（維持既有行為）。
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  stockType.value = 'common';
  buyPrice.value = 100;
  sellPrice.value = 105;
  qty.value = 1000;
  cashDividend.value = 0;
  stockDividend.value = 0;
  showDividends.value = false;
  settings.value = { discount: 6, minFee: 20 };
  remembered.value = null;
  clearRemembered(REMEMBER_KEY);
  try { localStorage.removeItem('taicalc_stock_settings'); } catch (_) {}
  nextTick(() => rememberGate.sync());
}
</script>

<style scoped>
.tab-btn {
  position: relative;
  transition: all 0.3s ease;
}
.tab-btn.active::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 100%;
  height: 2px;
  background-color: #ef4444;
}
</style>
