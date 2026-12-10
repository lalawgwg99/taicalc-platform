// TaiCalc 比較器：夏月 vs 非夏月電費
// 同用電度數，比較台電夏月與非夏月累進電價的費用差異。
<template>
    <div class="calculator-shell space-y-4">

        <!-- 共用輸入 -->
        <div class="card-surface p-5">
            <label for="fld-822aae09" class="block text-xs font-medium text-ink-400 mb-1.5">每月用電度數（度）</label>
            <input id="fld-822aae09" type="text" inputmode="decimal" v-model.number="kwh" aria-label="每月用電度數" placeholder="500"
                class="input-clean text-xl font-semibold tabular-nums">
            <p class="mt-2 text-[11px] text-ink-400">同樣用電度數，比較夏天跟其他月份的電費差多少（台電 2025-10-01 開始的費率）</p>
        </div>

        <!-- 結果對照（收據式） -->
        <div id="summer-compare" class="grid gap-3 md:grid-cols-2 items-stretch scroll-mt-6">
            <ResultReceipt
                title="夏月（6~9 月）"
                subtitle="度數越高越貴"
                main-label="電費總額"
                :main-value="`$ ${fmt(summer.totalCost)}`"
                :main-tone="'tax'"
                :rows="summerRows"
            />
            <ResultReceipt
                title="非夏月"
                subtitle="度數越高越貴"
                main-label="電費總額"
                :main-value="`$ ${fmt(winter.totalCost)}`"
                :main-tone="'brand'"
                :rows="winterRows"
            />
        </div>

        <!-- 差異摘要 -->
        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">夏天比其他月份貴多少</p>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <p class="text-[11px] text-ink-400">貴了多少</p>
                    <p class="text-lg font-bold tabular-nums text-amber-600">+$ {{ fmt(diff) }}</p>
                </div>
                <div>
                    <p class="text-[11px] text-ink-400">夏月平均一度</p>
                    <p class="text-lg font-bold tabular-nums text-ink-700">{{ numKwh > 0 ? '$ ' + avgSummer.toFixed(2) : '—' }}</p>
                </div>
            </div>
            <p class="text-xs leading-relaxed text-ink-500">{{ insight }}</p>
            <p class="text-[11px] text-ink-400">台電家用電價：夏月一度 $1.78–$8.86、其他月份 $1.78–$7.03，用的是 2025-10-01 開始的費率。</p>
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
        </div>
    </div>
</template>

<script setup>
import { copyTextWithFallback } from '../../utils/clipboard';
import { ref, computed, watch, onMounted } from 'vue';
import ResultReceipt from '../ResultReceipt.vue';
import {
    SUMMER_ELECTRICITY_RATES,
    NON_SUMMER_ELECTRICITY_RATES,
    calcElectricityCostSummary,
} from '../../utils/calculators/electricity';

const kwh = ref(500)

// 輸入框是 text＋.number：打字母時 v-model 會保留字串，計算一律先淨化成數字，避免文案回顯「用電 abc 度」
const numKwh = computed(() => {
    const n = Number(kwh.value)
    return Number.isFinite(n) ? Math.min(100000, Math.max(0, n)) : 0
})

const summer = computed(() => calcElectricityCostSummary(numKwh.value, SUMMER_ELECTRICITY_RATES))
const winter = computed(() => calcElectricityCostSummary(numKwh.value, NON_SUMMER_ELECTRICITY_RATES))

const buildRows = (summary) => {
    // 明細列全級距、金額計至角（小數 1 位）與主計算機一致；只列前三級或逐級進位至元都會讓明細加總對不上總額（2026-12-08 實測）
    const rows = summary.tiers.map(t => ({ label: t.label, value: `$ ${t.cost.toLocaleString('zh-TW', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}` }))
    // 每月最低收補的金額也要列出，否則低用電時明細加總對不上總額
    if (summary.minimumChargeApplied > 0) rows.push({ label: '每月最低收補的', value: `+$ ${fmt(summary.minimumChargeApplied)}` })
    return rows
}
const summerRows = computed(() => buildRows(summer.value))
const winterRows = computed(() => buildRows(winter.value))

const diff = computed(() => Math.max(0, (summer.value.totalCost || 0) - (winter.value.totalCost || 0)))
const avgSummer = computed(() => numKwh.value > 0 ? (summer.value.totalCost || 0) / numKwh.value : 0)
const insight = computed(() => {
    if (numKwh.value <= 0) return '用電 0 度仍有每月最低收 100 元（台電最低用電量與最低收費規定），夏月與非夏月相同。'
    if (numKwh.value <= 120) return '用電量在基本級距內，夏月與非夏月費率相同，電費差異不大。'
    return `用電 ${numKwh.value} 度，夏天比其他月份貴約 $ ${fmt(diff.value)} 元。用越多差越多——夏天省電（尤其是冷氣）最有效。`
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

const validate = () => {
    if (kwh.value < 0) kwh.value = 0
    if (kwh.value > 100000) kwh.value = 100000
}
watch(kwh, validate)

const shareCopied = ref(false)
const buildShareURL = () => {
    if (typeof window === 'undefined') return ''
    const p = new URLSearchParams({ kwh: String(Math.round(kwh.value)) })
    return `${window.location.origin}/tools/electricity-calculator?tab=summer&${p.toString()}`
}
const copyShareLink = async () => {
    const ok = await copyTextWithFallback(buildShareURL());
    if (ok) {
        shareCopied.value = true;
        setTimeout(() => { shareCopied.value = false; }, 2000);
    }
};

onMounted(() => {
    let wantSummer = false
    if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search)
        wantSummer = p.get('tab') === 'summer'
        if (p.has('kwh')) {
            kwh.value = parseFloat(p.get('kwh')) || kwh.value
        } else {
            try {
                const saved = localStorage.getItem('taicalc_elec_compare')
                if (saved) kwh.value = JSON.parse(saved).kwh ?? kwh.value
            } catch (_) {}
        }
    }
    // 分享連結 ?tab=summer：捲動到夏月比較區（kwh 還原照常）
    if (wantSummer) {
        setTimeout(() => {
            document.getElementById('summer-compare')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 150)
    }
})

watch(kwh, () => {
    if (typeof localStorage === 'undefined') return
    validate()
    try { localStorage.setItem('taicalc_elec_compare', JSON.stringify({ kwh: kwh.value })) } catch (_) {}
})
</script>
