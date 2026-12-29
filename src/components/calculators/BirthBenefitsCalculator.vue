<template>
  <div class="calculator-shell">
    <div class="calculator-card">
      <div class="calc-two-col">
      <div>
      <div class="grid gap-5">
        <div>
          <label for="bb-salary" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">媽媽月薪（稅前，NT$）</label>
          <input id="bb-salary" type="text" inputmode="decimal" v-model="salary"
            class="w-full bg-paper-50 border border-ink-100 rounded-lg py-3 px-4 text-ink-800 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all" />
          <div class="quick-chips" role="group" aria-label="媽媽月薪快速選">
            <button v-for="v in [30900, 40000, 50000, 60000]" :key="v" type="button" class="quick-chip" :aria-pressed="salary === v" @click="salary = v">{{ v.toLocaleString() }}</button>
          </div>
          <p class="mt-1.5 text-[11px] text-ink-400">
            對應投保級距 ${{ fmt(resolved.averageSalary) }}，生育給付和留停津貼用這個級距算。
            <span v-if="resolved.capped" class="font-medium text-[#B3261E]">投保薪資上限 45,800 元，已按上限計算。</span>
          </p>
        </div>

        <div>
          <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">這一胎幾個寶寶</p>
          <div class="flex gap-1.5" role="group" aria-label="胎數">
            <button v-for="b in 3" :key="b" type="button" @click="babies = b"
              :class="babies === b ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
              class="min-h-[44px] flex-1 rounded-lg px-1 py-2 text-sm font-semibold transition">{{ b === 1 ? '單胎' : b === 2 ? '雙胞胎' : '三胞胎' }}</button>
          </div>
        </div>

        <div>
          <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">產假休多久</p>
          <div class="flex gap-1.5" role="group" aria-label="產假制度">
            <button type="button" @click="system = '2026'"
              :class="system === '2026' ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
              class="min-h-[44px] flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition">2026 年生・8 週</button>
            <button type="button" @click="system = '2027'"
              :class="system === '2027' ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
              class="min-h-[44px] flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition">2027 年起・14 週新制</button>
          </div>
          <p class="mt-1.5 text-[11px] text-ink-400">產假 14 週 2027 年 1 月 1 日起施行；2027 年 1 月 1 日當天 8 週還沒休完的，產假直接變 14 週。</p>
        </div>

        <div>
          <label class="flex min-h-[44px] items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" v-model="tenure" class="accent-[#1D4B34]" />
            在這家公司任職滿 6 個月（產假薪水全薪；未滿依法減半）
          </label>
        </div>

        <div>
          <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">媽媽育嬰留停請幾個月</p>
          <div class="flex gap-1.5" role="group" aria-label="媽媽留停月數">
            <button v-for="m in 7" :key="m - 1" type="button" @click="selfMonths = m - 1"
              :class="selfMonths === m - 1 ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
              class="min-h-[44px] flex-1 rounded-lg px-1 py-2 text-sm font-semibold transition">{{ m - 1 }} 月</button>
          </div>
          <p class="mt-1.5 text-[11px] text-ink-400">留停津貼是投保薪資的 8 成（就保 6 成＋政府加發 2 成），每人最長領 6 個月；2027 新制雙親各領滿 6 個月，可各再領 3 個月。</p>
        </div>

        <div>
          <label class="flex min-h-[44px] items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" v-model="bothParents" class="accent-[#1D4B34]" />
            配偶也會請育嬰留停
          </label>
        </div>

        <template v-if="bothParents">
          <div>
            <label for="bb-spouse-salary" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">配偶月薪（稅前，NT$）</label>
            <input id="bb-spouse-salary" type="text" inputmode="decimal" v-model="spouseSalary"
              class="w-full bg-paper-50 border border-ink-100 rounded-lg py-3 px-4 text-ink-800 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all" />
            <p class="mt-1.5 text-[11px] text-ink-400">對應投保級距 ${{ fmt(spouseResolved.averageSalary) }}，每月領 ${{ fmt(result.spouseLeaveMonthly) }}。</p>
          </div>
          <div>
            <p class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">配偶留停請幾個月</p>
            <div class="flex gap-1.5" role="group" aria-label="配偶留停月數">
              <button v-for="m in 6" :key="m" type="button" @click="spouseMonths = m"
                :class="spouseMonths === m ? 'bg-[#1D4B34] text-white' : 'bg-paper-50 text-ink-600 border border-ink-100'"
                class="min-h-[44px] flex-1 rounded-lg px-1 py-2 text-sm font-semibold transition">{{ m }} 月</button>
            </div>
          </div>
        </template>
      </div>
      </div>

      <div class="calc-result-col">
      <div class="calculator-subcard md:p-6" aria-live="polite">
        <div class="text-center mb-6">
          <p class="text-xs text-ink-400 font-bold uppercase tracking-wider mb-2">三筆錢合計</p>
          <p class="receipt-main-value" data-mobile-result="三筆錢合計">
            <span class="text-2xl text-ink-400 align-top mr-1">$</span>{{ fmt(result.grandTotal) }}
          </p>
          <p class="mt-2 text-xs text-ink-400">生育給付＋產假薪水＋留停津貼，一次看完</p>
        </div>

        <dl class="grid gap-2 text-sm">
          <div class="flex items-baseline justify-between gap-3">
            <dt class="text-ink-500">① 生育給付＋補助（{{ result.babies === 1 ? '單胎' : result.babies + ' 胎' }}）</dt>
            <dd class="font-bold text-ink-800">${{ fmt(result.birthTotal) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 pl-4">
            <dt class="text-ink-400 text-[13px]">勞保生育給付（投保薪資 2 個月）</dt>
            <dd class="text-ink-600">${{ fmt(result.maternityBenefit) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 pl-4">
            <dt class="text-ink-400 text-[13px]">政府補助補到每胎 10 萬</dt>
            <dd class="text-ink-600">${{ fmt(result.birthSubsidy) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 border-t border-[#E3DCCB] pt-2">
            <dt class="text-ink-500">② 產假薪水（{{ result.maternityWeeks }} 週{{ tenure ? '全薪' : '半薪' }}）</dt>
            <dd class="font-bold text-ink-800">${{ fmt(result.maternityPay) }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-3 border-t border-[#E3DCCB] pt-2">
            <dt class="text-ink-500">③ 媽媽留停津貼（每月 ${{ fmt(result.leaveMonthly) }} × {{ result.leaveMonths }} 月）</dt>
            <dd class="font-bold text-ink-800">${{ fmt(result.leaveTotal) }}</dd>
          </div>
          <div v-if="bothParents" class="flex items-baseline justify-between gap-3">
            <dt class="text-ink-500">配偶留停津貼（每月 ${{ fmt(result.spouseLeaveMonthly) }} × {{ spouseMonths }} 月）</dt>
            <dd class="font-bold text-ink-800">${{ fmt(result.spouseLeaveTotal) }}</dd>
          </div>
        </dl>

        <p v-if="result.monthlyShortfall > 0 && selfMonths > 0" class="mt-5 border-t border-[#E3DCCB] pt-4 text-[13px] leading-6 text-ink-500">
          請留停的月份，每月領 ${{ fmt(result.leaveMonthly) }}，比上班月薪少 <strong class="text-ink-800">${{ fmt(result.monthlyShortfall) }}</strong>。育兒津貼每月 5,000 元起可以同時領，能補一部分。
        </p>

        <div class="mt-5">
          <ResultCardShare :card="cardData" filename="taicalc-birth-benefits.png" tool="birth-benefits" />
        </div>
        <SnapshotButton
          tool-name="生小孩三筆錢"
          :href="restoreHref"
          :input-summary="inputSummary"
          :metrics="snapshotMetrics"
        />
        <ResultExplainShare
          tool-name="生小孩三筆錢"
          :input-summary="inputSummary"
          :metrics="snapshotMetrics"
          formula="三筆錢＝生育給付＋政府補助（每胎補足 10 萬）＋產假薪水＋育嬰留停津貼（投保薪資 8 成）。"
          :assumptions="['產假薪水以月薪÷30×產假日數估算，任職滿 6 個月全薪、未滿半薪。']"
          source-label="勞動部（勞工生育補助要點）"
          source-href="https://www.mol.gov.tw/1607/28162/28472/28474/86878/86914/"
          source-note="實際金額以勞保局核定與公司工資計算為準"
        />
        <p class="mt-4 text-xs leading-5 text-ink-400">金額為試算，實際以勞保局核定與公司工資計算為準。產假薪水以月薪÷30×產假日數估算。</p>
      </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import ResultCardShare from '../ResultCardShare.vue';
import SnapshotButton from '../SnapshotButton.vue';
import ResultExplainShare from '../ResultExplainShare.vue';
import { calculateBirthBenefits } from '../../utils/calculators/birthBenefits';
import { resolveAverageInsuredSalary } from '../../utils/calculators/parentalLeaveBenefit';
import { buildShareUrl, readShareParams } from '../../utils/shareLink';
import { normalizeMoneyRef } from '../../utils/moneyInput';

const salary = ref(45800);
const spouseSalary = ref(36300);
// 千分位逗號不截斷（2026-12-29 巡檢第8組：填 45,800 被當 45 元）
for (const r of [salary, spouseSalary]) normalizeMoneyRef(r);
const babies = ref(1);
const system = ref('2027');
const tenure = ref(true);
const selfMonths = ref(6);
const spouseMonths = ref(6);
const bothParents = ref(false);

onMounted(() => {
  const p = readShareParams(window.location.search, {
    salary: { kind: 'number', min: 1, max: 10000000 },
    babies: { kind: 'int', min: 1, max: 3 },
    sys: { kind: 'enum', allowed: ['2026', '2027'] },
    tenure: { kind: 'bool' },
    sm: { kind: 'int', min: 0, max: 6 },
    both: { kind: 'bool' },
    sps: { kind: 'number', min: 0, max: 10000000 },
    spm: { kind: 'int', min: 1, max: 6 },
  });
  if (p.salary !== undefined) salary.value = Number(p.salary);
  if (p.babies !== undefined) babies.value = Number(p.babies);
  if (p.sys !== undefined) system.value = String(p.sys);
  if (p.tenure !== undefined) tenure.value = Boolean(p.tenure);
  if (p.sm !== undefined) selfMonths.value = Number(p.sm);
  if (p.both !== undefined) bothParents.value = Boolean(p.both);
  if (p.sps !== undefined) spouseSalary.value = Number(p.sps);
  if (p.spm !== undefined) spouseMonths.value = Number(p.spm);
});

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('zh-TW');
const num = (v) => Math.max(Number(v) || 0, 0);

const resolved = computed(() => resolveAverageInsuredSalary({ mode: 'salary', salary: num(salary.value) }));
const spouseResolved = computed(() => resolveAverageInsuredSalary({ mode: 'salary', salary: num(spouseSalary.value) }));

const result = computed(() => calculateBirthBenefits({
  monthlySalary: num(salary.value),
  averageInsuredSalary: resolved.value.averageSalary,
  babies: babies.value,
  tenureOver6Months: tenure.value,
  maternitySystem: system.value,
  selfLeaveMonths: selfMonths.value,
  spouse: bothParents.value
    ? { averageInsuredSalary: spouseResolved.value.averageSalary, months: spouseMonths.value }
    : null,
}));

const restoreHref = computed(() => {
  const entries = [
    { key: 'salary', value: Math.round(num(salary.value)) },
    { key: 'babies', value: babies.value },
    { key: 'sys', value: system.value },
    { key: 'tenure', value: tenure.value ? 1 : 0 },
    { key: 'sm', value: selfMonths.value },
    { key: 'both', value: bothParents.value ? 1 : 0 },
  ];
  if (bothParents.value) {
    entries.push(
      { key: 'sps', value: Math.round(num(spouseSalary.value)) },
      { key: 'spm', value: spouseMonths.value },
    );
  }
  return buildShareUrl('/tools/birth-benefits-calculator', entries, { origin: '' });
});

const inputSummary = computed(() => {
  const babyText = babies.value === 1 ? '單胎' : babies.value === 2 ? '雙胞胎' : '三胞胎';
  const sysText = system.value === '2027' ? '2027新制14週' : '2026年8週';
  const parts = [
    `媽媽月薪 $${fmt(salary.value)}`,
    babyText,
    `${sysText}${tenure.value ? '全薪' : '半薪'}`,
    `媽媽留停 ${selfMonths.value} 月`,
  ];
  if (bothParents.value) {
    parts.push(`配偶月薪 $${fmt(spouseSalary.value)}・留停 ${spouseMonths.value} 月`);
  }
  return parts.join('・');
});

const snapshotMetrics = computed(() => [
  { label: '三筆錢合計', value: `$${fmt(result.value.grandTotal)}` },
  { label: '生育給付＋補助', value: `$${fmt(result.value.birthTotal)}` },
  { label: `產假薪水（${result.value.maternityWeeks}週）`, value: `$${fmt(result.value.maternityPay)}` },
  {
    label: bothParents.value ? '雙親留停津貼' : `留停津貼（${result.value.leaveMonths}月）`,
    value: `$${fmt(result.value.leaveTotal + result.value.spouseLeaveTotal)}`,
  },
]);

const cardData = computed(() => ({
  toolName: '生小孩三筆錢',
  mainLabel: '三筆錢合計',
  mainValue: `$${fmt(result.value.grandTotal)}`,
  details: [
    { label: '生育給付＋補助', value: `$${fmt(result.value.birthTotal)}` },
    { label: `產假薪水（${result.value.maternityWeeks} 週）`, value: `$${fmt(result.value.maternityPay)}` },
    { label: `留停津貼（${result.value.leaveMonths} 個月）`, value: `$${fmt(result.value.leaveTotal + result.value.spouseLeaveTotal)}` },
  ],
}));
</script>
