// TaiCalc 互動比較器：青安3.0 vs 一般房貸
// 共用同一筆貸款金額，左右兩方案即時對照月付金、總利息與負擔差異。
<template>
    <div class="calculator-shell space-y-4">

        <!-- 共用輸入 -->
        <div class="card-surface p-5">
            <label for="fld-9366803a" class="block text-xs font-medium text-ink-400 mb-1.5">貸款總額（萬）</label>
            <ThousandsInput v-model="amountWan" id="fld-9366803a" aria-label="貸款總額" placeholder="1000"
                input-class="input-clean text-xl font-semibold tabular-nums" />
            <p v-if="amountCapNote" class="mt-1.5 text-xs font-medium text-[#7A5C1E]">{{ amountCapNote }}</p>
            <p class="mt-2 text-[11px] text-ink-400">同一筆貸款金額，左右兩案即時對照</p>
        </div>

        <!-- 兩方案輸入 -->
        <div class="grid gap-3 md:grid-cols-2">
            <div v-for="side in sides" :key="side.key" class="card-surface p-5 space-y-3">
                <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-semibold text-ink-600">{{ side.label }}</p>
                    <span v-if="side.key === 'a'"
                        class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">優惠補貼</span>
                    <span v-else class="data-pill !px-2.5 !py-1 text-ink-500 bg-paper-100 border-ink-100">一般市場</span>
                </div>
                <div>
                    <label for="fld-49661c2a" class="block text-xs font-medium text-ink-400 mb-1.5">年利率（%）</label>
                    <input id="fld-49661c2a" type="text" inputmode="decimal" v-model.number="side.rate" v-sync-change step="0.005" :aria-label="side.label + '利率'"
                        class="input-clean font-semibold tabular-nums">
<p v-if="side.key === 'a'" class="mt-1 text-[11px] text-brand-600/70">青安3.0補貼退場：前 3 年為此利率，第 4 年起逐年 +0.125%、第 7 年起 +0.5%，已依階梯試算</p>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label for="fld-96f8563a" class="block text-xs font-medium text-ink-400 mb-1.5">貸款年限</label>
                        <input id="fld-96f8563a" type="text" inputmode="decimal" v-model.number="side.years" v-sync-change :aria-label="side.label + '年限'"
                            class="input-clean font-semibold">
                    </div>
                    <div>
                        <label for="fld-33e7fec4" class="block text-xs font-medium text-ink-400 mb-1.5">寬限期（年）</label>
                        <select id="fld-33e7fec4" v-model.number="side.grace" :aria-label="side.label + '寬限期'"
                            class="input-clean font-medium">
                            <option :value="0">無</option>
                            <option v-for="y in 5" :key="y" :value="y">{{ y }} 年</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>

        <!-- 結果對照（收據式結果卡） -->
        <div class="grid gap-3 md:grid-cols-2 items-stretch">
            <ResultReceipt
                v-for="side in sides"
                :key="side.key"
                :title="side.label"
                :subtitle="sideSubtitle(side)"
                :main-label="sideMainLabel(side)"
                :main-value="`$ ${fmt(side.res.pay)}`"
                :main-tone="side.key === 'a' ? 'brand' : 'neutral'"
                :secondary-label="sideSecondaryLabel(side)"
                :secondary-value="side.grace > 0 ? `$ ${fmt(side.res.gracePay)}` : ''"
                :rows="sideRows(side)"
            />
        </div>

        <!-- 差異摘要 -->
        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">兩案差多少</p>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <p class="text-[11px] text-ink-400">每月差多少（寬限期後）</p>
                    <p class="text-lg font-bold tabular-nums" :class="diffMonthly >= 0 ? 'text-amber-600' : 'text-brand-700'">
                        {{ diffMonthly >= 0 ? '+' : '−' }}$ {{ fmt(Math.abs(diffMonthly)) }}
                    </p>
                </div>
                <div>
                    <p class="text-[11px] text-ink-400">利息總共差多少</p>
                    <p class="text-lg font-bold tabular-nums" :class="diffInterest <= 0 ? 'text-brand-700' : 'text-amber-600'">
                        {{ diffInterest <= 0 ? '−' : '+' }}$ {{ fmt(Math.abs(diffInterest)) }}
                    </p>
                </div>
            </div>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">用本息分期攤還法估算，四捨五入到元。寬限期後的月付，是用剩下的期數重新算的；青安3.0已依補貼退場階梯逐段重算。</p>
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

// ── 狀態 ───────────────────────────────────────────────────────
const amountWan = ref(1000)
const sides = ref([
    { key: 'a', label: '青安3.0', rate: 1.775, years: 40, grace: 5 },
    { key: 'b', label: '一般房貸', rate: 2.5, years: 30, grace: 0 },
])

// 總額上限改用有效值、不改寫 ref：比較分頁若把共用值夾回 10,000 萬寫回，
// 會連帶吃掉主分頁的上限提示（主分頁輸入 20,000 萬時提示會閃一下消失）。
// 注意：必須放在 sideResult 之前——immediate watcher 會在 setup 時立即求值，
// 放在後面會觸發 TDZ（Cannot access before initialization），整島掛載失敗。
const effectiveAmountWan = computed(() => {
    const v = amountWan.value
    if (v === null || v === undefined || typeof v !== 'number' || Number.isNaN(v)) return 0
    return Math.min(Math.max(v, 0), 10000)
})
const amountCapNote = computed(() => (typeof amountWan.value === 'number' && amountWan.value > 10000)
    ? '貸款總額上限 10,000 萬（1 億元），已按上限計算' : '')

// ── 核心計算（本息平均攤還，含寬限期；青安側含補貼退場階梯）──────
function compute(rate, years, grace, principal, useSteps = false) {
    const P = Math.max(0, principal || 0)
    const Y = Math.max(1, Math.min(50, years || 0))
    const G = Math.max(0, Math.min(Math.max(0, Y - 1), grace || 0))
    if (P <= 0) return { pay: 0, gracePay: 0, totalInterest: 0, totalPayment: 0, months: 0, segments: [], finalPay: 0 }
    const baseRate = Math.max(0, rate || 0)
    const annualRateAt = (month) => {
        if (!useSteps) return baseRate
        const y = Math.floor((month - 1) / 12) + 1
        if (y <= 3) return baseRate
        if (y === 4) return baseRate + 0.125
        if (y === 5) return baseRate + 0.25
        if (y === 6) return baseRate + 0.375
        return baseRate + 0.5
    }
    const totalMonths = Y * 12
    const graceMonths = G * 12
    let balance = P
    let totalInterest = 0
    let payment = 0
    let gracePay = 0
    let pay = 0
    const segments = []
    let segStart = 1
    let segRate = annualRateAt(1)
    let segPay = null
    let segGrace = graceMonths > 0
    const closeSegment = (toMonth) => {
        if (segPay === null || toMonth < segStart) return
        segments.push({ fromMonth: segStart, toMonth, rate: segRate, pay: segPay, grace: segGrace })
    }
    for (let month = 1; month <= totalMonths; month++) {
        const r = annualRateAt(month) / 100 / 12
        const interest = balance * r
        totalInterest += interest
        const inGrace = month <= graceMonths
        let principalPaid = 0
        let monthPay
        if (inGrace) {
            monthPay = interest
            if (month === 1) gracePay = monthPay
        } else {
            if (month === graceMonths + 1 || annualRateAt(month) !== annualRateAt(month - 1)) {
                const remaining = totalMonths - month + 1
                payment = r === 0 ? balance / remaining : (balance * r * Math.pow(1 + r, remaining)) / (Math.pow(1 + r, remaining) - 1)
                if (month === graceMonths + 1) pay = payment
            }
            monthPay = payment
            principalPaid = Math.min(balance, payment - interest)
        }
        if (segPay === null) {
            segPay = monthPay
        } else if (inGrace !== segGrace || annualRateAt(month) !== segRate || Math.abs(monthPay - segPay) > 0.5) {
            closeSegment(month - 1)
            segStart = month
            segRate = annualRateAt(month)
            segPay = monthPay
            segGrace = inGrace
        }
        balance = Math.max(0, balance - principalPaid)
    }
    closeSegment(totalMonths)
    if (graceMonths === 0 && segments.length) pay = segments[0].pay
    const finalPay = segments.length ? segments[segments.length - 1].pay : pay
    return { pay, gracePay, totalInterest, totalPayment: P + totalInterest, months: totalMonths, segments, finalPay }
}

const sideResult = (index) => computed(() => {
    const s = sides.value[index]
    return compute(s.rate, s.years, s.grace, effectiveAmountWan.value * 10000, s.key === 'a')
})
const sideA = sideResult(0)
const sideB = sideResult(1)

// 每個 side 掛上即時結果（供模板直接取用）
watch([sideA, sideB], () => {
    sides.value[0].res = sideA.value
    sides.value[1].res = sideB.value
}, { immediate: true, deep: true })

// ── 差異摘要 ───────────────────────────────────────────────────
// 每月差以「退場完成後的穩定月付」對照，避免只看寬限期剛結束的第一段月付
const diffMonthly = computed(() => (sideB.value.pay || 0) - (sideA.value.finalPay ?? sideA.value.pay ?? 0))
const diffInterest = computed(() => (sideB.value.totalInterest || 0) - (sideA.value.totalInterest || 0))
const insight = computed(() => {
    const m = diffMonthly.value, i = diffInterest.value, t = 300
    if (Math.abs(m) < t && Math.abs(i) < t) return '兩方案的月付與總利息相近，可再比較寬限期壓力與申請資格。'
    if (m > 0 && i < 0) return `一般房貸月付較高（多 $ ${fmt(m)}），但完整清償的總利息反而較低——貸款年限與寬限期拉得越長，付出的總利息越多。`
return `青安3.0月付較低，但總利息較高。寬限期只減輕前期負擔，寬限期結束後的「真實月付」才是長期壓力來源。`
    return '兩案各有優勢，請同時比較「寬限期後的真實月付」與總利息。'
})

// ── 工具 ───────────────────────────────────────────────────────
const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'
const fmtRate = (n) => parseFloat(Number(n).toFixed(3)).toString()

const segmentLabel = (seg, totalMonths) => {
    const startYear = Math.floor((seg.fromMonth - 1) / 12) + 1
    const endYear = Math.floor((seg.toMonth - 1) / 12) + 1
    let label
    if (seg.toMonth >= totalMonths) label = `第 ${startYear} 年起`
    else if (startYear === endYear) label = `第 ${startYear} 年`
    else label = `第 ${startYear}～${endYear} 年`
    return seg.grace ? `${label}（寬限期）` : label
}
const sideSubtitle = (side) => side.key === 'a'
    ? `${side.years} 年 / ${fmtRate(side.rate)}% 起（退場至 ${fmtRate(side.rate + 0.5)}%）/ 寬限 ${side.grace} 年`
    : `${side.years} 年 / ${side.rate}% / 寬限 ${side.grace} 年`
const sideMainLabel = (side) => {
    const segs = side.res.segments || []
    if (segs.length > 1) {
        const firstAmortizing = segs.find((s) => !s.grace)
        if (firstAmortizing) return `${segmentLabel(firstAmortizing, side.years * 12)}每月繳`
    }
    return side.grace > 0 ? '寬限期後每月繳' : '每個月要繳'
}
const sideSecondaryLabel = (side) => {
    if (!(side.grace > 0)) return ''
    const segs = side.res.segments || []
    if (segs.length > 1) return `${segmentLabel(segs[0], side.years * 12)}每月繳（只繳利息）`
    return '寬限期內每月繳（只繳利息）'
}
const sideRows = (side) => {
    const rows = []
    const segs = side.res.segments || []
    if (segs.length > 1) {
        segs.forEach((seg) => {
            rows.push({ label: `${segmentLabel(seg, side.years * 12)}每月繳（${fmtRate(seg.rate)}%）`, value: `$ ${fmt(seg.pay)}` })
        })
    }
    rows.push({ label: '利息總共繳多少', value: `$ ${fmt(side.res.totalInterest)}`, tone: 'tax' })
    rows.push({ label: '全部總共要繳', value: `$ ${fmt(side.res.totalPayment)}` })
    return rows
}

const validate = () => {
    sides.value.forEach(s => {
        if (s.rate < 0 || s.rate === undefined) s.rate = 0
        if (s.rate > 20) s.rate = 20
        if (s.years < 1) s.years = 1
        if (s.years > 50) s.years = 50
        if (s.grace < 0) s.grace = 0
        if (s.grace >= s.years) s.grace = Math.max(0, s.years - 1)
    })
}
watch(amountWan, validate)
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

// ── 分享連結 ───────────────────────────────────────────────────
const shareCopied = ref(false)

const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({
        amount: String(Math.round(effectiveAmountWan.value)),
        ra: String(sides.value[0].rate), ya: String(sides.value[0].years), ga: String(sides.value[0].grace),
        rb: String(sides.value[1].rate), yb: String(sides.value[1].years), gb: String(sides.value[1].grace),
    })
    return `${window.location.origin}/tools/mortgage-calculator?tab=qingan&${p.toString()}`
}

const copyShareLink = async () => {
    const ok = await copyTextWithFallback(buildShareURL());
    if (ok) {
        shareCopied.value = true;
        setTimeout(() => { shareCopied.value = false; }, 2000);
    }
};

// ── URL 參數 + localStorage ────────────────────────────────────
onMounted(() => {
    offSharedLoanAmount = onSharedLoanAmountChange((v) => {
        if (v !== amountWan.value) amountWan.value = v
    })
    if (typeof window !== 'undefined') window.addEventListener(MORTGAGE_TAB_EVENT, handleMortgageTab)
    if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.has('amount')) {
            amountWan.value = parseFloat(p.get('amount')) || amountWan.value
            sides.value[0].rate = parseFloat(p.get('ra')) ?? sides.value[0].rate
            sides.value[0].years = parseInt(p.get('ya')) || sides.value[0].years
            sides.value[0].grace = parseInt(p.get('ga')) ?? sides.value[0].grace
            sides.value[1].rate = parseFloat(p.get('rb')) ?? sides.value[1].rate
            sides.value[1].years = parseInt(p.get('yb')) || sides.value[1].years
            sides.value[1].grace = parseInt(p.get('gb')) ?? sides.value[1].grace
            if (typeof amountWan.value === 'number' && amountWan.value > 0) setSharedLoanAmountWan(amountWan.value)
            return
        }
    }
    try {
        const saved = localStorage.getItem('taicalc_mortgage_compare')
        if (saved) {
            const d = JSON.parse(saved)
            if (d.amountWan) amountWan.value = d.amountWan
            if (d.sides) sides.value = d.sides
        }
    } catch (_) {}
    // 共用貸款總額：有共用值就採用（覆蓋 localStorage 還原值）
    const shared = getSharedLoanAmountWan()
    if (shared !== null) amountWan.value = shared
})

watch([amountWan, sides], () => {
    if (typeof localStorage === 'undefined') return
    validate()
    try {
        localStorage.setItem('taicalc_mortgage_compare', JSON.stringify({
            amountWan: amountWan.value,
            sides: sides.value.map(s => ({ key: s.key, label: s.label, rate: s.rate, years: s.years, grace: s.grace })),
        }))
    } catch (_) {}
}, { deep: true })
</script>
