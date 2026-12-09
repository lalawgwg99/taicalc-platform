<template>
  <div class="calculator-shell">
    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機置頂，主數字＝每月還款 -->
      <aside class="order-1 lg:order-2">
        <div class="lg:sticky lg:top-6">
          <template v-if="result.hasLoan">
            <p class="text-sm font-medium text-ink-500">每月還款</p>
            <p class="mt-1 text-xs text-ink-400">本息攤還，每月固定金額</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">{{ fmtMoney(result.payment) }}</span>
              <span class="ml-1 text-sm text-ink-500">/ 月</span>
            </div>

            <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">貸款金額</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.loanAmount) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總費用年百分率（APR）</span>
                <span class="whitespace-nowrap text-xl font-bold text-ink-800 tabular-nums">{{ result.aprInvalid ? '—' : fmtPercent(result.apr) }}</span>
              </div>
              <p v-if="result.aprInvalid" class="text-xs leading-relaxed text-amber-800">
                開辦費已等於或超過貸款金額，實際撥付為 0，無法計算 APR。這種方案等於沒拿到錢還要還本息，不要借。
              </p>
              <p v-else class="text-xs leading-relaxed text-ink-400">
                <template v-if="result.totalFees > 0">
                  名目利率 {{ fmtPercent(result.annualRate) }}，加計費用後真實成本 {{ fmtPercent(result.apr) }}；比較不同方案看這個數字，不要只看廣告利率。
                </template>
                <template v-else>沒有費用時 APR 等於名目利率；填入開辦費後，APR 會把費用攤進去。</template>
              </p>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">總利息</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalInterest) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">買車總支出（頭期＋還款＋費用）</span>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.totalExpenditure) }}</span>
              </div>
              <div class="flex items-baseline justify-between gap-3">
                <span class="text-sm text-ink-600">比全額現金多付</span>
                <span class="whitespace-nowrap text-lg font-bold text-amber-700 tabular-nums">{{ fmtMoney(result.extraVsCash) }}</span>
              </div>
              <p v-if="result.extraDown" class="text-xs leading-relaxed text-ink-500">
                頭期多付 {{ fmtMoney(result.extraDown.extra) }}：月付降到
                <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.extraDown.payment) }}</span>
                （每月少 {{ fmtMoney(result.extraDown.monthlySaving) }}），總利息省
                <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.extraDown.interestSaving) }}</span>。
              </p>
            </div>
          </template>

          <template v-else-if="result.monthsInvalid">
            <p class="text-sm font-medium text-ink-500">每月還款</p>
            <p class="mt-1 text-xs text-ink-400">還差貸款期數</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">—</span>
              <span class="ml-1 text-sm text-ink-500">/ 月</span>
            </div>
            <p class="mt-4 text-sm leading-relaxed text-ink-500">
              請輸入貸款期數（至少 1 期），月付與總利息就會算出來。目前貸款金額
              <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.loanAmount) }}</span>
              （車價扣頭期款），這不是全額現金買車。
            </p>
          </template>

          <template v-else>
            <p class="text-sm font-medium text-ink-500">每月還款</p>
            <p class="mt-1 text-xs text-ink-400">頭期款已等於車價</p>
            <div aria-live="polite" class="mt-3">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">$0</span>
              <span class="ml-1 text-sm text-ink-500">/ 月</span>
            </div>
            <p class="mt-4 text-sm leading-relaxed text-ink-500">
              全額現金買車，不需貸款，利息支出 0 元。買車總支出
              <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.totalExpenditure) }}</span>。
              想保留現金分期付，把頭期款改小即可試算。
            </p>
          </template>

          <!-- 分潤版位：合作洽談中興趣記錄（比照信貸頁：無假連結、揭露文、核准後換真連結） -->
          <div class="mt-6 border-t border-paper-300 pt-5" ref="affiliateSection">
            <p class="text-sm font-semibold text-ink-700">下一步：拿試算結果去比價</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">以下為推廣連結，透過連結申辦我們可能獲得分潤，不影響你的利率與費用；服務為貸款顧問／媒合諮詢，非銀行方案，不保證核貸或利率，實際條件以金融機構審核與契約為準。</p>
            <div class="mt-3" data-affiliate-section="car_loan_result">
              <component :is="slotTag" v-bind="slotAttrs"
                class="block w-full text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                data-affiliate-slot data-partner-id="car-loan-consult" data-partner-placement="car_loan_result"
                data-offer-type="loan" :data-partner-status="AFFILIATE_LINKS.loanConsult ? 'active' : 'pending'"
                @click="onSlotClick">
                <span class="block text-sm font-semibold text-ink-700">車貸／貸款顧問免費諮詢</span>
                <span class="mt-1 block text-xs leading-relaxed text-ink-500">把車價、頭期與可接受月付給顧問免費評估方案；比較時記得看總費用年百分率（APR），不要只看廣告利率。實際利率與核貸以銀行審核為準，本站不保證核貸。</span>
                <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>{{ badgeText }}</span>
              </component>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-4 gap-y-1">
            <a href="/tools/car-cost-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">買車總成本（養車全帳）→</a>
            <a href="/tools/personal-loan-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">信貸試算 →</a>
            <a href="/tools/mortgage-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">房貸試算 →</a>
          </div>

          <div class="mt-3">
            <SnapshotButton tool-name="車貸試算" :metrics="snapshotMetrics" />
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">試算假設一段式固定利率、本息攤還；實際利率、成數與核貸結果依個人信用條件、車輛鑑價與金融機構契約為準。</p>
        </div>
      </aside>

      <!-- 輸入 -->
      <div class="order-2 lg:order-1">
        <p class="text-sm leading-relaxed text-ink-500">以下為範例數字，請改成你的成交價與銀行報給你的條件。貸款金額會自動以車價扣頭期款計算。</p>

        <section class="mt-6">
          <h3 class="calculator-section-title">01 車價與頭期款</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="cl-price" class="calculator-label">車價（元）</label>
              <input id="cl-price" v-model.number="carPrice" type="number" min="0" step="10000" class="input-clean min-h-[44px]" />
            </div>
            <div>
              <label for="cl-down" class="calculator-label">頭期款（元）</label>
              <input id="cl-down" v-model.number="downPayment" type="number" min="0" step="10000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">
                目前頭期約車價 {{ result.downPaymentPercent }}%，貸款成數約 {{ Math.max(0, Math.round((100 - result.downPaymentPercent) * 10) / 10) }}%。銀行一般核貸約車價 8～9 成，建議頭期至少準備 2 成。
              </p>
            </div>
            <div class="sm:col-span-2">
              <span class="calculator-label">頭期成數快速選擇</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="頭期成數快速選擇">
                <button v-for="pct in [0, 10, 20, 30, 50]" :key="pct" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="result.downPaymentPercent === pct ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="setDownPercent(pct)">{{ pct }}%</button>
              </div>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 貸款條件</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="cl-rate" class="calculator-label">年利率（%）</label>
              <input id="cl-rate" v-model.number="annualRate" type="number" min="0" max="16" step="0.1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">預設 4.5% 為試算假設（參考 2026 市場彙整新車貸約 2.7% 起、一般 2%～8%），不是任何銀行報價；中古車利率通常較高，法定上限 16%。</p>
            </div>
            <div>
              <label for="cl-fee" class="calculator-label">開辦費／手續費（元，一次性）</label>
              <input id="cl-fee" v-model.number="originationFee" type="number" min="0" step="100" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">市場常見約 2,600 元／筆；以內扣（實際撥付扣除）方式計入 APR，沒有就填 0。</p>
            </div>
            <div class="sm:col-span-2">
              <span class="calculator-label">期數（月）</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="期數快速選擇">
                <button v-for="option in [12, 24, 36, 48, 60, 72, 84]" :key="option" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="months === option ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="months = option">{{ option }} 期</button>
              </div>
              <div class="mt-3 flex items-center gap-3">
                <label for="cl-months" class="shrink-0 whitespace-nowrap text-xs text-ink-500">自訂</label>
                <input id="cl-months" v-model.number="months" type="number" min="1" max="120" step="1" class="input-clean min-h-[44px] max-w-28" />
                <span class="text-xs text-ink-500">個月（新車貸最長多為 84 期、中古車多為 72 期）</span>
              </div>
            </div>
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">買車真正的月支出不只車貸：牌照稅、公路養管費、保險、油電、保養與折舊都在<a href="/tools/car-cost-calculator" class="font-semibold text-brand-700 underline-offset-4 hover:underline">買車總成本</a>一次算完。</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import { calculateCarLoan } from '../../utils/calculators/carLoan';

// 分潤連結集中管理：空字串 = 合作洽談中（不放假連結）。
// loanConsult：聯盟網 Affiliates.One 潮霖資產信用貸款（CPL NT$800／確認名單，2026-12-09 核准開通）。
const AFFILIATE_LINKS = {
  loanConsult: 'https://affclkr.com/track/clicks/4328/c627c2bc9b0727d9fc8fec23d62e9e44256645c863b2a0f90363b00d71401de3c021e7e5593c99616c',
};

const carPrice = ref(800000);
const downPayment = ref(160000);
const annualRate = ref(4.5);
const months = ref(60);
const originationFee = ref(0);

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const result = computed(() => calculateCarLoan({
  carPrice: num(carPrice.value),
  downPayment: num(downPayment.value),
  annualRate: num(annualRate.value),
  months: num(months.value),
  originationFee: num(originationFee.value),
}));

const setDownPercent = (pct: number) => {
  // 車價為負數或 0 時頭期歸零，避免成數鈕寫入負頭期款
  downPayment.value = Math.max(0, Math.round(Math.max(0, num(carPrice.value)) * pct / 100));
};

const fmtMoney = (value: number) => `$${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')}`;
const fmtPercent = (value: number) => `${(Number.isFinite(value) ? value : 0).toFixed(2)}%`;

const snapshotMetrics = computed(() => [
  { label: '每月還款', value: fmtMoney(result.value.payment) },
  { label: '貸款金額', value: fmtMoney(result.value.loanAmount) },
  { label: '總費用年百分率', value: result.value.aprInvalid ? '—（淨撥付為 0）' : fmtPercent(result.value.apr) },
  { label: '總利息', value: fmtMoney(result.value.totalInterest) },
  { label: '買車總支出', value: fmtMoney(result.value.totalExpenditure) },
]);

// ── 分潤版位追蹤（沿用 Layout 的 window.taicalcTrackEvent 橋接，與信貸頁同一組事件） ──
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
      partner_id: 'car-loan-consult',
      partner_placement: 'car_loan_result',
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
    track('affiliate_section_view', { section: 'car_loan_result', tool_id: 'car-loan-calculator' });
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
