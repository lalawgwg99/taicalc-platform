<template>
  <div class="calculator-shell">
    <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
    <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" @clear="clearRememberedInputs" />
    <div class="calc-two-col">
    <div>
    <section class="calculator-card">
      <a href="#appliance-replace" class="mb-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
        換 1 級家電一年省多少＋補助 3,000（12/31 截止），先看 →
      </a>
      <div class="seg-control mb-6">
        <button
          @click="isSummer = true"
          :class="['seg-btn', isSummer ? 'seg-btn-active' : '']"
        >
          夏月 (6-9月)
        </button>
        <button
          @click="isSummer = false"
          :class="['seg-btn', !isSummer ? 'seg-btn-active' : '']"
        >
          非夏月
        </button>
      </div>

      <div>
        <label for="kwhInput" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
          每月用電度數 (度)
        </label>
        <div class="relative">
          <input
            id="kwhInput"
            type="text" inputmode="decimal"
            v-model="kwh"
            @blur="kwh = Number.isFinite(Number(kwh)) ? Math.max(0, Number(kwh)) : 0"
            class="w-full bg-white border border-ink-100 rounded-xl py-3 px-4 text-gray-900 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all placeholder-ink-300"
          />
          <span class="absolute right-4 top-4 text-ink-400 font-medium">kWh</span>
        </div>

        <label for="kwhRange" class="sr-only">調整度數</label>
        <input
          id="kwhRange"
          type="range"
          :value="Number(kwh) || 0"
          @input="kwh = Number($event.target.value)"
          min="0"
          max="2000"
          step="10"
          class="w-full mt-6 accent-amber-500 cursor-pointer"
        />
        <div class="flex justify-between text-[11px] text-ink-400 mt-1 font-mono">
          <span>0</span><span>500</span><span>1000</span><span>1500</span><span>2000</span>
        </div>
      </div>
    </section>

    </div>
    <div class="calc-result-col">
    <section class="receipt-card">
      <div class="receipt-head">
        <p class="receipt-title">預估電費（每月）</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">越用越貴</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-end justify-between mb-6 pb-6 border-b border-paper-100">
        <div>
          <p class="text-xs text-ink-400 font-semibold uppercase tracking-wider mb-1">本月預估</p>
          <p aria-live="polite" data-mobile-result="預估電費（每月）"
            class="receipt-main-value text-4xl sm:text-5xl font-bold tracking-tight whitespace-nowrap"
          >
            <span class="text-2xl text-ink-400 mr-1">$</span>{{ totalCost.toLocaleString() }}
          </p>
          <p v-if="minimumChargeApplied > 0" class="mt-2 text-xs text-ink-400">
            已經含每月最低收 100 元，補了 ${{ minimumChargeApplied }}
          </p>
          <p v-if="!(displayKwh > 0)" class="mt-2 text-xs text-ink-400">
            用電 0 度仍有每月最低收 100 元（台電最低用電量與最低收費規定），平均一度無法計算。
          </p>
          <p class="mt-2 text-xs text-ink-400">
            台電多為兩個月抄表一次，實際一期帳單約為本月金額 × 2（約 ${{ (totalCost * 2).toLocaleString() }}）
          </p>
        </div>
        <div class="text-right">
          <p class="text-xs text-ink-400 mb-1">平均一度</p>
          <p class="text-xl font-bold text-ink-600 font-mono">{{ displayKwh > 0 ? '$' + avgRate : '—' }}</p>
        </div>
      </div>

      <!-- 判斷句＋假設（2026-12-21 設計課守則）：攤到一天與一年，心算替客人做完 -->
      <div v-if="displayKwh > 0" class="pb-4 mb-4 border-b border-paper-100" :data-mobile-verdict="`一天約 $${Math.round(totalCost / 30).toLocaleString()}`">
        <p class="text-[17px] leading-snug font-bold text-ink-800">每月 {{ displayKwh.toLocaleString() }} 度，平均一天約 ${{ Math.round(totalCost / 30).toLocaleString() }}，照這樣用一年約 ${{ (totalCost * 12).toLocaleString() }}。</p>
        <p class="text-[13px] text-ink-500 mt-1">假設：{{ isSummer ? '夏月（6–9 月）' : '非夏月' }}住宅累進電價、每月度數相同。</p>
      </div>

      <div class="space-y-3 mb-6">
        <div v-for="(tier, i) in breakdown" :key="i" class="relative">
          <div class="flex justify-between text-xs text-ink-400 mb-1 font-medium">
            <span>{{ tier.label }}</span>
            <span class="whitespace-nowrap shrink-0">
              {{ trimNum(tier.kwh) }}度 × ${{ tier.rate.toFixed(2) }} = <span class="font-bold text-ink-600">${{ tier.cost }}</span>
            </span>
          </div>
          <div class="h-2.5 bg-paper-100 rounded-full overflow-hidden border border-ink-100" aria-hidden="true">
            <div
              class="h-full rounded-full transition-all duration-500"
              :class="i === breakdown.length - 1 && breakdown.length > 1 ? 'bg-red-500' : (isSummer ? 'bg-orange-400' : 'bg-brand-400')"
              :style="{ width: (tier.cost / Math.max(1, energyCharge) * 100) + '%' }"
            ></div>
          </div>
        </div>
        <div v-if="minimumChargeApplied > 0" class="flex justify-between text-xs text-ink-400 pt-2 border-t border-paper-100">
          <span>每月最低消費補的</span>
          <span class="font-bold text-ink-600">+$ {{ minimumChargeApplied }}</span>
        </div>
      </div>

      <div
        v-if="breakdown.length > 2"
        class="border-l-2 border-[#A58436] pl-3 py-1 text-sm text-ink-600 font-medium flex gap-2 items-start"
      >
        <span>⚠️</span>
        <span>
          貴的級距電費佔了 <span class="font-bold">{{ highTierPercent }}%</span>，最後一級一度 ${{ breakdown[breakdown.length - 1].rate.toFixed(2) }}，是第一級的 {{ highTierMultiple }} 倍。
        </span>
      </div>

      <a href="#appliance-replace" class="mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
        電費太高？換 1 級家電一年省多少＋補助 3,000（12/31 截止）→
      </a>
      <!-- 結果分享：連結只帶度數＋夏月兩個關鍵欄位 -->
      <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
      <ResultCardShare :card="cardData" filename="taicalc-electricity.png" tool="electricity" />
      <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>
    </section>
    </div>
    </div>

    <section class="calculator-card">
      <h2 class="text-sm font-bold text-ink-800 mb-4 flex items-center gap-2">
        一度電多少錢？六段費率速查表
      </h2>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-ink-400 text-xs border-b border-ink-100">
              <th class="text-left font-medium py-2 pr-2">每月用電級距</th>
              <th class="text-right font-medium py-2 pr-2">夏月（6~9月）</th>
              <th class="text-right font-medium py-2">非夏月</th>
            </tr>
          </thead>
          <tbody class="text-ink-700">
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">120 度以下</td><td class="text-right tabular-nums pr-2">$1.78</td><td class="text-right tabular-nums">$1.78</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">121~330 度</td><td class="text-right tabular-nums pr-2">$2.55</td><td class="text-right tabular-nums">$2.26</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">331~500 度</td><td class="text-right tabular-nums pr-2">$3.80</td><td class="text-right tabular-nums">$3.13</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">501~700 度</td><td class="text-right tabular-nums pr-2">$5.14</td><td class="text-right tabular-nums">$4.24</td></tr>
            <tr class="border-b border-paper-100"><td class="py-2 pr-2">701~1000 度</td><td class="text-right tabular-nums pr-2">$6.44</td><td class="text-right tabular-nums">$5.27</td></tr>
            <tr><td class="py-2 pr-2">1001 度以上</td><td class="text-right tabular-nums pr-2">$8.86</td><td class="text-right tabular-nums">$7.03</td></tr>
          </tbody>
        </table>
      </div>
      <p class="text-sm text-ink-600 leading-relaxed mt-4">
        舉例：每月用 <span class="font-bold text-ink-800">300 度</span>，夏月約繳 <span class="font-bold text-orange-600 tabular-nums">$673</span>、非夏月約繳 <span class="font-bold text-brand-600 tabular-nums">$620</span>。
      </p>
      <p class="text-xs text-ink-400 mt-2">費率為台電 2025-10-01 起實施之住宅用電價，單位元/度。</p>
    </section>

    <section class="calculator-card">
      <h2 class="text-sm font-bold text-ink-800 mb-4 flex items-center gap-2">
        省電模擬
        <span class="text-ink-400 font-normal text-xs ml-auto">如果每月少用...</span>
      </h2>

      <div class="grid grid-cols-3 gap-3 divide-x divide-[#E3DCCB]">
        <button
          v-for="n in [30, 50, 100]"
          :key="n"
          @click="simulateSave(n)"
          :disabled="displayKwh < n"
           :title="displayKwh < n ? '用電度數不足，省下的不會超過整張帳單' : ''"
          class="p-3 text-center transition-all group active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <p class="text-lg font-bold text-ink-600 group-hover:text-brand-600">-{{ n }} 度</p>
          <p class="text-xs text-ink-400 mt-1">省 ${{ getSaving(n) }}</p>
        </button>
      </div>

      <div
        v-if="simulatedSave > 0"
        class="mt-4 border-t border-[#E3DCCB] pt-4 text-center"
      >
        <p class="text-brand-800 text-sm font-medium">
          省下 {{ simulatedSave }} 度，每月可省 <span class="text-xl font-bold text-brand-600">${{ simulatedSaving }}</span>
        </p>
        <p class="text-xs text-brand-600/70 mt-1">
          一年約可省下 ${{ (simulatedSaving * 12).toLocaleString() }}
        </p>
      </div>
    </section>

    <section class="calculator-card">
      <h2 class="text-sm font-bold text-ink-800 mb-4 flex items-center gap-2">
        耗電怪獸分析
      </h2>

      <div class="mb-6">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="sm:col-span-1">
            <label for="fld-81abd225" class="block text-xs font-semibold text-ink-400 mb-1">選擇電器</label>
            <select id="fld-81abd225"
              v-model="newAppliance.preset"
              @change="applyPreset"
              title="選擇電器"
              class="w-full bg-white border border-ink-100 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="" disabled>--- 請選擇 ---</option>
              <optgroup v-for="group in presetGroups" :key="group" :label="group">
                <option v-for="item in appliancePresets.filter(p => p.cat === group)" :key="item.name" :value="item">{{ item.name }}</option>
              </optgroup>
            </select>
          </div>
          <div>
            <label for="fld-90f35e5f" class="block text-xs font-semibold text-ink-400 mb-1">功率 (瓦特 W)</label>
            <input id="fld-90f35e5f"
              type="text" inputmode="decimal"
              v-model.number="newAppliance.watts"
              placeholder="W"
              class="w-full bg-white border border-ink-100 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
          <div>
            <label for="fld-25753b79" class="block text-xs font-semibold text-ink-400 mb-1">每日時數 (hr)</label>
            <input id="fld-25753b79"
              type="text" inputmode="decimal"
              v-model.number="newAppliance.hours"
              placeholder="hr"
              min="0"
              max="24"
              class="w-full bg-white border border-ink-100 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
        <button
          @click="addAppliance"
          class="mt-3 w-full py-2.5 border-t border-[#E3DCCB] text-sm font-bold text-[#1D4B34] hover:underline underline-offset-4 transition-colors"
        >
          + 加入清單
        </button>
        <button
          @click="addQuickSet"
          class="mt-2 w-full py-2 text-ink-600 text-sm font-semibold hover:underline underline-offset-4 transition-colors"
        >
          一鍵加入小家庭基本盤（冰箱＋洗衣機＋電視＋電燈＋熱水瓶）
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6" v-if="userAppliances.length > 0">
        <div class="space-y-3">
          <div
            v-for="(app, idx) in userAppliances"
            :key="idx"
            class="flex items-center justify-between py-3 border-b border-[#E3DCCB]"
          >
            <div>
              <p class="font-bold text-ink-600 text-sm flex items-center gap-1.5">
                {{ app.name }}
                <span v-if="idx === topMonsterIdx" class="text-[11px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full whitespace-nowrap">頭號怪獸</span>
              </p>
              <p class="text-xs text-ink-400">{{ app.watts }}W × {{ app.hours }}hr/日</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right">
                <p class="font-bold text-ink-800 text-sm">{{ Math.round(app.monthlyKwh) }}度 <span class="font-normal text-ink-400 text-xs">({{ monsterShare(app) }}%)</span></p>
                <p class="text-xs text-ink-400">約 ${{ Math.round(app.monthlyCost) }}</p>
              </div>
              <button
                @click="removeAppliance(idx)"
                class="text-ink-200 hover:text-red-500"
                title="移除"
                aria-label="移除電器"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>
          </div>
          <div class="pt-3 border-t border-paper-100 flex justify-between items-center text-sm">
            <span class="text-ink-400">分析總計</span>
            <span class="font-bold text-ink-800">{{ totalGhostKwh }} 度 ({{ ghostCoverage }}%)</span>
          </div>
        </div>

        <div class="flex flex-col items-center justify-center p-4">
          <div class="w-full h-[200px] relative">
            <canvas id="ghostChart" role="img" aria-label="電器耗電比較圖"></canvas>
          </div>
          <p class="text-xs text-ink-400 mt-2 text-center" v-if="ghostCoverage < 100">
            還有 {{ 100 - ghostCoverage }}% 用電未被分析到
          </p>
        </div>
      </div>
      <div v-else class="text-center py-6 text-sm text-ink-400">
        還沒有怪獸現形。選個電器按「加入清單」，或一鍵加入小家庭基本盤，看看誰在偷吃你的電。
      </div>
      <p class="mt-3 text-[11px] text-ink-400">預設值參考台電節電資訊與能源局能效分級資料（變頻冰箱月耗約 27–36 度、儲熱式電熱水器日均約 2–3 度），實際耗電以電器銘板為準，可自行調整功率與時數。</p>
    </section>

    <section class="calculator-card">
      <h2 class="text-sm font-bold text-ink-800 mb-4 flex items-center gap-2">
        冷氣耗電估算
      </h2>

      <div class="seg-control mb-4">
        <button
          v-for="mode in acModes"
          :key="mode.id"
          @click="acInputMode = mode.id"
          :class="[
            'seg-btn',
            acInputMode === mode.id ? 'seg-btn-active' : ''
          ]"
        >
          {{ mode.label }}
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div v-if="acInputMode === 'kw'">
          <label for="acPower" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            電功率
          </label>
          <input
            id="acPower"
            type="text" inputmode="decimal"
            v-model.number="acPower"
            min="0.1"
            max="20"
            step="0.1"
            aria-label="冷氣電功率"
            class="w-full bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="preset in acPowerPresets"
              :key="preset"
              type="button"
              @click="acPower = preset"
              class="px-2 py-1 text-xs text-ink-500 hover:text-[#1D4B34] hover:underline underline-offset-4 transition-colors"
            >
              {{ preset }} kW
            </button>
          </div>
          <p class="mt-2 text-[11px] text-ink-400">直接輸入銘板上的消耗功率，適合已知實際耗電規格時使用。</p>
        </div>

        <div v-else-if="acInputMode === 'btu'">
          <label for="acBtu" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            冷房能力
          </label>
          <input
            id="acBtu"
            type="text" inputmode="decimal"
            v-model="acBtu"
            min="3000"
            max="120000"
            step="500"
            aria-label="冷房能力 BTU/h"
            class="w-full bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="preset in acBtuPresets"
              :key="preset"
              type="button"
              @click="acBtu = preset"
              class="px-2 py-1 text-xs text-ink-500 hover:text-[#1D4B34] hover:underline underline-offset-4 transition-colors"
            >
              {{ preset.toLocaleString() }}
            </button>
          </div>
          <p class="mt-2 text-[11px] text-ink-400">BTU/h 是冷房能力，不是耗電功率，仍需搭配 COP 或 CSPF 估算輸入功率。</p>
        </div>

        <div v-else>
          <label for="acCapacityKw" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            冷房能力
          </label>
          <input
            id="acCapacityKw"
            type="text" inputmode="decimal"
            v-model.number="acCapacityKw"
            min="0.8"
            max="35"
            step="0.1"
            aria-label="冷房能力 kW"
            class="w-full bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="preset in acCapacityPresets"
              :key="preset"
              type="button"
              @click="acCapacityKw = preset"
              class="px-2 py-1 text-xs text-ink-500 hover:text-[#1D4B34] hover:underline underline-offset-4 transition-colors"
            >
              {{ preset }} kW
            </button>
          </div>
          <p class="mt-2 text-[11px] text-ink-400">若銘板標示為冷房能力 kW，可在這裡直接搭配 COP 或 CSPF 換算。</p>
        </div>

        <div>
          <label for="acHours" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            每日時數
          </label>
          <input
            id="acHours"
            type="text" inputmode="decimal"
            v-model.number="acHours"
            min="0"
            max="24"
            class="w-full bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <p class="mt-2 text-[11px] text-ink-400">依每天平均運轉時數估算，變頻機實際耗電仍會受室外溫度與設定溫度影響。</p>
        </div>
      </div>

      <div v-if="acInputMode !== 'kw'" class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">效能指標</label>
          <div class="seg-control">
            <button
              @click="acEfficiencyType = 'cop'"
              :class="[
                'seg-btn',
                acEfficiencyType === 'cop' ? 'seg-btn-active' : ''
              ]"
            >
              COP
            </button>
            <button
              @click="acEfficiencyType = 'cspf'"
              :class="[
                'seg-btn',
                acEfficiencyType === 'cspf' ? 'seg-btn-active' : ''
              ]"
            >
              CSPF
            </button>
          </div>
          <p class="mt-2 text-[11px] text-ink-400">
            COP 可近似即時效率；CSPF 是季節效率，本工具以平均值粗估輸入功率。
          </p>
        </div>
        <div>
          <label for="acEfficiencyValue" class="block text-xs font-semibold text-ink-400 mb-2 uppercase tracking-wide">
            {{ acEfficiencyType.toUpperCase() }} 數值
          </label>
          <input
            id="acEfficiencyValue"
            type="text" inputmode="decimal"
            v-model.number="acEfficiencyValue"
            min="1"
            max="8"
            step="0.1"
            aria-label="效能值"
            class="w-full bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="preset in acEfficiencyPresets"
              :key="preset"
              type="button"
              @click="acEfficiencyValue = preset"
              class="px-2 py-1 text-xs text-ink-500 hover:text-[#1D4B34] hover:underline underline-offset-4 transition-colors"
            >
              {{ preset }}
            </button>
          </div>
        </div>
      </div>

      <div class="mt-4 border-t border-[#E3DCCB] pt-4">
        <div class="flex flex-col gap-1 text-center">
          <p class="text-ink-400 text-xs font-medium">冷氣每月預估</p>
          <div class="flex items-center justify-center gap-2 mt-1">
            <p class="text-2xl font-bold text-ink-800 font-mono">
              {{ acMonthlyKwh }} <span class="text-sm font-sans text-ink-400 font-normal">度</span>
            </p>
            <span class="text-ink-200">|</span>
            <p class="text-sm text-ink-400">約 ${{ acMonthlyCost }}</p>
          </div>
          <p class="text-xs text-ink-400 mt-1">
            {{ acEstimateLabel }}
          </p>
          <p v-if="acInputMode !== 'kw'" class="text-[11px] text-ink-400">
            冷房能力 {{ acCoolingCapacityKw.toFixed(2) }} kW
            <span class="mx-1">≈</span>
            {{ acCoolingCapacityBtu.toLocaleString() }} BTU/h
            <span class="mx-1">→</span>
            推估輸入功率 {{ acEstimatedInputKw.toFixed(2) }} kW
          </p>
          <button @click="addAcToGhost" :disabled="addAcLock" class="mt-2 min-h-[44px] px-2 text-xs text-brand-600 hover:underline disabled:opacity-50">
            + 加入到耗電怪獸分析
          </button>
        </div>
      </div>
    </section>

    <footer class="border-t border-[#E3DCCB] pt-4 text-xs text-ink-400">
      <p class="font-bold text-ink-500 mb-2">資料版本與說明</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-ink-400">
        <div class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-orange-400"></span> 夏月：6~9月</div>
        <div class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-brand-400"></span> 非夏月：其他月份</div>
        <div class="md:col-span-2">家用電價用台電 2025-10-01 起實施的費率：夏月一度 $1.78–$8.86、其他月份 $1.78–$7.03。</div>
        <div class="md:col-span-2">已經算進 2025-09-01 起實施的每月最低收 100 元規則；冷氣 BTU/h、CSPF 換算只是大概估的，以機器上的銘板跟實際帳單為準。</div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import {
  Chart,
  DoughnutController,
  ArcElement,
  Legend,
  Tooltip,
} from 'chart.js';

Chart.register(DoughnutController, ArcElement, Legend, Tooltip);
import {
  BTU_PER_KW,
  NON_SUMMER_ELECTRICITY_RATES,
  SUMMER_ELECTRICITY_RATES,
  calcElectricityCostSummary,
  convertKwToBtu,
  estimateAcInputKw,
  estimateAcMonthlyKwh
} from '../../utils/calculators/electricity';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import { normalizeMoneyRef } from '../../utils/moneyInput';
import ResultShare from '../ResultShare.vue';
import ResultCardShare from '../ResultCardShare.vue';

const APPLIANCE_PRESETS = [
  { name: '冷氣 (小型)', watts: 800, hours: 8, cat: '冷暖空調' },
  { name: '冷氣 (中型)', watts: 1200, hours: 8, cat: '冷暖空調' },
  { name: '除濕機', watts: 300, hours: 8, cat: '冷暖空調' },
  { name: '電熱水器 (儲熱式)', watts: 4000, hours: 0.75, cat: '廚房衛浴' },
  { name: '電磁爐', watts: 1400, hours: 0.5, cat: '廚房衛浴' },
  { name: '微波爐', watts: 1200, hours: 0.15, cat: '廚房衛浴' },
  { name: '氣炸鍋 / 烤箱', watts: 1500, hours: 0.3, cat: '廚房衛浴' },
  { name: '電熱水瓶 (保溫為主)', watts: 40, hours: 24, cat: '廚房衛浴' },
  { name: '冰箱 (變頻400L)', watts: 45, hours: 24, cat: '廚房衛浴' },
  { name: '電鍋 (保溫)', watts: 40, hours: 12, cat: '廚房衛浴' },
  { name: '洗衣機 (每週約2次)', watts: 500, hours: 0.3, cat: '清潔衣物' },
  { name: '烘衣機', watts: 1200, hours: 0.5, cat: '清潔衣物' },
  { name: '電視 (65吋)', watts: 150, hours: 4, cat: '娛樂影音' },
  { name: '電腦 (桌機)', watts: 150, hours: 6, cat: '娛樂影音' },
  { name: '電燈 (全家)', watts: 100, hours: 6, cat: '其他' },
  { name: '待機電力 (機上盒等)', watts: 30, hours: 24, cat: '其他' },
  { name: '吹風機', watts: 1200, hours: 0.2, cat: '其他' }
];
// 一鍵加入：小家庭基本盤
const QUICK_HOME_SET = ['冰箱 (變頻400L)', '洗衣機 (每週約2次)', '電視 (65吋)', '電燈 (全家)', '電熱水瓶 (保溫為主)'];

const acModes = [
  { id: 'kw', label: 'kW 輸入' },
  { id: 'btu', label: 'BTU/h 輸入' },
  { id: 'capacity', label: '冷房＋效能' }
];

const acPowerPresets = [0.6, 0.8, 1.2, 1.8, 2.5, 3.6, 5, 7.2, 10];
const acBtuPresets = [9000, 12000, 18000, 24000, 36000, 48000];
const acCapacityPresets = [2.6, 3.5, 5, 7.1, 10, 14];
const acEfficiencyPresets = [2.8, 3.2, 3.8, 4.5, 5.2, 6];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// 去掉浮點數尾巴：3.450000000000003 → 3.45
const trimNum = (n) => {
  const r = Math.round(Number(n) * 100) / 100;
  return Number.isInteger(r) ? r.toString() : r.toFixed(2).replace(/0$/, '');
};
const kwh = ref(400);
// 千分位逗號不截斷（2026-12-29 巡檢第7組：填 1,000 被當 1 度）
normalizeMoneyRef(kwh);
// 預設季節跟著當下月份走（6～9 月夏月，其餘非夏月），避免 11 月進站還預設夏月費率
const _nowMonth = new Date().getMonth() + 1;
const isSummer = ref(_nowMonth >= 6 && _nowMonth <= 9);
const simulatedSave = ref(0);

const acInputMode = ref('kw');
const acPower = ref(1.2);
const acBtu = ref(12000);
normalizeMoneyRef(acBtu);
const acCapacityKw = ref(3.5);
const acEfficiencyType = ref('cop');
const acEfficiencyValue = ref(3.8);
const acHours = ref(8);

// 冷氣每日時數同樣收斂到 0–24：輸入框為 text 型態、min/max 不會擋，
// 且舊快照還原可能帶入超過 24 的值，否則畫面會顯示 25 小時這種不可能的數字
// 注意：此 watch 必須放在 acHours 宣告之後，否則 setup 執行到這裡會因 TDZ 報錯、整個計算機掛掉
watch(acHours, (v) => {
  if (typeof v === 'number' && v > 24) acHours.value = 24;
  if (typeof v === 'number' && v < 0) acHours.value = 0;
});

const userAppliances = ref([]);

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
// 電費沒有年度費率常數，2027 參數切換的費率提醒不適用本工具，故不傳 rateYear。
const REMEMBER_KEY = 'electricity';
const REMEMBER_LEGACY_KEY = 'taicalc_electricity_inputs';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示
// 自訂電器還原驗形狀：非陣列或欄位異形會讓後續 reduce 拋錯整頁凍結
const sanitizeAppliances = (raw) => {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter((a) => a && typeof a === 'object' && Number.isFinite(Number(a.monthlyKwh)))
    .map((a) => ({
      name: typeof a.name === 'string' ? a.name.slice(0, 60) : '電器',
      watts: Math.min(100000, Math.max(0, Number(a.watts) || 0)),
      hours: Math.min(24, Math.max(0, Number(a.hours) || 0)),
      monthlyKwh: Math.min(100000, Math.max(0, Number(a.monthlyKwh) || 0)),
      monthlyCost: Math.min(10000000, Math.max(0, Number(a.monthlyCost) || 0)),
    }));
};
const newAppliance = ref({
  preset: '',
  watts: '',
  hours: ''
});

// 每日時數超過 24 自動收斂到 24，避免無聲封頂誤導
// 注意：此 watch 必須放在 newAppliance 宣告之後，watch 的 getter 會立即執行，
// 放在宣告前會因 TDZ 報錯（2026-12-07 實測發現，原 watch 因此從未生效）
watch(() => newAppliance.value.hours, (v) => {
  if (typeof v === 'number' && v > 24) newAppliance.value.hours = 24;
  if (typeof v === 'number' && v < 0) newAppliance.value.hours = 0;
});

const appliancePresets = APPLIANCE_PRESETS;
let chartInstance = null;

const rates = computed(() => (isSummer.value ? SUMMER_ELECTRICITY_RATES : NON_SUMMER_ELECTRICITY_RATES));
const costSummary = computed(() => calcElectricityCostSummary(Number(kwh.value) || 0, rates.value));
const breakdown = computed(() => costSummary.value.tiers);
const energyCharge = computed(() => costSummary.value.energyCharge);
const minimumChargeApplied = computed(() => costSummary.value.minimumChargeApplied);
const totalCost = computed(() => costSummary.value.totalCost);
// 顯示用度數與計算同箝制：輸入 1e999（Infinity）時判斷句曾顯示「每月 ∞ 度」、平均一度 $0.00（2026-12-25 巡檢第7組實測）
const displayKwh = computed(() => (Number.isFinite(Number(kwh.value)) ? Math.min(1_000_000, Math.max(0, Number(kwh.value))) : 0));
// 分母與電費計算同箝制（0～100 萬度）：超大輸入時總額已箝制，分母不箝制會算出平均一度 $0.01（2026-12-21 巡檢第7組實測）
const avgRate = computed(() => {
  const usedKwh = Number.isFinite(Number(kwh.value)) ? Math.min(1_000_000, Math.max(0, Number(kwh.value))) : 0;
  return usedKwh > 0 ? (totalCost.value / usedKwh).toFixed(2) : '0.00';
});

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
// 連結只帶度數＋夏月兩個關鍵欄位；家電清單、冷氣試算不進連結，
// 點開連結的人看到同一組度數與電費，不用重填。
const shareUrl = computed(() => buildShareUrl('/tools/electricity-calculator', [
  { key: 'kwh', value: Math.round(displayKwh.value) },
  { key: 'sum', value: isSummer.value ? 1 : 0 },
]));
const resultText = computed(() =>
  `【電費試算】每月用電 ${Math.round(displayKwh.value)} 度（${isSummer.value ? '夏月' : '非夏月'}），預估電費 $${totalCost.value.toLocaleString()}，平均一度 $${avgRate.value}。一期帳單約 $${(totalCost.value * 2).toLocaleString()}。`
);
// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('夏天電費總是比想像中貴。', '一度電不是固定價，用越多、單價越高，級距一跳差很多。', shareUrl.value));

// 結果圖卡：數字全部取自現有 computed（totalCost／avgRate／breakdown），不重算
const cardData = computed(() => ({
  toolName: '電費計算機',
  mainLabel: `每月電費（${isSummer.value ? '夏月' : '非夏月'}，用電 ${Math.round(displayKwh.value)} 度）`,
  mainValue: `$${totalCost.value.toLocaleString()}`,
  details: [
    { label: '平均一度', value: displayKwh.value > 0 ? `$${avgRate.value}` : '—' },
    { label: '一期帳單約（兩個月）', value: `$${(totalCost.value * 2).toLocaleString()}` },
    ...(breakdown.value.length > 1
      ? [{ label: '最貴的一級，一度', value: `$${breakdown.value[breakdown.value.length - 1].rate.toFixed(2)}` }]
      : []),
    ...(minimumChargeApplied.value > 0
      ? [{ label: '每月最低收補的', value: `$${minimumChargeApplied.value}` }]
      : []),
  ],
  plainLine: displayKwh.value > 0
    ? '一度電不是固定價：用得越多，後面的度數單價越高。'
    : '沒用電也有每月最低收 100 元，這是台電的規定。',
}));


const highTierPercent = computed(() => {
  if (breakdown.value.length < 2 || totalCost.value <= 0) return 0;
  const last = breakdown.value[breakdown.value.length - 1];
  return Math.round(last.cost / totalCost.value * 100);
});

const highTierMultiple = computed(() => {
  if (breakdown.value.length < 2) return 1;
  return (breakdown.value[breakdown.value.length - 1].rate / breakdown.value[0].rate).toFixed(1);
});

const getSaving = (savingKwh) => {
  const newKwh = Math.max(0, displayKwh.value - savingKwh);
  const newCost = calcElectricityCostSummary(newKwh, rates.value).totalCost;
  return totalCost.value - newCost;
};

const simulatedSaving = computed(() => getSaving(simulatedSave.value));
const simulateSave = (savingKwh) => {
  simulatedSave.value = Math.min(savingKwh, displayKwh.value);
};

const normalizedAcPower = computed(() => clamp(Number(acPower.value) || 0, 0.1, 20));
const normalizedAcBtu = computed(() => clamp(Number(acBtu.value) || 0, 3000, 120000));
const normalizedAcCapacityKw = computed(() => clamp(Number(acCapacityKw.value) || 0, 0.8, 35));
const normalizedAcEfficiencyValue = computed(() => clamp(Number(acEfficiencyValue.value) || 0, 1, 8));
const normalizedAcHours = computed(() => clamp(Number(acHours.value) || 0, 0, 24));

const acCoolingCapacityKw = computed(() => {
  if (acInputMode.value === 'btu') {
    return normalizedAcBtu.value / BTU_PER_KW;
  }
  if (acInputMode.value === 'capacity') {
    return normalizedAcCapacityKw.value;
  }
  return normalizedAcPower.value;
});

const acCoolingCapacityBtu = computed(() => convertKwToBtu(acCoolingCapacityKw.value));

const acEstimatedInputKw = computed(() => {
  return estimateAcInputKw({
    mode: acInputMode.value,
    powerKw: normalizedAcPower.value,
    btuPerHour: normalizedAcBtu.value,
    coolingCapacityKw: normalizedAcCapacityKw.value,
    efficiencyValue: normalizedAcEfficiencyValue.value
  });
});

const acEstimateLabel = computed(() => {
  if (acInputMode.value === 'kw') {
    return `以實際電功率 ${acEstimatedInputKw.value.toFixed(2)} kW 估算`;
  }

  const metric = acEfficiencyType.value.toUpperCase();
  return `以冷房能力 ÷ ${metric} 推估平均輸入功率 ${acEstimatedInputKw.value.toFixed(2)} kW`;
});

const acMonthlyKwh = computed(() => estimateAcMonthlyKwh(acEstimatedInputKw.value, normalizedAcHours.value));
// 冷氣月電費是單一電器的邊際成本：用電 0 度時不套全戶每月最低收，避免冷氣沒開也顯示 100 元
const acMonthlyCost = computed(() => (acMonthlyKwh.value > 0 ? calcElectricityCostSummary(acMonthlyKwh.value, rates.value).totalCost : 0));

const applyPreset = () => {
  if (newAppliance.value.preset) {
    newAppliance.value.watts = newAppliance.value.preset.watts;
    newAppliance.value.hours = newAppliance.value.preset.hours;
  }
};

const addAppliance = () => {
  const { preset, watts, hours } = newAppliance.value;
  const powerWatts = Math.min(100000, Math.max(0, Number(watts) || 0));
  const dailyHours = clamp(Number(hours) || 0, 0, 24);
  const name = preset ? preset.name : (powerWatts ? `自訂電器 (${powerWatts}W)` : '未命名');

  if (powerWatts > 0 && dailyHours > 0) {
    userAppliances.value.push({
      name,
      watts: powerWatts,
      hours: dailyHours,
      monthlyKwh: (powerWatts * dailyHours * 30) / 1000,
      monthlyCost: 0
    });
    newAppliance.value = { preset: '', watts: '', hours: '' };
  }
};

const getAcGhostName = () => {
  if (acInputMode.value === 'kw') {
    return `冷氣估算 (${acEstimatedInputKw.value.toFixed(1)}kW)`;
  }
  if (acInputMode.value === 'btu') {
    return `冷氣估算 (${normalizedAcBtu.value.toLocaleString()} BTU/h, ${acEfficiencyType.value.toUpperCase()} ${normalizedAcEfficiencyValue.value.toFixed(1)})`;
  }
  return `冷氣估算 (${acCoolingCapacityKw.value.toFixed(1)}kW 冷房, ${acEfficiencyType.value.toUpperCase()} ${normalizedAcEfficiencyValue.value.toFixed(1)})`;
};

const addAcLock = ref(false);
const addAcToGhost = () => {
  if (addAcLock.value) return;
  addAcLock.value = true;
  setTimeout(() => { addAcLock.value = false; }, 350);
  userAppliances.value.push({
    name: getAcGhostName(),
    watts: Math.round(acEstimatedInputKw.value * 1000),
    hours: normalizedAcHours.value,
    monthlyKwh: acEstimatedInputKw.value * normalizedAcHours.value * 30,
    monthlyCost: 0
  });
};

const removeAppliance = (index) => {
  userAppliances.value.splice(index, 1);
};

watch([avgRate, userAppliances], () => {
  const averageRate = Number(avgRate.value) || 0;
  userAppliances.value.forEach((appliance) => {
    appliance.monthlyCost = appliance.monthlyKwh * averageRate;
  });
  updateChart();
}, { deep: true });

const totalGhostKwh = computed(() => Math.round(userAppliances.value.reduce((sum, appliance) => sum + appliance.monthlyKwh, 0)));
// 預設選單的分類群組（照 APPLIANCE_PRESETS 出現順序）
const presetGroups = computed(() => {
  const groups = [];
  APPLIANCE_PRESETS.forEach(p => { if (!groups.includes(p.cat)) groups.push(p.cat); });
  return groups;
});
// 頭號怪獸：月耗電最高的電器
const topMonsterIdx = computed(() => {
  if (!userAppliances.value.length) return -1;
  let idx = 0;
  userAppliances.value.forEach((a, i) => { if (a.monthlyKwh > userAppliances.value[idx].monthlyKwh) idx = i; });
  return idx;
});
const monsterShare = (app) => totalGhostKwh.value > 0 ? Math.round(app.monthlyKwh / totalGhostKwh.value * 100) : 0;
// 一鍵加入小家庭基本盤（已在清單的不重複加）
const addQuickSet = () => {
  QUICK_HOME_SET.forEach(name => {
    const preset = APPLIANCE_PRESETS.find(p => p.name === name);
    if (preset && !userAppliances.value.some(a => a.name === name)) {
      userAppliances.value.push({
        name: preset.name,
        watts: preset.watts,
        hours: preset.hours,
        monthlyKwh: (preset.watts * preset.hours * 30) / 1000,
        monthlyCost: 0
      });
    }
  });
};
const ghostCoverage = computed(() => {
  const monthlyUsage = displayKwh.value || 1;
  return Math.min(100, Math.round(totalGhostKwh.value / monthlyUsage * 100));
});

function updateChart() {
  const ctx = document.getElementById('ghostChart');
  if (!ctx) return;

  if (userAppliances.value.length === 0) {
    if (chartInstance) chartInstance.destroy();
    return;
  }

  if (chartInstance) chartInstance.destroy();

  const labels = userAppliances.value.map((appliance) => appliance.name);
  const data = userAppliances.value.map((appliance) => appliance.monthlyKwh);
  const unknown = displayKwh.value - totalGhostKwh.value;

  if (unknown > 0) {
    labels.push('其他/未知');
    data.push(unknown);
  }

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#f87171', '#fb923c', '#fbbf24', '#a3e635', '#32C99C', '#22d3ee', '#818cf8', '#a78bfa', '#e879f9', '#f472b6',
          '#E4EBE6'
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { font: { size: 10 }, boxWidth: 10 }
        }
      }
    }
  });
}

watch(totalCost, (newValue) => {
  const value = parseInt(newValue, 10);
  try {
    if (value > 0) {
      localStorage.setItem('taicalc_electricity_monthly', value);
    } else {
      localStorage.removeItem('taicalc_electricity_monthly');
    }
  } catch (_) {}
});

onMounted(() => {
  rememberGate.beginProgrammatic();
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  if (typeof window !== 'undefined') {
    const p = readShareParams(window.location.search, {
      kwh: { kind: 'number', min: 0, max: 2000 },
      sum: { kind: 'bool' },
    });
    if (p.kwh !== undefined || p.sum !== undefined) {
      if (p.kwh !== undefined) kwh.value = p.kwh;
      if (p.sum !== undefined) isSummer.value = p.sum;
      nextTick(() => { updateChart(); });
      nextTick(() => rememberGate.sync());
      return; // skip localStorage
    }
  }
  // 2. 上次輸入（共用模組 rememberInput；舊 key 自動搬到新 key）
  const saved = loadRemembered(REMEMBER_KEY, {
    kwh: { kind: 'number', min: 0, max: 2000 },
    isSummer: { kind: 'bool' },
    acInputMode: { kind: 'enum', allowed: ['kw', 'btu', 'capacity'] },
    acPower: { kind: 'number', min: 0, max: 100 },
    acBtu: { kind: 'number', min: 0, max: 100000 },
    acCapacityKw: { kind: 'number', min: 0, max: 100 },
    acEfficiencyType: { kind: 'enum', allowed: ['cop', 'cspf'] },
    acEfficiencyValue: { kind: 'number', min: 0, max: 100 },
    acHours: { kind: 'number', min: 0, max: 24 },
    userAppliances: { kind: 'json', parse: sanitizeAppliances },
  }, { legacyKey: REMEMBER_LEGACY_KEY });
  if (saved) {
    const d = saved.values;
    if (d.kwh) kwh.value = d.kwh;
    // 還原的夏月狀態只在 6～9 月有效：11 月回訪不應沿用夏天存的夏月狀態（會先顯示夏月電費），其餘月份一律以當下月份為準
    if (d.isSummer !== undefined && _nowMonth >= 6 && _nowMonth <= 9) isSummer.value = d.isSummer;
    if (d.acInputMode) acInputMode.value = d.acInputMode;
    if (d.acPower) acPower.value = d.acPower;
    if (d.acBtu) acBtu.value = d.acBtu;
    if (d.acCapacityKw) acCapacityKw.value = d.acCapacityKw;
    if (d.acEfficiencyType) acEfficiencyType.value = d.acEfficiencyType;
    if (d.acEfficiencyValue) acEfficiencyValue.value = d.acEfficiencyValue;
    if (d.acHours) acHours.value = d.acHours;
    if (Array.isArray(d.userAppliances)) userAppliances.value = d.userAppliances;
    const summary = summarizeRemembered([
      { label: '每月', value: typeof d.kwh === 'number' && d.kwh > 0 ? d.kwh : null, format: (v) => `${Number(v).toLocaleString('en-US')} 度` },
    ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
  }
  nextTick(() => rememberGate.sync());

  nextTick(() => {
    updateChart();
  });
});

watch([kwh, isSummer, acInputMode, acPower, acBtu, acCapacityKw, acEfficiencyType, acEfficiencyValue, acHours, userAppliances], () => {
  // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
  if (!rememberGate.shouldSave()) return;
  saveRemembered(REMEMBER_KEY, {
    kwh: kwh.value,
    isSummer: isSummer.value,
    acInputMode: acInputMode.value,
    acPower: acPower.value,
    acBtu: acBtu.value,
    acCapacityKw: acCapacityKw.value,
    acEfficiencyType: acEfficiencyType.value,
    acEfficiencyValue: acEfficiencyValue.value,
    acHours: acHours.value,
    userAppliances: userAppliances.value,
  });
}, { deep: true });

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  kwh.value = 400;
  isSummer.value = _nowMonth >= 6 && _nowMonth <= 9;
  acInputMode.value = 'kw';
  acPower.value = 1.2;
  acBtu.value = 12000;
  acCapacityKw.value = 3.5;
  acEfficiencyType.value = 'cop';
  acEfficiencyValue.value = 3.8;
  acHours.value = 8;
  userAppliances.value = [];
  remembered.value = null;
  clearRemembered(REMEMBER_KEY, REMEMBER_LEGACY_KEY);
  nextTick(() => rememberGate.sync());
}
</script>
