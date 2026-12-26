<template>
  <div class="calculator-shell">
    <div class="calculator-card">
      <div class="calc-two-col">
      <div class="space-y-6">
      <!-- Identity Selection -->
      <div>
        <span id="insurance-role-label" class="block text-xs font-semibold text-ink-400 mb-2">投保身分</span>
        <div class="grid grid-cols-3 gap-2" role="group" aria-labelledby="insurance-role-label">
          <button
            v-for="role in roles"
            :key="role.id"
            @click="currentRole = role.id" :aria-pressed="currentRole === role.id"
            class="min-h-[44px] py-2 px-0 text-sm font-bold border-b-2 transition-all whitespace-nowrap"
            :class="
              currentRole === role.id
                ? 'text-ink-800 border-[#A58436]'
                : 'text-ink-400 border-transparent hover:text-ink-600'
            "
          >
            {{ role.label }}
          </button>
        </div>
      </div>

      <!-- Salary Input -->
      <div>
        <label for="fld-2ca33c24" class="block text-xs font-semibold text-ink-400 mb-2">月薪收入</label>
        <div class="relative">
          <input id="fld-2ca33c24"
            type="text" inputmode="decimal"
            v-model.number="salary"
            class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
            placeholder="請輸入月薪"
          />
        </div>
        <p class="text-xs text-ink-400 mt-2 leading-5">
          勞保投保薪資 <span class="font-bold text-ink-500">{{ fmt(result.laborBracket) }}</span> 元・健保投保金額 <span class="font-bold text-ink-500">{{ fmt(result.healthBracket) }}</span> 元<span v-if="currentRole === 'employee'">・勞退提繳工資 <span class="font-bold text-ink-500">{{ fmt(result.pensionBasis) }}</span> 元</span>
        </p>
        <p v-if="!(salary > 0)" class="text-xs text-red-700 mt-1">請輸入月薪，輸入後自動試算保費。</p>
        <p v-else-if="salary < MINIMUM_WAGE" class="text-xs text-red-700 mt-1">低於基本工資 29,500 元：部分工時勞工投保級距不同，本工具以全時最低級距估算，實際以投保單位申報為準。</p>
      </div>

      <!-- Dependents -->
      <div>
        <span id="insurance-dependents-label" class="block text-xs font-semibold text-ink-400 mb-2">健保依附眷口數</span>
        <div class="flex items-center gap-2" role="group" aria-labelledby="insurance-dependents-label">
          <button
            v-for="n in 5"
            :key="n - 1"
            @click="dependents = n - 1" :aria-pressed="dependents === n - 1" :aria-label="`眷屬 ${n - 1} 人`"
            class="flex min-h-[44px] min-w-[44px] items-center justify-center border-b-2 text-sm font-bold transition-all"
            :class="
              dependents === n - 1
                ? 'text-ink-800 border-[#A58436]'
                : 'text-ink-400 border-transparent hover:text-ink-600'
            "
          >
            {{ n - 1 }}
          </button>
        </div>
        <p class="text-[11px] text-ink-400 mt-1">健保超過 3 口以 3 口計算；勞保不受眷口數影響。</p>
      </div>

      </div>
      <!-- Results -->
      <div class="calc-result-col">
      <div class="pt-6 border-t border-[#E3DCCB] grid gap-4 lg:border-t-0 lg:pt-0">
        <!-- Worker Cost -->
        <div class="calculator-subcard">
          <div class="flex justify-between items-end mb-2">
            <h3 class="text-sm font-bold text-ink-600">你每個月要繳</h3>
            <span class="receipt-main-value whitespace-nowrap" aria-live="polite">{{ fmt(result.workerTotal) }}</span>
          </div>
          <div class="space-y-1 text-xs text-ink-400">
            <div class="flex justify-between">
              <span>勞保費</span>
              <span class="whitespace-nowrap">{{ fmt(result.workerLabor) }}</span>
            </div>
            <div class="flex justify-between">
              <span>健保費</span>
              <span class="whitespace-nowrap">{{ fmt(result.workerHealth) }}</span>
            </div>
          </div>
        </div>

        <!-- Company Cost -->
        <div v-if="currentRole === 'employee'" class="calculator-subcard">
          <div class="flex justify-between items-end mb-2">
            <h3 class="text-sm font-bold text-ink-600">老闆每個月要繳</h3>
            <span class="receipt-main-value whitespace-nowrap">{{ fmt(result.employerTotal) }}</span>
          </div>
          <div class="space-y-1 text-xs text-ink-400">
            <div class="flex justify-between">
              <span>勞保費</span>
              <span class="whitespace-nowrap">{{ fmt(result.employerLabor) }}</span>
            </div>
            <div class="flex justify-between">
              <span>健保費</span>
              <span class="whitespace-nowrap">{{ fmt(result.employerHealth) }}</span>
            </div>
            <div class="flex justify-between">
              <span>勞退 (6%)</span>
              <span class="whitespace-nowrap">{{ fmt(result.employerPension) }}</span>
            </div>
          </div>
          <p class="text-[11px] text-ink-400 mt-2">雇主健保費以平均眷口 0.56 人計算（本人加平均眷屬合計 1.56 人），不隨你的實際眷口數變動。</p>
        </div>
      </div>

      <figure
        class="premium-chart"
        role="img"
        :aria-label="premiumChartLabel"
      >
        <figcaption class="premium-chart-heading">
          <div>
            <strong>每個月保費怎麼分</strong>
            <span>依勞保、健保、勞退各自的投保基數計算</span>
          </div>
          <small>元／月</small>
        </figcaption>
        <div v-for="row in premiumChart" :key="row.label" class="premium-chart-row">
          <div class="premium-chart-meta">
            <span>{{ row.label }}</span>
            <strong>{{ fmt(row.total) }}</strong>
          </div>
          <div class="premium-chart-scale" aria-hidden="true">
            <div class="premium-chart-total" :style="{ width: `${row.scale}%` }">
              <i
                v-for="segment in row.segments"
                :key="segment.label"
                :style="{ width: `${segment.percent}%`, background: segment.color }"
                :title="`${segment.label} ${fmt(segment.value)} 元`"
              ></i>
            </div>
          </div>
        </div>
        <div class="premium-chart-legend" aria-hidden="true">
          <span><i class="premium-dot premium-dot-labor"></i>勞保</span>
          <span><i class="premium-dot premium-dot-health"></i>健保</span>
          <span v-if="currentRole === 'employee'"><i class="premium-dot premium-dot-pension"></i>勞退</span>
        </div>
      </figure>
      </div>
      </div>

      <!-- 116 年對照：同月薪、同身分即時重算，逐項差額 -->
      <div class="mt-8">
        <Compare2027Table
          v-model:salary="salary"
          :title="compare2027Title"
          :lead="compare2027Lead"
          :rows="compare2027Rows"
          :footnote="compare2027Footnote"
          :diff-monthly="compare2027NetDiff"
          hero-label="116 年起每月實拿差額（月薪扣保費）"
          :bar2026="compare2027Net2026"
          :bar2027="compare2027Net2027"
          bar-caption="月薪扣保費後對照。"
          :break-even="compare2027BreakEven"
          :share-text="compare2027ShareText"
          :share-url="compare2027ShareUrl"
          :next-links="compare2027NextLinks"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { buildShareUrl, readShareParams } from '../../utils/shareLink';

import { MINIMUM_WAGE } from '../../data/calculators/taiwanInsurance';
import { calculateInsurancePremiums, calculateInsurancePremiums2027 } from '../../utils/calculators/insurance';
import Compare2027Table from './Compare2027Table.vue';

const roles = [
  { id: 'employee', label: '勞工' },
  { id: 'union', label: '工會' },
  { id: 'employer', label: '雇主' },
];
const currentRole = ref('employee');
const salary = ref(35000);
const dependents = ref(0);

const fmt = (n) => (n ? n.toLocaleString('zh-TW') : '0');

const result = computed(() => {
  return calculateInsurancePremiums({
    salary: salary.value || 0,
    role: currentRole.value,
    dependents: dependents.value,
  });
});

// 116 年對照：同月薪、同身分、同眷屬，用 2027 已公告參數重算（健保 57 級草案暫估）
const result2027 = computed(() => calculateInsurancePremiums2027({
  salary: salary.value || 0,
  role: currentRole.value,
  dependents: dependents.value,
}));
const compare2027Title = computed(() => {
  const diff = result2027.value.workerTotal - result.value.workerTotal;
  if (!(salary.value > 0)) return '116 年起，你每月保費變多少';
  if (diff > 0) return `116 年起，你每月多繳 ${fmt(diff)} 元`;
  if (diff < 0) return `116 年起，你每月少繳 ${fmt(Math.abs(diff))} 元`;
  return '116 年起，你每月保費不變';
});
const compare2027Lead = computed(() => {
  if (!(salary.value > 0)) return '輸入月薪，這裡立刻用 116 年新參數重算你的保費，逐項跟現在對照。';
  const diff = result2027.value.workerTotal - result.value.workerTotal;
  const diffText = diff > 0 ? `比現在多 ${fmt(diff)} 元` : diff < 0 ? `比現在少 ${fmt(Math.abs(diff))} 元` : '跟現在一樣';
  return `月薪 ${fmt(salary.value)} 元不變，116 年 1 月起你每月繳 ${fmt(result2027.value.workerTotal)} 元，${diffText}。主因是勞保費率 12.5% 升到 13%（已公告）；健保依健保署 116 年負擔金額表（表頭標草案），分級表正式公告後再核對。`;
});
const compare2027Rows = computed(() => {
  const a = result.value;
  const b = result2027.value;
  const rows = [
    { label: '勞保普通事故（你繳）', note: '費率 11.5% → 12%', v2026: a.workerLaborOrdinary, v2027: b.workerLaborOrdinary },
  ];
  if (currentRole.value === 'employee') {
    rows.push({ label: '就業保險（你繳）', note: '費率 1% 不變', v2026: a.workerLaborEmployment, v2027: b.workerLaborEmployment });
  }
  rows.push(
    { label: '健保（你繳）', note: a.effectiveDependents > 0 ? `含眷屬 ${a.effectiveDependents} 人・116 年草案表` : '116 年草案表', v2026: a.workerHealth, v2027: b.workerHealth },
    { label: '你每月合計', strong: true, v2026: a.workerTotal, v2027: b.workerTotal },
  );
  if (currentRole.value === 'employee') {
    rows.push(
      { label: '雇主勞保＋就保', v2026: a.employerLabor, v2027: b.employerLabor },
      { label: '雇主健保', note: '平均眷口 0.56 人計（合計 1.56 人）', v2026: a.employerHealth, v2027: b.employerHealth },
      { label: '雇主勞退提繳 6%', v2026: a.employerPension, v2027: b.employerPension },
      { label: '老闆每月合計', strong: true, v2026: a.employerTotal, v2027: b.employerTotal },
    );
  }
  return rows;
});
const compare2027Footnote = '116 年參數：最低工資 30,900 元、勞保費率 13%（普通事故 12%＋就保 1%）、勞保分級表剩 10 級（上限 45,800 元），皆已正式公告，2027 年 1 月 1 日生效。健保依健保署 2026 年 12 月 16 日發布的 116 年保險費負擔金額表（12 月 21 日更新、表頭仍標「草案」），分級表正式公告未發布、不寫成定案；就業保險投保上限 50,600 元草案若照案實施，月薪 50,600 元以上每月再多扣約 9 元。工會與雇主身分勞保費率同步由 11.5% 升到 12%。勞保普通事故與就保分開四捨五入（勞保局分擔表算法）。';

// 實拿差額（月薪扣本人保費；工會／雇主身分同口徑）
const compare2027Net2026 = computed(() => Math.max(0, (salary.value || 0) - result.value.workerTotal));
const compare2027Net2027 = computed(() => Math.max(0, (salary.value || 0) - result2027.value.workerTotal));
const compare2027NetDiff = computed(() => compare2027Net2027.value - compare2027Net2026.value);
const compare2027BreakEven = computed(() => {
  const s = Math.round(salary.value || 0);
  if (!(s > 0) || compare2027NetDiff.value >= 0) return null;
  const target = compare2027Net2026.value;
  const netAt = (v) => v - calculateInsurancePremiums2027({
    salary: v, role: currentRole.value, dependents: dependents.value,
  }).workerTotal;
  let lo = s;
  let hi = s + 5000;
  if (netAt(hi) < target) return null;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (netAt(mid) >= target) hi = mid;
    else lo = mid + 1;
  }
  return { needed: lo, extra: lo - s };
});
const compare2027ShareText = computed(() => {
  const diff = compare2027NetDiff.value;
  const diffText = diff < 0 ? `每月少拿 ${fmt(Math.abs(diff))} 元`
    : diff > 0 ? `每月多拿 ${fmt(diff)} 元` : '每月實拿不變';
  return `月薪 ${fmt(salary.value)} 元，116 年起保費每月繳 ${fmt(result2027.value.workerTotal)} 元，${diffText}。勞保 13% 已公告，健保依 116 年負擔金額草案表。`;
});
const compare2027ShareUrl = computed(() => buildShareUrl('/tools/insurance-calculator', [
  { key: 'salary', value: Math.round(salary.value || 0) },
]));
const compare2027NextLinks = computed(() => {
  const s = Math.round(salary.value || 0);
  return [
    { label: '薪資實拿對照', href: `/tools/salary-calculator?salary=${s}` },
    { label: '年終獎金實拿', href: `/tools/year-end-bonus-calculator?salary=${s}` },
    { label: '勞退自提試算', href: `/tools/labor-pension-calculator?salary=${s}` },
  ];
});

// 從其他工具帶月薪參數跳轉進來（?salary=），驗證後套用
onMounted(() => {
  const p = readShareParams(window.location.search, {
    salary: { kind: 'number', min: 0, max: 10000000 },
  });
  if (p.salary !== undefined && p.salary > 0) salary.value = p.salary;
});

const premiumChart = computed(() => {
  const rows = [{
    label: '你每個月要繳',
    total: result.value.workerTotal,
    segments: [
      { label: '勞保', value: result.value.workerLabor, color: '#32c99c' },
      { label: '健保', value: result.value.workerHealth, color: '#72dfba' },
    ],
  }];
  if (currentRole.value === 'employee') {
    rows.push({
      label: '老闆每個月要繳',
      total: result.value.employerTotal,
      segments: [
        { label: '勞保', value: result.value.employerLabor, color: '#32c99c' },
        { label: '健保', value: result.value.employerHealth, color: '#72dfba' },
        { label: '勞退', value: result.value.employerPension, color: '#e8b26f' },
      ],
    });
  }
  const maximum = Math.max(1, ...rows.map((row) => row.total));
  return rows.map((row) => ({
    ...row,
    scale: Math.max(3, row.total / maximum * 100),
    segments: row.segments.map((segment) => ({
      ...segment,
      percent: row.total > 0 ? segment.value / row.total * 100 : 0,
    })),
  }));
});
const premiumChartLabel = computed(() => `每月保費分攤：${premiumChart.value.map((row) => `${row.label} ${fmt(row.total)} 元`).join('、')}`);
</script>

<style scoped>
.premium-chart{border:0;border-top:1px solid #E3DCCB;border-radius:0;background:transparent;padding:1rem 0 0;color:#1C1B1A;box-shadow:none}
.premium-chart-heading,.premium-chart-meta{display:flex;align-items:flex-end;justify-content:space-between;gap:1rem}.premium-chart-heading{margin-bottom:1rem}.premium-chart-heading strong,.premium-chart-heading span{display:block}.premium-chart-heading strong{font-size:.82rem;color:#1C1B1A}.premium-chart-heading span{margin-top:.18rem;color:#5C665D;font-size:.65rem}.premium-chart-heading small{color:#A58436;font-size:.62rem}.premium-chart-row+.premium-chart-row{margin-top:.85rem}.premium-chart-meta span{color:#5C665D;font-size:.68rem}.premium-chart-meta strong{font-size:.78rem;color:#1C1B1A}.premium-chart-scale{height:.7rem;margin-top:.35rem;overflow:hidden;border-radius:999px;background:#E3DCCB}.premium-chart-total{display:flex;height:100%;min-width:3px;overflow:hidden;border-radius:inherit;transition:width .25s ease}.premium-chart-total i{display:block;height:100%;min-width:1px;transition:width .25s ease}.premium-chart-total i+i{border-left:2px solid #FDFCF8}.premium-chart-legend{display:flex;flex-wrap:wrap;gap:.8rem;margin-top:.9rem;padding-top:.75rem;border-top:1px solid #E3DCCB}.premium-chart-legend span{display:flex;align-items:center;gap:.3rem;color:#5C665D;font-size:.62rem}.premium-dot{width:.42rem;height:.42rem;border-radius:999px}.premium-dot-labor{background:#32c99c}.premium-dot-health{background:#72dfba}.premium-dot-pension{background:#e8b26f}
</style>
