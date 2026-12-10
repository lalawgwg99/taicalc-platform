// TaiCalc：股利所得課稅選擇試算器
// 輸入全年股利所得（54C）＋股利以外的綜合所得淨額，合併計稅（8.5% 抵減、
// 上限 8 萬元）vs 分離課稅（28%）兩路並排，直接給選哪個、省多少。
<template>
    <div class="calculator-shell space-y-4">

        <div class="calc-two-col">
        <div>
        <div class="card-surface p-5 space-y-3">
            <!-- 所得年度切換 -->
            <div class="seg-control">
                <button type="button" :aria-pressed="taxYear === '115'" @click="taxYear = '115'" :class="['seg-btn', taxYear === '115' ? 'seg-btn-active' : '']">115 年度（2026 所得）</button>
                <button type="button" :aria-pressed="taxYear === '114'" @click="taxYear = '114'" :class="['seg-btn', taxYear === '114' ? 'seg-btn-active' : '']">114 年度（2025 所得）</button>
            </div>
            <div>
                <label for="fld-dividend-income" class="block text-xs font-medium text-ink-400 mb-1.5">全年股利所得（54C，元）</label>
                <input id="fld-dividend-income" type="text" inputmode="decimal" v-model.number="dividendIncome" aria-label="全年股利所得" placeholder="輸入股利所得"
                    class="input-clean text-lg font-semibold tabular-nums">
            </div>
            <div>
                <label for="fld-other-net" class="block text-xs font-medium text-ink-400 mb-1.5">股利以外的綜合所得淨額（元）</label>
                <input id="fld-other-net" type="text" inputmode="decimal" v-model.number="otherNetIncome" aria-label="股利以外的綜合所得淨額" placeholder="輸入綜合所得淨額"
                    class="input-clean text-lg font-semibold tabular-nums">
            </div>
            <p class="text-[11px] text-ink-400">股利填扣繳憑單 54C 那一欄（國內股利或盈餘所得）。ETF 配息只填 54C 那一塊：通知書上的 76（已實現資本利得）個人停徵所得稅、71（海外所得）不併入綜所稅，兩塊都不要算進來。</p>
            <p class="text-[11px] text-ink-400">綜合所得淨額＝全年所得扣掉免稅額與各項扣除額之後的數字，不含股利。不知道數字多少，先用<a href="/tools/income-tax-calculator" class="underline underline-offset-2">綜合所得稅試算</a>算不含股利的淨額，再回來填。</p>
            <p class="text-[11px] text-ink-400">{{ taxYear === '115' ? '115 年度（2026 年所得，2027 年 5 月申報）級距：61 萬以下 5%、138 萬以下 12%、277 萬以下 20%、519 萬以下 30%、超過 519 萬 40%。' : '114 年度（2025 年所得，2026 年 5 月申報）級距：59 萬以下 5%、133 萬以下 12%、266 萬以下 20%、498 萬以下 30%、超過 498 萬 40%。' }}</p>
        </div>

        </div>
        <div class="calc-result-col">
        <div class="grid gap-3 items-stretch">
            <ResultReceipt
                title="結論"
                :subtitle="verdictSubtitle"
                :main-label="verdictLabel"
                :main-value="verdictValue"
                main-tone="brand"
                :rows="[
                    { label: '合併計稅總稅額', value: `$${fmt(result.combinedTotalTax)}` },
                    { label: '分離課稅總稅額', value: `$${fmt(result.separateTotalTax)}` },
                ]"
            />
            <div class="grid gap-3 md:grid-cols-2 items-stretch">
            <ResultReceipt
                title="合併計稅"
                subtitle="股利併入綜所，享 8.5% 抵減"
                main-label="總稅額"
                :main-value="`$${fmt(result.combinedTotalTax)}`"
                :rows="[
                    { label: '綜合所得淨額（含股利）', value: `$${fmt(result.combinedTaxableIncome)}` },
                    { label: '級距稅額', value: `$${fmt(result.combinedBaseTax)}` },
                    { label: '股利抵減 8.5%', value: result.dividendCredit > 0 ? `−$${fmt(result.dividendCredit)}` : '$0', tone: result.dividendCredit > 0 ? 'tax' : 'neutral' },
                    { label: '股利實際多繳', value: combinedDividendText, tone: result.combinedDividendTax > 0 ? 'tax' : 'neutral' },
                    { label: '併入後邊際稅率', value: pct(result.marginalRateAfter) },
                ]"
            />
            <ResultReceipt
                title="分離課稅 28%"
                subtitle="股利不併入綜所，單一稅率"
                main-label="總稅額"
                :main-value="`$${fmt(result.separateTotalTax)}`"
                :rows="[
                    { label: '股利以外淨額', value: `$${fmt(result.otherNetIncome)}` },
                    { label: '其餘所得稅額', value: `$${fmt(result.separateOtherTax)}` },
                    { label: '股利 × 28%', value: `$${fmt(result.separateDividendTax)}`, tone: result.separateDividendTax > 0 ? 'tax' : 'neutral' },
                    { label: '股利實質稅率', value: '28%' },
                    { label: '不含股利邊際稅率', value: pct(result.marginalRateBefore) },
                ]"
            />
            </div>
        </div>
        </div>
        </div>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">差異解讀</p>
            <ul class="text-xs leading-relaxed text-ink-500 space-y-1 list-disc pl-4">
                <li v-for="(line, i) in insight" :key="i">{{ line }}</li>
            </ul>
            <p class="text-[11px] text-ink-400">試算結果不是申報金額，實際應納稅額以國稅局核定為準。選分離課稅會影響長照特別扣除與房屋租金特別扣除：股利按 28% 分開計稅者，那兩項直接不適用，報稅前一併算進去再決定。</p>
        </div>

        <div class="flex gap-2">
            <a href="/tools/income-tax-calculator"
                class="flex-1 flex items-center justify-center gap-2 px-0 py-2.5 text-sm font-semibold text-[#1D4B34] hover:underline transition-all">
                算綜合所得淨額
                <span aria-hidden="true">→</span>
            </a>
            <a href="/tools/etf-dividend-calculator"
                class="flex-1 flex items-center justify-center gap-2 px-0 py-2.5 text-sm text-ink-600 hover:text-[#1D4B34] hover:underline transition-all">
                算 ETF 配息實領
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import { calculateDividendTax } from '../../utils/calculators/dividendTax';

const taxYear = ref('115')
const dividendIncome = ref(200000)
const otherNetIncome = ref(800000)

const result = computed(() => calculateDividendTax(dividendIncome.value, otherNetIncome.value, taxYear.value))

const verdictLabel = computed(() => {
    if (result.value.recommendation === 'combined') return '合併計稅省'
    if (result.value.recommendation === 'separate') return '分離課稅省'
    return '兩種算法一樣'
})
const verdictValue = computed(() => `$${fmt(Math.abs(result.value.saving))}`)
const verdictSubtitle = computed(() => {
    if (result.value.recommendation === 'combined') return '選合併計稅，股利抵減幫你省稅'
    if (result.value.recommendation === 'separate') return '選分離課稅 28%，股利別併進來'
    return '兩種算法總稅額相同，選哪個都沒差'
})

const combinedDividendText = computed(() => {
    const v = result.value.combinedDividendTax
    if (v > 0) return `$${fmt(v)}（實質稅率 ${pct(result.value.combinedDividendRate)}）`
    if (v < 0) return `−$${fmt(-v)}（抵減有餘，幫其他所得省稅）`
    return '$0'
})

const jumpThresholdLabel = computed(() => {
    const table115 = { 0.05: '61 萬', 0.12: '138 萬', 0.2: '277 萬', 0.3: '519 萬' }
    const table114 = { 0.05: '59 萬', 0.12: '133 萬', 0.2: '266 萬', 0.3: '498 萬' }
    const table = result.value.taxYear === '115' ? table115 : table114
    return table[result.value.marginalRateBefore] ?? ''
})

const insight = computed(() => {
    const parts = []
    const r = result.value
    if (r.dividendIncome <= 0) {
        parts.push('股利是 0 元，兩種算法稅額完全一樣；有股利再回來比。')
        return parts
    }
    if (r.bracketJumped) {
        parts.push(`股利併進來後，你的邊際稅率從 ${pct(r.marginalRateBefore)} 跳到 ${pct(r.marginalRateAfter)}：淨額超過 ${jumpThresholdLabel.value}的部分改用高一級的稅率算。跳級不等於要改選分離——這次${r.recommendation === 'combined' ? '合併還是省' : r.recommendation === 'separate' ? '分離比較省' : '兩邊一樣'}，看的是總稅額，不是級距。`)
    }
    if (r.creditCapped && r.recommendation === 'combined') {
        parts.push(`股利 $${fmt(r.dividendIncome)} 已經超過約 94 萬元、抵減封頂 8 萬元，合併還是省 $${fmt(r.saving)}——94 萬是抵減封頂點，不是切換點，股利多不代表該選分離。`)
    } else if (r.creditCapped) {
        parts.push(`股利 $${fmt(r.dividendIncome)} 已經超過約 94 萬元，抵減封頂 8 萬元、多領的股利不再有抵減，這是這次分離勝出的原因之一。`)
    } else if (r.dividendCredit > 0) {
        parts.push(`股利抵減 $${fmt(r.dividendCredit)}，離上限 8 萬元還差 $${fmt(80000 - r.dividendCredit)}（股利到 941,177 元才抵滿）。`)
    }
    if (r.combinedDividendTax <= 0) {
        parts.push('抵減比股利推升的稅還多：合併下股利這塊等於不用錢，多的抵減還幫你省了其他所得的稅。')
    } else if (r.combinedDividendRate > 0.28) {
        parts.push(`注意：股利在合併下實質稅率 ${pct(r.combinedDividendRate)}，已經超過分離的 28%，所以這次分離比較省。股利再多一點、或你的淨額再高一點，分離會越省越多。`)
    } else {
        parts.push(`股利在合併下實質稅率只有 ${pct(r.combinedDividendRate)}，比 28% 低 ${pct(0.28 - r.combinedDividendRate)}，合併比較省。`)
    }
    if (r.recommendation === 'separate') {
        parts.push('分離課稅的股利不計入綜合所得總額，但也拿不到 8.5% 抵減；而且選分離就不能用長照、房屋租金特別扣除，有這兩項的人要把損失一起算進去。')
    }
    return parts
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'
const pct = (r) => `${(r * 100).toFixed(1).replace(/\.0$/, '')}%`

watch(dividendIncome, (v) => { if (v < 0) dividendIncome.value = 0; if (v > 100000000) dividendIncome.value = 100000000 })
watch(otherNetIncome, (v) => { if (v < 0) otherNetIncome.value = 0; if (v > 100000000) otherNetIncome.value = 100000000 })
</script>
