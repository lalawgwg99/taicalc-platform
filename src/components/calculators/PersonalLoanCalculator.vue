<template>
  <div class="calculator-shell">
    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機置頂，主數字＝每月還款 -->
      <aside class="order-1 lg:order-2">
        <div class="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
          <template v-if="mode === 'new'">
            <p class="text-sm font-medium text-ink-500">{{ result.graceMonths > 0 ? `第 ${result.graceMonths + 1} 個月起每月還款` : '每月還款' }}</p>
            <p class="mt-1 text-xs text-ink-400">本息攤還，每月固定金額{{ result.monthlyFee > 0 ? '（另加帳管費）' : '' }}</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">{{ fmtMoney(result.payment) }}</span>
              <span class="ml-1 text-sm text-ink-500">/ 月</span>
            </div>
            <p v-if="result.graceMonths > 0" class="mt-2 text-sm text-ink-500">
              前 {{ result.graceMonths }} 個月只繳息，每月 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.gracePayment) }}</span>；第 {{ result.graceMonths + 1 }} 個月起本息攤還，每月如上。
            </p>
            <p v-if="result.monthlyFee > 0" class="mt-2 text-sm text-ink-500">
              含帳管費每月實際支出 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.monthlyOutflow) }}</span>
            </p>

            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總費用年百分率（APR）</span>
                <span class="whitespace-nowrap text-xl font-bold text-ink-800 tabular-nums">{{ result.hasLoan && !result.aprInvalid ? fmtPercent(result.apr) : '—' }}</span>
              </div>
              <p v-if="result.aprInvalid" class="text-xs leading-relaxed text-amber-800">
                開辦費已等於或超過貸款金額，實際撥付為 0，無法計算 APR。這種方案等於沒拿到錢還要還本息，不要借。
              </p>
              <p v-else class="text-xs leading-relaxed text-ink-400">
                <template v-if="result.totalFees > 0">
                  名目利率 {{ fmtPercent(result.annualRate) }}，加計費用後真實成本 {{ fmtPercent(result.apr) }}；比較不同方案看這個數字，不要只看廣告利率。
                </template>
                <template v-else>沒有費用時 APR 等於名目利率；填入開辦費或帳管費後，APR 會把費用攤進去。</template>
              </p>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總利息</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalInterest) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">費用合計（開辦費＋帳管費）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalFees) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總成本（利息＋費用）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalCost) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總支出（本金＋總成本）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalPaid) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">實際撥付（扣開辦費後）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.netProceeds) }}</span>
              </div>
            </div>
          </template>

          <template v-else>
            <p class="text-sm font-medium text-ink-500">整合後每月還款</p>
            <p class="mt-1 text-xs text-ink-400">以新信貸一次清償現有負債後的月付</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">{{ consolidation.newTermValid ? fmtMoney(consolidation.newPayment) : '—' }}</span>
              <span class="ml-1 text-sm text-ink-500">/ 月</span>
            </div>
            <p v-if="!consolidation.newTermValid" class="mt-2 text-sm font-medium text-amber-800">請輸入整合後期數（至少 1 期），整合後月付與總成本才會算出來。</p>
            <p class="mt-2 text-sm text-ink-500">
              目前每月合計 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(consolidation.currentPayment) }}</span>
              <template v-if="consolidation.balance > 0">
                ，整合後{{ consolidation.monthlySavings > 0 ? '每月少付' : consolidation.monthlySavings < 0 ? '每月多付' : '月付相同' }}
                <span v-if="consolidation.monthlySavings !== 0" class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(Math.abs(consolidation.monthlySavings)) }}</span>
              </template>
            </p>

            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">不整合的總利息</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(consolidation.currentInterest) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">整合後總成本（利息＋開辦費）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ consolidation.newTermValid ? fmtMoney(consolidation.newCosts) : '—' }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總成本差異</span>
                <span class="whitespace-nowrap text-lg font-bold tabular-nums" :class="consolidation.savesTotal ? 'text-brand-700' : 'text-amber-700'">
                  {{ consolidation.balance > 0 && consolidation.newTermValid ? (consolidation.savesTotal ? `省 ${fmtMoney(Math.abs(consolidation.totalCostDiff))}` : `多付 ${fmtMoney(consolidation.totalCostDiff)}`) : '—' }}
                </span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">整合後 APR</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ consolidation.balance > 0 && consolidation.newTermValid && !consolidation.newAprInvalid ? fmtPercent(consolidation.newApr) : '—' }}</span>
              </div>
              <p v-if="consolidation.newAprInvalid" class="text-xs leading-relaxed text-amber-800">開辦費已等於或超過整合金額，實際撥付為 0，無法計算 APR。</p>
              <p v-if="consolidation.monthlyDownButCostUp" class="text-xs leading-relaxed text-amber-800">
                注意：月付變低只是因為期數拉長，總成本反而更高。月付變低可能只是拉長期數，總利息才是真成本。
              </p>
              <p v-else-if="consolidation.balance > 0" class="text-xs leading-relaxed text-ink-400">
                判斷整合划不划算看總成本，不要只看月付：月付變低可能只是拉長期數，總利息才是真成本。
              </p>
              <ul v-if="consolidation.impliedRates.length" class="space-y-1 text-xs leading-relaxed text-ink-500">
                <li v-for="item in consolidation.impliedRates" :key="item.index">
                  第 {{ item.index + 1 }} 筆負債推算年利率約 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtPercent(item.rate) }}</span>
                </li>
              </ul>
              <p v-if="consolidation.hasBroken" class="text-xs leading-relaxed text-amber-800">
                有一筆負債的月付×期數小於餘額，數字可能填錯，該筆已排除計算，請檢查餘額、月付與剩餘期數。
              </p>
            </div>
          </template>

          <!-- 分潤版位：合作洽談中興趣記錄（比照電費頁：無假連結、揭露文、核准後換真連結） -->
          <div class="mt-6 border-t border-paper-300 pt-5" ref="affiliateSection">
            <p class="text-sm font-semibold text-ink-700">下一步：拿試算結果去比價</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">以下為推廣連結，透過連結申辦我們可能獲得分潤，不影響你的利率與費用；服務為貸款顧問／媒合諮詢，非銀行方案，不保證核貸或利率，實際條件以金融機構審核與契約為準。</p>
            <div class="mt-3" data-affiliate-section="personal_loan_result">
              <component :is="slotTag" v-bind="slotAttrs"
                class="block w-full text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                data-affiliate-slot data-partner-id="loan-consult" data-partner-placement="personal_loan_result"
                data-offer-type="loan" :data-partner-status="AFFILIATE_LINKS.loanConsult ? 'active' : 'pending'"
                @click="onSlotClick">
                <span class="block text-sm font-semibold text-ink-700">貸款顧問免費諮詢</span>
                <span class="mt-1 block text-xs leading-relaxed text-ink-500">把金額、期數與可接受月付給顧問免費評估方案；比較時記得看總費用年百分率（APR），不要只看廣告利率。實際利率與核貸以銀行審核為準，本站不保證核貸。</span>
                <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>{{ badgeText }}</span>
              </component>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-4 gap-y-1">
            <a href="/tools/debt-consolidation-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">多筆債務逐筆比較 →</a>
            <a href="/tools/car-cost-calculator?mode=loan" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">車貸試算 →</a>
            <a href="/tools/mortgage-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">房貸試算 →</a>
            <a href="/tools/mortgage-calculator?mode=refinance" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">房貸轉貸損益 →</a>
          </div>

          <div class="mt-3">
            <SnapshotButton tool-name="信貸試算" :metrics="snapshotMetrics" />
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">試算假設一段式固定利率、本息攤還；實際利率、費用與核貸結果依個人信用條件與金融機構契約為準。</p>
        </div>
      </aside>

      <!-- 輸入 -->
      <div class="order-2 lg:order-1">
        <div class="flex gap-2" role="tablist" aria-label="試算模式切換">
          <button type="button" role="tab" :aria-selected="mode === 'new'" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="mode === 'new' ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="mode = 'new'">新貸試算</button>
          <button type="button" role="tab" :aria-selected="mode === 'consolidate'" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="mode === 'consolidate' ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="mode = 'consolidate'">整合對照</button>
        </div>

        <template v-if="mode === 'new'">
          <p class="mt-5 text-sm leading-relaxed text-ink-500">以下為範例數字，請改成銀行報給你的條件。利率不知道先用 6% 看量級，開辦費與帳管費沒有就填 0。</p>
          <section class="mt-6">
            <h3 class="calculator-section-title">01 貸款條件</h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label for="pl-amount" class="calculator-label">貸款金額（元）</label>
                <input id="pl-amount" v-model="amount" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
              </div>
              <div>
                <label for="pl-rate" class="calculator-label">年利率（%）</label>
                <input id="pl-rate" v-model.number="annualRate" type="number" min="0" max="16" step="0.1" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">預設 6% 為試算假設（參考一般上班族信貸行情約 4%～7%），不是任何銀行報價；實際利率依信用條件核定，法定上限 16%。</p>
              </div>
              <div class="sm:col-span-2">
                <span class="calculator-label">期數（月）</span>
                <div class="flex flex-wrap gap-2" role="group" aria-label="期數快速選擇">
                  <button v-for="option in [12, 24, 36, 60, 84]" :key="option" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="months === option ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="months = option">{{ option }} 期</button>
                </div>
                <div class="mt-3 flex items-center gap-3">
                  <label for="pl-months" class="shrink-0 whitespace-nowrap text-xs text-ink-500">自訂</label>
                  <input id="pl-months" v-model.number="months" type="number" min="1" max="120" step="1" class="input-clean min-h-[44px] max-w-28" />
                  <span class="text-xs text-ink-500">個月（信貸最長多為 84 期）</span>
                </div>
              </div>
            </div>
          </section>

          <section class="mt-8 border-t border-paper-300 pt-6">
            <h3 class="calculator-section-title">02 費用（算進 APR）</h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label for="pl-fee" class="calculator-label">開辦費（元，一次性）</label>
                <input id="pl-fee" v-model="originationFee" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">市場常見 0～9,000 元，部分專案零開辦費，實際以契約為準；以內扣（實際撥付扣除）方式計入 APR。</p>
              </div>
              <div>
                <label for="pl-monthly-fee" class="calculator-label">帳管費（元／月）</label>
                <input id="pl-monthly-fee" v-model="monthlyFee" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">多數信貸無帳管費，沒有就填 0。</p>
              </div>
              <div>
                <label for="pl-grace" class="calculator-label">前幾個月只繳息（月）</label>
                <input id="pl-grace" v-model.number="graceMonths" type="number" min="0" max="84" step="1" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">有些方案前幾個月只繳利息、不還本金（例如勞工紓困貸款前 6 個月只繳息）；一般信貸多半沒有，沒有就填 0。只繳息期間本金一毛沒少，之後月付會跳升，總利息也比一開始就攤還多。</p>
              </div>
            </div>
          </section>
        </template>

        <template v-else>
          <p class="mt-5 text-sm leading-relaxed text-ink-500">填現有負債（最多 3 筆）的餘額、目前月付與剩餘期數，利率會自動推算；再填整合信貸的條件，兩邊總利息並列比較。</p>
          <section class="mt-6">
            <h3 class="calculator-section-title">01 現有負債</h3>
            <div v-for="(debt, index) in debts" :key="index" class="mt-5">
              <p class="text-sm font-semibold text-ink-700">第 {{ index + 1 }} 筆</p>
              <div class="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <label :for="`pl-debt-balance-${index}`" class="calculator-label">餘額（元）</label>
                  <input :id="`pl-debt-balance-${index}`" v-model="debt.balance" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
                </div>
                <div>
                  <label :for="`pl-debt-payment-${index}`" class="calculator-label">目前月付（元）</label>
                  <input :id="`pl-debt-payment-${index}`" v-model="debt.payment" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
                </div>
                <div>
                  <label :for="`pl-debt-months-${index}`" class="calculator-label">剩餘期數（月）</label>
                  <input :id="`pl-debt-months-${index}`" v-model.number="debt.months" type="number" min="0" step="1" class="input-clean min-h-[44px]" />
                </div>
              </div>
            </div>
            <p class="mt-3 text-xs leading-relaxed text-ink-400">沒有的筆數填 0 即可；卡債最低應繳不是固定月付，請以預計每月實際還款金額填寫。</p>
          </section>

          <section class="mt-8 border-t border-paper-300 pt-6">
            <h3 class="calculator-section-title">02 整合信貸條件</h3>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label for="pl-new-rate" class="calculator-label">新信貸年利率（%）</label>
                <input id="pl-new-rate" v-model.number="annualRate" type="number" min="0" max="16" step="0.1" class="input-clean min-h-[44px]" />
                <p class="mt-1.5 text-xs leading-relaxed text-ink-400">與「新貸試算」共用同一利率欄位；預設 6% 為假設，非報價。</p>
              </div>
              <div>
                <label for="pl-new-fee" class="calculator-label">開辦費（元）</label>
                <input id="pl-new-fee" v-model="originationFee" type="text" inputmode="numeric" class="input-clean min-h-[44px]" />
              </div>
              <div class="sm:col-span-2">
                <span class="calculator-label">新信貸期數（月）</span>
                <div class="flex flex-wrap gap-2" role="group" aria-label="整合期數快速選擇">
                  <button v-for="option in [12, 24, 36, 60, 84]" :key="option" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="months === option ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="months = option">{{ option }} 期</button>
                </div>
                <div class="mt-3 flex items-center gap-3">
                  <label for="pl-new-months" class="shrink-0 whitespace-nowrap text-xs text-ink-500">自訂</label>
                  <input id="pl-new-months" v-model.number="months" type="number" min="1" max="120" step="1" class="input-clean min-h-[44px] max-w-28" />
                  <span class="text-xs text-ink-500">個月；期數拉長月付變低，但總利息通常更高</span>
                </div>
              </div>
            </div>
            <p class="mt-4 text-xs leading-relaxed text-ink-400">整合金額以現有負債餘額合計計算；原貸款若有提前清償違約金，請另行計入比較（多數信貸無綁約，依契約為準）。多筆債務逐筆分析與提前清償試算見<a href="/tools/debt-consolidation-calculator" class="font-semibold text-brand-700 underline-offset-4 hover:underline">債務整合頁</a>。</p>
          </section>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import { calculateConsolidationComparison, calculatePersonalLoan } from '../../utils/calculators/personalLoan';
import { normalizeMoneyField, normalizeMoneyRef } from '../../utils/moneyInput';

// 分潤連結集中管理：空字串 = 合作洽談中（不放假連結）。
// loanConsult：聯盟網 Affiliates.One 潮霖資產信用貸款（CPL NT$800／確認名單，2026-12-09 核准開通）。
const AFFILIATE_LINKS = {
  loanConsult: 'https://affclkr.com/track/clicks/4328/c627c2bc9b0727d9fc8fec23d62e9e44256645c863b2a0f90363b00d71401de3c021e7e5593c99616c',
};

const mode = ref<'new' | 'consolidate'>('new');
const amount = ref(300000);
const annualRate = ref(6);
const months = ref(36);
const originationFee = ref(0);
const monthlyFee = ref(0);
const graceMonths = ref(0);
// 金額欄千分位逗號不截斷（2027-01-02 巡檢第 6 組）
normalizeMoneyRef(amount);
normalizeMoneyRef(originationFee);
normalizeMoneyRef(monthlyFee);
const debts = ref([
  { balance: 100000, payment: 3000, months: 40 },
  { balance: 0, payment: 0, months: 0 },
  { balance: 0, payment: 0, months: 0 },
]);

for (const debt of debts.value) for (const k of ['balance', 'payment'] as const) normalizeMoneyField(debt, k);

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const result = computed(() => calculatePersonalLoan({
  amount: num(amount.value),
  annualRate: num(annualRate.value),
  months: num(months.value),
  originationFee: num(originationFee.value),
  monthlyFee: num(monthlyFee.value),
  graceMonths: num(graceMonths.value),
}));

const consolidation = computed(() => calculateConsolidationComparison(
  debts.value.map((debt) => ({ balance: num(debt.balance), payment: num(debt.payment), months: num(debt.months) })),
  num(annualRate.value),
  num(months.value),
  num(originationFee.value),
));

const fmtMoney = (value: number) => `$${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')}`;
const fmtPercent = (value: number) => `${(Number.isFinite(value) ? value : 0).toFixed(2)}%`;

const snapshotMetrics = computed(() => mode.value === 'new'
  ? [
      { label: '每月還款', value: fmtMoney(result.value.payment) },
      { label: '總費用年百分率', value: result.value.aprInvalid ? '—（淨撥付為 0）' : fmtPercent(result.value.apr) },
      { label: '總利息', value: fmtMoney(result.value.totalInterest) },
      { label: '總成本', value: fmtMoney(result.value.totalCost) },
      { label: '總支出', value: fmtMoney(result.value.totalPaid) },
    ]
  : [
      { label: '整合後月付', value: fmtMoney(consolidation.value.newPayment) },
      { label: '不整合總利息', value: fmtMoney(consolidation.value.currentInterest) },
      { label: '整合後總成本', value: fmtMoney(consolidation.value.newCosts) },
      { label: '總成本差異', value: consolidation.value.savesTotal ? `省 ${fmtMoney(Math.abs(consolidation.value.totalCostDiff))}` : `多付 ${fmtMoney(consolidation.value.totalCostDiff)}` },
      { label: '整合後 APR', value: consolidation.value.newAprInvalid ? '—（淨撥付為 0）' : fmtPercent(consolidation.value.newApr) },
    ]);

// ── 分潤版位追蹤（沿用 Layout 的 window.taicalcTrackEvent 橋接，與電費頁同一組事件） ──
const clickedSlot = ref(false);
const affiliateSection = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

const track = (name: string, params: Record<string, unknown>) => {
  try {
    if (typeof window !== 'undefined' && typeof (window as any).taicalcTrackEvent === 'function') {
      (window as any).taicalcTrackEvent(name, params);
    }
  } catch (e) { /* 追蹤失敗不影響試算 */ }
};

const slotTag = computed(() => (AFFILIATE_LINKS.loanConsult ? 'a' : 'button'));
const slotAttrs = computed(() => (AFFILIATE_LINKS.loanConsult
  ? { href: AFFILIATE_LINKS.loanConsult, rel: 'sponsored nofollow noopener', target: '_blank' }
  : { type: 'button' }));

const badgeText = computed(() => {
  if (AFFILIATE_LINKS.loanConsult) return '前往諮詢';
  return clickedSlot.value ? '已記錄您的興趣' : '合作洽談中';
});

const onSlotClick = () => {
  // 有 href 時由 Layout 全域 listener 送 partner_click，避免雙重計數；button 版位才由這裡送
  if (!AFFILIATE_LINKS.loanConsult) {
    track('partner_click', {
      partner_id: 'loan-consult',
      partner_placement: 'personal_loan_result',
      offer_type: 'loan',
      partner_status: 'pending',
    });
    clickedSlot.value = true;
    setTimeout(() => { clickedSlot.value = false; }, 2500);
  }
};

onMounted(() => {
  if (!affiliateSection.value) return;
  let seen = false;
  const fireView = () => {
    if (seen) return;
    seen = true;
    track('affiliate_section_view', { section: 'personal_loan_result', tool_id: 'personal-loan-calculator' });
  };
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          fireView();
          observer?.disconnect();
        }
      });
    }, { threshold: 0.35 });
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
