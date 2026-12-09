<template>
  <div>
    <h2 class="text-sm font-medium text-ink-600">逐年跑一次人生（含隨機事件）</h2>
    <p class="mt-2 text-xs leading-relaxed text-ink-400">
      上面的試算是平順版：每年穩定存錢、穩定報酬。真實人生有獎金、待業、市場回檔。
      按下去會逐年推進，隨機抽事件，看看波折之下結果差多少。這是遊戲化呈現，不是預測。
    </p>

    <!-- 生活開關：職業與家庭狀態拆開（P6），金額皆為範例假設 -->
    <div class="mt-4 space-y-4">
      <div>
        <p class="text-xs font-medium text-ink-500">住哪裡</p>
        <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="住房狀態">
          <button
            v-for="opt in housingOptions"
            :key="opt.id"
            type="button"
            @click="housing = opt.id"
            :aria-pressed="housing === opt.id"
            :class="['min-h-[44px] px-3 text-xs border-b-2 cursor-pointer',
                     housing === opt.id ? 'border-[#A58436] font-bold text-ink-800' : 'border-transparent text-ink-500 hover:text-ink-800']"
          >
            {{ opt.label }}
          </button>
        </div>
        <p class="mt-1 text-[11px] leading-relaxed text-ink-400">{{ housingNote }}（範例假設）</p>
      </div>
      <div>
        <p class="text-xs font-medium text-ink-500">家庭狀態</p>
        <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="家庭狀態">
          <button
            v-for="opt in familyOptions"
            :key="opt.id"
            type="button"
            @click="family = opt.id"
            :aria-pressed="family === opt.id"
            :class="['min-h-[44px] px-3 text-xs border-b-2 cursor-pointer',
                     family === opt.id ? 'border-[#A58436] font-bold text-ink-800' : 'border-transparent text-ink-500 hover:text-ink-800']"
          >
            {{ opt.label }}
          </button>
        </div>
        <p class="mt-1 text-[11px] leading-relaxed text-ink-400">{{ familyNote }}（範例假設）</p>
      </div>
    </div>

    <button
      type="button"
      @click="runLife"
      class="mt-5 min-h-[44px] px-3 text-sm border-b-2 border-[#A58436] text-ink-800 font-bold cursor-pointer"
    >
      {{ lifeRun ? '再跑一次' : '逐年跑一次' }}
    </button>
    <p v-if="stale && lifeRun" class="mt-2 text-xs text-[#7A5C1E]">上面的數字改過了，按「再跑一次」用新數字重跑。</p>

    <div v-if="lifeRun" class="mt-4 space-y-3">
      <p class="text-sm leading-relaxed text-ink-800">
        這一跑：{{ lifeRun.endAge }} 歲資產
        <strong class="tabular-nums whitespace-nowrap">{{ fmtWan(lifeRun.realNetWorth) }}</strong>（今天的物價，名目約 {{ fmtWan(lifeRun.netWorth) }}），
        評分 {{ lifeRun.result.score }} 分（{{ lifeRun.result.rank }}）。
        財務進度占一半，幸福與壓力占一半——分數只是好玩，錢的數字才是重點。
      </p>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-[13px] tabular-nums">
          <thead>
            <tr class="border-b border-[#E3DCCB] text-ink-400">
              <th class="py-2 pr-2 font-medium whitespace-nowrap">年齡</th>
              <th class="py-2 pr-2 font-medium whitespace-nowrap">資產（今天的物價）</th>
              <th class="py-2 font-medium whitespace-nowrap">那年發生什麼事</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in lifeRun.rows" :key="row.age" class="border-t border-[#E3DCCB]">
              <td class="py-2 pr-2 whitespace-nowrap">{{ row.age }} 歲</td>
              <td class="py-2 pr-2 whitespace-nowrap">
                {{ fmtWan(row.realNetWorth) }}
                <span v-if="row.milestone" class="ml-1 text-[11px] font-bold text-[#7A5C1E] whitespace-nowrap">◆ {{ row.milestone }}</span>
              </td>
              <td class="py-2 text-ink-600">{{ row.event }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-[11px] leading-relaxed text-ink-400">
        逐年版先以名目金額算、再換算成今天的物價，和上方平順版同一口徑。再按一次會換一組隨機事件。平順版與逐年版差很多時，代表你的計畫對波折比較敏感，準備金要留厚一點。
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  advanceLifeYear,
  createLifeState,
  getLifeResult,
} from '../../utils/calculators/lifeSimulator';
import {
  computeHeadline,
  toRealValue,
  type LifeUrlParams,
} from '../../utils/calculators/lifeHeadline';
import { resolveLifeParams } from '../../utils/calculators/lifeRoles';

type HousingId = 'own' | 'rent' | 'mortgage';
type FamilyId = 'single' | 'kids';

const housingOptions: { id: HousingId; label: string; delta: number; note: string }[] = [
  { id: 'own', label: '自有住宅', delta: 0, note: '無房租、無房貸支出' },
  { id: 'rent', label: '租屋', delta: 12000, note: '每月租金 12,000 元' },
  { id: 'mortgage', label: '背房貸', delta: 20000, note: '每月房貸 20,000 元' },
];
const familyOptions: { id: FamilyId; label: string; delta: number; note: string }[] = [
  { id: 'single', label: '單身', delta: 0, note: '無育兒支出' },
  { id: 'kids', label: '育兒', delta: 12000, note: '每月育兒支出 12,000 元' },
];

const housing = ref<HousingId>('own');
const family = ref<FamilyId>('single');
const housingNote = computed(
  () => housingOptions.find((o) => o.id === housing.value)?.note ?? '',
);
const familyNote = computed(
  () => familyOptions.find((o) => o.id === family.value)?.note ?? '',
);

const params = ref<LifeUrlParams>(resolveLifeParams(''));
const stale = ref(false);

interface LifeRunRow {
  age: number;
  netWorth: number;
  realNetWorth: number;
  event: string;
  milestone?: string;
}
interface LifeRun {
  endAge: number;
  netWorth: number;
  realNetWorth: number;
  result: ReturnType<typeof getLifeResult>;
  rows: LifeRunRow[];
}
const lifeRun = ref<LifeRun | null>(null);

const fmt = (n: number) =>
  Math.round(Number.isFinite(n) ? n : 0).toLocaleString('zh-TW');
const fmtWan = (n: number) => {
  const v = Number.isFinite(n) ? n : 0;
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v >= 1000000 ? 0 : 1)} 萬元`;
  return `${fmt(v)} 元`;
};

function currentHousingDelta(): number {
  return housingOptions.find((o) => o.id === housing.value)?.delta ?? 0;
}
function currentFamilyDelta(): number {
  return familyOptions.find((o) => o.id === family.value)?.delta ?? 0;
}

function runLife() {
  const p = params.value;
  const startAge = Math.min(80, Math.max(18, Math.round(p.age || 35)));
  const endAge = Math.min(90, Math.max(startAge + 1, Math.round(p.retireAge || 65)));
  const income = Math.max(0, p.monthlyIncome || 0);
  const livingCost = Math.max(
    0,
    income - Math.max(0, p.monthlySave || 0) + currentHousingDelta() + currentFamilyDelta(),
  );
  let state = createLifeState({
    startAge,
    targetAge: endAge,
    monthlyIncome: income,
    monthlyLivingCost: livingCost,
    initialCash: Math.max(0, p.currentAssets || 0),
    initialInvestments: 0,
    annualIncomeGrowth: p.incomeGrowth || 0,
    annualInvestmentReturn: p.annualReturn || 0,
    inflation: p.inflation || 0,
    eventIntensity: 'balanced',
    seed: Math.floor(Math.random() * 1_000_000_000) + 1,
  });
  const headline = computeHeadline({
    age: startAge,
    retireAge: endAge,
    monthlyIncome: income,
    monthlySave: Math.max(0, p.monthlySave || 0),
    currentAssets: Math.max(0, p.currentAssets || 0),
    targetSpend: Math.max(0, p.targetSpend || 0),
    annualReturn: p.annualReturn || 0,
    incomeGrowth: p.incomeGrowth || 0,
    inflation: p.inflation || 0,
    pensionMonthly: Math.max(0, p.pensionMonthly || 0),
  });
  const rows: LifeRunRow[] = [];
  let markedEnough = false;
  while (state.age < endAge) {
    state = advanceLifeYear(state);
    const snap = state.history[state.history.length - 1];
    const yearsPassed = state.age - startAge;
    const realNetWorth = toRealValue(snap.netWorth, yearsPassed, p.inflation || 0);
    let milestone: string | undefined;
    if (!markedEnough && headline.target > 0 && realNetWorth >= headline.target) {
      milestone = '存夠目標';
      markedEnough = true;
    }
    rows.push({
      age: state.age,
      netWorth: snap.netWorth,
      realNetWorth,
      event: state.latestEvent
        ? `${state.latestEvent.label}：${state.latestEvent.detail}`
        : '平順的一年',
      milestone,
    });
  }
  const finalSnap = state.history[state.history.length - 1];
  const finalReal = toRealValue(
    finalSnap.netWorth,
    endAge - startAge,
    p.inflation || 0,
  );
  if (rows.length > 0 && !rows[rows.length - 1].milestone) {
    rows[rows.length - 1].milestone = '退休';
  } else if (rows.length > 0) {
    rows[rows.length - 1].milestone = `${rows[rows.length - 1].milestone}・退休`;
  }
  lifeRun.value = {
    endAge,
    netWorth: finalSnap.netWorth,
    realNetWorth: finalReal,
    result: getLifeResult(state),
    rows,
  };
  stale.value = false;
}

function onParams(event: Event) {
  const detail = (event as CustomEvent<LifeUrlParams>).detail;
  if (!detail) return;
  params.value = { ...detail };
  if (lifeRun.value) stale.value = true;
}

onMounted(() => {
  params.value = resolveLifeParams(window.location.search);
  window.addEventListener('life-simulator-params', onParams);
});
onUnmounted(() => {
  window.removeEventListener('life-simulator-params', onParams);
});
</script>
