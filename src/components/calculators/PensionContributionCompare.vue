// TaiCalc 比較器：勞退自提 0% vs 6%
// 比較每月自提 6% 進勞退專戶（享節稅）與不自提（6% 薪資一般投資）的長期差異。
<template>
    <div class="calculator-shell space-y-4">

        <div class="calc-two-col">
        <div>
        <div class="card-surface p-5 space-y-3">
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="fld-03e1be7b" class="block text-xs font-medium text-ink-400 mb-1.5">月薪（元）</label>
                    <input id="fld-03e1be7b" type="text" inputmode="decimal" v-model.number="salary" aria-label="月薪" placeholder="45000"
                    class="input-clean font-semibold tabular-nums">
                    <p class="text-[11px] text-ink-400 mt-1">對應勞退月提繳工資 $ {{ monthlyWageGrade.toLocaleString() }} 元（級距制，提撥以此為基數）。</p>
                </div>
                <div>
                    <label for="fld-174aa272" class="block text-xs font-medium text-ink-400 mb-1.5">年資（年）</label>
                    <input id="fld-174aa272" type="text" inputmode="decimal" v-model.number="years" min="1" max="40" aria-label="年資"
                    class="input-clean font-semibold">
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="fld-6019840a" class="block text-xs font-medium text-ink-400 mb-1.5">投資報酬率（%）</label>
                    <input id="fld-6019840a" type="text" inputmode="decimal" v-model.number="roi" step="0.5" aria-label="投資報酬率"
                    class="input-clean font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-bd1aed26" class="block text-xs font-medium text-ink-400 mb-1.5">所得稅率（%）</label>
                    <input id="fld-bd1aed26" type="text" inputmode="decimal" v-model.number="taxRate" @change="taxRateManual = true" step="1" aria-label="所得稅率"
                    class="input-clean font-semibold tabular-nums">
                </div>
            </div>
            <p class="text-[11px] text-ink-400">自提 6% 享免計入當年度所得之節稅優惠；不自提則將 6% 薪資投入一般投資。均為複利估算。</p>
        </div>

        </div>
        <div class="calc-result-col">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-1 items-stretch">
            <ResultReceipt
                title="自提 6%（勞退專戶）"
                subtitle="每月提撥 + 節稅"
                main-label="最後帳戶有多少"
                :main-value="`$ ${fmt(contributionFV)}`"
                main-tone="brand"
                :rows="[
                { label: '每月存入', value: `$ ${fmt(monthlyContribution)}` },
                { label: '累積省下的稅', value: `$ ${fmt(totalTaxSaving)}`, tone: 'growth' },
                { label: '節稅再投入後總計', value: `$ ${fmt(contributionFV + taxSavingFV)}`, tone: 'growth' },
                ]"
            />
            <ResultReceipt
                title="不自提（一般投資）"
                subtitle="6% 薪資自行投資"
                main-label="最後投資有多少"
                :main-value="`$ ${fmt(investFV)}`"
                main-tone="neutral"
                :rows="[
                { label: '每月投入', value: `$ ${fmt(monthlyContribution)}` },
                { label: '無節稅', value: '—' },
                { label: '節稅再投入後總計', value: `$ ${fmt(investFV)}` },
                ]"
            />
        </div>
        </div>
        </div>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">省稅效果</p>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">自提 6% 每年大約省稅 $ {{ fmt(yearlyTaxSaving) }}。勞退專戶有保證收益，但要到法定年齡才能領出來。</p>
        </div>

        <div class="flex gap-2">
            <button @click="copyShareLink"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm text-ink-600 hover:text-ink-800 hover:underline transition-all">
                {{ shareCopied ? '已複製連結 ✓' : '複製比較結果連結' }}
            </button>
            <a href="/tools/labor-pension-calculator"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#1D4B34] hover:underline transition-all">
                進階試算 
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { copyTextWithFallback } from '../../utils/clipboard';
import { ref, computed, watch, onMounted } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import { getPensionGrade } from '../../utils/calculators/pensionGrade';
import { estimateMarginalTaxRate } from '../../utils/calculators/laborPension';

const salary = ref(45000)
const years = ref(30)
const roi = ref(5)
const taxRate = ref(estimateMarginalTaxRate(45000))
const taxRateManual = ref(false)
watch(salary, (v) => { if (!taxRateManual.value) taxRate.value = estimateMarginalTaxRate(Number(v) || 0) })

// 提撥以勞退月提繳工資（級距）為基數，與主計算器一致，不直接用月薪乘算
const monthlyWageGrade = computed(() => getPensionGrade(salary.value))
const monthlyContribution = computed(() => Math.round(monthlyWageGrade.value * 0.06))
const yearlyTaxSaving = computed(() => Math.round(monthlyContribution.value * 12 * (taxRate.value || 0) / 100))

// 每月投入的複利終值（月投入）
const fvMonthly = (monthly, nYears, annualRate) => {
    const n = nYears * 12
    const r = (annualRate || 0) / 100 / 12
    if (r <= 0) return monthly * n
    return Math.round(monthly * ((Math.pow(1 + r, n) - 1) / r))
}
const contributionFV = computed(() => fvMonthly(monthlyContribution.value, years.value, roi.value))
const investFV = computed(() => fvMonthly(monthlyContribution.value, years.value, roi.value))
// 節稅金額若也投入投資
const taxSavingFV = computed(() => fvMonthly(Math.round(yearlyTaxSaving.value / 12), years.value, roi.value))
const totalTaxSaving = computed(() => Math.round(yearlyTaxSaving.value * years.value))

const insight = computed(() => {
    const diff = taxSavingFV.value
    if (diff <= 0) return '請輸入月薪與年資。'
    return `自提 6% 省下的稅如果也拿去投資，${years.value} 年可多累積約 $ ${fmt(diff)}。稅率越高、自提越划算；但勞退的錢要到法定年齡才能領。`
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (salary.value < 0) salary.value = 0
    if (salary.value > 300000) salary.value = 300000
    if (years.value < 1) years.value = 1
    if (years.value > 40) years.value = 40
    if (roi.value < 0) roi.value = 0
    if (roi.value > 20) roi.value = 20
    if (taxRate.value < 0) taxRate.value = 0
    if (taxRate.value > 40) taxRate.value = 40
}
watch([salary, years, roi, taxRate], validate)

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({ tab: 'selfpay', s: String(Math.round(salary.value)), y: String(years.value), r: String(roi.value), t: String(taxRate.value) })
    return `${window.location.origin}/tools/labor-pension-calculator?${p.toString()}`
}
const copyShareLink = async () => {
    const ok = await copyTextWithFallback(buildShareURL());
    if (ok) {
        shareCopied.value = true;
        setTimeout(() => { shareCopied.value = false; }, 2000);
    }
};
onMounted(() => {
    if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        if (p.has('s')) salary.value = parseFloat(p.get('s')) || salary.value
        if (p.has('y')) years.value = parseInt(p.get('y')) || years.value
    }
})
</script>
