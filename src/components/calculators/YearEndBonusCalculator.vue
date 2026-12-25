// TaiCalc：年終獎金試算機
// 輸入年終獎金總額，試算預扣所得稅 5%、二代健保補充保費與實拿金額。
<template>
    <div class="calculator-shell space-y-4">
        <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
        <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" :rate-year="PARAM_YEAR" @clear="clearRememberedInputs" />

        <div class="calc-two-col">
        <div>
        <div class="card-surface p-5 space-y-3">
            <!-- 輸入方式切換 -->
            <div class="seg-control">
                <button type="button" :aria-pressed="inputMode === 'total'" @click="inputMode = 'total'" :class="['seg-btn', inputMode === 'total' ? 'seg-btn-active' : '']">填年終總額</button>
                <button type="button" :aria-pressed="inputMode === 'monthly'" @click="inputMode = 'monthly'" :class="['seg-btn', inputMode === 'monthly' ? 'seg-btn-active' : '']">月薪 × 月數</button>
            </div>
            <div v-if="inputMode === 'total'">
                <label for="fld-452f2a5a" class="block text-xs font-medium text-ink-400 mb-1.5">年終獎金總額（元）</label>
                <input id="fld-452f2a5a" type="text" inputmode="decimal" v-model.number="bonus" aria-label="年終獎金總額" placeholder="輸入獎金總額"
                    class="input-clean text-lg font-semibold tabular-nums">
                <div class="quick-chips" role="group" aria-label="年終總額快速選">
                    <button v-for="v in [90500, 90501, 100000, 200000]" :key="v" type="button" class="quick-chip" :aria-pressed="bonus === v" @click="bonus = v">{{ v.toLocaleString() }}</button>
                </div>
                <p class="mt-1.5 text-[11px] text-ink-400">90,500 與 90,501 差 1 元，預扣稅差 4,525 元，點兩顆比比看。</p>
            </div>
            <div v-else class="grid grid-cols-2 gap-3">
                <div>
                    <label for="fld-monthly-salary" class="block text-xs font-medium text-ink-400 mb-1.5">月薪（元）</label>
                    <input id="fld-monthly-salary" type="text" inputmode="decimal" v-model.number="monthlySalary" aria-label="月薪" placeholder="輸入月薪"
                        class="input-clean text-lg font-semibold tabular-nums">
                </div>
                <div>
                    <label for="fld-bonus-months" class="block text-xs font-medium text-ink-400 mb-1.5">年終月數</label>
                    <input id="fld-bonus-months" type="text" inputmode="decimal" v-model.number="bonusMonths" aria-label="年終月數" placeholder="2"
                        class="input-clean text-lg font-semibold tabular-nums">
                </div>
                <p class="col-span-2 text-[11px] text-ink-400">年終總額＝月薪 × 月數＝<span class="font-semibold text-ink-600">${{ fmt(grossBonus) }}</span>，再依下方在職月數比例與扣繳規則試算。健保投保金額已依月薪帶入健保分級表級距，可自行修改。</p>
            </div>
            <div>
                <label for="fld-00d1059e" class="block text-xs font-medium text-ink-400 mb-1.5">健保投保金額（元）</label>
                <input id="fld-00d1059e" type="text" inputmode="decimal" v-model.number="insuredAmount" aria-label="健保投保金額" placeholder="輸入投保金額"
                    class="input-clean font-semibold tabular-nums">
            </div>
            <details class="advanced-fold">
            <summary>進階：其他獎金、在職月數與規則說明</summary>
            <div class="mt-3 space-y-3">
            <div>
                <label for="fld-other-bonus" class="block text-xs font-medium text-ink-400 mb-1.5">今年已領其他獎金（元）</label>
                <input id="fld-other-bonus" type="text" inputmode="decimal" v-model.number="otherBonus" aria-label="今年已領其他獎金" placeholder="0"
                    class="input-clean font-semibold tabular-nums">
            </div>
            <div>
                <label for="fld-service-months" class="block text-xs font-medium text-ink-400 mb-1.5">在職月數（0–12）</label>
                <input id="fld-service-months" type="text" inputmode="decimal" v-model.number="serviceMonths" aria-label="在職月數" placeholder="12"
                    class="input-clean font-semibold tabular-nums">
            </div>
            <p class="text-[11px] text-ink-400">預設 50,600 元對應月薪 5 萬；請依薪資單上的健保投保金額填寫（不是勞保投保薪資）。</p>
            <p class="text-[11px] text-ink-400">在職月數預設 12（全額）；年中到職或離職按在職比例領年終者，填實際在職月數，年終按月數 ÷ 12 比例計算後再扣稅與補充保費。年終總額填全年額；公司已按比例發放者，在職月數填 12、總額填實際發放額，不要重複折算。</p>
            <p class="text-[11px] text-ink-400">三節、績效、分紅等今年已領的獎金都算在內；補充保費按全年累計超過投保金額 4 倍的部分扣 2.11%，不是只看這次年終。</p>
            <p class="text-[11px] text-ink-400">115 年度（2026）起扣點為 90,501 元；全年獎金超過當月投保金額 4 倍，超過部分扣 2.11% 補充保費。</p>
            </div>
            </details>
        </div>

        </div>
        <div class="calc-result-col">
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-1 items-stretch">
            <ResultReceipt
                title="發放當下"
                :subtitle="withholdingTax > 0 ? '達起扣點，預扣 5%' : '未達起扣點，免預扣'"
                main-label="實拿年終"
                :main-value="`$${fmt(netBonus)}`"
                main-tone="brand"
                :rows="[
                    ...(inputMode === 'monthly' ? [{ label: `月薪 $${fmt(monthlySalary)} × ${bonusMonths} 個月`, value: `$${fmt(grossBonus)}` }] : []),
                    { label: '年終總額', value: `$${fmt(grossBonus)}` },
                    ...(prorated ? [{ label: `在職比例 ${serviceMonths}/12`, value: `$${fmt(effectiveBonus)}` }] : []),
                    ...(otherBonus > 0 ? [{ label: '今年已領其他獎金', value: `$${fmt(otherBonus)}` }] : []),
                    { label: '預扣所得稅 (5%)', value: withholdingTax > 0 ? `−$${fmt(withholdingTax)}` : '$0', tone: withholdingTax > 0 ? 'tax' : 'neutral' },
                    { label: '補充保費 (2.11%)', value: suppFee > 0 ? `−$${fmt(suppFee)}` : '$0', tone: suppFee > 0 ? 'tax' : 'neutral' },
                ]"
            />
            <ResultReceipt
                title="關鍵門檻"
                subtitle="115、116 年度同門檻"
                main-label="距離起扣點"
                :main-value="thresholdDiff"
                :rows="[
                    { label: '起扣點', value: '$90,501' },
                    { label: '補充保費門檻', value: `$${fmt(suppThreshold)}` },
                    { label: '預扣稅率', value: '5%' },
                ]"
            />
        </div>
        <!-- 比例條：這筆年終最後怎麼分（實拿／預扣稅／補充保費），寬度依現有 computed 比例 -->
        <div v-if="effectiveBonus > 0" class="mt-3">
            <p class="text-xs font-semibold text-ink-400 mb-1.5">這筆年終怎麼分</p>
            <div class="flex h-3 w-full overflow-hidden rounded-full" role="img"
                :aria-label="`實拿 $${fmt(netBonus)}、預扣稅 $${fmt(withholdingTax)}、補充保費 $${fmt(suppFee)}`">
                <div class="bg-[#1D4B34]" :style="{ width: sharePct(netBonus) }"></div>
                <div v-if="withholdingTax > 0" class="bg-[#A83B2B]" :style="{ width: sharePct(withholdingTax) }"></div>
                <div v-if="suppFee > 0" class="bg-[#A58436]" :style="{ width: sharePct(suppFee) }"></div>
            </div>
            <p class="text-[11px] text-ink-400 mt-1.5 flex flex-wrap gap-x-3">
                <span><span class="text-[#1D4B34] font-bold">■</span> 實拿 ${{ fmt(netBonus) }}</span>
                <span v-if="withholdingTax > 0"><span class="text-[#A83B2B] font-bold">■</span> 預扣稅 ${{ fmt(withholdingTax) }}</span>
                <span v-if="suppFee > 0"><span class="text-[#A58436] font-bold">■</span> 補充保費 ${{ fmt(suppFee) }}</span>
            </p>
        </div>
        <SnapshotButton
            tool-name="年終獎金試算"
            :href="restoreHref"
            :input-summary="inputSummary"
            :metrics="snapshotMetrics"
        />
        <ResultExplainShare
            tool-name="年終獎金試算"
            :input-summary="inputSummary"
            :metrics="snapshotMetrics"
            formula="實拿＝年終總額（按在職月數比例）－預扣所得稅 5%－補充保費 2.11%（全年獎金超過投保金額 4 倍的部分）。"
            :assumptions="['預扣稅不是最後稅額，隔年 5 月申報綜所稅多退少補。', '補充保費看全年累計獎金，不是只看這一次年終。']"
            source-label="健保署（投保金額分級表）"
            source-href="https://www.nhi.gov.tw/ch/cp-19421-f9533-2569-1.html"
            source-note="預扣稅依財政部扣繳規定，實際以公司核算為準"
        />
        </div>
        </div>

        <!-- 結果分享：連結帶輸入模式＋年終總額／月薪月數＋投保金額＋其他獎金＋在職月數 -->
        <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
        <ResultCardShare :card="cardData" filename="taicalc-year-end-bonus.png" tool="year-end-bonus" />
        <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>

        <div class="border-t border-[#E3DCCB] pt-4 space-y-2">
            <p class="text-xs font-semibold text-ink-400 uppercase tracking-wider">這代表什麼</p>
            <ul class="text-xs leading-relaxed text-ink-500 space-y-1 list-disc pl-4">
                <li v-for="(line, i) in insight" :key="i">{{ line }}</li>
            </ul>
            <p class="text-[11px] text-ink-400">預扣稅款不是最終稅額，隔年 5 月申報綜所稅時多退少補。補充保費按全年累計獎金（本次年終＋今年已領其他獎金）超過投保金額 4 倍的部分計扣，實際以公司核算為準。</p>
        </div>

        <div class="flex gap-2">
            <a href="/tools/salary-calculator"
                class="flex-1 flex items-center justify-center gap-2 px-0 py-2.5 text-sm font-semibold text-[#1D4B34] hover:underline transition-all">
                算月薪實拿
                <span aria-hidden="true">→</span>
            </a>
            <a href="/tools/income-tax-calculator"
                class="flex-1 flex items-center justify-center gap-2 px-0 py-2.5 text-sm text-ink-600 hover:text-[#1D4B34] hover:underline transition-all">
                試算綜合所得稅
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
import SnapshotButton from '../SnapshotButton.vue';
import ResultExplainShare from '../ResultExplainShare.vue';
import {
  WITHHOLD_THRESHOLD,
  calculateNetBonus,
  calculateSuppFee,
  calculateSuppThreshold,
  calculateWithholdingTax
} from '../../utils/calculators/yearEndBonus';
import {
  HEALTH_INSURANCE_GRADES,
  HEALTH_INSURANCE_MAX,
  PARAM_YEAR,
  getInsuredSalary
} from '../../data/calculators/taiwanInsurance';

const inputMode = ref('total')
const bonus = ref(100000)
const monthlySalary = ref(50000)
const bonusMonths = ref(2)
const insuredAmount = ref(50600)
const otherBonus = ref(0)
const serviceMonths = ref(12)

// 輸入方式：填總額直接用 bonus；月薪×月數先換算總額，之後流程（在職比例、預扣、補充保費）完全相同。
// 預設填總額，結果與加模式前完全一致。
const grossBonus = computed(() =>
    inputMode.value === 'monthly'
        ? Math.round((monthlySalary.value || 0) * (bonusMonths.value || 0))
        : (bonus.value || 0)
)

// 月薪×月數模式：健保投保金額依月薪帶入健保分級表級距（切換模式與改月薪時同步）。
// 使用者手改投保金額後不再自動覆寫（與轉貸設定規費同款 touched 做法）。
const insuredTouched = ref(false)

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
// 本工具先前完全沒存 localStorage，這次新增；年終扣點、補充保費是年度費率，
// 2027 參數切換後舊數字沿用、顯示「2027 年費率已更新」。
const REMEMBER_KEY = 'yearend';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示
// 記住程式自動帶入的值：watcher 非同步執行，快速輸入月薪時月薪已變、
// 用當下月薪反推會誤判使用者手改而停掉同步（2026-12-13 實測月薪 5 萬停在 50,000）。
const lastAutoInsured = ref(null)
const syncInsuredFromSalary = () => {
    if (inputMode.value !== 'monthly' || insuredTouched.value) return
    const synced = getInsuredSalary(monthlySalary.value || 0, HEALTH_INSURANCE_GRADES, HEALTH_INSURANCE_MAX)
    lastAutoInsured.value = synced
    insuredAmount.value = synced
}
watch(insuredAmount, (v, oldV) => {
    if (inputMode.value === 'monthly' && v !== oldV && v !== lastAutoInsured.value) {
        insuredTouched.value = true
    }
})
watch(inputMode, syncInsuredFromSalary)
// 月薪改變時：投保金額若等於舊月薪本身或舊月薪的級距，代表它是自動帶入（或舊版 bug 留下的月薪原值，
// 如月薪 5 萬停在 50,000 而非級距 50,600，2026-12-14 實測），不是手改值，解除 touched 重新同步；
// 真正手改成其他金額（例如公司只用本薪投保）則保留不覆寫。
watch(monthlySalary, (v, oldV) => {
    if (insuredTouched.value && oldV) {
        const oldGrade = getInsuredSalary(oldV, HEALTH_INSURANCE_GRADES, HEALTH_INSURANCE_MAX)
        if (insuredAmount.value === oldV || insuredAmount.value === oldGrade) insuredTouched.value = false
    }
    syncInsuredFromSalary()
})

// 在職月數比例：年終先按 月數/12 換算實際給付額，預扣稅與補充保費套用到比例後金額。
// 預設 12 個月時比例為 1，所有結果與加欄位前完全一致。
const effectiveBonus = computed(() => {
    const m = Math.min(12, Math.max(0, serviceMonths.value || 0))
    return Math.round(grossBonus.value * m / 12)
})
const prorated = computed(() => (serviceMonths.value || 0) < 12)

const withholdingTax = computed(() => calculateWithholdingTax(effectiveBonus.value))
const suppThreshold = computed(() => calculateSuppThreshold(insuredAmount.value))
const suppFee = computed(() => calculateSuppFee(effectiveBonus.value, insuredAmount.value, otherBonus.value))
const netBonus = computed(() => calculateNetBonus(effectiveBonus.value, insuredAmount.value, otherBonus.value))
const totalBonus = computed(() => effectiveBonus.value + (otherBonus.value || 0))
const thresholdDiff = computed(() => {
    const b = effectiveBonus.value
    if (b >= WITHHOLD_THRESHOLD) return '已超過，須預扣'
    const diff = WITHHOLD_THRESHOLD - b
    return `還差 $${fmt(diff)}`
})

const insight = computed(() => {
    const parts = []
    const b = effectiveBonus.value
    if (prorated.value) {
        parts.push(`在職 ${serviceMonths.value} 個月，年終按 ${serviceMonths.value}/12 比例計算：全額 $${fmt(grossBonus.value)} 換算為 $${fmt(b)}，再扣預扣稅與補充保費。`)
    }
    if (b >= WITHHOLD_THRESHOLD) {
        parts.push(`年終達 90,501 元起扣點，公司會用全部年終扣 5%（$${fmt(withholdingTax.value)}），這就是「90,501 魔咒」——90,501 元實拿比 90,500 元少 4,524 元。`)
    } else if (b > 0) {
        parts.push('未達起扣點，發放時免預扣，但年終仍須併入當年度薪資所得申報。')
    } else {
        parts.push('換算後年終為 0 元，本次沒有年終可領。')
    }
    if (!(insuredAmount.value > 0)) {
        parts.push('健保投保金額尚未填寫，補充保費暫不計算；填入投保金額後會自動試算是否超過 4 倍門檻。')
    } else if (suppFee.value > 0) {
        parts.push(`全年獎金累計 $${fmt(totalBonus.value)}，超過投保金額 4 倍（$${fmt(suppThreshold.value)}），本次扣 2.11% 補充保費 $${fmt(suppFee.value)}。`)
    }
    if (withholdingTax.value > 0) {
        parts.push('被預扣的 5% 不是消失，隔年報稅可抵減，多退少補。')
    }
    return parts
})

const fmt = (n) => n ? Math.round(n).toLocaleString('zh-TW') : '0'

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
// 全部是數字，連結很短，7 個欄位全帶；沒有姓名電話。
const shareEntries = computed(() => [
  { key: 'mode', value: inputMode.value },
  { key: 'bonus', value: Math.round(bonus.value || 0) },
  { key: 'salary', value: Math.round(monthlySalary.value || 0) },
  { key: 'months', value: bonusMonths.value || 0 },
  { key: 'ins', value: Math.round(insuredAmount.value || 0) },
  { key: 'other', value: Math.round(otherBonus.value || 0) },
  { key: 'svc', value: serviceMonths.value || 0 },
]);
const shareUrl = computed(() => buildShareUrl('/tools/year-end-bonus-calculator', shareEntries.value));
const restoreHref = computed(() => buildShareUrl('/tools/year-end-bonus-calculator', shareEntries.value, { origin: '' }));
const inputSummary = computed(() => {
  const parts = [];
  if (inputMode.value === 'monthly') {
    parts.push(`月薪 $${fmt(monthlySalary.value)} × ${bonusMonths.value} 個月`);
  } else {
    parts.push(`年終總額 $${fmt(grossBonus.value)}`);
  }
  parts.push(`投保 $${fmt(insuredAmount.value)}`);
  if (otherBonus.value > 0) parts.push(`已領獎金 $${fmt(otherBonus.value)}`);
  if (prorated.value) parts.push(`在職 ${serviceMonths.value}/12 月`);
  return parts.join('・');
});
const snapshotMetrics = computed(() => [
  { label: '實拿年終', value: `$${fmt(netBonus.value)}` },
  { label: prorated.value ? `換算年終（${serviceMonths.value}/12）` : '年終總額', value: `$${fmt(effectiveBonus.value)}` },
  { label: '預扣所得稅 (5%)', value: withholdingTax.value > 0 ? `−$${fmt(withholdingTax.value)}` : '$0' },
  { label: '補充保費 (2.11%)', value: suppFee.value > 0 ? `−$${fmt(suppFee.value)}` : '$0' },
]);
const resultText = computed(() =>
  `【年終獎金試算】年終總額 $${fmt(grossBonus.value)}${prorated.value ? `（在職 ${serviceMonths.value}/12，換算 $${fmt(effectiveBonus.value)}）` : ''}，預扣稅 $${fmt(withholdingTax.value)}、補充保費 $${fmt(suppFee.value)}，實拿 $${fmt(netBonus.value)}。`
);
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('年終還沒入帳，心裡已經先花掉一半了。', '預扣的稅和補充保費先扣掉，實拿多少先有個底。', shareUrl.value));

// 比例條寬度：只把現有 computed 換成百分比畫條，不重算金額
const sharePct = (part) => `${effectiveBonus.value > 0 ? Math.max(0, Math.min(100, (part / effectiveBonus.value) * 100)) : 0}%`;

// 結果圖卡：數字全部取自現有 computed，不重算
const cardData = computed(() => ({
  toolName: '年終獎金試算',
  mainLabel: '實拿年終',
  mainValue: `$${fmt(netBonus.value)}`,
  details: [
    prorated.value
      ? { label: `年終總額（在職 ${serviceMonths.value}/12）`, value: `$${fmt(effectiveBonus.value)}` }
      : { label: '年終總額', value: `$${fmt(grossBonus.value)}` },
    { label: '預扣所得稅 5%', value: withholdingTax.value > 0 ? `−$${fmt(withholdingTax.value)}` : '$0' },
    { label: '健保補充保費 2.11%', value: suppFee.value > 0 ? `−$${fmt(suppFee.value)}` : '$0' },
    { label: '起扣點（到這個數才先扣稅）', value: `$${fmt(WITHHOLD_THRESHOLD)}` },
  ],
  plainLine: withholdingTax.value > 0
    ? '先扣的稅不是不見了，隔年報稅會多退少補。'
    : '沒到 90,501 元起扣點，發放時先不扣稅。',
}));


// URL 參數優先（分享連結）：點開連結直接看到同一組輸入與結果。
// 沒有參數時留預設；ins 從連結來時先標已手動填過，月薪 watch 才不會把它蓋掉。
onMounted(() => {
  if (typeof window === 'undefined') return;
  rememberGate.beginProgrammatic();
  const p = readShareParams(window.location.search, {
    mode: { kind: 'enum', allowed: ['total', 'monthly'] },
    bonus: { kind: 'number', min: 0, max: 100000000 },
    salary: { kind: 'number', min: 0, max: 10000000 },
    months: { kind: 'number', min: 0, max: 24 },
    ins: { kind: 'number', min: 0, max: 313000 },
    other: { kind: 'number', min: 0, max: 100000000 },
    svc: { kind: 'number', min: 0, max: 12 },
  });
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  const hasParams = p.mode !== undefined || p.bonus !== undefined || p.salary !== undefined
    || p.months !== undefined || p.ins !== undefined || p.other !== undefined || p.svc !== undefined;
  if (hasParams) {
    if (p.mode !== undefined) inputMode.value = p.mode;
    if (p.bonus !== undefined) bonus.value = p.bonus;
    if (p.salary !== undefined) monthlySalary.value = p.salary;
    if (p.months !== undefined) bonusMonths.value = p.months;
    if (p.ins !== undefined) { insuredTouched.value = true; insuredAmount.value = p.ins; }
    if (p.other !== undefined) otherBonus.value = p.other;
    if (p.svc !== undefined) serviceMonths.value = p.svc;
    nextTick(() => rememberGate.sync());
    return; // skip localStorage
  }
  // 2. 上次輸入（共用模組 rememberInput）
  const saved = loadRemembered(REMEMBER_KEY, {
    inputMode: { kind: 'enum', allowed: ['total', 'monthly'] },
    bonus: { kind: 'number', min: 0, max: 100000000 },
    monthlySalary: { kind: 'number', min: 0, max: 10000000 },
    bonusMonths: { kind: 'number', min: 0, max: 24 },
    insuredAmount: { kind: 'number', min: 0, max: 313000 },
    otherBonus: { kind: 'number', min: 0, max: 100000000 },
    serviceMonths: { kind: 'number', min: 0, max: 12 },
  }, { currentRateYear: PARAM_YEAR });
  if (saved) {
    const d = saved.values;
    if (d.inputMode === 'total' || d.inputMode === 'monthly') inputMode.value = d.inputMode;
    if (typeof d.bonus === 'number') bonus.value = d.bonus;
    if (typeof d.monthlySalary === 'number') monthlySalary.value = d.monthlySalary;
    if (typeof d.bonusMonths === 'number') bonusMonths.value = d.bonusMonths;
    if (typeof d.insuredAmount === 'number') {
      insuredAmount.value = d.insuredAmount;
      const salaryGrade = getInsuredSalary(monthlySalary.value || 0, HEALTH_INSURANCE_GRADES, HEALTH_INSURANCE_MAX);
      insuredTouched.value = !(d.insuredAmount === monthlySalary.value || d.insuredAmount === salaryGrade);
      if (!insuredTouched.value) syncInsuredFromSalary();
    }
    if (typeof d.otherBonus === 'number') otherBonus.value = d.otherBonus;
    if (typeof d.serviceMonths === 'number') serviceMonths.value = d.serviceMonths;
    const summary = inputMode.value === 'monthly'
      ? summarizeRemembered([
          { label: '月薪', value: typeof d.monthlySalary === 'number' && d.monthlySalary > 0 ? d.monthlySalary : null },
          { label: '月數', value: typeof d.bonusMonths === 'number' && d.bonusMonths > 0 ? d.bonusMonths : null, format: (v) => `${v} 個月` },
        ])
      : summarizeRemembered([
          { label: '年終', value: typeof d.bonus === 'number' && d.bonus > 0 ? d.bonus : null },
        ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
  }
  nextTick(() => rememberGate.sync());
});

// 親手改了才存（程式寫入不存檔）；本工具先前沒有存檔 watcher，這次新增
watch([inputMode, bonus, monthlySalary, bonusMonths, insuredAmount, otherBonus, serviceMonths], () => {
  if (!rememberGate.shouldSave()) return;
  saveRemembered(REMEMBER_KEY, {
    inputMode: inputMode.value,
    bonus: bonus.value,
    monthlySalary: monthlySalary.value,
    bonusMonths: bonusMonths.value,
    insuredAmount: insuredAmount.value,
    otherBonus: otherBonus.value,
    serviceMonths: serviceMonths.value,
  }, PARAM_YEAR);
});

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  inputMode.value = 'total';
  bonus.value = 100000;
  monthlySalary.value = 50000;
  bonusMonths.value = 2;
  insuredAmount.value = 50600;
  insuredTouched.value = false;
  lastAutoInsured.value = null;
  otherBonus.value = 0;
  serviceMonths.value = 12;
  remembered.value = null;
  clearRemembered(REMEMBER_KEY);
  nextTick(() => rememberGate.sync());
}

watch(bonus, (v) => { if (v < 0) bonus.value = 0; if (v > 100000000) bonus.value = 100000000 })
watch(monthlySalary, (v) => { if (v < 0) monthlySalary.value = 0; if (v > 10000000) monthlySalary.value = 10000000 })
watch(bonusMonths, (v) => { if (v < 0) bonusMonths.value = 0; if (v > 24) bonusMonths.value = 24 })
watch(insuredAmount, (v) => { if (v < 0) insuredAmount.value = 0; if (v > 313000) insuredAmount.value = 313000 })
watch(otherBonus, (v) => { if (v < 0) otherBonus.value = 0; if (v > 100000000) otherBonus.value = 100000000 })
watch(serviceMonths, (v) => { if (v < 0) serviceMonths.value = 0; if (v > 12) serviceMonths.value = 12 })
</script>
