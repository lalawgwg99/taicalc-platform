// TaiCalc 比較器：勞保老年年金 一次領 vs 月領
// 月領擇優取高（A 式／B 式）；一次領 = 平均月投保薪資 × 給付月數。
<template>
    <div class="calculator-shell space-y-4">

        <div class="calc-two-col">
        <div>
        <div class="card-surface p-5 space-y-3">
            <div>
                <label for="fld-bfc7e60b" class="block text-xs font-medium text-ink-400 mb-1.5">平均月投保薪資（元）</label>
                <input id="fld-bfc7e60b" type="text" inputmode="decimal" v-model.number="avgWage" aria-label="平均月投保薪資" placeholder="45800"
                class="input-clean text-lg font-semibold tabular-nums">
            </div>
            <div>
                <label for="fld-e4a511a1" class="block text-xs font-medium text-ink-400 mb-1.5">勞保年資（年）</label>
                <input id="fld-e4a511a1" type="text" inputmode="decimal" v-model.number="years" min="1" max="50" aria-label="勞保年資"
                class="input-clean font-semibold">
            </div>
            <p class="text-[11px] text-ink-400">算法：月領擇優取高（A 式：年資×0.775%＋3,000 元；B 式：年資×1.55%）；一次領前 15 年每年給 1 個月，第 16 年起每年 2 個月（最多 45 個月）。平均月投保薪資上限 45,800 元。</p>
        </div>

        </div>
        <div class="calc-result-col">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-1 items-stretch">
            <ResultReceipt
                title="月領年金"
                subtitle="每月領取"
                main-label="每月金額"
                :main-value="`$ ${fmt(monthly)}`"
                main-tone="brand"
                :rows="[
                { label: '年資', value: `${years} 年` },
                { label: '給付率', value: formulaLabel.value === 'A 式' ? '0.775% / 年＋3,000 元（A 式）' : '1.55% / 年（B 式）' },
                ]"
            />
            <ResultReceipt
                title="一次請領"
                subtitle="一次領取"
                main-label="一次領總額"
                :main-value="`$ ${fmt(lumpSum)}`"
                main-tone="neutral"
                :rows="[
                { label: '給付月數', value: `${months} 個月` },
                { label: '平均投保薪資', value: `$ ${fmt(avgWage)}` },
                ]"
            />
        </div>
        </div>
        </div>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">怎麼選</p>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">月領約 {{ breakevenYears.toFixed(1) }} 年，累計總額就會超過一次領。實際給付仍以勞保局核定為準。</p>
        </div>

        <div class="flex gap-2">
            <button @click="copyShareLink"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm text-ink-600 hover:text-ink-800 hover:underline transition-all">
                {{ shareCopied ? '已複製連結 ✓' : '複製比較結果連結' }}
            </button>
            <a href="/tools/labor-insurance-pension-calculator"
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
import { calculateLaborPension } from '../../utils/calculators/decisionTools';

const avgWage = ref(45800)
const years = ref(30)

const pensionResult = computed(() => calculateLaborPension(avgWage.value, years.value, 65, true))
const monthly = computed(() => pensionResult.value.monthly)
const formulaLabel = computed(() => pensionResult.value.formula)
const months = computed(() => Math.min(45, Math.min(15, Math.max(0, years.value || 0)) + Math.max(0, (years.value || 0) - 15) * 2))
const lumpSum = computed(() => pensionResult.value.lumpSum)
const breakevenYears = computed(() => pensionResult.value.breakEvenYears)
const insight = computed(() => {
    const y = breakevenYears.value
    if (y <= 0) return '請輸入投保薪資與年資。'
    if (y <= 15) return `月領約 ${y.toFixed(1)} 年就能累計超過一次領總額——若預期長壽或需要穩定現金流，月領通常較有利。`
    if (y <= 20) return `月領約 ${y.toFixed(1)} 年超過一次領。若你預期壽命長、或需要每月現金流，月領較合適；否則一次領可靈活運用。`
    return `月領需 ${y.toFixed(1)} 年才超過一次領——若你較早退休、或想一次運用資金，一次領可能是較佳選擇。`
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (avgWage.value < 0) avgWage.value = 0
    if (avgWage.value > 45800) avgWage.value = 45800
    if (years.value < 1) years.value = 1
    if (years.value > 50) years.value = 50
}
watch(avgWage, validate)
watch(years, validate)

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({ tab: 'lump', w: String(Math.round(avgWage.value)), y: String(years.value) })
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
        if (p.has('w')) avgWage.value = parseFloat(p.get('w')) || avgWage.value
        if (p.has('y')) years.value = parseInt(p.get('y')) || years.value
    }
})
</script>
