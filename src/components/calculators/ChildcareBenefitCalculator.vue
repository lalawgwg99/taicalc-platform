<template>
  <div class="calculator-shell">
    <div class="calc-two-col">
    <div>
    <section class="calculator-card">
      <div>
        <label class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          制度版本
        </label>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            @click="version = 'plan2027'"
            :class="['sl-chip', version === 'plan2027' ? 'sl-chip-active' : '']"
          >
            2027 規劃版（含成長津貼）
          </button>
          <button
            type="button"
            @click="version = 'current2026'"
            :class="['sl-chip', version === 'current2026' ? 'sl-chip-active' : '']"
          >
            現行制 2026（不含成長津貼）
          </button>
        </div>
        <p class="mt-2 text-xs text-ink-400">
          成長津貼是行政院規劃，目標 2027/1/1 上路，經費已編入 116 年度總預算、待立法院審議；申請方式與首次撥款日尚未公告。切到現行制，就只算現在已經領得到的錢。
        </p>
      </div>

      <div class="mt-6">
        <label class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          子女數
        </label>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="n in 3"
            :key="n"
            type="button"
            @click="setChildrenCount(n)"
            :class="['sl-chip', children.length === n ? 'sl-chip-active' : '']"
          >
            {{ n }} 名子女
          </button>
        </div>
        <p class="mt-2 text-xs text-ink-400">胎次照出生順序自動排：第 1 名、第 2 名、第 3 名以上，津貼與托育補助金額不一樣。</p>
      </div>

      <div v-for="(child, index) in children" :key="index" class="mt-6 pt-6 border-t border-paper-100">
        <p class="text-sm font-bold text-ink-700 mb-4">第 {{ ['一', '二', '三'][index] }}名子女</p>
        <div>
          <label :for="`cbAge${index}`" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            現在幾歲
          </label>
          <select
            :id="`cbAge${index}`"
            v-model.number="child.ageYears"
            class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            style="min-height: 44px !important"
          >
            <option v-for="age in 18" :key="age - 1" :value="age - 1">
              {{ age - 1 === 0 ? '0 歲（未滿 1 歲）' : `${age - 1} 歲` }}
            </option>
          </select>
        </div>

        <div v-if="child.ageYears < 2" class="mt-6">
          <label :for="`cbCare${index}`" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            0–2 歲怎麼帶
          </label>
          <select
            :id="`cbCare${index}`"
            v-model="child.care0to2"
            class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            style="min-height: 44px !important"
          >
            <option value="self">自己帶（領育兒津貼）</option>
            <option value="public">送公托（領托育補助）</option>
            <option value="quasi">送準公托（領托育補助）</option>
          </select>
          <p class="mt-2 text-xs text-ink-400">育兒津貼跟托育補助只能二選一，同一名幼兒不能同時領；成長津貼可以跟這兩筆疊加領。</p>
        </div>

        <div v-if="child.ageYears >= 2 && child.ageYears < 6" class="mt-6">
          <label :for="`cbKinder${index}`" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            2–6 歲讀哪種幼兒園
          </label>
          <select
            :id="`cbKinder${index}`"
            v-model="child.kindergarten"
            class="w-full bg-white border border-ink-100 rounded-lg py-3 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            style="min-height: 44px !important"
          >
            <option value="public">公立幼兒園</option>
            <option value="nonprofit">非營利幼兒園</option>
            <option value="quasi">準公共幼兒園</option>
            <option value="private">私幼或在家照顧（領育兒津貼）</option>
          </select>
          <p class="mt-2 text-xs text-ink-400">讀公立、非營利、準公共是繳月費、不能領育兒津貼；讀私幼或在家照顧才領育兒津貼。</p>
        </div>
        <p v-if="child.ageYears >= 6" class="mt-4 text-xs text-ink-400">6 歲以上只領成長津貼：每月 2,500 元現金、2,500 元存進專戶。</p>
      </div>
    </section>
    </div>

    <div class="calc-result-col">
    <section class="receipt-card">
      <div class="receipt-head">
        <p class="receipt-title">這個月全家</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">{{ version === 'plan2027' ? '2027 規劃版' : '現行制 2026' }}</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-end justify-between mb-6 pb-6 border-b border-paper-100">
        <div>
          <p class="text-xs text-ink-400 font-semibold uppercase tracking-wider mb-1">每月淨領（領到的減掉月繳）</p>
          <p aria-live="polite" class="receipt-main-value text-5xl font-bold tracking-tight whitespace-nowrap">
            <span class="text-2xl text-ink-400 mr-1">$</span>{{ summary.monthly.netMonthly.toLocaleString() }}
          </p>
          <p class="mt-2 text-xs text-ink-400">
            {{ summary.childrenCount }} 名子女・成長津貼現金 $ {{ summary.monthly.growthCash.toLocaleString() }}／月
            <span v-if="summary.monthly.growthEscrow > 0">・另存專戶 $ {{ summary.monthly.growthEscrow.toLocaleString() }}／月</span>
          </p>
        </div>
      </div>

      <!-- 判斷句＋假設（2026-12-21 設計課守則）：攤到一年，心算替客人做完 -->
      <div class="pb-4 mb-4 border-b border-paper-100" :data-mobile-verdict="`一年約 $${(summary.monthly.netMonthly * 12).toLocaleString()}`">
        <p class="text-[17px] leading-snug font-bold text-ink-800">每月{{ summary.monthly.netMonthly >= 0 ? '淨領' : '淨出' }} ${{ Math.abs(summary.monthly.netMonthly).toLocaleString() }}，照這樣一年約 ${{ Math.abs(summary.monthly.netMonthly * 12).toLocaleString() }}{{ summary.monthly.growthEscrow > 0 ? `，另有 $${summary.monthly.growthEscrow.toLocaleString()}／月存進專戶` : '' }}。</p>
        <p class="text-[13px] text-ink-500 mt-1">假設：{{ version === 'plan2027' ? '2027 規劃版（含成長津貼，未上路）' : '現行制 2026' }}、{{ summary.childrenCount }} 名子女（{{ children.map(c => c.ageYears + ' 歲').join('、') }}）、一般戶。</p>
      </div>

      <div class="space-y-3 mb-6">
        <div class="flex justify-between text-xs text-ink-400">
          <span>成長津貼現金</span>
          <span class="font-bold text-ink-600">$ {{ summary.monthly.growthCash.toLocaleString() }}／月</span>
        </div>
        <div v-if="summary.monthly.growthEscrow > 0" class="flex justify-between text-xs text-ink-400">
          <span>成長津貼存專戶（6 歲起）</span>
          <span class="font-bold text-ink-600">$ {{ summary.monthly.growthEscrow.toLocaleString() }}／月</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>育兒津貼／托育補助</span>
          <span class="font-bold text-ink-600">$ {{ summary.monthly.allowance.toLocaleString() }}／月</span>
        </div>
        <div v-if="summary.monthly.kindergartenFee > 0" class="flex justify-between text-xs text-ink-400">
          <span>幼兒園月繳</span>
          <span class="font-bold text-ink-600">− $ {{ summary.monthly.kindergartenFee.toLocaleString() }}／月</span>
        </div>
        <div v-for="(child, index) in summary.monthly.perChild" :key="index" class="flex justify-between text-xs text-ink-400 pt-2 border-t border-paper-100">
          <span>第 {{ ['一', '二', '三'][index] }}名子女（{{ child.ageYears }} 歲）・{{ child.allowanceLabel }}</span>
          <span class="font-bold text-ink-600">$ {{ child.netMonthly.toLocaleString() }}／月</span>
        </div>
      </div>

      <div class="border-l-2 border-[#A58436] pl-3 py-1 text-sm text-ink-600 font-medium flex gap-2 items-start">
        <span>👶</span>
        <span v-if="version === 'plan2027'">
          成長津貼是規劃中的錢，還沒開始發：目標 2027/1/1 上路，要等立法院審完 116 年度總預算，申請方式也還沒公告。現在先按規劃方案算給你看，不要當成已經入帳。
        </span>
        <span v-else>
          現行制只算現在已經領得到的錢：育兒津貼、托育補助、幼兒園月繳上限。想看 2027 規劃加了成長津貼差多少，切回「2027 規劃版」。
        </span>
      </div>
      <p class="mt-4 text-xs text-ink-400 leading-relaxed">
        托育補助與幼兒園月繳以一般戶計；中低收入戶托育補助每月再加 2,000 元、低收入戶加 4,000 元，幼兒園月繳低收／中低收免費，實際金額以戶籍地縣市公告為準。
      </p>
    </section>

    <section class="receipt-card mt-6">
      <div class="receipt-head">
        <p class="receipt-title">從出生領到 18 歲</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">一生總額・本金</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-end justify-between mb-6 pb-6 border-b border-paper-100">
        <div>
          <p class="text-xs text-ink-400 font-semibold uppercase tracking-wider mb-1">全部領到（扣掉幼兒園月繳前）</p>
          <p aria-live="polite" class="receipt-main-value text-5xl font-bold tracking-tight whitespace-nowrap">
            <span class="text-2xl text-ink-400 mr-1">$</span>{{ summary.lifetime.totalReceived.toLocaleString() }}
          </p>
          <p class="mt-2 text-xs text-ink-400">
            扣掉幼兒園月繳 $ {{ summary.lifetime.kindergartenFeeTotal.toLocaleString() }}，淨領 $ {{ summary.lifetime.netLifetime.toLocaleString() }}
          </p>
        </div>
      </div>

      <div class="space-y-3 mb-6">
        <div class="flex justify-between text-xs text-ink-400">
          <span>成長津貼（出生→18 歲）</span>
          <span class="font-bold text-ink-600">$ {{ summary.lifetime.growthTotal.toLocaleString() }}</span>
        </div>
        <div v-if="summary.lifetime.growthTotal > 0" class="flex justify-between text-xs text-ink-400">
          <span>　其中現金／存專戶</span>
          <span class="font-bold text-ink-600">$ {{ summary.lifetime.growthCashTotal.toLocaleString() }}／$ {{ summary.lifetime.growthEscrowTotal.toLocaleString() }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>育兒津貼／托育補助（0–6 歲累計）</span>
          <span class="font-bold text-ink-600">$ {{ summary.lifetime.allowanceTotal.toLocaleString() }}</span>
        </div>
        <div v-if="summary.lifetime.birthSubsidy > 0" class="flex justify-between text-xs text-ink-400">
          <span>生育補助（2026/1/1 後出生）</span>
          <span class="font-bold text-ink-600">$ {{ summary.lifetime.birthSubsidy.toLocaleString() }}</span>
        </div>
        <div class="flex justify-between text-xs text-ink-400">
          <span>幼兒園月繳（2–6 歲累計）</span>
          <span class="font-bold text-ink-600">− $ {{ summary.lifetime.kindergartenFeeTotal.toLocaleString() }}</span>
        </div>
      </div>

      <div class="border-l-2 border-[#A58436] pl-3 py-1 text-sm text-ink-600 font-medium flex gap-2 items-start">
        <span>🎂</span>
        <span>
          一生總額是「假設從出生就按你現在選的照顧方式一路走到底」的試算：年紀大的孩子，已經過去的月份也算在裡面；專戶的錢只算本金，投資收益還沒定，不承諾成年後總共多少。
        </span>
      </div>
    </section>
    </div>
    </div>

    <footer class="border-t border-[#E3DCCB] pt-4 text-xs text-ink-400">
      <p class="font-bold text-ink-500 mb-2">資料版本與說明</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-ink-400">
        <div class="md:col-span-2">成長津貼：行政院「臺灣人口對策新戰略—家庭支持篇」（115/5/28 通過），目標 2027/1/1 上路、經費已編入 116 年度總預算待立法院審議，申請方式與首次撥款日尚未公告；專戶投資與保底細則未定，總額只算本金。</div>
        <div class="md:col-span-2">育兒津貼、托育補助、幼兒園月繳上限、生育補助補足 10 萬元皆為現行制（2026），金額以行政院、衛福部、國發會公告為準；地方加碼與生育津貼各縣市不同，另計。</div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { calcChildcareBenefit } from '../../utils/calculators/childcareBenefit';

const version = ref('plan2027');
const children = ref([
  { ageYears: 0, birthOrder: 1, care0to2: 'self', kindergarten: 'public' },
]);

const setChildrenCount = (count) => {
  while (children.value.length < count) {
    const index = children.value.length;
    children.value.push({ ageYears: 0, birthOrder: index + 1, care0to2: 'self', kindergarten: 'public' });
  }
  while (children.value.length > count) {
    children.value.pop();
  }
  children.value.forEach((child, index) => { child.birthOrder = index + 1; });
};

const summary = computed(() =>
  calcChildcareBenefit({
    version: version.value === 'current2026' ? 'current2026' : 'plan2027',
    children: children.value.map((child, index) => ({
      ageYears: Number(child.ageYears) || 0,
      birthOrder: index + 1,
      care0to2: child.care0to2,
      kindergarten: child.kindergarten,
    })),
  })
);

onMounted(() => {
  try {
    const params = new URLSearchParams(window.location.search);
    const childrenParam = Number(params.get('children'));
    if (Number.isInteger(childrenParam) && childrenParam >= 1 && childrenParam <= 3) {
      version.value = 'plan2027';
      children.value = Array.from({ length: childrenParam }, (_, index) => ({
        ageYears: 0,
        birthOrder: index + 1,
        care0to2: 'self',
        kindergarten: 'public',
      }));
      return;
    }
    const saved = localStorage.getItem('taicalc_childcare_benefit_inputs');
    if (!saved) return;
    const data = JSON.parse(saved);
    if (data.version === 'current2026' || data.version === 'plan2027') version.value = data.version;
    if (Array.isArray(data.children) && data.children.length >= 1 && data.children.length <= 3) {
      children.value = data.children.map((child, index) => ({
        ageYears: Math.min(17, Math.max(0, Number(child.ageYears) || 0)),
        birthOrder: index + 1,
        care0to2: ['self', 'public', 'quasi'].includes(child.care0to2) ? child.care0to2 : 'self',
        kindergarten: ['public', 'nonprofit', 'quasi', 'private'].includes(child.kindergarten) ? child.kindergarten : 'public',
      }));
    }
  } catch (_) {}
});

watch([version, children], () => {
  try {
    localStorage.setItem('taicalc_childcare_benefit_inputs', JSON.stringify({
      version: version.value,
      children: children.value,
    }));
  } catch (_) {}
}, { deep: true });
</script>

<style scoped>
.sl-chip {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #57534e;
  background: #fff;
  border: 1px solid #E3DCCB;
  border-radius: 9999px;
  cursor: pointer;
}
.sl-chip-active {
  color: #1D4B34;
  border-color: #1D4B34;
  background: #EEF7F1;
}
.sl-h2 {
  font-family: "Noto Serif TC", "Songti TC", "PMingLiU", serif;
  font-size: 1.625rem;
  font-weight: 700;
  color: #1C1B1A;
  margin: 0 0 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #E3DCCB;
}
.sl-lead { font-size: 0.9rem; color: #57534e; line-height: 1.7; margin: 0 0 1rem; }
</style>
