// TaiCalc 比較器：30 年 vs 40 年房貸
// 同利率、同貸款金額，比較不同年限的月付金與總利息。
<template>
    <div class="calculator-shell space-y-4">

        <!-- 共用輸入 -->
        <div class="card-surface p-5">
            <label for="fld-3494183e" class="block text-xs font-medium text-ink-400 mb-1.5">貸款總額（萬）</label>
            <ThousandsInput v-model="amountWan" id="fld-3494183e" aria-label="貸款總額" placeholder="1000"
                input-class="input-clean text-xl font-semibold tabular-nums" />
            <p v-if="amountCapNote" class="mt-1.5 text-xs font-medium text-[#7A5C1E]">{{ amountCapNote }}</p>
            <div class="mt-3">
                <label for="fld-7ad61440" class="block text-xs font-medium text-ink-400 mb-1.5">年利率（%）</label>
                <input id="fld-7ad61440" type="text" inputmode="decimal" v-model.number="rate" v-sync-change step="0.005" aria-label="年利率"
                    class="input-clean font-semibold tabular-nums">
            </div>
            <p class="mt-2 text-[11px] text-ink-400">同一筆貸款與利率，左右比較不同年限的真實負擔</p>
        </div>

        <!-- 兩年限輸入 -->
        <div class="grid gap-3 md:grid-cols-2">
            <div v-for="side in sides" :key="side.key" class="card-surface p-5">
                <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-semibold text-ink-600">{{ side.label }}</p>
                    <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">{{ side.years }} 年</span>
                </div>
                <div class="mt-3">
                    <label for="fld-87c46dec" class="block text-xs font-medium text-ink-400 mb-1.5">貸款年限</label>
                    <input id="fld-87c46dec" type="text" inputmode="decimal" v-model.number="side.years" v-sync-change min="10" max="50" :aria-label="side.label + '年限'"
                        class="input-clean font-semibold">
                </div>
            </div>
        </div>

        <!-- 結果對照（收據式） -->
        <div class="grid gap-3 md:grid-cols-2 items-stretch">
            <ResultReceipt
                v-for="side in sides"
                :key="side.key"
                :title="`${side.years} 年期`"
                :subtitle="`${effectiveAmountWan} 萬 / ${rate}%`"
                main-label="每月還款"
                :main-value="`$ ${fmt(side.res.pay)}`"
                :main-tone="side.key === 'a' ? 'brand' : 'neutral'"
                :rows="[
                { label: '總利息', value: `$ ${fmt(side.res.totalInterest)}`, tone: 'tax' },
                { label: '總共要還', value: `$ ${fmt(side.res.totalPayment)}` },
                ]"
            />
        </div>

        <!-- 差異摘要 -->
        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">兩年限差多少</p>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <p class="text-[11px] text-ink-400">月付差額</p>
                    <p class="text-lg font-bold tabular-nums" :class="diffMonthly >= 0 ? 'text-amber-600' : 'text-brand-700'">
                        {{ diffMonthly >= 0 ? '+' : '−' }}$ {{ fmt(Math.abs(diffMonthly)) }}
                    </p>
                </div>
                <div>
                    <p class="text-[11px] text-ink-400">總利息差額</p>
                    <p class="text-lg font-bold tabular-nums" :class="diffInterest <= 0 ? 'text-brand-700' : 'text-amber-600'">
                        {{ diffInterest <= 0 ? '−' : '+' }}$ {{ fmt(Math.abs(diffInterest)) }}
                    </p>
                </div>
            </div>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">用每月固定還款的方式估算，四捨五入到元。</p>
        </div>

        <!-- 分享 -->
        <div class="flex gap-2">
            <button @click="copyShareLink"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm text-ink-600 hover:text-brand-600 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                {{ shareCopied ? '已複製連結 ✓' : '複製比較結果連結' }}
            </button>
            <a href="/tools/mortgage-calculator"
                class="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-brand-700 transition-all hover:underline underline-offset-4">
                進階試算 
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { copyTextWithFallback } from '../../utils/clipboard';
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import ThousandsInput from '../ThousandsInput.vue';
import { vSyncChange } from '../../utils/vueSyncChange';
import { getSharedLoanAmountWan, setSharedLoanAmountWan, onSharedLoanAmountChange, MORTGAGE_TAB_EVENT } from '../../utils/mortgageSharedAmount';

const amountWan = ref(1000)
const rate = ref(2.0)
const sides = ref([
    { key: 'a', label: '30 年期', years: 30 },
    { key: 'b', label: '40 年期', years: 40 },
])

// 總額上限改用有效值、不改寫 ref：比較分頁若把共用值夾回 10,000 萬寫回，
// 會連帶吃掉主分頁的上限提示（主分頁輸入 20,000 萬時提示會閃一下消失）。
// 注意：必須放在 sideA/sideB 之前——immediate watcher 會在 setup 時立即求值，
// 放在後面會觸發 TDZ（Cannot access before initialization），整島掛載失敗。
const effectiveAmountWan = computed(() => {
    const v = amountWan.value
    if (v === null || v === undefined || typeof v !== 'number' || Number.isNaN(v)) return 0
    return Math.min(Math.max(v, 0), 10000)
})
const amountCapNote = computed(() => (typeof amountWan.value === 'number' && amountWan.value > 10000)
    ? '貸款總額上限 10,000 萬（1 億元），已按上限計算' : '')

function compute(years, principal) {
    const P = Math.max(0, principal || 0)
    const Y = Math.max(1, Math.min(50, years || 0))
    const r = Math.max(0, rate.value || 0) / 100 / 12
    if (P <= 0) return { pay: 0, totalInterest: 0, totalPayment: 0 }
    if (r === 0) {
        const pay = P / (Y * 12)
        return { pay, totalInterest: 0, totalPayment: P }
    }
    const n = Y * 12
    const power = Math.pow(1 + r, n)
    const annuity = (P * r * power) / (power - 1)
    const totalInterest = annuity * n - P
    return { pay: annuity, totalInterest, totalPayment: P + totalInterest }
}

const sideA = computed(() => compute(sides.value[0].years, effectiveAmountWan.value * 10000))
const sideB = computed(() => compute(sides.value[1].years, effectiveAmountWan.value * 10000))

watch([sideA, sideB], () => {
    sides.value[0].res = sideA.value
    sides.value[1].res = sideB.value
}, { immediate: true, deep: true })

const diffMonthly = computed(() => (sideB.value.pay || 0) - (sideA.value.pay || 0))
const diffInterest = computed(() => (sideB.value.totalInterest || 0) - (sideA.value.totalInterest || 0))
const insight = computed(() => {
    const m = diffMonthly.value, i = diffInterest.value
    if (Math.abs(m) < 300 && Math.abs(i) < 300000) return '兩年限的月付與總利息相近，可依現金流偏好選擇。'
    if (m > 0 && i < 0) return `年限較短（${sides.value[0].years} 年）月付較高，但總利息較低——縮短年限是省利息最直接的方法。`
    if (m < 0 && i > 0) return `年限較長（${sides.value[1].years} 年）月付較低，但總利息多出不少——延長年限是用利息換現金流。`
    return '請同時比較月付與總利息，找出長期負擔得起的組合。'
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (rate.value < 0) rate.value = 0
    if (rate.value > 20) rate.value = 20
    sides.value.forEach(s => {
        if (s.years < 10) s.years = 10
        if (s.years > 50) s.years = 50
    })
}
watch(amountWan, validate)
watch(rate, validate)
watch(sides, validate, { deep: true, immediate: true })

// ── 三分頁共用貸款總額 ─────────────────────────────────────────
watch(amountWan, (v) => {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) setSharedLoanAmountWan(v)
})
let offSharedLoanAmount = null
const handleMortgageTab = () => {
    const shared = getSharedLoanAmountWan()
    if (shared !== null && shared !== amountWan.value) amountWan.value = shared
}
onUnmounted(() => {
    if (offSharedLoanAmount) offSharedLoanAmount()
    if (typeof window !== 'undefined') window.removeEventListener(MORTGAGE_TAB_EVENT, handleMortgageTab)
})

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({
        amount: String(Math.round(effectiveAmountWan.value)),
        rate: String(rate.value),
        ya: String(sides.value[0].years),
        yb: String(sides.value[1].years),
    })
    return `${window.location.origin}/tools/mortgage-calculator?tab=term&${p.toString()}`
}
const copyShareLink = async () => {
    const ok = await copyTextWithFallback(buildShareURL());
    if (ok) {
        shareCopied.value = true;
        setTimeout(() => { shareCopied.value = false; }, 2000);
    }
};

onMounted(() => {
    offSharedLoanAmount = onSharedLoanAmountChange((v) => {
        if (v !== amountWan.value) amountWan.value = v
    })
    if (typeof window !== 'undefined') window.addEventListener(MORTGAGE_TAB_EVENT, handleMortgageTab)
    if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.has('amount')) {
            amountWan.value = parseFloat(p.get('amount')) || amountWan.value
            rate.value = parseFloat(p.get('rate')) ?? rate.value
            sides.value[0].years = parseInt(p.get('ya')) || sides.value[0].years
            sides.value[1].years = parseInt(p.get('yb')) || sides.value[1].years
            if (typeof amountWan.value === 'number' && amountWan.value > 0) setSharedLoanAmountWan(amountWan.value)
            return
        }
    }
    try {
        const saved = localStorage.getItem('taicalc_mortgage_term_compare')
        if (saved) {
            const d = JSON.parse(saved)
            if (d.amountWan) amountWan.value = d.amountWan
            if (d.rate !== undefined) rate.value = d.rate
            if (d.sides) sides.value = d.sides
        }
    } catch (_) {}
    // 共用貸款總額：有共用值就採用（覆蓋 localStorage 還原值）
    const shared = getSharedLoanAmountWan()
    if (shared !== null) amountWan.value = shared
})

watch([amountWan, rate, sides], () => {
    if (typeof localStorage === 'undefined') return
    validate()
    try {
        localStorage.setItem('taicalc_mortgage_term_compare', JSON.stringify({
            amountWan: amountWan.value,
            rate: rate.value,
            sides: sides.value.map(s => ({ key: s.key, label: s.label, years: s.years })),
        }))
    } catch (_) {}
}, { deep: true })
</script>
