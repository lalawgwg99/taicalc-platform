<template>
  <div class="calculator-shell">

    <!-- 標題說明 -->
    <p class="text-[11px] text-ink-400">依 2026 年度稅率表估算，實際以報稅結果為準。</p>

    <!-- ── 所得輸入 ── -->
    <div class="calc-two-col">
    <div class="space-y-4">
    <div class="card-surface p-5 space-y-4">
      <h2 class="text-sm font-medium text-ink-600 flex items-center gap-2">
        <span class="w-1 h-4 bg-[#A58436] rounded-full"></span>
        全年所得
      </h2>

      <div>
        <label for="fld-24912f32" class="block text-xs font-medium text-ink-400 mb-1.5">薪資所得（NT$）</label>
        <input id="fld-24912f32" type="text" inputmode="decimal" v-model.number="salaryIncome" class="input-clean tabular-nums text-lg font-semibold"
          placeholder="600,000" />
              </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="fld-9d837868" class="block text-xs font-medium text-ink-400 mb-1.5">股利所得（NT$）</label>
          <input id="fld-9d837868" type="text" inputmode="decimal" v-model.number="dividendIncome" class="input-clean tabular-nums" placeholder="0" />
        </div>
        <div>
          <label for="fld-6a2cbc62" class="block text-xs font-medium text-ink-400 mb-1.5">利息所得（NT$）</label>
          <input id="fld-6a2cbc62" type="text" inputmode="decimal" v-model.number="interestIncome" class="input-clean tabular-nums" placeholder="0" />
        </div>
        <div>
          <label for="fld-324e998f" class="block text-xs font-medium text-ink-400 mb-1.5">租金收入（NT$）</label>
          <input id="fld-324e998f" type="text" inputmode="decimal" v-model.number="rentalIncome" class="input-clean tabular-nums" placeholder="0" />
        </div>
        <div>
          <label for="fld-42b9b4d0" class="block text-xs font-medium text-ink-400 mb-1.5">其他所得（NT$）</label>
          <input id="fld-42b9b4d0" type="text" inputmode="decimal" v-model.number="otherIncome" class="input-clean tabular-nums" placeholder="0" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-medium text-ink-400 mb-1.5">股利課稅方式</label>
        <div class="seg-control">
          <button @click="dividendTaxMode = 'combined'" :aria-pressed="dividendTaxMode === 'combined'"
            :class="['seg-btn', dividendTaxMode === 'combined' ? 'seg-btn-active' : '']">合併計稅</button>
          <button @click="dividendTaxMode = 'separate'" :aria-pressed="dividendTaxMode === 'separate'"
            :class="['seg-btn', dividendTaxMode === 'separate' ? 'seg-btn-active' : '']">分離課稅</button>
        </div>
        <p v-if="dividendTaxMode === 'combined'" class="text-[11px] text-ink-400 mt-1">合併計稅：股利併入所得，8.5% 可抵減（上限 8 萬）。</p>
        <p v-else class="text-[11px] text-ink-400 mt-1">分離課稅：股利單獨課 28%。</p>
      </div>
    </div>

    <!-- ── 家庭狀況 ── -->
    <div class="card-surface p-5 space-y-4">
      <h2 class="text-sm font-medium text-ink-600 flex items-center gap-2">
        <span class="w-1 h-4 bg-[#A58436] rounded-full"></span>
        家庭與扶養
      </h2>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="fld-0e27c24e" class="block text-xs font-medium text-ink-400 mb-1.5">納稅義務人</label>
          <select id="fld-0e27c24e" v-model="filingStatus" class="input-clean">
            <option value="single">單身</option>
            <option value="married">已婚</option>
          </select>
        </div>
        <div>
          <label for="fld-adb87d5f" class="block text-xs font-medium text-ink-400 mb-1.5">扶養親屬人數</label>
          <input id="fld-adb87d5f" type="text" inputmode="decimal" v-model.number="dependents" class="input-clean" placeholder="0" min="0" max="10" />
                  </div>
        <div>
          <label for="fld-minor-children" class="block text-xs font-medium text-ink-400 mb-1.5">其中未成年子女人數</label>
          <input id="fld-minor-children" type="text" inputmode="decimal" v-model.number="minorChildren" class="input-clean" placeholder="0" min="0" max="10" />
          <p class="text-[11px] text-ink-400 mt-1">115 年起未成年子女每人免稅額 151,500</p>
        </div>
        <div>
          <label for="fld-elderly-dependents" class="block text-xs font-medium text-ink-400 mb-1.5">其中 70 歲以上直系尊親屬</label>
          <input id="fld-elderly-dependents" type="text" inputmode="decimal" v-model.number="elderlyDependents" class="input-clean" placeholder="0" min="0" max="10" />
          <p class="text-[11px] text-ink-400 mt-1">限父母、祖父母等直系尊親屬，每人免稅額 151,500</p>
        </div>
        <div>
          <label for="fld-e9c47932" class="block text-xs font-medium text-ink-400 mb-1.5">符合長照特扣人數</label>
          <input id="fld-e9c47932" type="text" inputmode="decimal" v-model.number="longTermCareEligibleCount" class="input-clean" placeholder="0" min="0" max="10" />
          <p class="text-[11px] text-ink-400 mt-1">每人 180,000</p>
        </div>
        <div>
          <label for="fld-25cdc856" class="block text-xs font-medium text-ink-400 mb-1.5">身心障礙人數</label>
          <input id="fld-25cdc856" type="text" inputmode="decimal" v-model.number="disabilityCount" class="input-clean" placeholder="0" min="0" max="10" />
                  </div>
        <div>
          <label for="fld-675d6147" class="block text-xs font-medium text-ink-400 mb-1.5">學前幼兒人數</label>
          <input id="fld-675d6147" type="text" inputmode="decimal" v-model.number="preschoolCount" class="input-clean" placeholder="0" min="0" max="10" />
                  </div>
        <div>
          <label for="fld-education-count" class="block text-xs font-medium text-ink-400 mb-1.5">大專以上子女人數</label>
          <input id="fld-education-count" type="text" inputmode="decimal" v-model.number="educationCount" class="input-clean" placeholder="0" min="0" max="10" />
          <p class="text-[11px] text-ink-400 mt-1">教育學費特扣每人 25,000（空大、五專前三年及已領補助者不計）</p>
        </div>
      </div>

      <div class="flex flex-wrap gap-x-5 gap-y-2">
        <label class="flex min-h-[44px] items-center gap-2 text-xs text-ink-500 cursor-pointer">
          <input type="checkbox" v-model="selfAge70" class="w-4 h-4" /> 本人年滿 70 歲
        </label>
        <label v-if="filingStatus === 'married'" class="flex min-h-[44px] items-center gap-2 text-xs text-ink-500 cursor-pointer">
          <input type="checkbox" v-model="spouseAge70" class="w-4 h-4" /> 配偶年滿 70 歲
        </label>
      </div>

      <!-- 配偶所得 -->
      <div v-if="filingStatus === 'married'" class="animate-fade-in-up">
        <label for="fld-20a3ac91" class="block text-xs font-medium text-ink-400 mb-1.5">配偶薪資所得（NT$）</label>
        <input id="fld-20a3ac91" type="text" inputmode="decimal" v-model.number="spouseSalary" class="input-clean tabular-nums" placeholder="0" />
        <p class="text-[11px] text-ink-400 mt-1">已婚會自動比較合併計稅與夫妻薪資分開計稅，取稅額較低者；各類所得分開計稅需非薪資所得歸屬資料，本工具未提供。</p>
      </div>
      <p v-if="countsClamped" class="text-[11px] text-red-700">人數欄位超過上限 20 人，已按 20 人計算，請確認輸入是否正確。</p>
    </div>

    <!-- ── 扣除額選擇 ── -->
    <div class="card-surface p-5 space-y-4">
      <h2 class="text-sm font-medium text-ink-600 flex items-center gap-2">
        <span class="w-1 h-4 bg-[#A58436] rounded-full"></span>
        扣除方式
        <span v-if="recommendation" class="text-[11px] font-medium px-0 py-0.5 ml-auto text-[#7A5C1E]">
          建議選{{ recommendation === 'itemized' ? '列舉' : '標準' }}扣除
        </span>
      </h2>

      <div class="seg-control">
        <button @click="deductionType = 'standard'" :aria-pressed="deductionType === 'standard'"
          :class="['seg-btn', deductionType === 'standard' ? 'seg-btn-active' : '']">標準扣除</button>
        <button @click="deductionType = 'itemized'" :aria-pressed="deductionType === 'itemized'"
          :class="['seg-btn', deductionType === 'itemized' ? 'seg-btn-active' : '']">列舉扣除</button>
      </div>

      <!-- 比較提示 -->
      <div class="grid grid-cols-2 gap-2 text-center text-xs">
        <div class="py-2">
          <p class="text-ink-400 mb-0.5">標準扣除額</p>
          <p class="font-semibold text-ink-700 tabular-nums whitespace-nowrap">${{ fmt(standardDeduction) }}</p>
        </div>
        <div class="py-2">
          <p class="text-ink-400 mb-0.5">列舉扣除額</p>
          <p class="font-semibold text-ink-700 tabular-nums whitespace-nowrap">${{ fmt(itemizedTotal) }}</p>
          <p v-if="itemizedTotal <= standardDeduction" class="text-[11px] text-amber-700 mt-0.5">低於標準扣除</p>
        </div>
      </div>

      <!-- 列舉扣除細項 -->
      <div v-if="deductionType === 'itemized'" class="space-y-3 animate-fade-in-up border-t border-[#E3DCCB] pt-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="fld-fa8b67f7" class="block text-xs font-medium text-ink-400 mb-1.5">捐贈支出（NT$）</label>
            <input id="fld-fa8b67f7" type="text" inputmode="decimal" v-model.number="donationDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
            <p class="text-[11px] text-ink-400 mt-1">上限為綜合所得總額 20%（對政府之捐獻除外）</p>
          </div>
          <div>
            <label for="fld-f3d951d7" class="block text-xs font-medium text-ink-400 mb-1.5">人身保險費（NT$）</label>
            <input id="fld-f3d951d7" type="text" inputmode="decimal" v-model.number="insuranceDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
            <p class="text-[11px] text-ink-400 mt-1">壽險、醫療險等，每人每年上限 24,000</p>
                      </div>
          <div>
            <label for="fld-social-insurance" class="block text-xs font-medium text-ink-400 mb-1.5">社會保險費（NT$）</label>
            <input id="fld-social-insurance" type="text" inputmode="decimal" v-model.number="socialInsuranceDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
            <p class="text-[11px] text-ink-400 mt-1">健保＋勞保＋農保＋國保＋軍公教保險費，115 年起全額列扣、不受 24,000 限制</p>
          </div>
          <div>
            <label for="fld-6fe7a47c" class="block text-xs font-medium text-ink-400 mb-1.5">醫藥及生育費（NT$）</label>
            <input id="fld-6fe7a47c" type="text" inputmode="decimal" v-model.number="medicalDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
          </div>
          <div>
            <label for="fld-65685693" class="block text-xs font-medium text-ink-400 mb-1.5">自用住宅利息（NT$）</label>
            <input id="fld-65685693" type="text" inputmode="decimal" v-model.number="mortgageDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
                      </div>
          <div>
            <label for="fld-95b82d3a" class="block text-xs font-medium text-ink-400 mb-1.5">政治捐獻（NT$）</label>
            <input id="fld-95b82d3a" type="text" inputmode="decimal" v-model.number="politicalDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
          </div>
        </div>
      </div>

      <div class="border-t border-[#E3DCCB] pt-3">
        <label for="fld-776deddd" class="block text-xs font-medium text-ink-400 mb-1.5">自住房屋租金支出特別扣除額（NT$）</label>
        <input id="fld-776deddd" type="text" inputmode="decimal" v-model.number="rentDeduction" class="input-clean-sm tabular-nums" placeholder="0" />
        <p class="text-[11px] text-ink-400 mt-1">每戶上限 180,000；須扣租金補貼。</p>
      </div>
    </div>

    </div>
    <!-- ── 計算結果（收據式） ── -->
    <div class="calc-result-col">
    <div class="receipt-card">
      <div class="receipt-head">
        <p class="receipt-title">{{ totalTax < 0 ? '預估退稅' : '預估要繳的稅' }}</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">綜合所得稅</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-start justify-between mb-5">
        <div>
          <p class="stat-value-lg" aria-live="polite" :class="totalTax > 0 ? 'text-ink-700' : 'text-green-700'">
            {{ totalTax > 0 ? '$' + fmt(totalTax) : totalTax < 0 ? '退稅 $' + fmt(-totalTax) : '免稅 ✓' }}
          </p>
        </div>
        <button @click="copyResult"
          class="btn-ghost text-xs flex items-center gap-1.5 shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
          </svg>
          {{ copyFailed ? '複製失敗' : copied ? '已複製 ✓' : '複製結果' }}
        </button>
      </div>

      <!-- 判斷句＋假設（2026-12-21 設計課守則）：稅佔收入%、攤到每月，心算替客人做完 -->
      <div v-if="totalIncomeForDisplay > 0" class="border-t border-paper-300 pt-3 mb-4" :data-mobile-verdict="`稅佔 ${effectiveRate}%`">
        <p class="text-[17px] leading-snug font-bold text-ink-800">全年收入 ${{ fmt(totalIncomeForDisplay) }}，{{ totalTax < 0 ? '股利可抵減超過應納稅額，預估退稅 $' + fmt(-totalTax) + '。' : '稅佔 ' + effectiveRate + '%，攤到每月約 $' + fmt(Math.round(totalTax / 12)) + '。' }}</p>
        <p class="text-[13px] text-ink-500 mt-1">假設：{{ filingStatus === 'married' ? '已婚合併申報' : '單身申報' }}、扶養 {{ dependents }} 人、{{ deductionType === 'standard' ? '標準' : '列舉' }}扣除。</p>
      </div>

      <!-- 計算流程 -->
      <div class="space-y-2 text-sm mb-5">
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">全年總收入</span>
          <span class="tabular-nums font-medium text-ink-700 whitespace-nowrap">${{ fmt(grossIncome) }}</span>
        </div>
        <div v-if="dividendTaxMode === 'separate' && dividendIncome > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">股利（分開課稅）</span>
          <span class="tabular-nums font-medium text-ink-700 whitespace-nowrap">${{ fmt(dividendIncome) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">薪資特別扣除額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(salarySpecialDeduction) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">免稅額（{{ totalExemptions }} 人）</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(exemptionAmount) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">{{ deductionType === 'standard' ? '標準' : '列舉' }}扣除額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(deductionType === 'standard' ? standardDeduction : itemizedTotal) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">長照特別扣除額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(longTermCareDeduction) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">身障特別扣除額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(disabilityDeduction) }}</span>
        </div>
        <div v-if="educationDeduction > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">教育學費特扣</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(educationDeduction) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">幼兒學前特扣</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(preschoolDeduction) }}</span>
        </div>
        <div v-if="rentSpecialDeduction > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">房屋租金特扣</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(rentSpecialDeduction) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">儲蓄投資特別扣除額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(savingsDeduction) }}</span>
        </div>
        <div v-if="basicLivingDifference > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">基本生活費差額</span>
          <span class="tabular-nums text-red-700 whitespace-nowrap">− ${{ fmt(basicLivingDifference) }}</span>
        </div>
        <p v-if="careRentExcluded" class="text-[11px] text-red-700 py-1">{{ careRentExclusionText }}</p>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB] font-medium">
          <span class="text-ink-600">真正要課稅的所得</span>
          <span class="tabular-nums text-ink-700 whitespace-nowrap">${{ fmt(Math.max(0, taxableIncome)) }}</span>
        </div>
        <div v-if="filingStatus === 'married'" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">計稅方式</span>
          <span class="font-medium text-ink-700 whitespace-nowrap">{{ taxMethodLabel }}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">你的稅率</span>
          <span class="font-bold text-[#7A5C1E]">{{ taxBracketLabel }}</span>
        </div>
        <div v-if="dividendCredit > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">股利可抵掉的稅</span>
          <span class="tabular-nums text-green-600 whitespace-nowrap">− ${{ fmt(dividendCredit) }}</span>
        </div>
        <div v-if="dividendSeparateTax > 0" class="flex justify-between items-center py-2 border-b border-[#E3DCCB]">
          <span class="text-ink-400">股利分開課的稅</span>
          <span class="tabular-nums text-ink-700 whitespace-nowrap">+ ${{ fmt(dividendSeparateTax) }}</span>
        </div>
        <div class="flex justify-between items-center py-2 font-semibold">
          <span class="text-ink-700">{{ totalTax < 0 ? '預估退稅' : '總共要繳的稅' }}</span>
          <span class="tabular-nums text-ink-800 whitespace-nowrap">${{ fmt(Math.abs(totalTax)) }}</span>
        </div>
      </div>

        <div class="grid grid-cols-2 gap-3 text-center text-xs">
          <div class="py-3 text-center">
            <p class="text-ink-400 mb-0.5">實際拿到的年收入</p>
            <p class="text-base font-semibold tabular-nums whitespace-nowrap">${{ fmt(afterTaxIncome) }}</p>
          </div>
          <div class="py-3 text-center">
            <p class="text-ink-400 mb-0.5">平均每月實拿</p>
            <p class="text-base font-bold text-ink-700 tabular-nums whitespace-nowrap">${{ fmt(Math.round(afterTaxIncome / 12)) }}</p>
          </div>
        </div>
        <p class="text-[11px] text-ink-400 mt-1">以上僅扣除所得稅，未扣除勞健保；扣完勞健保的每月實拿，請用<a href="/tools/salary-calculator" class="underline">薪資實拿計算機</a>。</p>

      <!-- 有效稅率 -->
      <div class="grid grid-cols-3 gap-2 text-center text-xs">
        <div class="py-3 text-center">
          <p class="text-ink-400 mb-0.5">實際稅率</p>
          <p class="text-base font-bold text-ink-700">{{ effectiveRate }}%</p>
        </div>
        <div class="py-3 text-center">
          <p class="text-ink-400 mb-0.5">{{ totalTax < 0 ? '平均每月退' : '平均每月繳' }}</p>
          <p class="text-base font-bold text-ink-700 tabular-nums whitespace-nowrap">${{ fmt(Math.abs(Math.round(totalTax / 12))) }}</p>
        </div>
        <div class="py-3 text-center">
          <p class="text-ink-400 mb-0.5">實拿比例</p>
          <p class="text-base font-bold text-ink-700">{{ afterTaxRateDisplay }}</p>
        </div>
      </div>
    </div>

    </div>

    <div class="space-y-4">
    <!-- 退稅 / 補繳估算 -->
    <div class="card-surface p-5">
      <h3 class="text-sm font-medium text-ink-600 mb-3">退稅 / 補繳估算</h3>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="fld-8f58d2cf" class="block text-xs font-medium text-ink-400 mb-1.5">已扣繳稅額（NT$）</label>
          <input id="fld-8f58d2cf" type="text" inputmode="decimal" v-model.number="withholdingTax" class="input-clean tabular-nums" placeholder="0" />
          <p class="text-[11px] text-ink-400 mt-1">薪資單或扣繳憑單上的總額</p>
        </div>
        <div class="py-3 border-t border-[#E3DCCB] flex flex-col justify-center text-center">
          <p class="text-xs mb-1" :class="netTax >= 0 ? 'text-red-700' : 'text-green-600'">
            {{ netTax >= 0 ? '預估補繳' : '預估退稅' }}
          </p>
          <p class="text-base font-semibold tabular-nums" :class="netTax >= 0 ? 'text-red-600' : 'text-green-600'">
            {{ netTax >= 0 ? '+' : '−' }} {{ Math.abs(netTax).toLocaleString() }}
          </p>
        </div>
      </div>
    </div>

    <!-- 稅率級距表 -->
    <div class="card-surface p-5">
      <h3 class="text-sm font-medium text-ink-600 mb-3">115 年度累進稅率級距（2027 年 5 月申報）</h3>
      <div class="space-y-1.5">
        <div v-for="bracket in TAX_BRACKETS" :key="bracket.rate"
          :class="['flex items-center justify-between text-xs px-3 py-2 transition-colors',
            isCurrentBracket(bracket) ? 'border-l-2 border-[#A58436]' : '']">
          <div class="flex items-center gap-2">
            <span v-if="isCurrentBracket(bracket)" class="w-1.5 h-1.5 bg-[#A58436] rounded-full shrink-0"></span>
            <span v-else class="w-1.5 h-1.5 rounded-full bg-paper-300 shrink-0"></span>
            <span :class="['whitespace-nowrap', isCurrentBracket(bracket) ? 'text-[#7A5C1E] font-medium' : 'text-ink-400']">
              {{ fmt(bracket.min + 1) }} ~ {{ bracket.max === Infinity ? '以上' : fmt(bracket.max) }}
            </span>
          </div>
          <div class="flex items-center gap-2 whitespace-nowrap">
            <span :class="['font-bold', isCurrentBracket(bracket) ? 'text-[#7A5C1E]' : 'text-ink-500']">
              {{ bracket.rate * 100 }}%
            </span>
            <span v-if="bracket.subtract > 0" class="text-ink-400 text-[11px] whitespace-nowrap">
              累進差額 {{ fmt(bracket.subtract) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 免稅說明 -->
    <details class="note-box space-y-1.5">
      <summary class="font-medium text-ink-500 cursor-pointer">115 年度扣除標準（財政部公告）</summary>
      <div class="grid grid-cols-2 gap-2 mt-2 text-[11px]">
        <div>• 每人免稅額：<strong>$101,000</strong></div>
        <div>• 標準扣除（單身）：<strong>$136,000</strong></div>
        <div>• 標準扣除（夫妻）：<strong>$272,000</strong></div>
        <div>• 薪資特別扣除：<strong>$227,000</strong>（上限）</div>
        <div>• 儲蓄投資特扣：<strong>$270,000</strong></div>
        <div>• 身障特別扣除：<strong>$227,000</strong>/人</div>
        <div>• 幼兒學前特扣：首名 <strong>$150,000</strong>、第二名起 $225,000</div>
        <div>• 長照特別扣除：<strong>$180,000</strong>/人</div>
        <div>• 教育學費特扣：<strong>$25,000</strong>/人</div>
        <div>• 70 歲以上免稅額：<strong>$151,500</strong></div>
        <div>• 每人基本生活費：<strong>$220,000</strong></div>
      </div>
      <p class="text-[11px] text-ink-400">長照與租金特別扣除有排富規定：減除後適用稅率 20% 以上、股利 28% 分開計稅、或基本所得額超過 750 萬元者不得扣除，本工具會自動判斷。社會保險費（健保、勞保等）115 年起全額列舉扣除。</p>
      <p class="text-[11px] text-ink-400">115 年度每人基本生活費 220,000 元（財政部 2026 年 12 月 1 日公告），差額已納入上方計算：基本生活費總額（220,000 × 申報戶成員人數）超過免稅額與扣除額合計（不含薪資特別扣除額）的部分，可再減除。</p>
    </details>

    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';

import { TAX_BRACKETS } from '../../data/calculators/taiwanIncomeTax';
import { calculateIncomeTax } from '../../utils/calculators/incomeTax';
import { copyTextWithFallback } from '../../utils/clipboard';

const salaryIncome = ref(600000);
const dividendIncome = ref(0);
const interestIncome = ref(0);
const rentalIncome = ref(0);
const otherIncome = ref(0);
const spouseSalary = ref(0);
const filingStatus = ref('single');
const dependents = ref(0);
const minorChildren = ref(0);
const elderlyDependents = ref(0);
const selfAge70 = ref(false);
const spouseAge70 = ref(false);
const longTermCareEligibleCount = ref(0);
const disabilityCount = ref(0);
const preschoolCount = ref(0);
const educationCount = ref(0);
const deductionType = ref('standard');
const dividendTaxMode = ref('combined');

const donationDeduction = ref(0);
const insuranceDeduction = ref(0);
const socialInsuranceDeduction = ref(0);
const medicalDeduction = ref(0);
const mortgageDeduction = ref(0);
const rentDeduction = ref(0);
const politicalDeduction = ref(0);
const withholdingTax = ref(0);

const copied = ref(false);
const copyFailed = ref(false);

const fmt = (n) => (n ? Math.round(n).toLocaleString('zh-TW') : '0');

const taxResult = computed(() =>
  calculateIncomeTax({
    salaryIncome: salaryIncome.value || 0,
    spouseSalary: spouseSalary.value || 0,
    dividendIncome: dividendIncome.value || 0,
    interestIncome: interestIncome.value || 0,
    rentalIncome: rentalIncome.value || 0,
    otherIncome: otherIncome.value || 0,
    filingStatus: filingStatus.value,
    dependents: dependents.value,
    minorChildren: minorChildren.value,
    elderlyDependents: elderlyDependents.value,
    selfAge70: selfAge70.value,
    spouseAge70: spouseAge70.value,
    longTermCareEligibleCount: longTermCareEligibleCount.value,
    disabilityCount: disabilityCount.value,
    preschoolCount: preschoolCount.value,
    educationCount: educationCount.value,
    deductionType: deductionType.value,
    dividendTaxMode: dividendTaxMode.value,
    donationDeduction: donationDeduction.value,
    insuranceDeduction: insuranceDeduction.value,
    socialInsuranceDeduction: socialInsuranceDeduction.value,
    medicalDeduction: medicalDeduction.value,
    mortgageDeduction: mortgageDeduction.value,
    rentDeduction: rentDeduction.value,
    politicalDeduction: politicalDeduction.value,
    withholdingTax: withholdingTax.value,
  })
);

const grossIncome = computed(() => taxResult.value.grossIncome);
const salarySpecialDeduction = computed(() => taxResult.value.salarySpecialDeduction);
const totalExemptions = computed(() => taxResult.value.totalExemptions);
const exemptionAmount = computed(() => taxResult.value.exemptionAmount);
const standardDeduction = computed(() => taxResult.value.standardDeduction);
const savingsDeduction = computed(() => taxResult.value.savingsDeduction);
const longTermCareDeduction = computed(() => taxResult.value.longTermCareDeduction);
const disabilityDeduction = computed(() => taxResult.value.disabilityDeduction);
const preschoolDeduction = computed(() => taxResult.value.preschoolDeduction);
const educationDeduction = computed(() => taxResult.value.educationDeduction);
const careRentExcluded = computed(() => taxResult.value.careRentExcluded);
const countsClamped = computed(() => taxResult.value.countsClamped);
const careRentExclusionText = computed(() => {
  const r = taxResult.value;
  const items = [r.longTermCareRequested > 0 ? '長照' : '', r.rentRequested > 0 ? '租金' : ''].filter(Boolean).join('與');
  if (r.careRentExclusionReason === 'dividend') return `股利採 28% 分開計稅，依規定不得扣除${items}特別扣除額，已按 0 計算。`;
  if (r.careRentExclusionReason === 'basicIncome') return `基本所得額超過 750 萬元，依規定不得扣除${items}特別扣除額，已按 0 計算。`;
  return `減除${items}特別扣除額後適用稅率達 20% 以上，依排富規定不得扣除，已按 0 計算。`;
});
const taxMethodLabel = computed(() => {
  const m = taxResult.value.methodTaxes;
  if (taxResult.value.taxMethod === 'selfSalarySeparate') return `本人薪資分開計稅（合併 $${fmt(m.combined)}）`;
  if (taxResult.value.taxMethod === 'spouseSalarySeparate') return `配偶薪資分開計稅（合併 $${fmt(m.combined)}）`;
  return '夫妻合併計稅';
});
const rentSpecialDeduction = computed(() => taxResult.value.rentSpecialDeduction);
const basicLivingDifference = computed(() => taxResult.value.basicLivingDifference);
const itemizedTotal = computed(() => taxResult.value.itemizedTotal);
const recommendation = computed(() => (
  deductionType.value === 'itemized' ? null : taxResult.value.recommendation
));
const taxableIncome = computed(() => taxResult.value.taxableIncome);
const baseTax = computed(() => taxResult.value.baseTax);
const dividendCredit = computed(() => taxResult.value.dividendCredit);
const dividendSeparateTax = computed(() => taxResult.value.dividendSeparateTax);
const totalTax = computed(() => taxResult.value.totalTax);
const currentBracket = computed(() => taxResult.value.currentBracket);
const taxBracketLabel = computed(() => taxResult.value.taxBracketLabel);
const totalIncomeForDisplay = computed(() => taxResult.value.totalIncomeForDisplay);
const afterTaxIncome = computed(() => taxResult.value.afterTaxIncome);
const effectiveRate = computed(() => taxResult.value.effectiveRate.toFixed(1));
const afterTaxRate = computed(() => taxResult.value.afterTaxRate.toFixed(1));
// 收入為 0 時實拿比例未定義，顯示「—」而非 100.0%（2026-12-09 實測修正）
const afterTaxRateDisplay = computed(() =>
  totalIncomeForDisplay.value > 0 ? `${afterTaxRate.value}%` : '—'
);
const netTax = computed(() => taxResult.value.netTax);

const isCurrentBracket = (bracket) => bracket === currentBracket.value && taxableIncome.value > 0;

const copyResult = async () => {
  const text = `TaiCalc 綜合所得稅試算結果\n── 2026 年度 ──\n全年所得：$${fmt(totalIncomeForDisplay.value)}\n${totalTax.value < 0 ? '預估退稅' : '應納稅額'}：$${fmt(Math.abs(totalTax.value))}\n有效稅率：${effectiveRate.value}%\n（以上為估算，詳見 taicalc.com）`;

  const ok = await copyTextWithFallback(text);
  if (ok) {
    window.taicalcTrackEvent?.('result_copy', { copy_method: 'income_tax_result' });
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } else {
    copyFailed.value = true;
    setTimeout(() => {
      copyFailed.value = false;
    }, 2500);
  }
};

onMounted(() => {
  try {
    const saved = localStorage.getItem('taicalc_salary_inputs');
    if (!saved) {
      return;
    }

    const data = JSON.parse(saved);
    const savedSalary = Number(data.salary);
    const savedBonus = Number(data.bonus);
    if (Number.isFinite(savedSalary) && savedSalary > 0) {
      const bonus = Number.isFinite(savedBonus) && savedBonus >= 0 && savedBonus <= 24 ? savedBonus : 0;
      salaryIncome.value = savedSalary * (12 + bonus);
    }
  } catch {}
});
</script>

<style scoped>
/* 超大所得時主結果數字可斷行，避免 390px 橫向溢出；正常金額仍一行顯示 */
.stat-value-lg { white-space: normal; overflow-wrap: anywhere; }
</style>
