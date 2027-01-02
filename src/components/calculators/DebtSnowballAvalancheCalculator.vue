<template>
  <div class="calculator-shell">
    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機置頂，主數字＝雪崩比雪球省下的利息 -->
      <aside class="order-1 lg:order-2">
        <div class="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
          <template v-if="hasDebt">
            <p class="text-sm font-medium text-ink-500">雪崩比雪球省下的利息</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">{{ fmtMoney(result.interestSaved) }}</span>
            </div>
            <p class="mt-2 text-sm leading-relaxed text-ink-500">{{ verdictText }}</p>

            <div v-if="result.snowball.exceededLimit || result.avalanche.exceededLimit" class="mt-4 border-l-2 border-amber-600 bg-amber-50 px-3 py-3">
              <p class="text-sm font-semibold text-amber-800">最低應繳付不出利息，債務越滾越大</p>
              <p class="mt-1 text-xs leading-relaxed text-amber-800/80">照現在的月付，600 個月也還不完。請提高每月還款，或找往來銀行談協商；債務壓力大，可向法律扶助基金會諮詢。</p>
            </div>
            <p v-else-if="growingNames.length" class="mt-4 border-l-2 border-amber-600 bg-amber-50 px-3 py-3 text-xs leading-relaxed text-amber-800">
              「{{ growingNames.join('」「') }}」每月最低應繳付不出當月利息，單靠最低應繳餘額會越滾越大，現在是靠多還金額才壓得下來。
            </p>

            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">雪球總利息</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.snowball.exceededLimit ? '還不清' : fmtMoney(result.snowball.totalInterest) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">雪崩總利息</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.avalanche.exceededLimit ? '還不清' : fmtMoney(result.avalanche.totalInterest) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">雪球總還款月數</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ monthsText(result.snowball.months, result.snowball.exceededLimit) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">雪崩總還款月數</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ monthsText(result.avalanche.months, result.avalanche.exceededLimit) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">第一筆還清時間差</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ firstPayoffText }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">每月總還款（最低應繳合計＋多還）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(monthlyBudget) }}</span>
              </div>
            </div>

            <div class="mt-6 border-t border-paper-300 pt-5">
              <p class="text-sm font-semibold text-ink-700">各筆還清月份</p>
              <div class="mt-3 overflow-x-auto">
                <table class="w-full text-sm border-collapse">
                  <thead>
                    <tr class="border-b border-paper-300 text-left text-ink-400">
                      <th class="py-2 pr-3 font-medium">債務</th>
                      <th class="py-2 pr-3 font-medium whitespace-nowrap">雪球</th>
                      <th class="py-2 font-medium whitespace-nowrap">雪崩</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-paper-200 text-ink-600">
                    <tr v-for="debt in activeDebts" :key="debt.origIndex">
                      <td class="py-2 pr-3">
                        {{ debt.name }}
                        <span class="block text-xs text-ink-400"><span class="whitespace-nowrap">{{ fmtMoney(debt.balance) }}</span> · {{ fmtRate(debt.annualRate) }}</span>
                      </td>
                      <td class="py-2 pr-3 whitespace-nowrap tabular-nums">{{ payoffText(result.snowball.payoffMonths[debt.origIndex]) }}</td>
                      <td class="py-2 whitespace-nowrap tabular-nums">{{ payoffText(result.avalanche.payoffMonths[debt.origIndex]) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="mt-3 text-xs leading-relaxed text-ink-400">雪球順序：{{ result.snowballOrder.join(' → ') }}；雪崩順序：{{ result.avalancheOrder.join(' → ') }}。</p>
              <p v-if="result.identical" class="mt-2 text-xs leading-relaxed text-ink-400">{{ identicalReason }}</p>
              <button v-if="!isSameResultPreset" type="button" class="mt-3 inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline" @click="applySameResultPreset">換一組兩法結果相同的範例 →</button>
              <button v-else type="button" class="mt-3 inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline" @click="applyDefaultPreset">回到預設範例 →</button>
            </div>
          </template>
          <template v-else>
            <p class="text-sm font-medium text-ink-500">還沒有債務</p>
            <p class="mt-2 text-sm leading-relaxed text-ink-500">至少填一筆餘額大於 0 的債務，兩種還法才有得比。</p>
          </template>

          <div class="mt-6 flex flex-wrap gap-x-4 gap-y-1 border-t border-paper-300 pt-5">
            <a href="/tools/debt-consolidation-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">債務整合試算 →</a>
            <a href="/tools/personal-loan-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">信貸試算 →</a>
          </div>

          <div v-if="hasDebt" class="mt-3">
            <SnapshotButton tool-name="債務雪球 vs 雪崩試算" :metrics="snapshotMetrics" />
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">試算假設：利率固定不變、每月準時繳款、不新增消費；實際利息以各家帳單為準。債務壓力大，請找往來銀行談協商，或向法律扶助基金會諮詢。</p>
        </div>
      </aside>

      <!-- 輸入 -->
      <div class="order-2 lg:order-1">
        <p class="text-sm leading-relaxed text-ink-500">以下為範例數字，請改成你帳單上的條件。沒有的筆數留 0 即可。</p>
        <section class="mt-6">
          <h3 class="calculator-section-title">01 債務（最多 4 筆）</h3>
          <div v-for="(debt, index) in debts" :key="index" class="mt-5">
            <div>
              <label :for="`ds-name-${index}`" class="calculator-label">第 {{ index + 1 }} 筆名稱</label>
              <input :id="`ds-name-${index}`" v-model="debt.name" type="text" class="input-clean min-h-[44px]" />
            </div>
            <div class="mt-3 grid gap-4 sm:grid-cols-3">
              <div>
                <label :for="`ds-balance-${index}`" class="calculator-label">餘額（元）</label>
                <input :id="`ds-balance-${index}`" v-model="debt.balance" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
              </div>
              <div>
                <label :for="`ds-rate-${index}`" class="calculator-label">年利率（%）</label>
                <input :id="`ds-rate-${index}`" v-model.number="debt.annualRate" type="number" min="0" max="100" step="0.1" class="input-clean min-h-[44px]" />
              </div>
              <div>
                <label :for="`ds-min-${index}`" class="calculator-label">每月最低應繳（元）</label>
                <input :id="`ds-min-${index}`" v-model="debt.minPayment" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
              </div>
            </div>
            <p v-if="index === 0" class="mt-1.5 text-xs leading-relaxed text-ink-400">15% 是信用卡循環利率法定上限，不是你的實際利率；實際利率看帳單。</p>
          </div>
          <p class="mt-3 text-xs leading-relaxed text-ink-400">最低應繳各家算法不同，以帳單為準；卡債最低應繳不是固定月付，請填你預計每月實際還款金額。</p>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 每月可多還金額</h3>
          <div class="mt-4">
            <label for="ds-extra" class="calculator-label">每月可多還金額（元）</label>
            <input id="ds-extra" v-model="extraPayment" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
            <p class="mt-1.5 text-xs leading-relaxed text-ink-400">多還的錢與還清後釋出的月付，會自動滾進下一筆目標債務。每月可多還 0 元時，兩種方法可能只差在還清後釋出的月付流向。</p>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import { compareSnowballAvalanche, type SnowballDebtInput } from '../../utils/calculators/debtSnowball';
import { normalizeMoneyField, normalizeMoneyRef } from '../../utils/moneyInput';

const defaultDebts = (): SnowballDebtInput[] => ([
  { name: '信用卡循環', balance: 150000, annualRate: 15, minPayment: 3000 },
  { name: '信用貸款', balance: 60000, annualRate: 8, minPayment: 5000 },
  { name: '車貸', balance: 300000, annualRate: 5, minPayment: 8000 },
  { name: '其他債務', balance: 0, annualRate: 0, minPayment: 0 },
]);

const sameResultDebts = (): SnowballDebtInput[] => ([
  { name: '信用卡循環', balance: 80000, annualRate: 15, minPayment: 3000 },
  { name: '信用貸款', balance: 200000, annualRate: 8, minPayment: 5000 },
  { name: '車貸', balance: 300000, annualRate: 5, minPayment: 8000 },
  { name: '其他債務', balance: 0, annualRate: 0, minPayment: 0 },
]);

const debts = ref<SnowballDebtInput[]>(defaultDebts());
const extraPayment = ref(5000);
// 金額欄千分位逗號不截斷（2027-01-02 巡檢第 6 組）
normalizeMoneyRef(extraPayment);
for (const debt of debts.value) for (const k of ['balance', 'minPayment'] as const) normalizeMoneyField(debt, k);

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

// 保留原始編號：payoffMonths 依原始輸入順序，清掉前面筆數時表格才不會錯位
const activeDebts = computed(() =>
  debts.value
    .map((debt, origIndex) => ({ ...debt, origIndex }))
    .filter((debt) => num(debt.balance) > 0),
);
const hasDebt = computed(() => activeDebts.value.length > 0);

const result = computed(() =>
  compareSnowballAvalanche(
    debts.value.map((debt) => ({
      name: debt.name.trim() || '未命名債務',
      balance: num(debt.balance),
      annualRate: num(debt.annualRate),
      minPayment: num(debt.minPayment),
    })),
    num(extraPayment.value),
  ),
);

// 只計餘額＞0 的筆數，與模擬引擎的每月預算一致（已清債務的最低應繳不算）
const monthlyBudget = computed(() =>
  debts.value
    .filter((debt) => num(debt.balance) > 0)
    .reduce((sum, debt) => sum + Math.max(0, num(debt.minPayment)), 0) + Math.max(0, num(extraPayment.value)),
);

const growingNames = computed(() => {
  const names = new Set([...result.value.snowball.growingDebts, ...result.value.avalanche.growingDebts]);
  return [...names];
});

const ordersSame = computed(() =>
  result.value.snowballOrder.join('|') === result.value.avalancheOrder.join('|'),
);

const identicalReason = computed(() => {
  if (activeDebts.value.length <= 1) return '只有一筆債務，順序沒有差別，兩種方法算出來一樣。';
  if (ordersSame.value) return '這個組合裡，餘額最小的剛好也是利率最高的，兩種方法排出的順序相同，結果一樣。';
  return '兩種方法順序不同，但算出來一樣。';
});

const verdictText = computed(() => {
  if (result.value.snowball.exceededLimit || result.value.avalanche.exceededLimit) {
    return '照現在的月付還不完，先看下面警告。';
  }
  if (result.value.identical) {
    return '兩種方法算出來一模一樣。想看兩邊分叉，換一組範例試試。';
  }
  const gap = result.value.firstPayoffGapMonths;
  const gapText = gap > 0
    ? `雪球第一筆比雪崩早 ${gap} 個月還清`
    : gap < 0
      ? `雪崩第一筆比雪球早 ${-gap} 個月還清`
      : '兩邊第一筆還清時間相同';
  return `雪崩總利息最少，但 ${gapText}——想快點看到一筆歸零選雪球，想總利息最少選雪崩。`;
});

const firstPayoffText = computed(() => {
  if (result.value.snowball.exceededLimit || result.value.avalanche.exceededLimit) return '—';
  const gap = result.value.firstPayoffGapMonths;
  if (gap > 0) return `雪球早 ${gap} 個月`;
  if (gap < 0) return `雪崩早 ${-gap} 個月`;
  return '相同';
});

const fmtMoney = (value: number) => `${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')} 元`;
const fmtRate = (value: number) => `${(Number.isFinite(value) ? value : 0).toFixed(1)}%`;
const payoffText = (month: number | null) => (month === null ? '還不清' : `第 ${month} 個月`);
const monthsText = (months: number, exceeded: boolean) => (exceeded ? '超過 600 個月' : `${months} 個月`);

const isSameResultPreset = computed(() =>
  JSON.stringify(debts.value) === JSON.stringify(sameResultDebts()) && num(extraPayment.value) === 5000,
);

const applySameResultPreset = () => { debts.value = sameResultDebts(); extraPayment.value = 5000; for (const debt of debts.value) for (const k of ['balance', 'minPayment'] as const) normalizeMoneyField(debt, k); };
const applyDefaultPreset = () => { debts.value = defaultDebts(); extraPayment.value = 5000; for (const debt of debts.value) for (const k of ['balance', 'minPayment'] as const) normalizeMoneyField(debt, k); };

const snapshotMetrics = computed(() => [
  { label: '雪崩省下利息', value: fmtMoney(result.value.interestSaved) },
  { label: '雪球總利息', value: fmtMoney(result.value.snowball.totalInterest) },
  { label: '雪崩總利息', value: fmtMoney(result.value.avalanche.totalInterest) },
  { label: '總還款月數', value: `${result.value.avalanche.months} 個月` },
  { label: '第一筆還清差', value: firstPayoffText.value },
]);
</script>
