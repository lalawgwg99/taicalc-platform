<template>
  <div class="calculator-shell">
    <!-- 上次輸入（共用元件 LastInputNote）：只有還原到上次輸入時顯示 -->
    <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" :rate-year="TAX_YEAR" @clear="clearRememberedInputs" />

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
        <label class="flex items-center gap-2 text-xs text-ink-500 cursor-pointer">
          <input type="checkbox" v-model="selfAge70" class="w-4 h-4" /> 本人年滿 70 歲
        </label>
        <label v-if="filingStatus === 'married'" class="flex items-center gap-2 text-xs text-ink-500 cursor-pointer">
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
        <p class="receipt-title">預估要繳的稅</p>
        <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">綜合所得稅</span>
      </div>
      <hr class="receipt-divider" />
      <div class="flex items-start justify-between mb-5">
        <div>
          <p class="stat-value-lg" aria-live="polite" :class="totalTax > 0 ? 'text-ink-700' : 'text-green-700'">
            {{ totalTax > 0 ? '$' + fmt(totalTax) : '免稅 ✓' }}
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
          <span class="text-ink-700">總共要繳的稅</span>
          <span class="tabular-nums text-ink-800 whitespace-nowrap">${{ fmt(totalTax) }}</span>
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
          <p class="text-ink-400 mb-0.5">平均每月繳</p>
          <p class="text-base font-bold text-ink-700 tabular-nums whitespace-nowrap">${{ fmt(Math.round(totalTax / 12)) }}</p>
        </div>
        <div class="py-3 text-center">
          <p class="text-ink-400 mb-0.5">實拿比例</p>
          <p class="text-base font-bold text-ink-700">{{ afterTaxRateDisplay }}</p>
        </div>
      </div>
      <!-- 結果分享（共用元件 ResultShare）：連結帶全部試算輸入，預設值不寫 -->
      <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
      <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>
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
import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { TAX_BRACKETS } from '../../data/calculators/taiwanIncomeTax';
import { calculateIncomeTax } from '../../utils/calculators/incomeTax';
import { copyTextWithFallback } from '../../utils/clipboard';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import ResultShare from '../ResultShare.vue';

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

// ── 記住上次輸入（共用模組 rememberInput）────────────────────────────
// URL 分享參數優先於 localStorage；帶參數開啟時不讀、不顯示提示。
// TAX_YEAR 是目前稅率表年度（115 年度所得）；換年度參數時同步改這裡，
// 回訪使用者會看到「費率已更新」提示、數字沿用。
const TAX_YEAR = 2026;
const REMEMBER_KEY = 'income-tax';
const rememberGate = createSaveGate();
const remembered = ref(null); // { summary, rateChanged } | null，null＝不顯示提示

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
  const text = `TaiCalc 綜合所得稅試算結果\n── 2026 年度 ──\n全年所得：$${fmt(totalIncomeForDisplay.value)}\n應納稅額：$${fmt(totalTax.value)}\n有效稅率：${effectiveRate.value}%\n（以上為估算，詳見 taicalc.com）`;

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

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
// 薪資所得一定帶（0 也帶，點開才不會跳回預設 60 萬）；
// 其他欄位是預設值就不寫進連結，點開時用預設還原，結果一致。
const shareUrl = computed(() => buildShareUrl('/tools/income-tax-calculator', [
    { key: 'salary', value: salaryIncome.value || 0 },
    ...(dividendIncome.value !== 0 ? [{ key: 'dividend', value: dividendIncome.value }] : []),
    ...(interestIncome.value !== 0 ? [{ key: 'interest', value: interestIncome.value }] : []),
    ...(rentalIncome.value !== 0 ? [{ key: 'rental', value: rentalIncome.value }] : []),
    ...(otherIncome.value !== 0 ? [{ key: 'other', value: otherIncome.value }] : []),
    ...(spouseSalary.value !== 0 ? [{ key: 'spouse', value: spouseSalary.value }] : []),
    ...(filingStatus.value !== 'single' ? [{ key: 'filing', value: filingStatus.value }] : []),
    ...(dependents.value !== 0 ? [{ key: 'dep', value: dependents.value }] : []),
    ...(minorChildren.value !== 0 ? [{ key: 'minor', value: minorChildren.value }] : []),
    ...(elderlyDependents.value !== 0 ? [{ key: 'elderly', value: elderlyDependents.value }] : []),
    ...(selfAge70.value !== false ? [{ key: 'self70', value: selfAge70.value }] : []),
    ...(spouseAge70.value !== false ? [{ key: 'spouse70', value: spouseAge70.value }] : []),
    ...(longTermCareEligibleCount.value !== 0 ? [{ key: 'care', value: longTermCareEligibleCount.value }] : []),
    ...(disabilityCount.value !== 0 ? [{ key: 'disability', value: disabilityCount.value }] : []),
    ...(preschoolCount.value !== 0 ? [{ key: 'preschool', value: preschoolCount.value }] : []),
    ...(educationCount.value !== 0 ? [{ key: 'education', value: educationCount.value }] : []),
    ...(deductionType.value !== 'standard' ? [{ key: 'deduction', value: deductionType.value }] : []),
    ...(dividendTaxMode.value !== 'combined' ? [{ key: 'divmode', value: dividendTaxMode.value }] : []),
    ...(donationDeduction.value !== 0 ? [{ key: 'donation', value: donationDeduction.value }] : []),
    ...(insuranceDeduction.value !== 0 ? [{ key: 'insurance', value: insuranceDeduction.value }] : []),
    ...(socialInsuranceDeduction.value !== 0 ? [{ key: 'social', value: socialInsuranceDeduction.value }] : []),
    ...(medicalDeduction.value !== 0 ? [{ key: 'medical', value: medicalDeduction.value }] : []),
    ...(mortgageDeduction.value !== 0 ? [{ key: 'mortgage', value: mortgageDeduction.value }] : []),
    ...(rentDeduction.value !== 0 ? [{ key: 'rent', value: rentDeduction.value }] : []),
    ...(politicalDeduction.value !== 0 ? [{ key: 'political', value: politicalDeduction.value }] : []),
    ...(withholdingTax.value !== 0 ? [{ key: 'withholding', value: withholdingTax.value }] : []),
]));
const resultText = computed(() =>
  `【綜合所得稅試算】全年所得 $${fmt(totalIncomeForDisplay.value)}，預估要繳 $${fmt(totalTax.value)}（實際稅率 ${effectiveRate.value}%）。`
);
// ── Threads 三行版：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('年薪一百萬，稅不是想像中那個數字。', '免稅額、扣除額先扣完，真正課稅的所得比年薪低很多。', shareUrl.value));

onMounted(() => {
  rememberGate.beginProgrammatic();
  // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
  if (typeof window !== 'undefined') {
    const p = readShareParams(window.location.search, {
      salary: { kind: 'number', min: 0, max: 100000000 },
      dividend: { kind: 'number', min: 0, max: 100000000 },
      interest: { kind: 'number', min: 0, max: 100000000 },
      rental: { kind: 'number', min: 0, max: 100000000 },
      other: { kind: 'number', min: 0, max: 100000000 },
      spouse: { kind: 'number', min: 0, max: 100000000 },
      filing: { kind: 'enum', allowed: ['single', 'married'] },
      dep: { kind: 'int', min: 0, max: 20 },
      minor: { kind: 'int', min: 0, max: 20 },
      elderly: { kind: 'int', min: 0, max: 20 },
      self70: { kind: 'bool' },
      spouse70: { kind: 'bool' },
      care: { kind: 'int', min: 0, max: 20 },
      disability: { kind: 'int', min: 0, max: 20 },
      preschool: { kind: 'int', min: 0, max: 20 },
      education: { kind: 'int', min: 0, max: 20 },
      deduction: { kind: 'enum', allowed: ['standard', 'itemized'] },
      divmode: { kind: 'enum', allowed: ['combined', 'separate'] },
      donation: { kind: 'number', min: 0, max: 100000000 },
      insurance: { kind: 'number', min: 0, max: 100000000 },
      social: { kind: 'number', min: 0, max: 100000000 },
      medical: { kind: 'number', min: 0, max: 100000000 },
      mortgage: { kind: 'number', min: 0, max: 100000000 },
      rent: { kind: 'number', min: 0, max: 100000000 },
      political: { kind: 'number', min: 0, max: 100000000 },
      withholding: { kind: 'number', min: 0, max: 100000000 },
    });
    if (Object.keys(p).length > 0) {
      if (p.salary !== undefined) salaryIncome.value = p.salary;
      if (p.dividend !== undefined) dividendIncome.value = p.dividend;
      if (p.interest !== undefined) interestIncome.value = p.interest;
      if (p.rental !== undefined) rentalIncome.value = p.rental;
      if (p.other !== undefined) otherIncome.value = p.other;
      if (p.spouse !== undefined) spouseSalary.value = p.spouse;
      if (p.filing !== undefined) filingStatus.value = p.filing;
      if (p.dep !== undefined) dependents.value = p.dep;
      if (p.minor !== undefined) minorChildren.value = p.minor;
      if (p.elderly !== undefined) elderlyDependents.value = p.elderly;
      if (p.self70 !== undefined) selfAge70.value = p.self70;
      if (p.spouse70 !== undefined) spouseAge70.value = p.spouse70;
      if (p.care !== undefined) longTermCareEligibleCount.value = p.care;
      if (p.disability !== undefined) disabilityCount.value = p.disability;
      if (p.preschool !== undefined) preschoolCount.value = p.preschool;
      if (p.education !== undefined) educationCount.value = p.education;
      if (p.deduction !== undefined) deductionType.value = p.deduction;
      if (p.divmode !== undefined) dividendTaxMode.value = p.divmode;
      if (p.donation !== undefined) donationDeduction.value = p.donation;
      if (p.insurance !== undefined) insuranceDeduction.value = p.insurance;
      if (p.social !== undefined) socialInsuranceDeduction.value = p.social;
      if (p.medical !== undefined) medicalDeduction.value = p.medical;
      if (p.mortgage !== undefined) mortgageDeduction.value = p.mortgage;
      if (p.rent !== undefined) rentDeduction.value = p.rent;
      if (p.political !== undefined) politicalDeduction.value = p.political;
      if (p.withholding !== undefined) withholdingTax.value = p.withholding;
      nextTick(() => rememberGate.sync());
      return; // skip localStorage
    }
  }
  // 2. 上次輸入（共用模組 rememberInput）
  const saved = loadRemembered(REMEMBER_KEY, {
    salaryIncome: { kind: 'number', min: 0, max: 100000000 },
    dividendIncome: { kind: 'number', min: 0, max: 100000000 },
    interestIncome: { kind: 'number', min: 0, max: 100000000 },
    rentalIncome: { kind: 'number', min: 0, max: 100000000 },
    otherIncome: { kind: 'number', min: 0, max: 100000000 },
    spouseSalary: { kind: 'number', min: 0, max: 100000000 },
    filingStatus: { kind: 'enum', allowed: ['single', 'married'] },
    dependents: { kind: 'int', min: 0, max: 20 },
    minorChildren: { kind: 'int', min: 0, max: 20 },
    elderlyDependents: { kind: 'int', min: 0, max: 20 },
    selfAge70: { kind: 'bool' },
    spouseAge70: { kind: 'bool' },
    longTermCareEligibleCount: { kind: 'int', min: 0, max: 20 },
    disabilityCount: { kind: 'int', min: 0, max: 20 },
    preschoolCount: { kind: 'int', min: 0, max: 20 },
    educationCount: { kind: 'int', min: 0, max: 20 },
    deductionType: { kind: 'enum', allowed: ['standard', 'itemized'] },
    dividendTaxMode: { kind: 'enum', allowed: ['combined', 'separate'] },
    donationDeduction: { kind: 'number', min: 0, max: 100000000 },
    insuranceDeduction: { kind: 'number', min: 0, max: 100000000 },
    socialInsuranceDeduction: { kind: 'number', min: 0, max: 100000000 },
    medicalDeduction: { kind: 'number', min: 0, max: 100000000 },
    mortgageDeduction: { kind: 'number', min: 0, max: 100000000 },
    rentDeduction: { kind: 'number', min: 0, max: 100000000 },
    politicalDeduction: { kind: 'number', min: 0, max: 100000000 },
    withholdingTax: { kind: 'number', min: 0, max: 100000000 },
  }, { currentRateYear: TAX_YEAR });
  if (saved) {
    const d = saved.values;
    if (typeof d.salaryIncome === 'number') salaryIncome.value = d.salaryIncome;
    if (typeof d.dividendIncome === 'number') dividendIncome.value = d.dividendIncome;
    if (typeof d.interestIncome === 'number') interestIncome.value = d.interestIncome;
    if (typeof d.rentalIncome === 'number') rentalIncome.value = d.rentalIncome;
    if (typeof d.otherIncome === 'number') otherIncome.value = d.otherIncome;
    if (typeof d.spouseSalary === 'number') spouseSalary.value = d.spouseSalary;
    if (typeof d.filingStatus === 'string') filingStatus.value = d.filingStatus;
    if (typeof d.dependents === 'number') dependents.value = d.dependents;
    if (typeof d.minorChildren === 'number') minorChildren.value = d.minorChildren;
    if (typeof d.elderlyDependents === 'number') elderlyDependents.value = d.elderlyDependents;
    if (typeof d.selfAge70 === 'boolean') selfAge70.value = d.selfAge70;
    if (typeof d.spouseAge70 === 'boolean') spouseAge70.value = d.spouseAge70;
    if (typeof d.longTermCareEligibleCount === 'number') longTermCareEligibleCount.value = d.longTermCareEligibleCount;
    if (typeof d.disabilityCount === 'number') disabilityCount.value = d.disabilityCount;
    if (typeof d.preschoolCount === 'number') preschoolCount.value = d.preschoolCount;
    if (typeof d.educationCount === 'number') educationCount.value = d.educationCount;
    if (typeof d.deductionType === 'string') deductionType.value = d.deductionType;
    if (typeof d.dividendTaxMode === 'string') dividendTaxMode.value = d.dividendTaxMode;
    if (typeof d.donationDeduction === 'number') donationDeduction.value = d.donationDeduction;
    if (typeof d.insuranceDeduction === 'number') insuranceDeduction.value = d.insuranceDeduction;
    if (typeof d.socialInsuranceDeduction === 'number') socialInsuranceDeduction.value = d.socialInsuranceDeduction;
    if (typeof d.medicalDeduction === 'number') medicalDeduction.value = d.medicalDeduction;
    if (typeof d.mortgageDeduction === 'number') mortgageDeduction.value = d.mortgageDeduction;
    if (typeof d.rentDeduction === 'number') rentDeduction.value = d.rentDeduction;
    if (typeof d.politicalDeduction === 'number') politicalDeduction.value = d.politicalDeduction;
    if (typeof d.withholdingTax === 'number') withholdingTax.value = d.withholdingTax;
    const summary = summarizeRemembered([
      { label: '薪資所得', value: typeof d.salaryIncome === 'number' && d.salaryIncome > 0 ? d.salaryIncome : null },
      { label: '扶養親屬', value: typeof d.dependents === 'number' && d.dependents > 0 ? d.dependents : null, format: (v) => `${v} 人` },
    ]);
    if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
    nextTick(() => rememberGate.sync());
    return;
  }
  // 3. 沒有上次輸入時，沿用既有行為：用薪資頁存的月薪＋年終預填年薪
  try {
    const salarySaved = localStorage.getItem('taicalc_salary_inputs');
    if (salarySaved) {
      const data = JSON.parse(salarySaved);
      const savedSalary = Number(data.salary);
      const savedBonus = Number(data.bonus);
      if (Number.isFinite(savedSalary) && savedSalary > 0) {
        const bonus = Number.isFinite(savedBonus) && savedBonus >= 0 && savedBonus <= 24 ? savedBonus : 0;
        salaryIncome.value = savedSalary * (12 + bonus);
      }
    }
  } catch {}
  nextTick(() => rememberGate.sync());
});

watch([salaryIncome, dividendIncome, interestIncome, rentalIncome, otherIncome, spouseSalary, filingStatus, dependents, minorChildren, elderlyDependents, selfAge70, spouseAge70, longTermCareEligibleCount, disabilityCount, preschoolCount, educationCount, deductionType, dividendTaxMode, donationDeduction, insuranceDeduction, socialInsuranceDeduction, medicalDeduction, mortgageDeduction, rentDeduction, politicalDeduction, withholdingTax], () => {
  // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
  if (!rememberGate.shouldSave()) return;
  saveRemembered(REMEMBER_KEY, { salaryIncome: salaryIncome.value, dividendIncome: dividendIncome.value, interestIncome: interestIncome.value, rentalIncome: rentalIncome.value, otherIncome: otherIncome.value, spouseSalary: spouseSalary.value, filingStatus: filingStatus.value, dependents: dependents.value, minorChildren: minorChildren.value, elderlyDependents: elderlyDependents.value, selfAge70: selfAge70.value, spouseAge70: spouseAge70.value, longTermCareEligibleCount: longTermCareEligibleCount.value, disabilityCount: disabilityCount.value, preschoolCount: preschoolCount.value, educationCount: educationCount.value, deductionType: deductionType.value, dividendTaxMode: dividendTaxMode.value, donationDeduction: donationDeduction.value, insuranceDeduction: insuranceDeduction.value, socialInsuranceDeduction: socialInsuranceDeduction.value, medicalDeduction: medicalDeduction.value, mortgageDeduction: mortgageDeduction.value, rentDeduction: rentDeduction.value, politicalDeduction: politicalDeduction.value, withholdingTax: withholdingTax.value }, TAX_YEAR);
});

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
  rememberGate.beginProgrammatic();
  salaryIncome.value = 600000;
  dividendIncome.value = 0;
  interestIncome.value = 0;
  rentalIncome.value = 0;
  otherIncome.value = 0;
  spouseSalary.value = 0;
  filingStatus.value = 'single';
  dependents.value = 0;
  minorChildren.value = 0;
  elderlyDependents.value = 0;
  selfAge70.value = false;
  spouseAge70.value = false;
  longTermCareEligibleCount.value = 0;
  disabilityCount.value = 0;
  preschoolCount.value = 0;
  educationCount.value = 0;
  deductionType.value = 'standard';
  dividendTaxMode.value = 'combined';
  donationDeduction.value = 0;
  insuranceDeduction.value = 0;
  socialInsuranceDeduction.value = 0;
  medicalDeduction.value = 0;
  mortgageDeduction.value = 0;
  rentDeduction.value = 0;
  politicalDeduction.value = 0;
  withholdingTax.value = 0;
  remembered.value = null;
  clearRemembered(REMEMBER_KEY);
  nextTick(() => rememberGate.sync());
}
</script>
