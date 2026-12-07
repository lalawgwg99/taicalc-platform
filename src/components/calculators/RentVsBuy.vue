// TaiCalc 比較器：買房 vs 租屋
// 比較買房（月付+持有成本+資產累積）與租屋（租金+頭期款投資）的長期成本與期末淨資產。
<template>
    <div class="calculator-shell space-y-4">

        <div class="card-surface p-5 space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="fld-041a3b61" class="block text-xs font-medium text-ink-400 mb-1.5">房價（萬）</label>
                    <input id="fld-041a3b61" type="text" inputmode="decimal" v-model.number="homePriceWan" aria-label="房價" placeholder="1200"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-3729ba11" class="block text-xs font-medium text-ink-400 mb-1.5">頭期款（萬）</label>
                    <input id="fld-3729ba11" type="text" inputmode="decimal" v-model.number="downWan" aria-label="頭期款" placeholder="300"
                    class="input-clean font-semibold tabular-nums">
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="fld-c46be16f" class="block text-xs font-medium text-ink-400 mb-1.5">房貸利率（%）</label>
                    <input id="fld-c46be16f" type="text" inputmode="decimal" v-model.number="rate" step="0.05" aria-label="房貸利率"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-a521baf6" class="block text-xs font-medium text-ink-400 mb-1.5">房貸年限</label>
                    <input id="fld-a521baf6" type="text" inputmode="decimal" v-model.number="loanYears" min="10" max="40" aria-label="房貸年限"
                    class="input-clean font-semibold">
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="fld-083cc2cd" class="block text-xs font-medium text-ink-400 mb-1.5">月租金（元）</label>
                    <input id="fld-083cc2cd" type="text" inputmode="decimal" v-model.number="monthlyRent" aria-label="月租金" placeholder="25000"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-85e4d918" class="block text-xs font-medium text-ink-400 mb-1.5">持有/租期（年）</label>
                    <input id="fld-85e4d918" type="text" inputmode="decimal" v-model.number="years" min="1" max="40" aria-label="持有年數"
                    class="input-clean font-semibold">
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <label for="fld-a6eeb518" class="block text-xs font-medium text-ink-400 mb-1.5">房價年漲幅（%）</label>
                    <input id="fld-a6eeb518" type="text" inputmode="decimal" v-model.number="homeAppr" step="0.5" aria-label="房價年漲幅"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-099c1238" class="block text-xs font-medium text-ink-400 mb-1.5">租金年漲幅（%）</label>
                    <input id="fld-099c1238" type="text" inputmode="decimal" v-model.number="rentAppr" step="0.5" aria-label="租金年漲幅"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-3c352a53" class="block text-xs font-medium text-ink-400 mb-1.5">投資報酬率（%）</label>
                    <input id="fld-3c352a53" type="text" inputmode="decimal" v-model.number="investRate" step="0.5" aria-label="投資報酬率"
                    class="input-clean font-semibold tabular-nums">
                </div>
            </div>
            <p class="text-[11px] text-ink-400">買房另估每年房屋稅+地價稅+管理費約房價 1%；租屋頭期款投入投資。均為估算假設。</p>
        </div>

        <div class="grid gap-3 md:grid-cols-2 items-stretch">
            <ResultReceipt
                title="買房"
                subtitle="月付 + 持有成本"
                main-label="每月總支出"
                :main-value="`$${fmt(buyMonthly)}`"
                main-tone="brand"
                :rows="[
                { label: '到時候房子值多少', value: `$${fmt(homeValue)}` },
                { label: '到時候還欠多少', value: `− $${fmt(remainingLoan)}`, tone: 'tax' },
                { label: '到時候淨賺多少', value: `$${fmt(buyNetAsset)}` },
                ]"
            />
            <ResultReceipt
                title="租屋"
                subtitle="租金支出"
                main-label="每月租金"
                :main-value="`$${fmt(monthlyRent)}`"
                main-tone="neutral"
                :rows="[
                { label: '頭期款投資變多少', value: `$${fmt(downInvest)}` },
                { label: '到時候淨賺多少', value: `$${fmt(rentNetAsset)}` },
                ]"
            />
        </div>

        <div class="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">哪個划算</p>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[10px] text-ink-400">本比較未計裝潢、仲介、搬家與心理因素；房價與租金漲幅假設會大幅影響結果。</p>
        </div>

        <div class="flex gap-2">
            <button @click="copyShareLink"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-paper-300 bg-white text-sm text-ink-600 hover:border-brand-200 hover:text-brand-600 transition-all">
                {{ shareCopied ? '已複製連結 ✓' : '複製比較結果連結' }}
            </button>
            <a href="/tools/mortgage-calculator?tab=owncost"
                class="flex-1 flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 transition-all hover:border-brand-400 hover:bg-brand-100">
                進階：買房持有成本試算
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import { calculateRentVsBuy } from '../../utils/calculators/rentVsBuy';

const homePriceWan = ref(1200)
const downWan = ref(300)
const rate = ref(2)
const loanYears = ref(30)
const monthlyRent = ref(25000)
const years = ref(10)
const homeAppr = ref(3)
const rentAppr = ref(2)
const investRate = ref(5)

// 計算邏輯在 utils/calculators/rentVsBuy.ts（2026-12-07 合併時抽出，公式逐字保留）
const result = computed(() => calculateRentVsBuy({
    homePriceWan: homePriceWan.value,
    downWan: downWan.value,
    rate: rate.value,
    loanYears: loanYears.value,
    monthlyRent: monthlyRent.value,
    years: years.value,
    homeAppr: homeAppr.value,
    rentAppr: rentAppr.value,
    investRate: investRate.value,
}))
const buyMonthly = computed(() => result.value.buyMonthly)
const homeValue = computed(() => result.value.homeValue)
const remainingLoan = computed(() => result.value.remainingLoan)
const buyNetAsset = computed(() => result.value.buyNetAsset)
const downInvest = computed(() => result.value.downInvest)
const rentNetAsset = computed(() => result.value.rentNetAsset)

const insight = computed(() => {
    const diff = buyNetAsset.value - rentNetAsset.value
    if (diff > 0) return `${years.value} 年後：買房到時候淨賺約 $${fmt(buyNetAsset.value)}，租屋約 $${fmt(rentNetAsset.value)}，買房多 $${fmt(diff)}（假設房價每年漲 ${homeAppr.value}%）。`
    if (diff < 0) return `${years.value} 年後：租屋到時候淨賺約 $${fmt(rentNetAsset.value)}，買房約 $${fmt(buyNetAsset.value)}，租屋多 $${fmt(-diff)}——房價漲得比投資慢的時候，租屋＋投資可能更划算。`
    return '兩個算下來差不多，看你想住得穩一點，還是保持彈性。'
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (homePriceWan.value < 0) homePriceWan.value = 0
    if (downWan.value < 0) downWan.value = 0
    if (downWan.value > homePriceWan.value) downWan.value = homePriceWan.value
    if (rate.value < 0) rate.value = 0
    if (loanYears.value < 1) loanYears.value = 1
    if (loanYears.value > 40) loanYears.value = 40
    if (monthlyRent.value < 0) monthlyRent.value = 0
    if (years.value < 1) years.value = 1
    if (years.value > 40) years.value = 40
}
watch([homePriceWan, downWan, rate, loanYears, monthlyRent, years], validate, { deep: true })

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({
        h: String(Math.round(homePriceWan.value)), d: String(Math.round(downWan.value)),
        r: String(rate.value), ly: String(loanYears.value), rent: String(Math.round(monthlyRent.value)),
        y: String(years.value), ha: String(homeAppr.value), ra: String(rentAppr.value), ir: String(investRate.value),
    })
    return `${window.location.origin}/tools/mortgage-calculator?tab=rentbuy&${p.toString()}`
}
const copyShareLink = async () => {
    try {
        await navigator.clipboard.writeText(buildShareURL())
        shareCopied.value = true
        setTimeout(() => { shareCopied.value = false }, 2500)
    } catch (_) {}
}
onMounted(() => {
    if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.has('h')) homePriceWan.value = parseFloat(p.get('h')) || homePriceWan.value
        if (p.has('d')) downWan.value = parseFloat(p.get('d')) || downWan.value
        if (p.has('y')) years.value = parseInt(p.get('y')) || years.value
    }
})
</script>
