// TaiCalc：換機省多少
// 輸入舊機與新機的年耗電量（能源效率標示），以站上台電費率函式實算年省電費，
// 並列節能補助與貨物稅退稅（與電費節省分開列，不混算成保證金額）。
<template>
    <div id="appliance-replace" class="space-y-5 scroll-mt-24">
        <!-- 範例一鍵帶入 -->
        <div>
            <div class="seg-control" role="group" aria-label="範例一鍵帶入">
                <button type="button" class="seg-btn" :class="activePreset === 'fridge' ? 'seg-btn-active' : ''"
                    :aria-pressed="activePreset === 'fridge'" @click="applyPreset('fridge')">冰箱範例</button>
                <button type="button" class="seg-btn" :class="activePreset === 'ac' ? 'seg-btn-active' : ''"
                    :aria-pressed="activePreset === 'ac'" @click="applyPreset('ac')">冷氣範例</button>
            </div>
            <p class="mt-1.5 text-[11px] text-ink-400">範例數字僅供參考：冰箱舊機 550 度→1 級新機 300 度、冷氣舊機 1,100 度→1 級新機 650 度，實際以兩台標示為準。</p>
        </div>

        <!-- 輸入 -->
        <div class="grid grid-cols-2 gap-3">
            <div>
                <label for="ars-old" class="block text-xs font-medium text-ink-400 mb-1.5">舊機年耗電量（度/年）</label>
                <input id="ars-old" type="text" inputmode="decimal" v-model.number="oldYearKwh"
                    aria-label="舊機年耗電量" placeholder="例：550" @input="clearPreset"
                    class="input-clean text-lg font-semibold tabular-nums">
            </div>
            <div>
                <label for="ars-new" class="block text-xs font-medium text-ink-400 mb-1.5">新機年耗電量（度/年）</label>
                <input id="ars-new" type="text" inputmode="decimal" v-model.number="newYearKwh"
                    aria-label="新機年耗電量" placeholder="例：300" @input="clearPreset"
                    class="input-clean text-lg font-semibold tabular-nums">
            </div>
        </div>
        <p class="-mt-3 text-[11px] text-ink-400">數字看機身能源效率標示的「每年耗電量」，舊機沒有標示就用下方範例或銘板功率估算。</p>

        <!-- 結果 -->
        <div aria-live="polite" class="border-t border-[#E3DCCB] pt-4">
            <template v-if="hasInput && result.isSaving">
                <p class="text-xs font-semibold text-ink-400 tracking-wider">換新機後，一年省下</p>
                <p class="mt-1 whitespace-nowrap">
                    <span class="text-[40px] leading-none font-bold text-ink-800 tabular-nums">{{ fmt(result.savedCostPerYear) }}</span>
                    <span class="text-base font-semibold text-ink-500"> 元電費</span>
                </p>
                <div class="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm text-ink-600 tabular-nums">
                    <span>年省 <strong class="text-ink-800 whitespace-nowrap">{{ fmt(result.savedKwhPerYear) }} 度</strong></span>
                    <span>10 年省 <strong class="text-ink-800 whitespace-nowrap">{{ fmt(result.savedCost10Years) }} 元</strong></span>
                </div>
                <p v-if="result.savedCostPerYear === 0" class="mt-2 text-xs text-ink-500">兩台度數差太小，電費差異不到 1 元；度數差拉大才看得出差距。</p>
            </template>
            <template v-else-if="hasInput">
                <p class="text-sm leading-relaxed text-ink-600"><strong>這台沒有比較省。</strong>新機年耗電量沒有低於舊機，換機不會省電費；挑機時認明能源效率標示的「每年耗電量」，數字越小越省。</p>
            </template>
            <template v-else>
                <p class="text-sm text-ink-400">輸入兩台的年耗電量，或點上方範例，就會算出一年省多少。</p>
            </template>
            <p class="mt-3 text-[11px] leading-relaxed text-ink-400">試算假設：年耗電平均分攤到 12 個月，夏月（6～9 月）4 個月用夏月費率、非夏月 8 個月用非夏月費率，以單台月均度數單獨計價（未計每月最低收費）；家中總用電級距越高，實際省下的金額會比試算更高。費率採台電 2025-10-01 住宅累進費率。</p>
        </div>

        <!-- 補助（與電費節省分開列） -->
        <div class="border-t border-[#E3DCCB] pt-4">
            <p class="text-sm font-semibold text-ink-700">換機還可申請的補助（與上方電費節省分開計算）</p>
            <div class="mt-2 space-y-1.5 text-sm text-ink-600 tabular-nums">
                <p class="flex flex-wrap justify-between gap-x-4"><span>住宅家電汰舊換新節能補助（能源署）</span><strong class="text-ink-800 whitespace-nowrap">每台 3,000 元</strong></p>
                <p class="flex flex-wrap justify-between gap-x-4"><span>節能電器貨物稅退稅（財政部，依規格）</span><strong class="text-ink-800 whitespace-nowrap">每台最高 2,000 元</strong></p>
                <p class="flex flex-wrap justify-between gap-x-4 border-t border-paper-200 pt-1.5"><span>兩項合計</span><strong class="text-ink-800 whitespace-nowrap">最高省 5,000 元</strong></p>
            </div>
            <ul class="mt-3 list-disc pl-5 space-y-1 text-xs leading-relaxed text-ink-500">
                <li>節能補助限能源效率分級標示 <strong>1 級</strong>的新冷氣機、電冰箱（冷氣以室外機台數計），須回收同品項舊機。</li>
                <li><strong>2026/12/31 前</strong>購買並完成舊機回收，保留環境部廢四機回收聯單第三聯；<strong>2027/1/31 前</strong>提出申請，安裝地址電費單須為住宅非營業用。</li>
                <li>貨物稅退稅適用 1/2 級冷氣、冰箱、除濕機（每台 500～2,000 元，依規格），購買後 6 個月內向國稅局申請，至 2029/12/31。</li>
                <li>額度有限，經費用罄提前截止；補助以能源署公告與審核為準，<strong>不保證領到</strong>。申請與產品查詢見<a href="https://save3000.moeaea.gov.tw" target="_blank" rel="noopener" class="underline underline-offset-2">住宅家電汰舊換新節能補助專屬網站</a>。</li>
            </ul>
        </div>

        <!-- 分潤版位（比照房貸模組：合作洽談中徽章＋點擊記錄興趣＋無假連結） -->
        <div class="border-t border-[#E3DCCB] pt-4" ref="affiliateSection">
            <p class="text-xs font-semibold text-[#7A5C1E]">節能補助購買期限至 2026/12/31，額度有限</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">以下為推廣連結，透過連結購買我們可能獲得分潤，不影響你的價格；試算結果與補助資格以官方公告為準。</p>
            <div class="mt-3 grid gap-3 sm:grid-cols-3" data-affiliate-section="electricity_appliance_replace">
                <component :is="slotTag('shopee')" v-bind="slotAttrs('shopee')"
                    class="block text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                    data-affiliate-slot data-partner-id="shopee-appliance" data-partner-placement="electricity_appliance_replace"
                    data-offer-type="appliance" :data-partner-status="AFFILIATE_LINKS.shopee ? 'active' : 'pending'"
                    @click="onSlotClick('shopee')">
                    <span class="block text-sm font-semibold text-ink-700">蝦皮商城：1 級能效冷氣／冰箱</span>
                    <span class="mt-1 block text-xs leading-relaxed text-ink-500">挑 1 級能效機型，下單前先到補助專屬網站確認型號在補助名單內。</span>
                    <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>{{ badgeText('shopee') }}</span>
                </component>
                <component :is="slotTag('coupang')" v-bind="slotAttrs('coupang')"
                    class="block text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                    data-affiliate-slot data-partner-id="coupang-appliance" data-partner-placement="electricity_appliance_replace"
                    data-offer-type="appliance" :data-partner-status="AFFILIATE_LINKS.coupang ? 'active' : 'pending'"
                    @click="onSlotClick('coupang')">
                    <span class="block text-sm font-semibold text-ink-700">酷澎：1 級能效冷氣／冰箱</span>
                    <span class="mt-1 block text-xs leading-relaxed text-ink-500">挑 1 級能效機型，記得約舊機回收並索取廢四機回收聯單第三聯。</span>
                    <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>{{ badgeText('coupang') }}</span>
                </component>
                <component :is="slotTag('momo')" v-bind="slotAttrs('momo')"
                    class="block text-left border-t border-[#E3DCCB] pt-3 min-h-[44px] transition-all"
                    data-affiliate-slot data-partner-id="momo-appliance" data-partner-placement="electricity_appliance_replace"
                    data-offer-type="appliance" :data-partner-status="AFFILIATE_LINKS.momo ? 'active' : 'pending'"
                    @click="onSlotClick('momo')">
                    <span class="block text-sm font-semibold text-ink-700">momo 購物網：1 級能效冷氣／冰箱</span>
                    <span class="mt-1 block text-xs leading-relaxed text-ink-500">挑 1 級能效機型，下單前先到補助專屬網站確認型號在補助名單內。</span>
                    <span class="mt-2 inline-flex px-0 py-0.5 text-[11px] font-semibold tracking-wider text-[#7A5C1E]" data-affiliate-badge>{{ badgeText('momo') }}</span>
                </component>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { calcApplianceReplacementSavings } from '../../utils/calculators/electricity';

// 分潤連結集中管理：帳號核准後把真連結填入對應欄位即上線；空字串 = 合作洽談中（不放假連結）。
// shopee／coupang：聯盟網 Affiliates.One（2026-12-07 開通）；momo：待 momo 點點賺開通。
const AFFILIATE_LINKS = {
    shopee: 'https://vbshoptrax.com/track/clicks/5282/c627c2bc9b0727d9fc8dec23d62e9e44256645c863b2a0f90262ba0771401de3c021e7e5593c99616c?t=https%253A%252F%252Fshopee.tw%252Fsearch%253Fkeyword%253D%25E4%25B8%2580%25E7%25B4%259A%25E8%2583%25BD%25E6%2595%2588%25E5%2586%25B7%25E6%25B0%25A3',
    coupang: 'https://affone.site/track/clicks/9197/c627c2bc9b0727d9fc82ec23d62e9e44256645c863b2a0f90e61bb0271401de3c021e7e5593c99616c?t=https%253A%252F%252Fwww.tw.coupang.com%252Fsearch%253Fq%253D%25E4%25B8%2580%25E7%25B4%259A%25E8%2583%25BD%25E6%2595%2588%25E5%2586%25B7%25E6%25B0%25A3',
    momo: '',
};

const PRESETS = {
    fridge: { oldYearKwh: 550, newYearKwh: 300 },
    ac: { oldYearKwh: 1100, newYearKwh: 650 },
};

const oldYearKwh = ref(PRESETS.fridge.oldYearKwh);
const newYearKwh = ref(PRESETS.fridge.newYearKwh);
const activePreset = ref('fridge');

const applyPreset = (key) => {
    activePreset.value = key;
    oldYearKwh.value = PRESETS[key].oldYearKwh;
    newYearKwh.value = PRESETS[key].newYearKwh;
};

// 手動改數字後取消範例高亮，避免誤認仍是範例值
const clearPreset = () => { activePreset.value = ''; };

const toNum = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
const hasInput = computed(() => toNum(oldYearKwh.value) > 0 || toNum(newYearKwh.value) > 0);
const result = computed(() => calcApplianceReplacementSavings(toNum(oldYearKwh.value), toNum(newYearKwh.value)));

const fmt = (n) => {
    if (n == null || isNaN(n)) return '0';
    return Math.round(n).toLocaleString('zh-TW');
};

// ── 分潤版位追蹤（沿用 Layout 的 window.taicalcTrackEvent 橋接，與房貸模組同一組事件） ──
const clickedSlot = ref('');
const affiliateSection = ref(null);
let observer = null;

const track = (name, params) => {
    try {
        if (typeof window !== 'undefined' && typeof window.taicalcTrackEvent === 'function') {
            window.taicalcTrackEvent(name, params);
        }
    } catch (e) { /* 追蹤失敗不影響試算 */ }
};

const slotTag = (key) => (AFFILIATE_LINKS[key] ? 'a' : 'button');
const slotAttrs = (key) => (AFFILIATE_LINKS[key]
    ? { href: AFFILIATE_LINKS[key], rel: 'sponsored nofollow noopener', target: '_blank' }
    : { type: 'button' });

const badgeText = (key) => {
    if (AFFILIATE_LINKS[key]) return '前往選購';
    return clickedSlot.value === key ? '已記錄您的興趣' : '合作洽談中';
};

const onSlotClick = (key) => {
    // 有 href 的 <a> 版位由 Layout 全域 listener 送 partner_click，元件內不重複送（避免雙重計數）；
    // 無 href 的 <button> 版位（如 momo 洽談中）Layout 不匹配，由這裡送。
    if (!AFFILIATE_LINKS[key]) {
        track('partner_click', {
            partner_id: `${key}-appliance`,
            partner_placement: 'electricity_appliance_replace',
            offer_type: 'appliance',
            partner_status: 'pending',
        });
        clickedSlot.value = key;
        setTimeout(() => { if (clickedSlot.value === key) clickedSlot.value = ''; }, 2500);
    }
};

let viewSeen = false;
const fireSectionView = () => {
    if (viewSeen) return;
    viewSeen = true;
    track('affiliate_section_view', { section: 'electricity_appliance_replace', tool_id: 'electricity-calculator' });
};
const checkSectionVisible = () => {
    if (viewSeen || !affiliateSection.value) return;
    const r = affiliateSection.value.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.85 && r.bottom > 0) fireSectionView();
};

onMounted(() => {
    if (!affiliateSection.value) return;
    if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    fireSectionView();
                    observer.disconnect();
                }
            });
        }, { threshold: 0.3 });
        observer.observe(affiliateSection.value);
    }
    // 備援：部分環境 IntersectionObserver 不觸發時，以捲動位置判斷曝光（只送一次）
    window.addEventListener('scroll', checkSectionVisible, { passive: true });
    window.addEventListener('resize', checkSectionVisible);
    setTimeout(checkSectionVisible, 800);
});

onBeforeUnmount(() => {
    if (observer) observer.disconnect();
    window.removeEventListener('scroll', checkSectionVisible);
    window.removeEventListener('resize', checkSectionVisible);
});
</script>
