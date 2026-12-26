<template>
  <div class="calculator-shell">
    <div class="grid lg:grid-cols-3 gap-6">
      <!-- 左側：輸入 -->
      <div class="space-y-6 lg:col-span-1">
        <section class="calculator-card">
          <h2 class="text-sm font-bold text-ink-600 mb-4 flex items-center gap-2">
            基礎設定
          </h2>
          <div class="space-y-4">
            <div>
              <label for="salary" class="block text-xs font-medium text-ink-400 mb-1">月薪 (NT$)</label>
              <input
                id="salary"
                type="text" inputmode="decimal"
                v-model.number="salary"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 text-lg font-serif font-semibold focus:outline-none focus:border-[#A58436]"
              />
              <div class="quick-chips" role="group" aria-label="月薪快速選">
                <button v-for="v in [30900, 40000, 50000, 60000]" :key="v" type="button" class="quick-chip" :aria-pressed="salary === v" @click="salary = v">{{ v.toLocaleString() }}</button>
              </div>
              <p class="text-xs text-ink-400 mt-1.5 leading-relaxed">
                提繳工資 {{ hasValidSalary ? '$' + monthlyWageGrade.toLocaleString() + ' 元' : '—（先填月薪）' }}。
              </p>
            </div>
            <div>
              <label for="currentAge" class="block text-xs font-medium text-ink-400 mb-1">目前年齡</label>
              <input
                id="currentAge"
                type="text" inputmode="decimal"
                v-model.number="currentAge"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 focus:outline-none focus:border-[#A58436]"
              />
            </div>
            <div>
              <label for="retireAge" class="block text-xs font-medium text-ink-400 mb-1">預計退休年齡</label>
              <input
                id="retireAge"
                type="text" inputmode="decimal"
                v-model.number="retireAge"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 focus:outline-none focus:border-[#A58436]"
              />
            </div>
            <div>
              <label for="pastYears" class="block text-xs font-medium text-ink-400 mb-1">勞退已提繳年資（年）</label>
              <input
                id="pastYears"
                type="text" inputmode="decimal"
                v-model.number="pastYears"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 focus:outline-none focus:border-[#A58436]"
              />
              <p class="text-xs text-ink-400 mt-1.5 leading-relaxed">
                不知道年資？<a href="https://edesk.bli.gov.tw/na/" target="_blank" rel="noopener" class="underline decoration-[#A58436] underline-offset-2">去勞保局查 →</a>
              </p>
            </div>
          </div>
        </section>

        <details class="calculator-card advanced-fold">
          <summary>進階：自提、報酬率與節稅</summary>
          <h2 class="text-sm font-bold text-ink-600 mb-4 mt-3 flex items-center gap-2">
            投資與節稅
          </h2>
          <div class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-ink-400 mb-2">自提比例 (0-6%)</label>
              <div class="flex gap-1">
                <button v-for="rate in [0, 3, 6]" :key="rate" @click="selfRate = rate"
                                :class="['flex-1 min-h-[44px] py-2 border-b-2 text-sm font-medium transition-all',
                                         selfRate === rate ? 'text-ink-800 border-[#A58436]' : 'text-ink-400 border-transparent hover:text-ink-600']">
                                {{ rate }}%
                            </button>
                <input
                  aria-label="自提比例"
                  type="text" inputmode="decimal"
                  v-model.number="selfRate"
                  min="0"
                  max="6"
                  class="w-12 bg-transparent border-0 border-b border-[#E3DCCB] rounded-none text-center text-ink-800 text-sm focus:outline-none focus:border-[#A58436]"
                />
              </div>
            </div>
            <div>
              <label for="roiInput" class="block text-xs font-medium text-ink-400 mb-2">預估年報酬率</label>
              <div class="flex gap-1 mb-2">
                <button
                  @click="roi = 3"
                  :class="['flex-1 min-h-[44px] py-2 border-b-2 text-xs transition-colors', roi === 3 ? 'text-ink-800 border-[#A58436] font-semibold' : 'text-ink-400 border-transparent hover:text-ink-600']"
                >
                  保守 3%
                </button>
                <button
                  @click="roi = 5"
                  :class="['flex-1 min-h-[44px] py-2 border-b-2 text-xs transition-colors', roi === 5 ? 'text-ink-800 border-[#A58436] font-semibold' : 'text-ink-400 border-transparent hover:text-ink-600']"
                >
                  穩健 5%
                </button>
                <button
                  @click="roi = 8"
                  :class="['flex-1 min-h-[44px] py-2 border-b-2 text-xs transition-colors', roi === 8 ? 'text-ink-800 border-[#A58436] font-semibold' : 'text-ink-400 border-transparent hover:text-ink-600']"
                >
                  積極 8%
                </button>
              </div>
              <input
                id="roiInput"
                type="text" inputmode="decimal"
                v-model.number="roi"
                step="0.5"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 text-sm focus:outline-none focus:border-[#A58436]"
              />
            </div>
            <div>
              <label for="taxRateSelect" class="block text-xs font-medium text-ink-400 mb-2">所得稅率 (計算節稅)</label>
              <select
                id="taxRateSelect"
                v-model.number="taxRate" @change="taxRateManual = true"
                class="w-full bg-transparent border-0 border-b border-[#E3DCCB] rounded-none py-2.5 px-0 text-ink-800 text-sm focus:outline-none focus:border-[#A58436] appearance-none"
              >
                <option :value="5">5% (所得淨額 0-61萬)</option>
                <option :value="12">12% (61-138萬)</option>
                <option :value="20">20% (138-277萬)</option>
                <option :value="30">30% (277-519萬)</option>
                <option :value="40">40% (519萬以上)</option>
              </select>
              <p class="text-xs text-ink-400 mt-1.5 leading-relaxed">預設依月薪推估（扣免稅額與扣除額後對照級距），有其他所得或扶養可自己改。</p>
            </div>
          </div>
        </details>
      </div>

      <!-- 右側：結果與圖表 -->
      <div v-if="hasValidSalary" class="lg:col-span-2 space-y-6">
        <!-- 核心數字 -->
        <section class="calculator-card" aria-live="polite">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
            <div>
              <p class="text-xs text-ink-400 uppercase tracking-wider mb-1">
                退休時大約存到 ({{ years }} 年後)
              </p>
              <p class="receipt-main-value" data-mobile-result="退休時大約存到">
                <span class="text-2xl text-ink-400 mr-1">$</span>{{ totalAmount.toLocaleString() }}
              </p>
            </div>
            <div class="text-left sm:text-right">
              <p class="text-xs text-ink-400 mb-1">每個月可領（領 20 年）</p>
              <p class="text-xl font-serif font-semibold text-ink-800">${{ monthlyPension.toLocaleString() }}</p>
            </div>
          </div>

          <!-- 複利圖表 -->
          <div class="chart-container relative h-80 w-full">
            <canvas ref="growthChart" role="img" aria-label="勞退累積成長圖"></canvas>
          </div>
        </section>

        <!-- 分析卡片 -->
        <div class="grid sm:grid-cols-2 gap-4">
          <!-- 資金結構 -->
          <section class="calculator-card-tight">
            <h3 class="text-sm font-bold text-ink-600 mb-4">錢是怎麼變多的</h3>
            <div class="space-y-4">
              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span class="text-ink-400">投資賺的 ({{ interestPercent }}%)</span>
                  <span class="text-[#7A5C1E] font-bold whitespace-nowrap">+${{ totalInterest.toLocaleString() }}</span>
                </div>
                <div class="w-full bg-[#E3DCCB] h-2 overflow-hidden">
                  <div class="bg-[#A58436] h-full" :style="{ width: interestPercent + '%' }"></div>
                </div>
              </div>
              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span class="text-ink-400">投入本金 ({{ principalPercent }}%)</span>
                  <span class="text-ink-600 font-bold whitespace-nowrap">${{ totalPrincipal.toLocaleString() }}</span>
                </div>
                <div class="w-full bg-[#E3DCCB] h-2 overflow-hidden">
                  <div class="bg-ink-400 h-full" :style="{ width: principalPercent + '%' }"></div>
                </div>
              </div>
            </div>
          </section>

          <!-- 節稅 & 月提 -->
          <section class="calculator-card-tight">
            <h3 class="text-sm font-bold text-ink-600 mb-4">省稅效果</h3>
            <div class="relative z-10">
                <div class="text-center mb-6">
                    <p class="text-ink-400 text-sm mb-1 uppercase tracking-wider">每年少繳的稅</p>
                    <p class="receipt-main-value">
                        <span class="text-ink-400 text-2xl mr-1">$</span>{{ taxSavingYearly.toLocaleString() }}
                    </p>
                    <p class="text-xs text-ink-400 mt-2">以提繳工資 ${{ monthlyWageGrade.toLocaleString() }} 元 × 自提 {{ selfRate }}% × 稅率 {{ taxRate }}% 算的</p>
                </div>

                <div class="grid grid-cols-2 gap-4 mb-2">
                    <div class="border-t border-[#E3DCCB] pt-3 text-center">
                        <p class="text-xs text-ink-400 mb-1">
                            {{ pastYearsClamped > 0 ? `自己總共提撥（共 ${totalYears} 年）` : `自己總共提撥（未來 ${years} 年）` }}
                        </p>
                        <p class="text-base font-bold text-ink-600 whitespace-nowrap">${{ totalSelfContribution.toLocaleString() }}</p>
                        <p v-if="pastYearsClamped > 0" class="mt-1 text-[11px] leading-snug text-ink-400">
                            過去估計 <span class="whitespace-nowrap">${{ pastSelfContributionEstimate.toLocaleString() }}</span><br />
                            未來 {{ years }} 年 <span class="whitespace-nowrap">${{ futureSelfContribution.toLocaleString() }}</span>
                        </p>
                    </div>
                    <div class="border-t border-[#E3DCCB] pt-3 text-center">
                        <p class="text-xs text-ink-400 mb-1">
                            {{ pastYearsClamped > 0 ? `總共省下的稅（共 ${totalYears} 年）` : `總共省下的稅（未來 ${years} 年）` }}
                        </p>
                        <p class="text-base font-bold text-[#1D4B34] whitespace-nowrap">+${{ totalTaxSaving.toLocaleString() }}</p>
                        <p v-if="pastYearsClamped > 0" class="mt-1 text-[11px] leading-snug text-ink-400">
                            過去估計 <span class="whitespace-nowrap">+${{ pastTaxSavingEstimate.toLocaleString() }}</span><br />
                            未來 {{ years }} 年 <span class="whitespace-nowrap">+${{ futureTaxSaving.toLocaleString() }}</span>
                        </p>
                    </div>
                </div>
                <p v-if="pastYearsClamped > 0" class="mt-2 text-[11px] leading-relaxed text-ink-400 text-center">
                    過去 {{ pastYearsClamped }} 年以目前提繳工資、自提 {{ selfRate }}% 與稅率 {{ taxRate }}% 同口徑概算；若過去未自提，請看「未來 {{ years }} 年」數字。
                </p>
            </div>
          </section>
        </div>

        <SnapshotButton
          tool-name="勞退試算"
          :href="restoreHref"
          :input-summary="inputSummary"
          :metrics="snapshotMetrics"
        />
        <ResultExplainShare
          tool-name="勞退試算"
          :input-summary="inputSummary"
          :metrics="snapshotMetrics"
          formula="專戶＝每月提繳（雇主 6%＋自提）逐月投入、按假設報酬率複利累積到退休；月領以年金法估算（2% 滾存、領 20 年）。"
          :assumptions="['報酬率是假設、不是保證；過去年資以目前提繳水準估本金，未計過去報酬，偏保守。']"
          source-label="勞保局（勞退月提繳工資分級表）"
          source-href="https://www.bli.gov.tw/0102563.html"
          source-note="實際專戶金額以勞保局查詢為準"
        />

        <!-- 說明 -->
        <div class="border-l-2 border-[#A58436] pl-4 py-1 text-xs text-ink-400 space-y-2 leading-relaxed">
          <p class="font-bold text-ink-600">ℹ️ 使用技巧：</p>
          <ul class="list-disc pl-4 space-y-1">
            <li>自提省稅：自提的錢當年不用繳稅。</li>
            <li>報酬 3%→5%，30 年退休金差約四成。</li>
            <li>月領用年金法，2% 滾存、20 年領完；本頁為簡化年金法估算，依勞保局官方年金現值因子算請用<a href="/tools/retirement-combined-calculator">退休金合併試算</a>。</li>
          </ul>
          <details>
            <summary class="cursor-pointer">算法細節</summary>
            <p class="mt-1">過去年資以目前提繳水準估算本金（未計過去投資報酬，偏保守）；實際專戶累計金額以勞保局查詢為準。</p>
          </details>
        </div>
      </div>
      <!-- 空狀態：月薪未輸入 -->
      <div v-else class="lg:col-span-2">
        <div class="calculator-card text-center py-16">
          <p class="text-ink-600 font-medium mb-1">還沒輸入月薪</p>
          <p class="text-xs text-ink-400">在左側填入月薪 (NT$)，立刻看到你的勞退試算</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Legend,
  Tooltip,
} from 'chart.js';

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Legend, Tooltip);
import Decimal from 'decimal.js';
import { getPensionGrade } from '../../utils/calculators/pensionGrade';
import { calculateLaborPensionTaxSaving, estimateMarginalTaxRate } from '../../utils/calculators/laborPension';
import { buildShareUrl, readShareParams } from '../../utils/shareLink';
import SnapshotButton from '../SnapshotButton.vue';
import ResultExplainShare from '../ResultExplainShare.vue';

const salary = ref(45000);
const currentAge = ref(30);
const retireAge = ref(65);
const pastYears = ref(0); // 已經提繳的年資（過去）
const selfRate = ref(6);
const roi = ref(5); // Annual ROI
const taxRate = ref(estimateMarginalTaxRate(45000)); // 依月薪推估，改月薪自動跟著換，手動選過就不再覆蓋
const taxRateManual = ref(false);

const growthChart = ref(null);
let chartInstance = null;

// 空值／非數字守衛：清空欄位重打時 v-model.number 會給 ''，
// 直接餵 Decimal('') 會丟 DecimalError、結果凍結在舊數字（2026-12-18 巡檢第2組實測）
const safeNum = (v, fallback = 0) => {
  if (v === '' || v === null || v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const currentAgeSafe = computed(() => Math.min(100, Math.max(0, safeNum(currentAge.value, NaN))));
// 累積年數上限 50 年：年齡填怪異值時避免天文數字與爆版（2026-12-14 巡檢第2組）。
// 目前年齡清空時不可當 0 歲算 50 年投影（曾跳出 1,466 萬誤導數字），暫以 1 年計、填回即恢復。
const years = computed(() => {
  const cur = safeNum(currentAge.value, NaN);
  const ret = safeNum(retireAge.value, NaN);
  if (!Number.isFinite(cur) || !Number.isFinite(ret)) return 1;
  return Math.min(50, Math.max(1, ret - cur));
});
// 已提繳年資（防呆：負數或空值視為 0；不可超過目前年齡，30 歲填 60 年曾灌出 2,893 萬）
const pastYearsClamped = computed(() => {
  const cap = Number.isFinite(currentAgeSafe.value) ? Math.min(60, currentAgeSafe.value) : 60;
  return Math.min(cap, Math.max(0, safeNum(pastYears.value)));
});
const selfRateSafe = computed(() => Math.min(6, Math.max(0, safeNum(selfRate.value))));
const roiSafe = computed(() => Math.min(20, Math.max(0, safeNum(roi.value))));
const taxRateSafe = computed(() => Math.min(40, Math.max(0, safeNum(taxRate.value))));
// 計算過去提繳累積的本金估算（以目前提繳水準估算，未計過去報酬，偏保守）
const pastPrincipalTotal = computed(() => new Decimal(totalMonthlyContribution.value).mul(pastYearsClamped.value * 12).toNumber());
const pastPrincipalBasic = computed(() => new Decimal(employerMonthlyContribution.value).mul(pastYearsClamped.value * 12).toNumber());
const monthlyWageGrade = computed(() => getPensionGrade(salary.value));
// 月薪為空／0 視為尚未輸入：結果區（含圖表）整區隱藏，避免 getPensionGrade 的 1,500 下限產生幽靈投影
const hasValidSalary = computed(() => {
  const s = Number(salary.value);
  return Number.isFinite(s) && s > 0;
});

const employerMonthlyContribution = computed(() => new Decimal(monthlyWageGrade.value).mul(0.06).round().toNumber());
const selfMonthlyContribution = computed(() => new Decimal(monthlyWageGrade.value).mul(new Decimal(selfRateSafe.value).div(100)).round().toNumber());
const totalMonthlyContribution = computed(() => new Decimal(employerMonthlyContribution.value).plus(selfMonthlyContribution.value).toNumber());

// Tax Saving：與「自己總共提撥」同口徑（過去估計＋未來），並拆出過去估計與未來年數
const taxSavingResult = computed(() => calculateLaborPensionTaxSaving({
  salary: safeNum(salary.value),
  currentAge: safeNum(currentAge.value, 0),
  retireAge: safeNum(retireAge.value, 0),
  pastYears: pastYearsClamped.value,
  selfRate: selfRateSafe.value,
  taxRate: taxRateSafe.value,
}));
const totalYears = computed(() => taxSavingResult.value.totalYears);
const pastSelfContributionEstimate = computed(() => taxSavingResult.value.pastSelfContributionEstimate);
const futureSelfContribution = computed(() => taxSavingResult.value.futureSelfContribution);
const totalSelfContribution = computed(() => taxSavingResult.value.totalSelfContribution);
const taxSavingYearly = computed(() => taxSavingResult.value.taxSavingYearly);
const pastTaxSavingEstimate = computed(() => taxSavingResult.value.pastTaxSavingEstimate);
const futureTaxSaving = computed(() => taxSavingResult.value.futureTaxSaving);
const totalTaxSaving = computed(() => taxSavingResult.value.totalTaxSaving);

// Projection
const calculateProjection = () => {
  const months = years.value * 12;
  const monthlyRate = new Decimal(roiSafe.value).div(100).div(12);

  const monthlyContribBasic = new Decimal(employerMonthlyContribution.value);
  const monthlyContribTotal = new Decimal(totalMonthlyContribution.value);

  let data = [];
  // 過去年資的累積本金當作起點，之後跟著一起複利
  let balanceBasic = new Decimal(pastPrincipalBasic.value);
  let balanceTotal = new Decimal(pastPrincipalTotal.value);
  let principalTotal = new Decimal(pastPrincipalTotal.value);

  for (let i = 1; i <= years.value; i++) {
    for (let m = 0; m < 12; m++) {
      balanceBasic = balanceBasic.mul(monthlyRate.plus(1)).plus(monthlyContribBasic);
      balanceTotal = balanceTotal.mul(monthlyRate.plus(1)).plus(monthlyContribTotal);
      principalTotal = principalTotal.plus(monthlyContribTotal);
    }
    data.push({
      year: (Number.isFinite(currentAgeSafe.value) ? currentAgeSafe.value : 0) + i,
      balanceBasic: balanceBasic.round().toNumber(),
      balanceTotal: balanceTotal.round().toNumber(),
      principal: principalTotal.round().toNumber(),
      interest: balanceTotal.minus(principalTotal).round().toNumber(),
    });
  }
  return data;
};

const projection = computed(() => calculateProjection());
const totalAmount = computed(() => projection.value[projection.value.length - 1]?.balanceTotal || 0);
const totalPrincipal = computed(() => projection.value[projection.value.length - 1]?.principal || 0);
const totalInterest = computed(() => projection.value[projection.value.length - 1]?.interest || 0);

const principalPercent = computed(() =>
  totalAmount.value > 0 ? new Decimal(totalPrincipal.value).div(totalAmount.value).mul(100).round().toNumber() : 0
);
const interestPercent = computed(() => 100 - principalPercent.value);

// Monthly Pension Estimate (Annuity for 20 years @ 2% post-retirement)
const monthlyPension = computed(() => {
  const r = new Decimal(0.02).div(12);
  const n = 20 * 12;
  // PV = PMT * ((1 - (1+r)^-n) / r) => PMT = PV * r / (1 - (1+r)^-n)
  if (totalAmount.value === 0) return 0;
  const factor = (new Decimal(1).minus(r.plus(1).pow(-n))).div(r);
  return new Decimal(totalAmount.value).div(factor).round().toNumber();
});

const updateChart = () => {
  if (!growthChart.value) return;
  if (chartInstance) chartInstance.destroy();

  const labels = projection.value.map((d) => `${d.year}歲`);

  chartInstance = new Chart(growthChart.value, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: '總共存到（含自提）',
          data: projection.value.map((d) => d.balanceTotal),
          borderColor: '#d97706', // amber-600
          backgroundColor: (context) => {
            const ctx = context.chart.ctx;
            const gradient = ctx.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(217, 119, 6, 0.2)');
            gradient.addColorStop(1, 'rgba(217, 119, 6, 0.0)');
            return gradient;
          },
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 6,
        },
        {
          label: '只有老闆提撥 (6%)',
          data: projection.value.map((d) => d.balanceBasic),
          borderColor: '#AAA396', // ink-300
          borderDash: [5, 5],
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
          hidden: selfRate.value === 0, // Hide if no self contribution
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#57534e', font: { family: 'Inter' }, usePointStyle: true } },
        tooltip: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          titleColor: '#1C1B1A',
          bodyColor: '#44403c',
          borderColor: '#E4EBE6',
          borderWidth: 1,
          padding: 12,
          displayColors: true,
          callbacks: {
            label: (context) => {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              if (context.parsed.y !== null) label += '$' + context.parsed.y.toLocaleString();
              return label;
            },
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#78716c', maxTicksLimit: 8 } },
        y: {
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { color: '#78716c', callback: (v) => '$' + (v / 10000).toFixed(0) + '萬' },
        },
      },
    },
  });
};

watch(selfRate, (val) => {
    if (!Number.isFinite(Number(val)) || val === '') return
    if (val < 0) selfRate.value = 0
    if (val > 6) selfRate.value = 6
})

// 報酬率箝制 0–20%（比照退休合併試算）：填 999% 曾算出 10^103 並橫向溢出爆版
watch(roi, (val) => {
    if (!Number.isFinite(Number(val)) || val === '') return
    if (val < 0) roi.value = 0
    if (val > 20) roi.value = 20
})

watch(pastYears, (val) => {
    if (!Number.isFinite(Number(val)) || val === '') return
    if (val < 0) pastYears.value = 0
    if (val > 60) pastYears.value = 60
})

watch(salary, (v) => { if (!taxRateManual.value) taxRate.value = estimateMarginalTaxRate(Number(v) || 0); });
watch([salary, currentAge, retireAge, pastYears, selfRate, roi, taxRate], updateChart, { deep: true });

// 月薪從空恢復有效時，canvas 剛掛載，下一 tick 再重建圖表
watch(hasValidSalary, (valid) => {
  if (valid) nextTick(() => updateChart());
});

const restoreHref = computed(() => buildShareUrl('/tools/labor-pension-calculator', [
  { key: 'tab', value: 'calc' },
  { key: 'salary', value: Math.round(Number(salary.value) || 0) },
  { key: 'age', value: Number(currentAge.value) || 0 },
  { key: 'ret', value: Number(retireAge.value) || 0 },
  { key: 'past', value: pastYearsClamped.value },
  { key: 'self', value: Number(selfRate.value) || 0 },
  { key: 'roi', value: Number(roi.value) || 0 },
  { key: 'tax', value: Number(taxRate.value) || 0 },
], { origin: '' }));

const inputSummary = computed(() =>
  `月薪 $${Math.round(Number(salary.value) || 0).toLocaleString()}・${currentAge.value}→${retireAge.value} 歲・已提繳 ${pastYearsClamped.value} 年・自提 ${selfRate.value}%・報酬 ${roi.value}%・稅率 ${taxRate.value}%`
);

const snapshotMetrics = computed(() => [
  { label: `退休專戶（${years.value}年後）`, value: `$${totalAmount.value.toLocaleString()}` },
  { label: '每月可領（領20年）', value: `$${monthlyPension.value.toLocaleString()}` },
  { label: '每年少繳的稅', value: `$${taxSavingYearly.value.toLocaleString()}` },
  pastYearsClamped.value > 0
    ? { label: `總省稅（含過去估計${totalYears.value}年）`, value: `+$${totalTaxSaving.value.toLocaleString()}` }
    : { label: `總共省下的稅（未來${years.value}年）`, value: `+$${totalTaxSaving.value.toLocaleString()}` },
]);

onMounted(() => {
  // 從薪資／勞健保頁或 /track 帶參數跳轉進來，範圍內才套用
  const p = readShareParams(window.location.search, {
    salary: { kind: 'number', min: 1, max: 10000000 },
    age: { kind: 'int', min: 15, max: 90 },
    ret: { kind: 'int', min: 20, max: 100 },
    past: { kind: 'number', min: 0, max: 60 },
    self: { kind: 'number', min: 0, max: 6 },
    roi: { kind: 'number', min: 0, max: 20 },
    tax: { kind: 'enum', allowed: ['5', '12', '20', '30', '40'] },
  });
  if (p.salary !== undefined) salary.value = Number(p.salary);
  if (p.age !== undefined) currentAge.value = Number(p.age);
  if (p.ret !== undefined) retireAge.value = Number(p.ret);
  if (p.past !== undefined) pastYears.value = Number(p.past);
  if (p.self !== undefined) selfRate.value = Number(p.self);
  if (p.roi !== undefined) roi.value = Number(p.roi);
  if (p.tax !== undefined) { taxRate.value = Number(p.tax); taxRateManual.value = true; }
  setTimeout(updateChart, 200);
});
</script>

<style scoped>
.chart-container {
  height: 320px;
}
</style>
