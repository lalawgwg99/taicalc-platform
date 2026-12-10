<template>
  <div class="calculator-shell">

    <!-- 基本設定 -->
    <div class="calc-two-col">
    <div class="space-y-4">
    <section class="calculator-card">
        <div class="grid sm:grid-cols-2 gap-4">
            <div>
                <label for="salary" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">月薪 (NT$)</label>
                <input id="salary" type="text" inputmode="decimal" v-model.number="monthlySalary" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all">
            </div>
            <div>
                <label for="hours" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">時薪換算基準</label>
                <div class="relative">
                    <input id="hours" type="text" inputmode="decimal" v-model.number="monthlyHours" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-lg font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all">
                    <span class="absolute right-4 top-3.5 text-ink-400 text-sm">小時/月</span>
                </div>
                <p class="mt-1 text-[11px] text-ink-400">月薪制通常以 240 小時換算；勞動契約另有約定時再調整。</p>
            </div>
        </div>
        <div class="mt-4 py-3 flex justify-between items-center border-t border-[#E3DCCB]">
            <span class="text-sm text-ink-400">換算平時時薪</span>
            <span class="text-lg font-bold text-ink-600">${{ baseHourlyRate.toLocaleString() }}</span>
        </div>
        <p class="mt-1 text-[11px] text-ink-400">加班費以精確時薪計算、結果四捨五入；公司若先將時薪四捨五入再算，結果可能差 1–2 元。</p>
    </section>

    <!-- 加班類型選擇 -->
    <section class="calculator-card">
        <h2 class="text-sm font-bold text-ink-600 mb-4 flex items-center gap-2">
            <span class="w-1 h-4 bg-[#A58436] rounded-full"></span>
            選擇加班類型
        </h2>
        <div class="grid grid-cols-3 gap-3 mb-4">
            <button v-for="t in overtimeTypes" :key="t.id" @click="selectedType = t.id"
                :class="['min-h-[44px] py-2 px-0 text-sm font-medium transition-all text-center border-b-2 whitespace-nowrap', 
                            selectedType === t.id ? t.activeClass : 'text-ink-400 border-transparent hover:text-ink-600']">
                
                {{ t.label }}
            </button>
        </div>

        <div class="pl-4 py-1 text-sm" :class="currentType.infoClass">
            <p class="font-bold mb-1">{{ currentType.title }}</p>
            <p class="text-xs opacity-90 leading-relaxed">{{ currentType.desc }}</p>
        </div>
    </section>

    <!-- 加班時數輸入 -->
    <section class="calculator-card">
        <h2 class="text-sm font-bold text-ink-600 mb-4 flex items-center gap-2">
            <span class="w-1 h-4 bg-[#A58436] rounded-full"></span>
            輸入加班時數
        </h2>

        <div v-if="selectedType === 'weekday'" class="grid grid-cols-2 gap-4">
            <div>
                <label for="wd1" class="block text-xs text-ink-400 mb-2">前 2 小時 <span class="text-[#7A5C1E] font-bold">(4/3x)</span></label>
                <input id="wd1" type="text" inputmode="decimal" v-model.number="weekdayHours1" min="0" max="2" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:border-amber-500">
            </div>
            <div>
                <label for="wd2" class="block text-xs text-ink-400 mb-2">第 3~4 小時 <span class="text-[#7A5C1E] font-bold">(5/3x)</span></label>
                <input id="wd2" type="text" inputmode="decimal" v-model.number="weekdayHours2" min="0" max="2" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:border-amber-500">
            </div>
        </div>

        <div v-else-if="selectedType === 'restday'" class="space-y-4">
            <div class="grid grid-cols-3 gap-3">
                <div>
                    <label for="rd1" class="block text-xs text-ink-400 mb-2 min-h-8">前 2 小時 <span class="text-[#7A5C1E] font-bold">(4/3x)</span></label>
                    <input id="rd1" type="text" inputmode="decimal" v-model.number="restdayHours1" min="0" max="2" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 font-bold focus:outline-none focus:border-amber-500">
                </div>
                <div>
                    <label for="rd2" class="block text-xs text-ink-400 mb-2 min-h-8">3~8 小時 <span class="text-[#7A5C1E] font-bold">(5/3x)</span></label>
                    <input id="rd2" type="text" inputmode="decimal" v-model.number="restdayHours2" min="0" max="6" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 font-bold focus:outline-none focus:border-amber-500">
                </div>
                <div>
                    <label for="rd3" class="block text-xs text-ink-400 mb-2 min-h-8">9~12 小時 <span class="text-[#7A5C1E] font-bold">(8/3x)</span></label>
                    <input id="rd3" type="text" inputmode="decimal" v-model.number="restdayHours3" min="0" max="4" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-2.5 px-3 text-ink-800 font-bold focus:outline-none focus:border-amber-500">
                </div>
            </div>
            <p v-if="restdayBilledHours > restdayActualHours" class="text-[11px] text-ink-400">休息日未滿 4 小時以 4 小時計、逾 4 至 8 小時以 8 小時計、逾 8 至 12 小時以 12 小時計，本次以 {{ restdayBilledHours }} 小時計薪。</p>
        </div>

        <div v-else class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label for="hol1" class="block text-xs text-ink-400 mb-2">8 小時內</label>
                    <input id="hol1" type="text" inputmode="decimal" v-model.number="holidayHours1" min="0" max="8" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:border-amber-500">
                </div>
                <div>
                    <label for="hol2" class="block text-xs text-ink-400 mb-2">超過 8 小時</label>
                    <input id="hol2" type="text" inputmode="decimal" v-model.number="holidayHours2" min="0" max="4" class="w-full bg-paper-50 border border-ink-100 rounded-xl py-3 px-4 text-ink-800 text-xl font-bold focus:outline-none focus:border-amber-500">
                </div>
            </div>
            <p class="text-[11px] text-ink-400 mt-3">8 小時內加發 1 日工資；超過 8 小時按 4/3、5/3 倍計。</p>
        </div>
    </section>

    </div>
    <!-- 計算結果 -->
    <div class="calc-result-col">
    <section class="calculator-card-warm" aria-live="polite">
        <div class="flex items-start justify-between mb-6 relative z-10">
            <div>
                <p class="text-xs font-bold text-ink-400 uppercase tracking-wider mb-1">本次預估加班費</p>
                <p class="receipt-main-value whitespace-nowrap">
                    <span class="text-2xl opacity-60 relative -top-4 mr-1">$</span>{{ currentOvertimePay.toLocaleString() }}
                </p>
            </div>
            <div class="text-right">
                <p class="text-xs font-medium text-ink-400 mb-1">總計時數</p>
                <p class="text-2xl font-bold text-ink-800 whitespace-nowrap">{{ currentHours }} <span class="text-sm font-medium opacity-70">小時</span></p>
            </div>
        </div>

        <!-- 時薪比較圖 -->
        <div class="mb-5 relative z-10">
            <p class="text-xs font-medium text-ink-400 mb-2">時薪比較（元／小時）</p>
            <div class="space-y-3">
                <!-- Base Rate -->
                <div class="flex items-center gap-3">
                    <span class="text-xs font-medium text-ink-400 w-12 text-right">一般</span>
                    <div class="flex-1 h-3 bg-[#E3DCCB] rounded-full overflow-hidden">
                        <div class="h-full bg-ink-300 rounded-full w-full"></div>
                    </div>
                    <span class="text-xs font-bold text-ink-500 min-w-12 whitespace-nowrap text-right">${{ baseHourlyRate.toLocaleString() }}</span>
                </div>
                <!-- Overtime Rate -->
                <div class="flex items-center gap-3">
                    <span class="text-xs font-medium text-ink-400 w-12 text-right">加班</span>
                    <div class="flex-1 h-3 bg-[#E3DCCB] rounded-full overflow-hidden relative">
                        <div class="h-full bg-[#A58436] rounded-full absolute left-0 top-0 transition-all duration-500" :style="{width: (effectiveRate / baseHourlyRate * 50) + '%'}"></div>
                    </div>
                    <span class="text-xs font-bold text-ink-700 min-w-12 whitespace-nowrap text-right">{{ currentHours > 0 ? '$' + effectiveRate : '—' }}</span>
                </div>
            </div>
        </div>

        <div class="py-3 border-t border-[#E3DCCB] text-sm text-ink-700 text-center font-medium relative z-10">
            加班 CP 值倍率： <span class="font-extrabold text-lg text-[#7A5C1E] ml-1">{{ overtimeMultiple }}{{ currentHours > 0 ? 'x' : '' }}</span>
        </div>
    </section>

    </div>
    </div>

    <!-- 月累計 -->
    <section class="calculator-card">
        <div class="flex items-center justify-between mb-5">
            <h2 class="text-sm font-bold text-ink-600 flex items-center gap-2">
                本月累計清單
            </h2>
            <button @click="addToWeekly" class="text-xs px-0 py-2 min-h-[44px] text-[#1D4B34] font-bold hover:underline transition-colors">
                + 加入本月紀錄
            </button>
        </div>

        <div v-if="weeklyRecords.length > 0" class="space-y-2 mb-6 max-h-48 overflow-y-auto">
            <div v-for="(r, i) in weeklyRecords" :key="i" class="flex items-center justify-between py-2 border-b border-[#E3DCCB] group">
                <div class="flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full" :class="r.type === '平日' ? 'bg-brand-400' : r.type === '休息日' ? 'bg-amber-400' : 'bg-red-400'"></span>
                    <span class="text-sm text-ink-500 font-medium">{{ r.type }}</span>
                    <span class="text-xs text-ink-400">{{ r.hours }} 小時</span>
                </div>
                <div class="flex items-center gap-3">
                    <span class="text-sm font-bold text-ink-600">+${{ r.pay.toLocaleString() }}</span>
                    <button @click="removeRecord(i)" class="text-ink-400 hover:text-red-500 w-11 h-11 flex items-center justify-center transition-colors">✕</button>
                </div>
            </div>
        </div>
        <div v-else class="text-center py-8 text-ink-400 text-sm border-t border-[#E3DCCB] mb-4">
            尚未加入任何記錄
        </div>

        <div class="py-4 border-t border-[#E3DCCB]">
            <div class="flex justify-between items-center mb-2">
                <div>
                    <p class="text-xs text-ink-400 font-medium mb-1">已記錄加班時數</p>
                    <div class="flex items-baseline gap-1">
                        <span class="text-2xl font-bold tracking-tight" :class="weeklyTotalHours > 46 ? 'text-rose-600' : 'text-ink-800'">
                            {{ weeklyTotalHours }}
                        </span>
                <span class="text-xs text-ink-400">/ 月上限 46 小時參考</span>
                    </div>
                </div>
                <div class="text-right">
                    <p class="text-xs text-ink-400 font-medium mb-1">已記錄加班總額</p>
                    <p class="text-2xl font-bold text-ink-800 tracking-tight whitespace-nowrap">+${{ weeklyTotalPay.toLocaleString()}}</p>
                </div>
            </div>

            <div class="relative h-2.5 bg-[#E3DCCB] rounded-full overflow-hidden">
                <div class="absolute top-0 left-0 h-full rounded-full transition-all duration-500" :class="weeklyTotalHours > 46 ? 'bg-rose-500' : 'bg-brand-500'" :style="{width: Math.min(weeklyTotalHours / 46 * 100, 100) + '%'}"></div>
            </div>

            <div v-if="weeklyTotalHours > 46" class="mt-3 flex items-start gap-2 pl-3 py-1 border-l-2 border-[#B3261E] text-xs leading-relaxed text-[#B3261E]">
                <span class="text-lg">⚠️</span>
                <span>注意：勞基法原則上每月加班上限為 46 小時。此區是累積紀錄，若已超過，代表當月排班安排需要重新檢查。</span>
            </div>
        </div>
    </section>

    <!-- 費率說明 -->
    <footer class="calculator-footer-note">
        <div class="flex items-center gap-2 mb-3">
            <svg class="w-4 h-4 text-ink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <p class="text-xs font-bold text-ink-500">勞基法加班費率速查 (2026)</p>
        </div>
        <div class="grid gap-2 text-xs text-ink-400">
            <div class="flex gap-2">
                <span class="font-semibold text-brand-600 min-w-[3rem]">平日</span>
                <span>前 2 小時 <b class="text-ink-600">4/3</b> 倍，後 2 小時 <b class="text-ink-600">5/3</b> 倍</span>
            </div>
            <div class="flex gap-2">
                <span class="font-semibold text-amber-600 min-w-[3rem]">休息日</span>
                <span>前 2 小時 <b class="text-ink-600">4/3</b> 倍，3~8 小時 <b class="text-ink-600">5/3</b> 倍，9~12 小時 <b class="text-ink-600">8/3</b> 倍</span>
            </div>
            <div class="flex gap-2">
                <span class="font-semibold text-rose-600 min-w-[3rem]">國定假日</span>
                <span>月薪已含當日工資；出勤 8 小時內再加發 1 日工資，超過 8 小時依平日延時費率計。</span>
            </div>
        </div>
    </footer>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const monthlySalary = ref(45800);
const monthlyHours = ref(240);
const selectedType = ref('weekday');

const weekdayHours1 = ref(2);
const weekdayHours2 = ref(0);
const restdayHours1 = ref(2);
const restdayHours2 = ref(4);
const restdayHours3 = ref(0);
const holidayHours1 = ref(8);
const holidayHours2 = ref(0);

const weeklyRecords = ref([]);

// 時薪以精確值計算、最後才四捨五入（先四捨五入時薪會系統性差 1~2 元）；顯示用四捨五入值
const exactHourlyRate = computed(() => {
    const salary = Math.max(0, Number.isFinite(monthlySalary.value) ? monthlySalary.value : 0);
    const hours = monthlyHours.value > 0 ? monthlyHours.value : 240;
    return salary / hours;
});
const baseHourlyRate = computed(() => Math.round(exactHourlyRate.value));
// 各段時數箝制在法定分段上限內（type=text 的 max 屬性無效，須在計算層箝制）
const clampHours = (v, cap) => Math.min(Math.max(Number(v) || 0, 0), cap);
// 休息日最低計薪（勞基法第 24 條第 2 項）：未滿 4 小時以 4 小時計、逾 4 至 8 小時以 8 小時計、逾 8 至 12 小時以 12 小時計。
// 計薪時數只影響加班費，不影響實際工時（每月 46 小時上限仍以實際工時計）。
const restdayActualHours = computed(() => rd1.value + rd2.value + rd3.value);
const restdayBilledHours = computed(() => {
    const h = restdayActualHours.value;
    if (h <= 0) return 0;
    if (h <= 4) return 4;
    if (h <= 8) return 8;
    return 12;
});
const restdayBilled = computed(() => {
    const b = restdayBilledHours.value;
    return { s1: Math.min(b, 2), s2: Math.min(Math.max(b - 2, 0), 6), s3: Math.max(b - 8, 0) };
});
const wd1 = computed(() => clampHours(weekdayHours1.value, 2));
const wd2 = computed(() => clampHours(weekdayHours2.value, 2));
const rd1 = computed(() => clampHours(restdayHours1.value, 2));
const rd2 = computed(() => clampHours(restdayHours2.value, 6));
const rd3 = computed(() => clampHours(restdayHours3.value, 4));
const hol1 = computed(() => clampHours(holidayHours1.value, 8));
const hol2 = computed(() => clampHours(holidayHours2.value, 4));

const overtimeTypes = [
    { id: 'weekday', label: '平日', activeClass: 'text-ink-800 border-[#A58436]' },
    { id: 'restday', label: '休息日', activeClass: 'text-ink-800 border-[#A58436]' },
    { id: 'holiday', label: '國定假日', activeClass: 'text-ink-800 border-[#A58436]' }
];

const typeInfo = {
    weekday: { title: '平日延長工時', desc: '正常上班日工作超過 8 小時後，或者是優於勞基法規定的工時後的加班。', infoClass: 'border-l-2 border-[#A58436] text-ink-700' },
    restday: { title: '休息日出勤', desc: '每週約定的「休息日」(通常是週六)，出勤費率較高，且納入每月加班上限。', infoClass: 'border-l-2 border-[#A58436] text-ink-700' },
    holiday: { title: '國定假日或特別休假出勤', desc: '月薪已含原工資；經同意出勤時，8 小時內另加發一日工資。例假日非因天災、事變或突發事件原則上不得出勤。', infoClass: 'border-l-2 border-[#A58436] text-ink-700' }
};

const currentType = computed(() => typeInfo[selectedType.value]);

const currentOvertimePay = computed(() => {
    const base = exactHourlyRate.value;
    if (selectedType.value === 'weekday') {
        return Math.round(base * (4 / 3) * wd1.value + base * (5 / 3) * wd2.value);
    } else if (selectedType.value === 'restday') {
        const b = restdayBilled.value;
        return Math.round(base * (4 / 3) * b.s1 + base * (5 / 3) * b.s2 + base * (8 / 3) * b.s3);
    } else {
        const regularHolidayPay = hol1.value > 0 ? base * 8 : 0;
        const extraHours = hol2.value;
        const extraPay = base * (4 / 3) * Math.min(2, extraHours)
          + base * (5 / 3) * Math.max(0, extraHours - 2);
        return Math.round(regularHolidayPay + extraPay);
    }
});

const currentHours = computed(() => {
    if (selectedType.value === 'weekday') return wd1.value + wd2.value;
    if (selectedType.value === 'restday') return rd1.value + rd2.value + rd3.value;
    return hol1.value + hol2.value;
});

const effectiveRate = computed(() => currentHours.value > 0 ? Math.round(currentOvertimePay.value / currentHours.value) : 0);
const overtimeMultiple = computed(() => currentHours.value > 0 && exactHourlyRate.value > 0 ? (effectiveRate.value / exactHourlyRate.value).toFixed(2) : '—');

const addToWeekly = () => {
    if (currentHours.value > 0) {
        const typeLabel = selectedType.value === 'weekday' ? '平日' : selectedType.value === 'restday' ? '休息日' : '國定假日';
        weeklyRecords.value.push({ type: typeLabel, hours: currentHours.value, pay: currentOvertimePay.value });
    }
};

const removeRecord = (i) => weeklyRecords.value.splice(i, 1);

const weeklyTotalHours = computed(() => weeklyRecords.value.reduce((s, r) => s + r.hours, 0));
const weeklyTotalPay = computed(() => weeklyRecords.value.reduce((s, r) => s + r.pay, 0));
</script>
