<template>
  <div class="calculator-shell max-w-2xl mx-auto space-y-5">
    <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
    <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" @clear="clearRememberedInputs" />
    
    <!-- 快速預設情境 (Apple Chip Selector) -->
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1 pb-1">
      <span class="text-xs font-semibold text-ink-400 flex-shrink-0">快速情境：</span>
      <button 
        v-for="p in presets" 
        :key="p.title"
        @click="applyPreset(p)"
        class="text-xs font-medium text-[#1D4B34] hover:underline underline-offset-4 px-0 py-1.5 min-h-[44px] transition-all flex-shrink-0 active:scale-95"
      >
        {{ p.title }} (${{ p.total.toLocaleString() }})
      </button>
    </div>

    <!-- 1. 總額設定與成員名單 (Apple Inset Grouped Form) -->
    <div class="scroll-mt-24">
      <div class="mb-6 text-center">
        <label class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wider">總消費金額 (Total Amount)</label>
        <div class="relative max-w-xs mx-auto flex items-center justify-center">
          <span class="text-2xl font-semibold text-ink-400 mr-1">$</span>
          <input 
            v-model="totalAmount" aria-label="總消費金額"
            type="text" inputmode="decimal" 
            class="w-full text-center text-4xl font-bold receipt-main-value border-b-2 border-ink-100 focus:border-brand-500 outline-none py-1.5 transition-colors bg-transparent"
            placeholder="0"
          />
        </div>
      </div>

      <!-- 模式切換 (iOS Segmented Control) -->
      <div class="seg-control mb-6">
        <button
          @click="mode = 'even'" :aria-pressed="mode === 'even'"
          :class="['seg-btn', mode === 'even' ? 'seg-btn-active' : '']"
        >
          平均分攤
        </button>
        <button
          @click="mode = 'weighted'" :aria-pressed="mode === 'weighted'"
          :class="['seg-btn', mode === 'weighted' ? 'seg-btn-active' : '']"
        >
          權重 / 自訂
        </button>
      </div>

      <!-- 成員名單 -->
      <div>
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-xs font-semibold text-ink-400 uppercase tracking-wider">成員名單 ({{ members.length }} 人)</h3>
          <button @click="addMember" class="text-xs text-[#1D4B34] font-semibold hover:underline underline-offset-4 px-1 min-h-[44px] transition-colors active:scale-95">
            + 新增成員
          </button>
        </div>
        
        <div class="space-y-2.5">
          <div 
            v-for="(m, idx) in members" 
            :key="m.id" 
            class="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 border-b border-[#E3DCCB] transition-all"
          >
            <div class="w-7 h-7 flex items-center justify-center bg-white rounded-full border border-ink-100 text-xs font-semibold text-ink-400 flex-shrink-0 shadow-2xs">
              {{ idx + 1 }}
            </div>
            <input 
              v-model="m.name" :aria-label="`成員 ${idx + 1} 名字`"
              class="flex-1 min-w-[120px] max-w-[320px] min-h-[44px] bg-transparent font-medium text-ink-900 text-base outline-none placeholder-ink-400" 
              placeholder="名字"
            />
            
            <div class="flex items-center gap-2">
              <div class="flex flex-col items-end">
                <span class="text-[11px] text-ink-400 font-medium">已先付 (Paid)</span>
                <div class="flex items-center">
                  <span class="text-xs text-ink-400 mr-0.5">$</span>
                  <input 
                    v-model="m.paid" :aria-label="`${m.name || '成員 ' + (idx + 1)} 已先付金額`"
                    type="text" inputmode="decimal" 
                    class="w-28 min-h-[44px] text-right text-base font-semibold font-mono bg-white border border-ink-100 rounded-md px-2 py-2 outline-none focus:border-brand-500" 
                    placeholder="0"
                  />
                </div>
              </div>
              <div class="flex flex-col items-end" v-if="mode === 'weighted'">
                <span class="text-[11px] text-ink-400 font-medium">權重 (份)</span>
                <input 
                  v-model.number="m.weight" :aria-label="`${m.name || '成員 ' + (idx + 1)} 權重（0 代表不用付）`"
                  type="text" inputmode="decimal" 
                  class="w-14 min-h-[44px] text-center text-base font-semibold font-mono bg-white border border-ink-100 rounded-md px-1.5 py-2 outline-none focus:border-brand-500" 
                />
              </div>
            </div>
            
            <button @click="removeMember(idx)" class="text-ink-400 hover:text-red-500 px-2 min-w-[44px] min-h-[44px] text-sm transition-colors" v-if="members.length > 2" title="刪除" :aria-label="`刪除成員 ${idx + 1}`">
              ×
            </button>
          </div>
        </div>
      </div>
      <!-- 服務費率：預設 0% 不改變舊行為；填 10% 時以「餐費 × (1+費率)」為應付總額再分攤 -->
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
        <label for="split-service-rate" class="text-xs font-semibold text-ink-400">服務費率</label>
        <div class="flex items-center gap-1">
          <input id="split-service-rate"
            v-model.number="serviceRate"
            type="text" inputmode="decimal"
            class="w-16 text-center text-sm font-semibold font-mono text-ink-900 border-b-2 border-ink-100 focus:border-brand-500 outline-none py-1 bg-transparent"
            placeholder="0"
          />
          <span class="text-ink-400">%</span>
        </div>
        <button
          v-for="r in [0, 5, 10]"
          :key="r"
          @click="serviceRate = r"
          class="text-xs font-medium text-[#1D4B34] hover:underline underline-offset-4 px-1 py-1 min-h-[44px] transition-all active:scale-95"
        >
          {{ r }}%
        </button>
        <span v-if="serviceFeeInfo.rate > 0" class="basis-full text-center text-xs text-ink-500 whitespace-nowrap">
          服務費 ${{ serviceFeeInfo.fee.toLocaleString() }}，含服務費總額 ${{ serviceFeeInfo.grandTotal.toLocaleString() }}
        </span>
      </div>
    </div>
    <div class="border-t border-[#E3DCCB] pt-5 relative" aria-live="polite">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-sm font-semibold text-ink-800 flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-brand-500"></span> 誰該轉帳給誰
        </h2>
        <span class="text-xs text-ink-400 font-mono">轉帳次數最少</span>
      </div>

      <div v-if="transactions.length > 0" class="space-y-2.5">
        <div 
          v-for="(tx, i) in transactions" 
          :key="i" 
          class="flex items-center justify-between py-3.5 border-b border-[#E3DCCB]"
        >
          <div class="flex items-center gap-2 text-sm">
            <span class="font-bold text-ink-900">{{ tx.from }}</span>
            <span class="text-xs text-ink-400 font-medium">轉給</span>
            <span class="font-bold text-brand-600">{{ tx.to }}</span>
          </div>
          <div class="receipt-main-value font-bold text-ink-900 whitespace-nowrap tabular-nums overflow-hidden text-ellipsis">${{ tx.amount.toLocaleString() }}</div>
        </div>
      </div>
      <!-- 每人應付：不論有無店家欠款都直接列出，不用再從轉帳金額反推 -->
      <div v-if="settlementInfo.grandTotal > 0" class="mt-3">
        <p class="text-xs font-semibold text-ink-400 mb-2">每人應付</p>
        <ul class="space-y-1.5">
          <li v-for="s in settlementInfo.shares" :key="s.name" class="flex items-center justify-between text-sm">
            <span class="font-medium text-ink-800">{{ s.name }}</span>
            <span class="font-mono text-ink-600 whitespace-nowrap shrink-0">應付 ${{ s.shouldPay.toLocaleString() }}（已付 ${{ s.paid.toLocaleString() }}）</span>
          </li>
        </ul>
        <p v-if="settlementInfo.remainder" class="text-xs text-ink-400 mt-2">
          總額無法整除：多出的 ${{ settlementInfo.remainder.amount }} 已計入 {{ settlementInfo.remainder.names.join('、') }} 的應付金額（{{ settlementInfo.remainder.names.length > 1 ? '每人多' : '多' }} $1），每人應付合計正好 ${{ settlementInfo.grandTotal.toLocaleString() }}。
        </p>
      </div>
      <div v-if="settlementInfo.unpaid > 0" class="mt-3 border-l-2 border-[#A58436] pl-3 py-1">
        <p class="text-sm font-semibold text-ink-800">尚有 ${{ settlementInfo.unpaid.toLocaleString() }} 未付給店家</p>
        <p class="text-xs text-ink-400 mt-2">未付部分已列在上方轉帳（轉給店家），請按金額付款。</p>
      </div>
      <div v-if="settlementInfo.overpaid > 0" class="mt-3 border-l-2 border-[#A58436] pl-3 py-1">
        <p class="text-sm font-semibold text-ink-800">已付合計比應付總額多 ${{ settlementInfo.overpaid.toLocaleString() }}</p>
        <p class="text-xs text-ink-400 mt-2">多付的部分已列在上方轉帳（店家找錢給多付的人）；若是總額或已先付填錯，請修正後再看結果。</p>
      </div>
      <div v-if="transactions.length === 0 && settlementInfo.unpaid === 0 && settlementInfo.overpaid === 0" class="py-6 text-center text-ink-400 text-sm border-t border-[#E3DCCB]">
        沒人欠誰，都結清了
      </div>

      <!-- 操作按鈕：結果分享（共用元件 ResultShare） -->
      <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
      <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { computeSplitSettlement } from '../../utils/calculators/split';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import { normalizeMoneyRef, normalizeMoneyField } from '../../utils/moneyInput';
import ResultShare from '../ResultShare.vue';

const totalAmount = ref(1200);
// 千分位逗號不截斷（2026-12-29 巡檢第7組：填 3,600 被當 3 元）
normalizeMoneyRef(totalAmount);
const serviceRate = ref(0); // 服務費率 %，預設 0% 不改變舊行為
const mode = ref('even'); // 'even' | 'weighted'
const members = ref([
    { id: 1, name: '小明', paid: 1200, weight: 1 },
    { id: 2, name: '小華', paid: 0, weight: 1 },
    { id: 3, name: '小美', paid: 0, weight: 1 }
]);

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
// 分帳沒有年度費率，2027 參數切換的費率提醒不適用本工具，故不傳 rateYear。
const REMEMBER_KEY = 'split';
const REMEMBER_LEGACY_KEY = 'taicalc_split_v2';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示
// 還原時箝制：localStorage 可能殘留舊測試值（如權重 1.5、異常金額），未驗證就寫入會污染預設
const clampNum = (v, min, max, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const sanitizeMembers = (raw) => {
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return raw.slice(0, 20).map((item, i) => ({
        id: Date.now() + i,
        name: String(item.n ?? item.name ?? ''),
        paid: clampNum(item.p ?? item.paid, 0, 100000000, 0),
        weight: clampNum(item.w ?? item.weight, 0, 100, 1),
    }));
};
const DEFAULT_MEMBERS = [
    { id: 1, name: '小明', paid: 1200, weight: 1 },
    { id: 2, name: '小華', paid: 0, weight: 1 },
    { id: 3, name: '小美', paid: 0, weight: 1 },
];

const presets = [
  { title: '雙人約會', total: 1500, members: [{ name: '小明', paid: 1500 }, { name: '小華', paid: 0 }] },
  { title: '熱炒聚餐', total: 3200, members: [{ name: '小明', paid: 3200 }, { name: '小華', paid: 0 }, { name: '小美', paid: 0 }, { name: '阿強', paid: 0 }] },
  { title: '包車旅遊', total: 8000, members: [{ name: '小明', paid: 4000 }, { name: '小華', paid: 4000 }, { name: '小美', paid: 0 }, { name: '阿強', paid: 0 }] }
];

const applyPreset = (preset) => {
  totalAmount.value = preset.total;
  serviceRate.value = 0; // 預設情境的總額就是應付總額，不再疊加服務費
  mode.value = 'even';
  members.value = preset.members.map((m, i) => ({
    id: Date.now() + i,
    name: m.name,
    paid: m.paid,
    weight: 1
  }));
};

const addMember = () => {
    const id = Date.now();
    const m = { id, name: '', paid: 0, weight: 1 };
    normalizeMoneyField(m, 'paid');
    members.value.push(m);
};
const removeMember = (idx) => members.value.splice(idx, 1);
// 成員已付金額逗號不截斷：初始/情境/還原換入的新成員物件都要掛正規化
const watchedMembers = new WeakSet();
watch(members, (list) => {
    for (const m of list) {
        if (!watchedMembers.has(m)) { watchedMembers.add(m); normalizeMoneyField(m, 'paid'); }
    }
}, { immediate: true });

// 服務費試算：應付總額 = 餐費 × (1 + 費率)，四捨五入到元
const serviceFeeInfo = computed(() => {
    const base = Math.max(0, Math.round(Number.isFinite(Number(totalAmount.value)) ? Number(totalAmount.value) : 0));
    const rate = Math.min(100, Math.max(0, Number.isFinite(Number(serviceRate.value)) ? Number(serviceRate.value) : 0));
    const grandTotal = Math.round(base * (1 + rate / 100));
    return { rate, base, fee: grandTotal - base, grandTotal };
});
const settlementInfo = computed(() => {
    const list = members.value.map((m, idx) => ({
        name: m.name || `成員 ${idx + 1}`,
        paid: Number.isFinite(Number(m.paid)) ? Number(m.paid) : 0,
        // 權重 0 代表不用付（被請客），不可用 || 轉成 1
        weight: Number.isFinite(Number(m.weight)) ? Number(m.weight) : 1,
    }));
    // 結算邏輯（含已付不足付店家、已付超過店家找錢）在 utils/calculators/split.ts，有單元測試覆蓋
    return computeSplitSettlement({
        grandTotal: serviceFeeInfo.value.grandTotal,
        mode: mode.value,
        members: list,
    });
});

const transactions = computed(() => settlementInfo.value.transactions);

const resultText = computed(() => {
    let lines = serviceFeeInfo.value.rate > 0
        ? [`【分帳結果】餐費: $${serviceFeeInfo.value.base}（服務費 ${serviceFeeInfo.value.rate}%：$${serviceFeeInfo.value.fee}）總額: $${serviceFeeInfo.value.grandTotal}`]
        : [`【分帳結果】總額: $${serviceFeeInfo.value.base}`];
    transactions.value.forEach(tx => {
        lines.push(`${tx.from} \t→ ${tx.to} \t$${tx.amount}`);
    });

    if (transactions.value.length === 0 && settlementInfo.value.unpaid <= 0 && settlementInfo.value.overpaid <= 0) lines.push("沒人欠誰（已結清）");
    // 未付給店家／店家找錢的部分已包含在上方轉帳（「某人 → 店家」「店家 → 某人」），不再另列，避免重複計算。
    return lines.join('\n');
});

// ── 分享連結（共用模組 shareLink）─────────────────────────────
// 成員只寫「跟預設不一樣」的欄位（沒名字、沒先付、權重 1 就不寫），
// 20 人大團的連結才不會爆長；讀回來時缺欄就補預設，相容舊版完整 JSON 連結。
const shareUrl = computed(() => buildShareUrl('/tools/split-calculator', [
    { key: 'total', value: serviceFeeInfo.value.base },
    { key: 'm', value: JSON.stringify(members.value.map(m => {
        const o = {};
        if (m.name) o.n = m.name;
        if (m.paid) o.p = m.paid;
        const w = Number.isFinite(Number(m.weight)) ? Number(m.weight) : 1;
        if (w !== 1) o.w = w;
        return o;
    })) },
    { key: 'mode', value: mode.value },
    { key: 'fee', value: serviceFeeInfo.value.rate },
]));
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('吃完飯算錢最尷尬，每次都要有人掏手機。', '總額、服務費、每個人該付多少，一次算清楚。', shareUrl.value));

// Persistence（共用模組 rememberInput，第一層第 14 項）
watch([members, totalAmount, mode, serviceRate], () => {
    // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
    if (!rememberGate.shouldSave()) return;
    saveRemembered(REMEMBER_KEY, {
        members: members.value,
        totalAmount: totalAmount.value,
        mode: mode.value,
        serviceRate: serviceRate.value,
    });
}, { deep: true });

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
    rememberGate.beginProgrammatic();
    members.value = DEFAULT_MEMBERS.map((m) => ({ ...m }));
    totalAmount.value = 1200;
    serviceRate.value = 0;
    mode.value = 'even';
    remembered.value = null;
    clearRemembered(REMEMBER_KEY, REMEMBER_LEGACY_KEY);
    nextTick(() => rememberGate.sync());
}

onMounted(() => {
    rememberGate.beginProgrammatic();
    // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制）
    if (typeof window !== 'undefined') {
        const p = readShareParams(window.location.search, {
            total: { kind: 'number', min: 0, max: 100000000 },
            fee: { kind: 'number', min: 0, max: 100 },
            mode: { kind: 'enum', allowed: ['even', 'weighted'] },
        });
        if (p.total !== undefined || p.fee !== undefined || p.mode !== undefined || new URLSearchParams(window.location.search).has('m')) {
            if (p.total !== undefined) totalAmount.value = p.total;
            if (p.fee !== undefined) serviceRate.value = p.fee;
            if (p.mode !== undefined) mode.value = p.mode;
            const mRaw = new URLSearchParams(window.location.search).get('m');
            if (mRaw) {
                try {
                    const membersFromUrl = sanitizeMembers(JSON.parse(mRaw));
                    if (membersFromUrl) members.value = membersFromUrl;
                } catch(_) {}
            }
            nextTick(() => rememberGate.sync());
            return; // skip localStorage
        }
    }

    // 2. 上次輸入（共用模組 rememberInput；舊 key 自動搬到新 key）
    const saved = loadRemembered(REMEMBER_KEY, {
        members: { kind: 'json', parse: (raw) => sanitizeMembers(raw) ?? undefined },
        totalAmount: { kind: 'number', min: 0, max: 100000000 },
        serviceRate: { kind: 'number', min: 0, max: 100 },
        mode: { kind: 'enum', allowed: ['even', 'weighted'] },
    }, { legacyKey: REMEMBER_LEGACY_KEY });
    if (saved) {
        const d = saved.values;
        if (Array.isArray(d.members)) members.value = d.members;
        if (typeof d.totalAmount === 'number' && d.totalAmount) totalAmount.value = d.totalAmount;
        if (typeof d.serviceRate === 'number') serviceRate.value = d.serviceRate;
        if (d.mode === 'weighted' || d.mode === 'even') mode.value = d.mode;
        const summary = summarizeRemembered([
            { label: '總額', value: typeof d.totalAmount === 'number' && d.totalAmount > 0 ? d.totalAmount : null },
            { label: '共', value: Array.isArray(d.members) && d.members.length > 0 ? d.members.length : null, format: (v) => `${v} 人` },
        ]);
        if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
    }
    nextTick(() => rememberGate.sync());
});
</script>
