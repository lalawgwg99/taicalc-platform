<template>
  <div class="space-y-8" id="life-calculator">
    <!-- 首屏答案句：先給結論（B 版必修：首屏就有答案，不用滑到中段） -->
    <div>
      <p class="text-xs font-semibold tracking-[.12em] text-[#7A5C1E]">先講結論</p>
      <p class="mt-3 text-lg leading-relaxed text-ink-800">
        {{ age }} 歲、月薪 <span class="whitespace-nowrap tabular-nums">{{ fmt(monthlyIncome) }} 元</span>、每月存
        <span class="whitespace-nowrap tabular-nums">{{ fmt(monthlySave) }} 元</span>，到 {{ retireAge }} 歲退休時約存到
      </p>
      <p class="mt-1 font-serif text-[44px] leading-tight font-bold text-[#1F4E3D] tabular-nums whitespace-nowrap">
        {{ fmtWan(result.assetsReal) }}
      </p>
      <p class="mt-1 text-base leading-relaxed text-ink-800">
        退休後每月約可花 <strong class="whitespace-nowrap tabular-nums">{{ fmt(result.monthlySpendable) }} 元</strong>（用今天的物價算）。
      </p>
      <p class="mt-2 text-sm leading-relaxed" :class="result.gap >= 0 ? 'text-[#1D4B34]' : 'text-red-600'">
        {{ result.gap >= 0
          ? `比你想花的 ${fmt(result.effectiveTargetSpend)} 元多 ${fmt(result.gap)} 元，照這個速度夠用。`
          : `比你想花的 ${fmt(result.effectiveTargetSpend)} 元少 ${fmt(-result.gap)} 元，還差一點。` }}
      </p>
      <p class="mt-2 text-xs leading-relaxed text-ink-400">下面的數字改了，結論馬上跟著變。所有金額都是試算假設，不是保證。</p>
    </div>

    <!-- 核心輸入：常駐 4 個 -->
    <div id="life-inputs" class="scroll-mt-24">
      <h2 class="text-sm font-medium text-ink-600">你的數字</h2>
      <div class="mt-4 grid grid-cols-2 gap-4">
        <div>
          <label for="ls-age" class="block text-xs font-medium text-ink-400 mb-1.5">現在年齡</label>
          <input id="ls-age" type="text" inputmode="decimal" v-model.number="age" class="input-clean min-h-[44px] tabular-nums" placeholder="35" />
        </div>
        <div>
          <label for="ls-retire" class="block text-xs font-medium text-ink-400 mb-1.5">想幾歲退休</label>
          <input id="ls-retire" type="text" inputmode="decimal" v-model.number="retireAge" class="input-clean min-h-[44px] tabular-nums" placeholder="65" />
        </div>
        <div>
          <label for="ls-income" class="block text-xs font-medium text-ink-400 mb-1.5">月薪（元）</label>
          <input id="ls-income" type="text" inputmode="decimal" v-model.number="monthlyIncome" class="input-clean min-h-[44px] tabular-nums" placeholder="50,000" />
        </div>
        <div>
          <label for="ls-save" class="block text-xs font-medium text-ink-400 mb-1.5">每月存多少（元）</label>
          <input id="ls-save" type="text" inputmode="decimal" v-model.number="monthlySave" class="input-clean min-h-[44px] tabular-nums" placeholder="15,000" />
          <p class="text-[11px] text-ink-400 mt-1">先填你每個月真的存得下的金額</p>
        </div>
      </div>

      <!-- 進階：現有資產／目標花費／假設／法定退休金，預設收合 -->
      <div class="mt-5 border-t border-[#E3DCCB] pt-4">
        <button
          type="button"
          @click="showAdvanced = !showAdvanced"
          :aria-expanded="showAdvanced"
          class="flex min-h-[44px] items-center gap-2 text-xs font-medium text-ink-400 hover:text-ink-700 transition-colors"
        >
          <span>調整現有資產／目標花費／假設</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="showAdvanced ? 'rotate-180' : ''" class="transition-transform">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div v-if="showAdvanced" class="mt-4 space-y-5">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="ls-assets" class="block text-xs font-medium text-ink-400 mb-1.5">現在已有資產（元）</label>
              <input id="ls-assets" type="text" inputmode="decimal" v-model.number="currentAssets" class="input-clean min-h-[44px] tabular-nums" placeholder="0" />
            </div>
            <div>
              <label for="ls-spend" class="block text-xs font-medium text-ink-400 mb-1.5">退休後每月想花（元）</label>
              <input id="ls-spend" type="text" inputmode="decimal" v-model.number="targetSpend" class="input-clean min-h-[44px] tabular-nums" placeholder="40,000" />
              <p class="text-[11px] text-ink-400 mt-1">用今天的生活水準估就好</p>
            </div>
            <div class="col-span-2">
              <label for="ls-pension" class="block text-xs font-medium text-ink-400 mb-1.5">預估每月法定退休金（元，選填）</label>
              <input id="ls-pension" type="text" inputmode="decimal" v-model.number="pensionMonthly" class="input-clean min-h-[44px] tabular-nums" placeholder="0" />
              <p class="text-[11px] text-ink-400 mt-1">
                勞保年金加勞退月領，先從「每月想花」扣掉，自己要存的就變少。不知道多少？
                <a href="/tools/labor-insurance-pension-calculator" class="underline underline-offset-2">先算勞保年金</a>、
                <a href="/tools/labor-pension-calculator" class="underline underline-offset-2">再算勞退</a>。
              </p>
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-ink-400 mb-2">
              投資年報酬（假設）：<span class="text-[#1D4B34] font-semibold">{{ annualReturn }}%</span>
            </label>
            <input type="range" v-model.number="annualReturn" min="0" max="12" step="0.5" class="w-full accent-[#1D4B34]" aria-label="投資年報酬" />
            <p class="text-[11px] text-ink-400 mt-1">指數化投資長期約 5–7%（未扣通膨）；不確定就先用 5%</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-ink-400 mb-2">
              薪資年成長（假設）：<span class="text-[#1D4B34] font-semibold">{{ incomeGrowth }}%</span>
            </label>
            <input type="range" v-model.number="incomeGrowth" min="0" max="8" step="0.5" class="w-full accent-[#1D4B34]" aria-label="薪資年成長" />
            <p class="text-[11px] text-ink-400 mt-1">存入的錢會跟著薪資一起成長</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-ink-400 mb-2">
              通膨（假設）：<span class="text-red-500 font-semibold">{{ inflation }}%</span>
            </label>
            <input type="range" v-model.number="inflation" min="0" max="6" step="0.1" class="w-full accent-red-400" aria-label="通膨" />
            <p class="text-[11px] text-ink-400 mt-1">結果會換算成今天的物價，所以通膨只影響實際購買力</p>
          </div>
          <p class="text-xs leading-relaxed text-ink-400">
            這裡只算自己存的部分，不含勞保年金與勞退專戶。退休收入不是全靠自己存，那兩筆先算出來、填進「預估每月法定退休金」，缺口會更接近真實。
          </p>
        </div>
      </div>
    </div>

    <!-- 職業範例：6 組，數字來源等級寫在說明裡 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">或選一個接近你的範例（數字可改）</h2>
      <div class="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="職業範例">
        <button
          v-for="p in presets"
          :key="p.id"
          type="button"
          role="tab"
          :aria-selected="activePreset === p.id"
          @click="applyPreset(p)"
          :class="['min-h-[44px] shrink-0 px-2.5 py-1.5 text-[13px] border-b-2 transition-colors cursor-pointer',
                   activePreset === p.id
                     ? 'border-[#A58436] text-ink-800 font-bold'
                     : 'border-transparent text-ink-600 hover:text-[#1D4B34]']"
        >
          {{ p.label }}
        </button>
      </div>
      <p class="mt-2 text-xs leading-relaxed text-ink-400">{{ activeNote }}</p>
    </div>

    <!-- 人生接力板：五個角色輪流接棒，每站一個選擇，數字接同一套引擎。
         放在輸入之後：首屏先看到結論與輸入欄，接力板不擋路（2026-12-12 止跌）。 -->
    <LifeJourneyBoard :headline-input="headlineInput" :result="result" />

    <!-- 結果明細：行排列，不用卡片 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">算出來的數字</h2>
      <dl class="mt-3">
        <div class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">{{ retireAge }} 歲時的資產（今天的物價）</dt>
          <dd class="text-xl font-bold tabular-nums whitespace-nowrap text-ink-800">{{ fmtWan(result.assetsReal) }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">到那年名目約</dt>
          <dd class="text-base tabular-nums whitespace-nowrap text-ink-600">{{ fmtWan(result.assetsNominal) }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">退休後每月可花</dt>
          <dd class="text-xl font-bold tabular-nums whitespace-nowrap text-ink-800">{{ fmt(result.monthlySpendable) }} 元</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">要存夠的目標</dt>
          <dd class="text-xl font-bold tabular-nums whitespace-nowrap text-ink-800">{{ fmtWan(result.target) }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">幾歲存夠</dt>
          <dd class="text-xl font-bold tabular-nums whitespace-nowrap text-ink-800">{{ result.enoughAge ? result.enoughAge + ' 歲' : '退休前存不到' }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4 border-t border-b border-[#E3DCCB] py-3">
          <dt class="text-sm text-ink-500">{{ depletionLabel }}</dt>
          <dd class="text-xl font-bold tabular-nums whitespace-nowrap text-ink-800">{{ depletionText }}</dd>
        </div>
      </dl>
      <p class="mt-2 text-xs leading-relaxed text-ink-400">
        每月可花用每年提領 4% 估算（資產 × 4% ÷ 12），保守一點可打八折看；目標是每月想花 × 12 × 25 倍（4% 法則）。{{ depletionNote }}
      </p>
      <!-- 結果分享（共用元件 ResultShare）：連結帶參數，點開重現同一組輸入與結果 -->
      <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
    </div>

    <!-- 報酬低中高情境：同組輸入只換報酬率，中間列與首屏結論一致 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">報酬不一樣，結果差多少</h2>
      <dl class="mt-3">
        <div
          v-for="row in returnScenarios"
          :key="row.rate"
          class="flex items-baseline justify-between gap-4 border-t border-[#E3DCCB] py-3 last:border-b"
        >
          <dt class="text-sm" :class="row.isCurrent ? 'font-bold text-ink-800' : 'text-ink-500'">
            {{ row.label }}・報酬 <span class="tabular-nums whitespace-nowrap">{{ row.rate }}%</span>
          </dt>
          <dd class="text-right">
            <span class="block text-lg font-bold tabular-nums whitespace-nowrap" :class="row.isCurrent ? 'text-[#1F4E3D]' : 'text-ink-800'">{{ fmtWan(row.assetsReal) }}</span>
            <span class="block text-xs tabular-nums whitespace-nowrap text-ink-500">每月可花 {{ fmt(row.monthlySpendable) }} 元</span>
          </dd>
        </div>
      </dl>
      <p class="mt-2 text-xs leading-relaxed text-ink-400">
        報酬率是假設，不是保證。保守那列先看。
      </p>
    </div>

    <!-- 資產走勢：墨水筆觸曲線＋金色目標線＋年齡刻度 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">資產怎麼長大（今天的物價）</h2>
      <svg viewBox="0 0 320 140" class="mt-3 w-full" role="img" aria-label="資產隨年齡成長圖">
        <line x1="0" y1="132" x2="320" y2="132" stroke="#E3DCCB" stroke-width="1" />
        <line x1="0" :y1="targetY" x2="320" :y2="targetY" stroke="#A58436" stroke-width="1" stroke-dasharray="4 3" />
        <path
          v-if="scenarioPathD"
          :d="scenarioPathD"
          fill="none"
          stroke="#A58436"
          stroke-width="1.5"
          stroke-dasharray="5 4"
        />
        <path
          :d="chartPathD"
          fill="none"
          stroke="#1D4B34"
          stroke-width="2"
          stroke-linecap="round"
          class="ink-draw"
          pathLength="1"
        />
        <circle
          v-if="enoughPoint"
          :cx="enoughPoint.x"
          :cy="enoughPoint.y"
          r="5"
          fill="none"
          stroke="#A58436"
          stroke-width="1.5"
          class="pulse-ring"
        />
        <circle
          v-if="previewPoint"
          :cx="previewPoint.x"
          :cy="previewPoint.y"
          r="4"
          fill="#1F4E3D"
        />
      </svg>
      <div class="mt-1 flex justify-between text-[11px] text-ink-400">
        <span class="tabular-nums whitespace-nowrap">{{ clampedAge }} 歲</span>
        <span class="text-[#A58436] whitespace-nowrap">虛線＝存夠目標 {{ fmtWan(result.target) }}</span>
        <span class="tabular-nums whitespace-nowrap">{{ clampedRetireAge }} 歲</span>
      </div>
      <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="年齡刻度">
        <button
          v-for="tick in ageTicks"
          :key="tick"
          type="button"
          @click="previewAge = tick"
          :class="['min-h-[44px] min-w-[44px] px-2 text-xs tabular-nums border-b-2 cursor-pointer',
                   previewAge === tick ? 'border-[#A58436] font-bold text-ink-800' : 'border-transparent text-ink-500 hover:text-ink-800']"
        >
          {{ tick }} 歲
        </button>
      </div>
      <p v-if="previewAge !== null" class="mt-2 text-sm text-ink-700">
        <span class="tabular-nums whitespace-nowrap">{{ previewAge }} 歲時約存 {{ fmtWan(previewAssets) }}</span>（今天的物價）。
      </p>
      <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="情境對照">
        <button
          v-for="opt in scenarioOptions"
          :key="opt.id"
          type="button"
          @click="scenario = opt.id"
          :aria-pressed="scenario === opt.id"
          :class="['min-h-[44px] px-3 text-xs border-b-2 cursor-pointer',
                   scenario === opt.id ? 'border-[#A58436] font-bold text-ink-800' : 'border-transparent text-ink-500 hover:text-ink-800']"
        >
          {{ opt.label }}
        </button>
      </div>
      <p v-if="scenario !== 'none'" class="mt-2 text-sm leading-relaxed text-ink-700">
        {{ scenarioText }}
      </p>
    </div>

    <!-- 職涯路線 A/B 對照：同退休年齡、同報酬假設，只差起步與存錢速度 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">兩條路，差多少</h2>
      <p class="mt-2 text-sm leading-relaxed text-ink-500">
        選兩條職涯路線比一比。同樣 {{ clampedRetireAge }} 歲退休、同樣報酬假設，差別只在幾歲起步、每月存多少。
      </p>
      <div class="mt-4 grid grid-cols-2 gap-4">
        <div>
          <label for="ls-route-a" class="block text-xs font-medium text-ink-400 mb-1.5">路線 A</label>
          <select id="ls-route-a" v-model="routeA" class="input-clean min-h-[44px] w-full cursor-pointer">
            <option v-for="opt in routeOptions" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
          </select>
        </div>
        <div>
          <label for="ls-route-b" class="block text-xs font-medium text-ink-400 mb-1.5">路線 B</label>
          <select id="ls-route-b" v-model="routeB" class="input-clean min-h-[44px] w-full cursor-pointer">
            <option v-for="opt in routeOptions" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
          </select>
        </div>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-4">
        <div v-for="route in [routeAData, routeBData]" :key="route.key">
          <p class="text-base font-bold text-ink-800">{{ route.label }}</p>
          <p class="mt-1 text-xs leading-relaxed text-ink-400">{{ route.startLine }}</p>
          <dl v-if="route.result" class="mt-3">
            <div
              v-for="point in route.points"
              :key="point.label"
              class="border-t border-[#E3DCCB] py-2.5"
            >
              <dt class="text-xs text-ink-500">{{ point.label }}</dt>
              <dd class="mt-0.5 text-lg font-bold tabular-nums whitespace-nowrap text-ink-800">{{ point.value }}</dd>
            </div>
            <div class="border-t border-b border-[#E3DCCB] py-2.5">
              <dt class="text-xs text-ink-500">退休後每月可花</dt>
              <dd class="mt-0.5 text-lg font-bold tabular-nums whitespace-nowrap text-[#1F4E3D]">{{ fmt(route.result.monthlySpendable) }} 元</dd>
            </div>
          </dl>
          <p v-else class="mt-3 text-sm leading-relaxed text-ink-500">
            這條路線起步年齡已超過退休年齡，換個退休年齡再比。
          </p>
        </div>
      </div>
      <p v-if="routeDiffText" class="mt-4 text-sm leading-relaxed text-ink-700">{{ routeDiffText }}</p>
      <p class="mt-2 text-xs leading-relaxed text-ink-400">
        範例路線的月薪與存錢速度是假設，數字來源等級見下方「職業範例的數字從哪來」。資產都是今天的物價。
      </p>
    </div>

    <!-- 下一步 -->
    <div>
      <h2 class="text-sm font-medium text-ink-600">算完之後，接著看這三個</h2>
      <ul class="mt-3 space-y-2 text-sm leading-relaxed">
        <li>
          <a href="/tools/labor-insurance-pension-calculator" class="underline decoration-[#A58436] underline-offset-2">勞保年金試算</a>
          <span class="text-ink-500">：退休收入先扣掉勞保會給你的部分，自己要存的就變少。</span>
        </li>
        <li>
          <a href="/tools/labor-pension-calculator" class="underline decoration-[#A58436] underline-offset-2">勞退試算</a>
          <span class="text-ink-500">：雇主每月提撥 6% 進你的專戶，退休時能領多少。</span>
        </li>
        <li>
          <a href="/tools/long-term-investing-calculator?tab=fire" class="underline decoration-[#A58436] underline-offset-2">FIRE 退休規劃</a>
          <span class="text-ink-500">：想提早退休，儲蓄率要拉到多少。</span>
        </li>
      </ul>
    </div>

    <!-- 第三層：長卷敘事＋逐年遊戲（在 ToolLayout「規則說明」摺疊區內，按了才展開跳過去） -->
    <div class="mt-8 border-t border-[#E3DCCB] pt-6">
      <h2 class="text-sm font-medium text-ink-600">五階段長卷與逐年版</h2>
      <p class="mt-2 text-sm leading-relaxed text-ink-500">下面還有兩個版本：28 歲到 65 歲五個階段各一個數字；逐年版會隨機加獎金、轉職、待業，逐年算到退休。</p>
      <div class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <button type="button" @click="openGuide('life-scroll')" class="min-h-[44px] cursor-pointer text-sm text-[#1F4E3D] underline underline-offset-4">五階段人生長卷 →</button>
        <button type="button" @click="openGuide('yearly-sim')" class="min-h-[44px] cursor-pointer text-sm text-[#1F4E3D] underline underline-offset-4">逐年跑一次人生 →</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  buildLifeSearch,
  computeHeadline,
  computeScenario,
  depletionAge,
  type ScenarioVariant,
} from '../../utils/calculators/lifeHeadline';
import {
  LIFE_ROLE_PRESETS as presets,
  resolveLifeParams,
  type LifeRolePreset,
} from '../../utils/calculators/lifeRoles';
import { buildShareUrl, buildThreadsText } from '../../utils/shareLink';
import ResultShare from '../ResultShare.vue';
import LifeJourneyBoard from './LifeJourneyBoard.vue';

const age = ref(35);
const retireAge = ref(65);
const monthlyIncome = ref(50000);
const monthlySave = ref(15000);
const currentAssets = ref(0);
const targetSpend = ref(40000);
const annualReturn = ref(5);
const incomeGrowth = ref(2);
const inflation = ref(2);
const pensionMonthly = ref(0);
const showAdvanced = ref(false);
const scenario = ref<ScenarioVariant>('none');
const previewAge = ref<number | null>(null);

const activePreset = ref('general');
const activeNote = computed(
  () => presets.find((p) => p.id === activePreset.value)?.note ?? '',
);

function applyPreset(p: LifeRolePreset) {
  activePreset.value = p.id;
  age.value = p.age;
  monthlyIncome.value = p.income;
  monthlySave.value = p.save;
  targetSpend.value = p.spend;
  incomeGrowth.value = p.growth;
  retireAge.value = 65;
  pensionMonthly.value = 0;
  previewAge.value = null;
}

const fmt = (n: number) =>
  Math.round(Number.isFinite(n) ? n : 0).toLocaleString('zh-TW');
const fmtWan = (n: number) => {
  const v = Number.isFinite(n) ? n : 0;
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v >= 1000000 ? 0 : 1)} 萬元`;
  return `${fmt(v)} 元`;
};

const clampedAge = computed(() =>
  Math.min(80, Math.max(18, Math.round(age.value || 35))),
);
const clampedRetireAge = computed(() =>
  Math.min(90, Math.max(clampedAge.value + 1, Math.round(retireAge.value || 65))),
);

const headlineInput = computed(() => ({
  age: clampedAge.value,
  retireAge: clampedRetireAge.value,
  monthlyIncome: Math.max(0, monthlyIncome.value || 0),
  monthlySave: Math.max(0, monthlySave.value || 0),
  currentAssets: Math.max(0, currentAssets.value || 0),
  targetSpend: Math.max(0, targetSpend.value || 0),
  annualReturn: annualReturn.value || 0,
  incomeGrowth: incomeGrowth.value || 0,
  inflation: inflation.value || 0,
  pensionMonthly: Math.max(0, pensionMonthly.value || 0),
}));

const result = computed(() => computeHeadline(headlineInput.value));

// ── 結果分享（共用元件 ResultShare，第 7 項補漏）─────────────────
// 連結帶關鍵輸入：年齡、退休年齡、月薪、月存、報酬、通膨，
// 其餘影響結果的欄位（薪資成長、目標花費、現有資產、法定退休金）也一起帶，
// 點開連結重現同一組輸入與結果。鍵名沿用既有 resolveLifeParams（age/retire/
// income/save/ret/infl/growth/spend/assets/pension），不另開一套；
// 不帶 role，避免職業範例預設覆蓋使用者改過的數字。不含識別資訊。
const shareUrl = computed(() => buildShareUrl('/tools/life-simulator', [
  { key: 'age', value: headlineInput.value.age },
  { key: 'retire', value: headlineInput.value.retireAge },
  { key: 'income', value: headlineInput.value.monthlyIncome },
  { key: 'save', value: headlineInput.value.monthlySave },
  { key: 'ret', value: headlineInput.value.annualReturn },
  { key: 'infl', value: headlineInput.value.inflation },
  { key: 'growth', value: headlineInput.value.incomeGrowth },
  { key: 'spend', value: headlineInput.value.targetSpend },
  { key: 'assets', value: headlineInput.value.currentAssets },
  { key: 'pension', value: headlineInput.value.pensionMonthly },
]));
const resultText = computed(() =>
  `【人生模擬器】${headlineInput.value.age} 歲、月薪 $${fmt(headlineInput.value.monthlyIncome)}、每月存 $${fmt(headlineInput.value.monthlySave)}，到 ${headlineInput.value.retireAge} 歲約存 ${fmtWan(result.value.assetsReal)}（今天的物價），退休後每月約可花 $${fmt(result.value.monthlySpendable)} 元。`,
);
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('退休要存多少？我用年齡、月薪、每月存多少算了一次。', '算出來幾歲存夠、退休後每月可花多少，連結在這裡。', shareUrl.value));

const scenarioResult = computed(() =>
  scenario.value === 'none'
    ? null
    : computeScenario(headlineInput.value, scenario.value),
);

const scenarioOptions: { id: ScenarioVariant; label: string }[] = [
  { id: 'none', label: '不對照' },
  { id: 'save3000', label: '每月多存 3,000' },
  { id: 'retire3', label: '延退 3 年' },
];

const scenarioText = computed(() => {
  if (!scenarioResult.value) return '';
  const extra = scenarioResult.value.assetsReal - result.value.assetsReal;
  if (scenario.value === 'save3000') {
    return `每月多存 3,000 元，到 ${clampedRetireAge.value} 歲多存 ${fmtWan(extra)}，每月可花變成 ${fmt(scenarioResult.value.monthlySpendable)} 元。`;
  }
  return `延退到 ${clampedRetireAge.value + 3} 歲，多存 ${fmtWan(extra)}，每月可花變成 ${fmt(scenarioResult.value.monthlySpendable)} 元。`;
});

// ---- 退休資產撐到幾歲 ----
const depletion = computed(() =>
  depletionAge({
    assetsReal: result.value.assetsReal,
    retireAge: clampedRetireAge.value,
    monthlySpend: result.value.effectiveTargetSpend,
    annualReturn: headlineInput.value.annualReturn,
    inflation: headlineInput.value.inflation,
  }),
);
const depletionLabel = computed(() =>
  headlineInput.value.pensionMonthly > 0
    ? '照每月想花這樣花（扣掉法定退休金後自付的部分），資產能撐多久'
    : '照每月想花這樣花，資產能撐多久',
);
const depletionText = computed(() => {
  if (result.value.effectiveTargetSpend <= 0) return '法定退休金已夠付';
  if (depletion.value === null) return '不會花完';
  if (depletion.value <= clampedRetireAge.value) return '退休當下就不夠';
  if (depletion.value > 100) return '到 100 歲以上';
  return `約到 ${depletion.value} 歲`;
});
const depletionNote = computed(() => {
  if (result.value.effectiveTargetSpend <= 0) {
    return '法定退休金已夠付你想花的金額，自己存的錢不用動。';
  }
  if (depletion.value === null) {
    return '照這樣花，每年收益就夠付，資產不會花完（報酬假設不變的話）。';
  }
  return '撐到幾歲是照每月想花的金額逐年提領估算，報酬與通膨用上面的假設。';
});

// ---- 報酬低中高情境 ----
const returnScenarios = computed(() => {
  const current = headlineInput.value.annualReturn;
  const rates = [
    Math.max(0, current - 2),
    current,
    Math.min(12, current + 2),
  ].filter((rate, idx, arr) => arr.indexOf(rate) === idx);
  return rates.map((rate) => {
    const isCurrent = rate === current;
    const r = isCurrent
      ? result.value
      : computeHeadline({ ...headlineInput.value, annualReturn: rate });
    return {
      rate,
      label: isCurrent ? '照目前假設' : rate < current ? '保守' : '樂觀',
      isCurrent,
      assetsReal: r.assetsReal,
      monthlySpendable: r.monthlySpendable,
    };
  });
});

// ---- 職涯路線 A/B 對照 ----
const routeA = ref('accounting-firm');
const routeB = ref('accounting-corp');
const routeOptions = [
  { id: 'mine', label: '我現在的數字' },
  ...presets.map((p) => ({ id: p.id, label: p.label })),
];

function pointValue(r: { path: { age: number; assets: number }[] }, a: number) {
  const assets = r.path.find((p) => p.age === a)?.assets;
  return assets === undefined ? '—' : fmtWan(assets);
}

function buildRoute(key: string, id: string) {
  const checkpoints = [40, 50].filter((a) => a < clampedRetireAge.value);
  if (id === 'mine') {
    const r = result.value;
    return {
      key,
      label: '我現在的數字',
      startLine: `${clampedAge.value} 歲・月薪 ${fmt(headlineInput.value.monthlyIncome)} 元・每月存 ${fmt(headlineInput.value.monthlySave)} 元`,
      result: r,
      points: [
        ...checkpoints.map((a) => ({
          label: `${a} 歲時資產`,
          value: pointValue(r, a),
        })),
        { label: `${clampedRetireAge.value} 歲退休時資產`, value: fmtWan(r.assetsReal) },
      ],
    };
  }
  const preset = presets.find((p) => p.id === id) ?? presets[0];
  const startLine = `${preset.age} 歲起步・月薪 ${fmt(preset.income)} 元・每月存 ${fmt(preset.save)} 元`;
  if (preset.age >= clampedRetireAge.value) {
    return { key, label: preset.label, startLine, result: null, points: [] };
  }
  const r = computeHeadline({
    age: preset.age,
    retireAge: clampedRetireAge.value,
    monthlyIncome: preset.income,
    monthlySave: preset.save,
    currentAssets: 0,
    targetSpend: preset.spend,
    annualReturn: headlineInput.value.annualReturn,
    incomeGrowth: preset.growth,
    inflation: headlineInput.value.inflation,
    pensionMonthly: 0,
  });
  return {
    key,
    label: preset.label,
    startLine,
    result: r,
    points: [
      ...checkpoints.map((a) => ({
        label: `${a} 歲時資產`,
        value: pointValue(r, a),
      })),
      { label: `${clampedRetireAge.value} 歲退休時資產`, value: fmtWan(r.assetsReal) },
    ],
  };
}

const routeAData = computed(() => buildRoute('a', routeA.value));
const routeBData = computed(() => buildRoute('b', routeB.value));

const routeDiffText = computed(() => {
  const a = routeAData.value;
  const b = routeBData.value;
  if (!a.result || !b.result) return '';
  const diff = b.result.assetsReal - a.result.assetsReal;
  const spendDiff = b.result.monthlySpendable - a.result.monthlySpendable;
  if (Math.abs(diff) < 100000) {
    return `到 ${clampedRetireAge.value} 歲，兩條路存到的錢很接近（差不到 10 萬元），退休後每月可花只差 ${fmt(Math.abs(spendDiff))} 元。`;
  }
  const winner = diff > 0 ? b : a;
  const loser = diff > 0 ? a : b;
  return `到 ${clampedRetireAge.value} 歲，${winner.label}比${loser.label}多存約 ${fmtWan(Math.abs(diff))}，退休後每月可花多 ${fmt(Math.abs(spendDiff))} 元。`;
});

// ---- 圖表 ----
const chartW = 320;
const chartH = 132;
const chartMax = computed(() =>
  Math.max(
    result.value.target,
    ...result.value.path.map((p) => p.assets),
    scenarioResult.value
      ? Math.max(...scenarioResult.value.path.map((p) => p.assets))
      : 0,
    1,
  ),
);
const toX = (idx: number, len: number) =>
  (idx / Math.max(1, len - 1)) * chartW;
const toY = (assets: number) =>
  chartH - (assets / chartMax.value) * (chartH - 8) - 4;
const pathD = (path: { age: number; assets: number }[]) =>
  path
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${toX(idx, path.length).toFixed(1)} ${toY(p.assets).toFixed(1)}`)
    .join(' ');
const chartPathD = computed(() => pathD(result.value.path));
const scenarioPathD = computed(() =>
  scenarioResult.value ? pathD(scenarioResult.value.path) : '',
);
const targetY = computed(() => toY(result.value.target));
const enoughPoint = computed(() => {
  if (result.value.enoughAge === null) return null;
  const idx = result.value.path.findIndex(
    (p) => p.age === result.value.enoughAge,
  );
  if (idx < 0) return null;
  return { x: toX(idx, result.value.path.length), y: toY(result.value.path[idx].assets) };
});

const ageTicks = computed(() => {
  const ticks = [25, 35, 45, 55, 65].filter(
    (t) => t >= clampedAge.value && t <= clampedRetireAge.value,
  );
  return ticks.length > 0 ? ticks : [clampedRetireAge.value];
});
const previewPoint = computed(() => {
  if (previewAge.value === null) return null;
  const idx = result.value.path.findIndex((p) => p.age === previewAge.value);
  if (idx < 0) return null;
  return { x: toX(idx, result.value.path.length), y: toY(result.value.path[idx].assets) };
});
const previewAssets = computed(() => {
  if (previewAge.value === null) return 0;
  return result.value.path.find((p) => p.age === previewAge.value)?.assets ?? 0;
});

// ---- URL 同步（P1）＋逐年模組連動 ----
let syncTimer: ReturnType<typeof setTimeout> | null = null;
function emitParams() {
  const detail = { ...headlineInput.value };
  window.dispatchEvent(
    new CustomEvent('life-simulator-params', { detail }),
  );
}
function syncUrl() {
  const search = buildLifeSearch(
    activePreset.value === 'general' ? undefined : activePreset.value,
    { ...headlineInput.value, role: activePreset.value },
  );
  const url = `${window.location.pathname}${search}${window.location.hash}`;
  window.history.replaceState(null, '', url);
  emitParams();
}
function scheduleSync() {
  if (syncTimer !== null) clearTimeout(syncTimer);
  syncTimer = setTimeout(syncUrl, 300);
}

// ---- 第三層切入：展開 ToolLayout「規則說明」摺疊區，再捲到目標 ----
function openGuide(targetId: string) {
  const panel = document.getElementById('guide-panel') as HTMLDetailsElement | null;
  if (panel) panel.open = true;
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 等摺疊區展開、版面長高後再捲動
  requestAnimationFrame(() => {
    setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }, 60);
  });
}

watch(
  [age, retireAge, monthlyIncome, monthlySave, currentAssets, targetSpend, annualReturn, incomeGrowth, inflation, pensionMonthly, activePreset],
  scheduleSync,
);

onMounted(() => {
  const resolved = resolveLifeParams(window.location.search);
  const preset = presets.find((p) => p.id === resolved.role);
  if (preset) {
    applyPreset(preset);
    activePreset.value = preset.id;
  }
  age.value = resolved.age;
  retireAge.value = resolved.retireAge;
  monthlyIncome.value = resolved.monthlyIncome;
  monthlySave.value = resolved.monthlySave;
  currentAssets.value = resolved.currentAssets;
  targetSpend.value = resolved.targetSpend;
  annualReturn.value = resolved.annualReturn;
  incomeGrowth.value = resolved.incomeGrowth;
  inflation.value = resolved.inflation;
  pensionMonthly.value = resolved.pensionMonthly;
  emitParams();
});
</script>

<style scoped>
.ink-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: ink-draw 900ms ease-out forwards;
}
@keyframes ink-draw {
  to {
    stroke-dashoffset: 0;
  }
}
.pulse-ring {
  animation: pulse-ring 2.4s ease-out infinite;
}
@keyframes pulse-ring {
  0% {
    opacity: 0.9;
    transform: scale(1);
    transform-origin: center;
    transform-box: fill-box;
  }
  70% {
    opacity: 0;
    transform: scale(2.2);
  }
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ink-draw,
  .pulse-ring {
    animation: none;
  }
  .ink-draw {
    stroke-dashoffset: 0;
  }
}
</style>
