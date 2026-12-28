// TaiCalc 比較器：0050 vs 0056 vs 006208（台股 ETF 定期定額）
// 以歷史年化報酬概估比較三檔 ETF 的定期定額累積成果。
<template>
    <div class="calculator-shell space-y-4">

        <div class="card-surface p-5 space-y-3">
            <div>
                <label for="fld-817c0f4e" class="block text-xs font-medium text-ink-400 mb-1.5">每月投入金額（元）</label>
                <input id="fld-817c0f4e" type="text" inputmode="decimal" v-model="monthlyAmount" aria-label="每月投入金額" placeholder="10000"
                class="input-clean text-lg font-semibold tabular-nums">
            </div>
            <div>
                <label for="fld-6e7c6ae1" class="block text-xs font-medium text--ink-400 mb-1.5">投資年數</label>
                <input id="fld-6e7c6ae1" type="text" inputmode="decimal" v-model="years" min="1" max="40" aria-label="投資年數"
                class="input-clean font-semibold">
            </div>
        </div>

        <div class="grid gap-3 md:grid-cols-3 items-stretch">
            <ResultReceipt
                v-for="etf in etfs"
                :key="etf.key"
                :title="etf.name"
                :subtitle="`${etf.rate}% 年化概估`"
                main-label="期滿時帳面總額"
                :main-value="`$ ${fmt(etf.fv)}`"
                :main-tone="etf.key === 'a' ? 'brand' : 'neutral'"
                :rows="[
                { label: '你總共投入', value: `$ ${fmt(totalContribution)}` },
                { label: '賺到的', value: `$ ${fmt(etf.gain)}`, tone: 'growth' },
                ]"
            />
        </div>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">差異解讀</p>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">年化報酬為歷史長期概估（含配息），沒算手續費跟稅，不是保證。</p>
        </div>

        <div class="flex gap-2">
            <button @click="copyShareLink"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm text-ink-600 hover:text-ink-800 hover:underline transition-all">
                {{ shareCopied ? '已複製連結 ✓' : '複製比較結果連結' }}
            </button>
            <a href="/tools/long-term-investing-calculator"
                class="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#1D4B34] hover:underline transition-all">
                看實質報酬
                <span aria-hidden="true">→</span>
            </a>
        </div>
    </div>
</template>

<script setup>
import { copyTextWithFallback } from '../../utils/clipboard';
import { ref, computed, watch, onMounted } from 'vue';
import { normalizeMoneyRef } from '../../utils/moneyInput';
import ResultReceipt from '../ResultReceipt.vue';

const monthlyAmount = ref(10000)
const years = ref(20)
for (const r of [monthlyAmount, years]) normalizeMoneyRef(r);
const rates = { a: 8, b: 8, c: 6.5 } // 0050/006208 市值型、0056 高股息（歷史概估）

const totalContribution = computed(() => Math.round(monthlyAmount.value * 12 * years.value))
const fv = (rate) => {
    const n = years.value * 12
    // 年化報酬是有效年利率，月利率用 (1+r)^(1/12)-1，與長期投資工具同口徑（2026-12-28 巡檢：原 rate/12 高估約 20 萬）
    const r = Math.pow(1 + (rate || 0) / 100, 1 / 12) - 1
    if (r <= 0) return monthlyAmount.value * n
    return Math.round(monthlyAmount.value * ((Math.pow(1 + r, n) - 1) / r))
}
const etfs = computed(() => [
    { key: 'a', name: '0050 市值型', rate: rates.a, fv: fv(rates.a), gain: fv(rates.a) - totalContribution.value },
    { key: 'b', name: '006208 市值型', rate: rates.b, fv: fv(rates.b), gain: fv(rates.b) - totalContribution.value },
    { key: 'c', name: '0056 高股息', rate: rates.c, fv: fv(rates.c), gain: fv(rates.c) - totalContribution.value },
])

const insight = computed(() => {
    const a = fv(rates.a), c = fv(rates.c)
    const diff = a - c
    if (diff <= 0) return '三檔差異不大，可依配息需求選擇。'
    return `長期定期定額下來，市值型（0050/006208）最後大概比高股息（0056）多 $${fmt(diff)}。市值型拼總資產變大，高股息拼每月有錢領。`
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (monthlyAmount.value < 0) monthlyAmount.value = 0
    if (monthlyAmount.value > 1000000) monthlyAmount.value = 1000000
    if (years.value < 1) years.value = 1
    if (years.value > 40) years.value = 40
}
watch(monthlyAmount, validate)
watch(years, validate)

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({ tab: 'etfvs', m: String(Math.round(monthlyAmount.value)), y: String(years.value) })
    return `${window.location.origin}/tools/etf-dividend-calculator?${p.toString()}`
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
        if (p.has('m')) monthlyAmount.value = parseFloat(p.get('m')) || monthlyAmount.value
        if (p.has('y')) years.value = parseInt(p.get('y')) || years.value
    }
})
</script>
