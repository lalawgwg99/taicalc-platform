// TaiCalc：ETF 配息試算機
// 輸入持有股數與每股配息，試算配息總額、二代健保補充保費與實拿金額。
<template>
    <div class="calculator-shell space-y-4">
        <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
        <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" :rate-year="PARAM_YEAR" @clear="clearRememberedInputs" />

        <div class="calc-two-col">
        <div>
        <div class="card-surface p-5 space-y-3">
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="fld-74414bd8" class="block text-xs font-medium text-ink-400 mb-1.5">持有股數（股）</label>
                    <input id="fld-74414bd8" type="text" inputmode="decimal" v-model.number="shares" aria-label="持有股數" placeholder="1000"
                        class="input-clean text-lg font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-e2f97d4a" class="block text-xs font-medium text-ink-400 mb-1.5">每股配息（元）</label>
                    <input id="fld-e2f97d4a" type="text" inputmode="decimal" v-model.number="dividendPerShare" step="0.01" aria-label="每股配息" placeholder="1.5"
                        class="input-clean text-lg font-semibold tabular-nums">
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="fld-3a5a9b32" class="block text-xs font-medium text-ink-400 mb-1.5">每年配息次數</label>
                    <select id="fld-3a5a9b32" v-model.number="frequency" aria-label="每年配息次數" class="input-clean font-semibold">
                        <option :value="1">年配（1 次）</option>
                        <option :value="2">半年配（2 次）</option>
                        <option :value="4">季配（4 次）</option>
                        <option :value="12">月配（12 次）</option>
                    </select>
                </div>
                <div>
                    <label for="fld-adf0f14b" class="block text-xs font-medium text-ink-400 mb-1.5">目前股價（元，選填）</label>
                    <input id="fld-adf0f14b" type="text" inputmode="decimal" v-model.number="price" step="0.01" aria-label="目前股價" placeholder="用於算配息率"
                        class="input-clean font-semibold tabular-nums">
                </div>
            </div>
            <p class="text-[11px] text-ink-400">單次配息滿 2 萬元，健保會另外扣 2.11% 補充保費（就是健保多收的一筆錢，單次計費上限 1,000 萬元）。補充保費只扣配息裡股利所得（54C）那一塊，已實現資本利得與收益平準金不算；配息還要併進綜合所得稅申報。</p>
        </div>

        </div>
        <div class="calc-result-col">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-1 items-stretch">
            <ResultReceipt
                title="本次配息"
                :subtitle="`每股 ${fmt2(dividendPerShare)} 元 × ${fmt(shares)} 股`"
                main-label="這次實際拿到"
                :main-value="`$ ${fmt(netDividend)}`"
                main-tone="brand"
                :rows="[
                    { label: '配息總共多少', value: `$ ${fmt(totalDividend)}` },
                    { label: '健保補充保費 2.11%', value: suppFee > 0 ? `−$ ${fmt(suppFee)}` : '$ 0（未達 2 萬門檻）', tone: suppFee > 0 ? 'tax' : 'neutral' },
                ]"
            />
            <ResultReceipt
                title="一年下來"
                :subtitle="`一年配 ${frequency} 次`"
                main-label="一年配息總共"
                :main-value="`$ ${fmt(annualDividend)}`"
                :rows="[
                    { label: '一年配息率', value: annualYield !== null ? `${annualYield}%` : '請輸入股價', tone: 'growth' },
                    ...(price > 0 ? [{ label: '目前總市值', value: `$ ${fmt(totalValue)}` }] : []),
                    { label: '月均配息（約）', value: `$ ${fmt(Math.round(annualNet / 12))}` },
                    { label: '一年補充保費', value: annualSuppFee > 0 ? `−$ ${fmt(annualSuppFee)}` : '$ 0（未達 2 萬門檻）', tone: annualSuppFee > 0 ? 'tax' : 'neutral' },
                    { label: '一年實拿', value: `$ ${fmt(annualNet)}` },
                ]"
            />
        </div>
        <!-- 比例條：一年配息最後拿到多少、被補充保費扣多少，寬度依現有 computed 比例 -->
        <div v-if="annualDividend > 0" class="mt-3">
            <p class="text-xs font-semibold text-ink-400 mb-1.5">一年配息，最後拿到多少</p>
            <div class="flex h-3 w-full overflow-hidden rounded-full" role="img"
                :aria-label="`一年實拿 $${fmt(annualNet)}、一年補充保費 $${fmt(annualSuppFee)}`">
                <div class="bg-[#1D4B34]" :style="{ width: annualSharePct(annualNet) }"></div>
                <div v-if="annualSuppFee > 0" class="bg-[#A58436]" :style="{ width: annualSharePct(annualSuppFee) }"></div>
            </div>
            <p class="text-[11px] text-ink-400 mt-1.5 flex flex-wrap gap-x-3">
                <span><span class="text-[#1D4B34] font-bold">■</span> 一年實拿 ${{ fmt(annualNet) }}</span>
                <span v-if="annualSuppFee > 0"><span class="text-[#A58436] font-bold">■</span> 補充保費 −${{ fmt(annualSuppFee) }}</span>
                <span v-else>單次沒滿 2 萬，補充保費沒被扣</span>
            </p>
        </div>
        </div>
        </div>

        <!-- 結果分享：連結只帶 4 個關鍵欄位（股數、每股配息、次數、股價） -->
        <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
        <ResultCardShare :card="cardData" filename="taicalc-etf-dividend.png" tool="etf-dividend" />
        <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">這代表什麼</p>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
        </div>

        <div class="flex gap-2">
            <a href="/tools/stock-calculator"
                class="flex-1 flex min-h-[44px] items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#1D4B34] hover:underline transition-all">
                算股票買賣損益
                <span aria-hidden="true">→</span>
            </a>
            <a href="/tools/long-term-investing-calculator"
                class="flex-1 flex min-h-[44px] items-center justify-center gap-2 py-2.5 text-sm text-ink-600 hover:text-ink-800 hover:underline transition-all">
                看實質報酬
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import ResultShare from '../ResultShare.vue';
import ResultCardShare from '../ResultCardShare.vue';
import { PARAM_YEAR, SUPPLEMENTARY_HEALTH_RATE } from '../../data/calculators/taiwanInsurance';

const shares = ref(1000)
const dividendPerShare = ref(1.5)
const frequency = ref(4)
const price = ref(0)

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
// 本工具先前完全沒存 localStorage，這次新增；補充保費率是年度費率，
// 2027 參數切換後舊數字沿用、顯示「2027 年費率已更新」。
const REMEMBER_KEY = 'etf-dividend';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示

const SUPP_THRESHOLD = 20000
// 單次給付計費上限 1,000 萬元：超過的部分不扣，單次補充保費最高 211,000 元
// （全民健康保險扣取及繳納補充保險費辦法；2026-12-16 巡檢補上，原本無上限會多扣）。
const SUPP_CAP = 10000000
// 非數字／負數守衛：輸入 abc 時 v-model.number 會留下字串，不可穿透計算（會出現 NaN%）
const num = (v) => Number.isFinite(v) ? Math.max(0, v) : 0

const totalDividend = computed(() => Math.round(num(shares.value) * num(dividendPerShare.value)))
const suppFee = computed(() => totalDividend.value >= SUPP_THRESHOLD ? Math.round(Math.min(totalDividend.value, SUPP_CAP) * SUPPLEMENTARY_HEALTH_RATE) : 0)
const netDividend = computed(() => totalDividend.value - suppFee.value)

const annualDividend = computed(() => totalDividend.value * (frequency.value || 1))
const annualSuppFee = computed(() => {
    // 簡化：以單次門檻逐次判斷
    let fee = 0
    for (let i = 0; i < (frequency.value || 1); i++) {
        if (totalDividend.value >= SUPP_THRESHOLD) fee += Math.round(Math.min(totalDividend.value, SUPP_CAP) * SUPPLEMENTARY_HEALTH_RATE)
    }
    return fee
})
const annualNet = computed(() => annualDividend.value - annualSuppFee.value)
const annualYield = computed(() => {
    const p = num(price.value)
    if (p <= 0) return null
    return ((num(dividendPerShare.value) * (frequency.value || 1)) / p * 100).toFixed(2)
})
const totalValue = computed(() => Math.round(num(shares.value) * num(price.value)))

const insight = computed(() => {
    const parts = []
    if (totalDividend.value >= SUPP_THRESHOLD) {
        parts.push(`這次配息有到門檻，要扣 2.11%（$${fmt(suppFee.value)}），實際拿到 $${fmt(netDividend.value)}。`)
    } else {
        parts.push('這次沒到 2 萬門檻，不用扣補充保費。')
    }
    parts.push('配息不是多賺的：除息日股價會跟著跌，看含息總報酬。')
    return parts.join(' ')
})

// 非數字輸入（abc）不可顯示「非數值」：一律以 0 呈現（2026-12-20 巡檢）
const fmt = (n) => Number.isFinite(n) && n ? Math.round(n).toLocaleString('zh-TW') : '0'
const fmt2 = (n) => (Number.isFinite(n) ? n : 0).toLocaleString('zh-TW', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
const shareUrl = computed(() => buildShareUrl('/tools/etf-dividend-calculator', [
  { key: 'sh', value: Math.round(num(shares.value)) },
  { key: 'dps', value: num(dividendPerShare.value) },
  { key: 'freq', value: frequency.value || 1 },
  { key: 'price', value: num(price.value) },
]));
const resultText = computed(() =>
  `【ETF 配息試算】持有 ${fmt(shares.value)} 股、每股配息 $${fmt2(dividendPerShare.value)}，本次配息 $${fmt(totalDividend.value)}、實拿 $${fmt(netDividend.value)}，一年實拿約 $${fmt(annualNet.value)}。`
);
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('配息入帳的感覺很好，但要先扣稅。', '配多少、實拿多少、一年下來有多少，算過才踏實。', shareUrl.value));

// 比例條寬度：只把現有 computed 換成百分比畫條，不重算金額
const annualSharePct = (part) => `${annualDividend.value > 0 ? Math.max(0, Math.min(100, (part / annualDividend.value) * 100)) : 0}%`;

// 結果圖卡：數字全部取自現有 computed，不重算
const cardData = computed(() => ({
  toolName: 'ETF 配息試算',
  mainLabel: `這次實際拿到（${fmt(shares.value)} 股 × 每股 $${fmt2(dividendPerShare.value)}）`,
  mainValue: `$${fmt(netDividend.value)}`,
  details: [
    { label: '這次配息總共', value: `$${fmt(totalDividend.value)}` },
    { label: '健保補充保費 2.11%', value: suppFee.value > 0 ? `−$${fmt(suppFee.value)}` : '$0（未滿 2 萬）' },
    { label: '一年實拿約', value: `$${fmt(annualNet.value)}` },
    { label: '一年配幾次', value: `${frequency.value} 次` },
  ],
  plainLine: suppFee.value > 0
    ? '單次配息滿 2 萬，健保會另外扣 2.11%。'
    : '這次沒滿 2 萬，健保補充保費先不扣。',
}));


// URL 參數優先（分享連結）：點開連結直接看到同一組輸入與結果。
onMounted(() => {
  if (typeof window === 'undefined') return;
  rememberGate.beginProgrammatic();
  const p = readShareParams(window.location.search, {
    sh: { kind: 'number', min: 0, max: 100000000 },
    dps: { kind: 'number', min: 0, max: 1000 },
    freq: { kind: 'enum', allowed: ['1', '2', '4', '12'] },
    price: { kind: 'number', min: 0, max: 100000 },
  });
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  const hasParams = p.sh !== undefined || p.dps !== undefined || p.freq !== undefined || p.price !== undefined;
  if (hasParams) {
    if (p.sh !== undefined) shares.value = p.sh;
    if (p.dps !== undefined) dividendPerShare.value = p.dps;
    if (p.freq !== undefined) frequency.value = Number(p.freq);
    if (p.price !== undefined) price.value = p.price;
    nextTick(() => rememberGate.sync());
    return; // skip localStorage
  }
  // 2. 上次輸入（共用模組 rememberInput）
  const saved = loadRemembered(REMEMBER_KEY, {
    shares: { kind: 'number', min: 0, max: 100000000 },
    dividendPerShare: { kind: 'number', min: 0, max: 1000 },
    frequency: { kind: 'number', min: 1, max: 12 },
    price: { kind: 'number', min: 0, max: 100000 },
  }, { currentRateYear: PARAM_YEAR });
  if (saved) {
    const d = saved.values;
    if (typeof d.shares === 'number') shares.value = d.shares;
    if (typeof d.dividendPerShare === 'number') dividendPerShare.value = d.dividendPerShare;
    if (typeof d.frequency === 'number' && [1, 2, 4, 12].includes(d.frequency)) frequency.value = d.frequency;
    if (typeof d.price === 'number') price.value = d.price;
    const summary = summarizeRemembered([
      { label: '持有', value: typeof d.shares === 'number' && d.shares > 0 ? d.shares : null, format: (v) => `${Number(v).toLocaleString('en-US')} 股` },
      { label: '每股配', value: typeof d.dividendPerShare === 'number' && d.dividendPerShare > 0 ? d.dividendPerShare : null, format: (v) => `${v} 元` },
    ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
  }
  nextTick(() => rememberGate.sync());
});

// 親手改了才存（程式寫入不存檔）；本工具先前沒有存檔 watcher，這次新增
watch([shares, dividendPerShare, frequency, price], () => {
  if (!rememberGate.shouldSave()) return;
  saveRemembered(REMEMBER_KEY, {
    shares: shares.value,
    dividendPerShare: dividendPerShare.value,
    frequency: frequency.value,
    price: price.value,
  }, PARAM_YEAR);
});

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  shares.value = 1000;
  dividendPerShare.value = 1.5;
  frequency.value = 4;
  price.value = 0;
  remembered.value = null;
  clearRemembered(REMEMBER_KEY);
  nextTick(() => rememberGate.sync());
}

watch(shares, (v) => { if (v < 0) shares.value = 0; if (v > 100000000) shares.value = 100000000 })
watch(dividendPerShare, (v) => { if (v < 0) dividendPerShare.value = 0; if (v > 1000) dividendPerShare.value = 1000 })
watch(price, (v) => { if (v < 0) price.value = 0 })
</script>
