<template>
  <div class="calculator-shell">
    <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
    <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" @clear="clearRememberedInputs" />
    <!-- 輸入區塊 -->
    <div class="grid lg:grid-cols-2 gap-6">
      <section class="calculator-card">
        <h2 class="text-lg font-bold text-ink-800 mb-4 flex items-center gap-2">收入結構</h2>
        <div class="space-y-4">
          <div>
            <label for="baseIncome" class="block text-xs font-medium text-ink-400 mb-1"
              >基礎跑單收入（每月）</label
            >
            <input
              id="baseIncome"
              type="text" inputmode="decimal"
              v-model.number="baseIncome"
              class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
          <div>
            <label for="incentive" class="block text-xs font-medium text-ink-400 mb-1"
              >平台獎勵/加碼 (每月，趟次達標)</label
            >
            <input
              id="incentive"
              type="text" inputmode="decimal"
              v-model.number="incentive"
              class="w-full bg-brand-50 border border-brand-200 rounded-xl py-2.5 px-3 text-brand-800 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              placeholder="0"
            />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="kilometers" class="block text-xs font-medium text-ink-400 mb-1">總里程 (每月，KM)</label>
              <input
                id="kilometers"
                type="text" inputmode="decimal"
                v-model.number="kilometers"
                class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 font-semibold focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label for="workHours" class="block text-xs font-medium text-ink-400 mb-1">總工時 (每月，H)</label>
              <input
                id="workHours"
                type="text" inputmode="decimal"
                v-model.number="workHours"
                class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 font-semibold focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
        </div>
      </section>

      <section class="calculator-card">
        <h2 class="text-lg font-bold text-ink-800 mb-4 flex items-center gap-2">車輛與隱性成本</h2>
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="gasPrice" class="block text-xs font-medium text-ink-400 mb-1">油價 ($/L)</label>
              <input
                id="gasPrice"
                type="text" inputmode="decimal"
                v-model.number="gasPrice"
                class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label for="kmPerLiter" class="block text-xs font-medium text-ink-400 mb-1">油耗 (KM/L)</label>
              <input
                id="kmPerLiter"
                type="text" inputmode="decimal"
                v-model.number="kmPerLiter"
                class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="maintenancePerKm" class="block text-xs font-medium text-ink-400 mb-1"
                >保養攤提（元／公里）</label
              >
              <div class="relative">
                <input
                  id="maintenancePerKm"
                  type="text" inputmode="decimal"
                  v-model.number="maintenancePerKm"
                  step="0.1"
                  class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
            <div>
              <label for="insuranceMonthly" class="block text-xs font-medium text-ink-400 mb-1"
                >商用保險/折舊 (每月)</label
              >
              <div class="relative">
                <input
                  id="insuranceMonthly"
                  type="text" inputmode="decimal"
                  v-model.number="insuranceMonthly"
                  class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- 結果儀表板 -->
    <div class="grid md:grid-cols-2 gap-6">
      <!-- 核心數據 -->
      <section class="calculator-card-accent flex flex-col justify-between">
        <div class="relative z-10">
          <p class="text-sm font-bold text-brand-800 mb-1">每月實際入袋<span v-if="netIncomeRaw < 0" class="text-rose-600">（入不敷出）</span></p>
          <p class="receipt-main-value text-4xl font-extrabold tracking-tight mb-2 whitespace-nowrap" aria-live="polite">
            <span class="text-2xl opacity-70">{{ netIncomeRaw < 0 ? '−$' : '$' }}</span>{{ netIncomeDisplay }}
          </p>
          <div class="flex items-center gap-3 text-sm">
            <span class="text-brand-700 font-medium">時薪約 {{ hourlyDisplay }} 元</span>
            <span class="text-brand-700 font-medium">每公里賺 {{ perKmDisplay }} 元</span>
          </div>
          <p class="mt-1 text-sm">
            <span class="text-brand-700 font-medium">年入袋估算 {{ netIncomeRaw < 0 ? '−$' : '$' }}{{ annualNetDisplay }} 元（月入袋 × 12，未計淡旺季差異）</span>
          </p>
        </div>

        <div class="relative z-10 pt-6 mt-6 border-t border-[#E3DCCB] grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-brand-600 mb-1">油錢佔收入</p>
             <p class="text-lg font-bold text-rose-600">{{ fuelCostRatioDisplay }}</p>
          </div>
          <div>
            <p class="text-xs text-brand-600 mb-1">真正賺的比例</p>
            <p class="text-lg font-bold text-brand-800">{{ profitMarginDisplay }}</p>
          </div>
        </div>
      </section>

      <!-- 成本結構圖表 -->
      <section class="calculator-card flex flex-col sm:flex-row items-center gap-4">
        <div class="w-full sm:w-1/2">
          <h3 class="text-sm font-bold text-ink-600 mb-4">支出明細</h3>
          <ul class="space-y-2 text-xs">
            <li class="flex justify-between">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-brand-400"></span>總收入</span>
              <span class="font-mono text-ink-500">${{ grossIncomeDisplay }}</span>
            </li>
            <li class="flex justify-between">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-400"></span>油錢</span>
              <span class="font-mono text-ink-500">${{ gasCost }}</span>
            </li>
            <li class="flex justify-between">
              <span class="flex items-center gap-1"
                ><span class="w-2 h-2 rounded-full bg-orange-400"></span>保養</span
              >
              <span class="font-mono text-ink-500">${{ maintenanceTotal }}</span>
            </li>
            <li class="flex justify-between">
              <span class="flex items-center gap-1"
                ><span class="w-2 h-2 rounded-full bg-gray-400"></span>保險/其他</span
              >
              <span class="font-mono text-ink-500">${{ insuranceMonthlyDisplay }}</span>
            </li>
            <li class="mt-2 flex justify-between border-t border-dashed border-paper-100 pt-2 font-bold">
              <span class="text-ink-600">總成本</span>
              <span :class="totalCostRaw > 0 ? 'text-rose-500' : 'text-ink-500'">{{ totalCostRaw > 0 ? '−$' : '$' }}{{ totalCost }}</span>
            </li>
          </ul>
        </div>
        <div class="w-full sm:w-1/2 flex justify-center">
          <div class="chart-container w-32 h-32 relative">
            <canvas ref="chartCanvas" role="img" aria-label="外送收入組成圖"></canvas>
          </div>
        </div>
      </section>
    </div>

    <!-- 結果分享：連結只帶 4 個關鍵欄位（跑單收入、獎勵、里程、工時）；
         油價、油耗、保養、保險用預設值，點開連結的人看到同一組入袋金額 -->
    <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
    <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>

    <div v-if="netIncomeRaw < 0" class="calculator-footer-note text-center font-semibold" style="color:#be123c">
      注意：目前試算為負數，代表收入 cover 不住油錢、保養與保險成本。請先檢查里程、工時與跑單收入是否與實際相符，或提高單量、獎勵後再試算一次。
    </div>
    <div v-else class="calculator-footer-note text-center">
      平台獎勵才是賺錢關鍵，每週盡量跑滿達標趟次，時薪才拉得起來。
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import ResultShare from '../ResultShare.vue';
import {
  Chart,
  DoughnutController,
  ArcElement,
  Legend,
  Tooltip,
} from 'chart.js';

Chart.register(DoughnutController, ArcElement, Legend, Tooltip);

const baseIncome = ref(0);
const incentive = ref(0);
const kilometers = ref(0);
const gasPrice = ref(30);
const kmPerLiter = ref(35);
const workHours = ref(0);
const maintenancePerKm = ref(0.8);
const insuranceMonthly = ref(0);

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
// 外送收入沒有年度費率，2027 參數切換的費率提醒不適用本工具，故不傳 rateYear。
// STORAGE_KEY_NET（taicalc_delivery_net）是算出來的入袋金額，不是輸入，不動它。
const REMEMBER_KEY = 'delivery';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示

const chartCanvas = ref(null);
let chartInstance = null;

// Computed
// 所有輸入箝制為非負有限值：負里程會讓油錢變負成本、淨收入反而墊高（2026-12-07 稽核）
const nn = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);
const cBaseIncome = computed(() => nn(baseIncome.value));
const cIncentive = computed(() => nn(incentive.value));
const cKilometers = computed(() => nn(kilometers.value));
const cWorkHours = computed(() => nn(workHours.value));
const cGasPrice = computed(() => nn(gasPrice.value));
const cKmPerLiter = computed(() => nn(kmPerLiter.value));
const cMaintenancePerKm = computed(() => nn(maintenancePerKm.value));
const cInsuranceMonthly = computed(() => nn(insuranceMonthly.value));
const grossIncome = computed(() => cBaseIncome.value + cIncentive.value);

const gasCostRaw = computed(() => {
  if (!cKmPerLiter.value) return 0;
  return (cKilometers.value / cKmPerLiter.value) * cGasPrice.value;
});
const maintenanceTotalRaw = computed(() => cKilometers.value * cMaintenancePerKm.value);

const grossIncomeDisplay = computed(() => Math.round(grossIncome.value).toLocaleString());
const gasCost = computed(() => Math.round(gasCostRaw.value).toLocaleString());
const maintenanceTotal = computed(() => Math.round(maintenanceTotalRaw.value).toLocaleString());
const insuranceMonthlyDisplay = computed(() => Math.round(cInsuranceMonthly.value).toLocaleString());

// 總成本以「各項先四捨五入再加總」計算，確保支出明細逐項加總與總成本、入袋金額完全一致
// （舊算法先加總未四捨五入值再四捨五入，明細加總會與總成本差 1 元，2026-12-03 實測發現）
const totalCostRaw = computed(() =>
  Math.round(gasCostRaw.value) + Math.round(maintenanceTotalRaw.value) + Math.round(cInsuranceMonthly.value)
);
const totalCost = computed(() => Math.round(totalCostRaw.value).toLocaleString());

const netIncomeRaw = computed(() => Math.round(grossIncome.value) - totalCostRaw.value);
const netIncome = computed(() => Math.round(netIncomeRaw.value).toLocaleString());
// 大字顯示用：負數時「−$」前綴，避免出現「$-3,314」這種 $ 在負號前的寫法
const netIncomeDisplay = computed(() => Math.round(Math.abs(netIncomeRaw.value)).toLocaleString());
// 年入袋估算：月入袋 × 12（未計淡旺季與獎勵波動）
const annualNetDisplay = computed(() => Math.round(Math.abs(netIncomeRaw.value * 12)).toLocaleString());

const hourlyRate = computed(() =>
  cWorkHours.value > 0 ? Math.round(netIncomeRaw.value / cWorkHours.value) : 0
);
const perKm = computed(() =>
  cKilometers.value > 0 ? Math.round((netIncomeRaw.value / cKilometers.value) * 10) / 10 : 0
);

const fuelCostRatio = computed(() =>
  grossIncome.value > 0 ? Math.round((gasCostRaw.value / grossIncome.value) * 100) : 0
);
const profitMargin = computed(() =>
  grossIncome.value > 0 ? Math.round((netIncomeRaw.value / grossIncome.value) * 100) : 0
);

// 負數顯示統一「−$」前綴與「−」負號，與月入袋/年入袋一致（2026-12-07 實測發現 $-15、-29% 混用）
const hourlyDisplay = computed(() =>
  // 工時 0 時時薪未定義，顯示「—」而非 $0（與每公里賺一致，2026-12-17 巡檢第7組實測）
  cWorkHours.value <= 0 ? '—' : hourlyRate.value < 0 ? `−$${Math.abs(hourlyRate.value)}` : `$${hourlyRate.value}`
);
const perKmDisplay = computed(() =>
  cKilometers.value <= 0 ? '—' : perKm.value < 0 ? `−$${Math.abs(perKm.value)}` : `$${perKm.value}`
);
// 收入為 0 時百分比未定義，顯示「—」而非 0%（2026-12-09 實測修正）
const fuelCostRatioDisplay = computed(() =>
  grossIncome.value > 0 ? `${fuelCostRatio.value}%` : '—'
);
const profitMarginDisplay = computed(() =>
  grossIncome.value <= 0 ? '—' : profitMargin.value < 0 ? `−${Math.abs(profitMargin.value)}%` : `${profitMargin.value}%`
);

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
const shareUrl = computed(() => buildShareUrl('/tools/delivery-income-calculator', [
  { key: 'base', value: Math.round(cBaseIncome.value) },
  { key: 'inc', value: Math.round(cIncentive.value) },
  { key: 'km', value: Math.round(cKilometers.value) },
  { key: 'hrs', value: Math.round(cWorkHours.value) },
]));
const resultText = computed(() =>
  `【外送收入試算】每月實際入袋 ${netIncomeRaw.value < 0 ? '−$' : '$'}${netIncomeDisplay.value}（時薪約 ${hourlyDisplay.value}、每公里 ${perKmDisplay.value}），總收入 $${grossIncomeDisplay.value}、總成本 $${totalCost.value}。`
);
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('跑一整天外送，到底賺多少要扣完成本才知道。', '油錢、耗損、勞健保扣一扣，時薪才是真的時薪。', shareUrl.value));


// Chart
const updateChart = () => {
  if (!chartCanvas.value) return;
  if (chartInstance) chartInstance.destroy();

  const net = Math.max(0, netIncomeRaw.value);
  const gas = Math.round(gasCostRaw.value);
  const maint = Math.round(maintenanceTotalRaw.value) + Math.round(cInsuranceMonthly.value);

  chartInstance = new Chart(chartCanvas.value, {
    type: 'doughnut',
    data: {
      labels: ['淨收入', '油錢', '保養雜支'],
      datasets: [
        {
          data: [net, gas, maint],
          backgroundColor: ['#10b981', '#fb7185', '#fb923c'], // Emerald-500, Rose-400, Orange-400
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
    },
  });
};

// Persistence
const STORAGE_KEY_INPUTS = 'taicalc_delivery_inputs';
const STORAGE_KEY_NET = 'taicalc_delivery_net';

onMounted(() => {
  rememberGate.beginProgrammatic();
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  if (typeof window !== 'undefined') {
    const p = readShareParams(window.location.search, {
      base: { kind: 'number', min: 0, max: 10000000 },
      inc: { kind: 'number', min: 0, max: 10000000 },
      km: { kind: 'number', min: 0, max: 100000 },
      hrs: { kind: 'number', min: 0, max: 744 },
    });
    if (p.base !== undefined || p.inc !== undefined || p.km !== undefined || p.hrs !== undefined) {
      if (p.base !== undefined) baseIncome.value = p.base;
      if (p.inc !== undefined) incentive.value = p.inc;
      if (p.km !== undefined) kilometers.value = p.km;
      if (p.hrs !== undefined) workHours.value = p.hrs;
      setTimeout(updateChart, 100);
      nextTick(() => rememberGate.sync());
      return; // skip localStorage
    }
  }
  // 2. 上次輸入（共用模組 rememberInput；舊 key 自動搬到新 key）
  const saved = loadRemembered(REMEMBER_KEY, {
    baseIncome: { kind: 'number', min: 0, max: 10000000 },
    incentive: { kind: 'number', min: 0, max: 10000000 },
    kilometers: { kind: 'number', min: 0, max: 100000 },
    gasPrice: { kind: 'number', min: 0, max: 1000 },
    kmPerLiter: { kind: 'number', min: 0, max: 1000 },
    workHours: { kind: 'number', min: 0, max: 744 },
    maintenancePerKm: { kind: 'number', min: 0, max: 1000 },
    insuranceMonthly: { kind: 'number', min: 0, max: 10000000 },
  }, { legacyKey: STORAGE_KEY_INPUTS });
  if (saved) {
    const d = saved.values;
    // 存檔可能被竄改成字串：一律轉有限數字，字串串接會讓收入變 10 倍（共用模組已驗證＋箝制）
    const apply = (refObj, v) => { if (typeof v === 'number') refObj.value = v; };
    apply(baseIncome, d.baseIncome);
    apply(incentive, d.incentive);
    apply(kilometers, d.kilometers);
    apply(gasPrice, d.gasPrice);
    apply(kmPerLiter, d.kmPerLiter);
    apply(workHours, d.workHours);
    apply(maintenancePerKm, d.maintenancePerKm);
    apply(insuranceMonthly, d.insuranceMonthly);
    const summary = summarizeRemembered([
      { label: '跑單收入', value: typeof d.baseIncome === 'number' && d.baseIncome > 0 ? d.baseIncome : null },
      { label: '里程', value: typeof d.kilometers === 'number' && d.kilometers > 0 ? d.kilometers : null, format: (v) => `${Number(v).toLocaleString('en-US')} 公里` },
    ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
  }
  nextTick(() => rememberGate.sync());
  setTimeout(updateChart, 100);
});

watch(
  [baseIncome, incentive, kilometers, gasPrice, kmPerLiter, workHours, maintenancePerKm, insuranceMonthly],
  (vals) => {
    updateChart();
    // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
    if (!rememberGate.shouldSave()) return;
    saveRemembered(REMEMBER_KEY, {
      baseIncome: vals[0],
      incentive: vals[1],
      kilometers: vals[2],
      gasPrice: vals[3],
      kmPerLiter: vals[4],
      workHours: vals[5],
      maintenancePerKm: vals[6],
      insuranceMonthly: vals[7],
    });
  }
);

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  baseIncome.value = 0;
  incentive.value = 0;
  kilometers.value = 0;
  gasPrice.value = 30;
  kmPerLiter.value = 35;
  workHours.value = 0;
  maintenancePerKm.value = 0.8;
  insuranceMonthly.value = 0;
  remembered.value = null;
  clearRemembered(REMEMBER_KEY, STORAGE_KEY_INPUTS);
  nextTick(() => rememberGate.sync());
}

watch(netIncome, (newVal) => {
  const val = parseInt(String(newVal).replace(/,/g, ''));
  if (val > 0) {
    try { localStorage.setItem(STORAGE_KEY_NET, val); } catch (e) {}
  }
});
</script>
