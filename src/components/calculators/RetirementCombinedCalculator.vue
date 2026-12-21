<template>
  <div class="calculator-shell">
    <!-- 手機頂部精簡摘要：不佔滿兩屏，馬上能開始填數字 -->
    <div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-y border-[#E3DCCB] py-3 lg:hidden" aria-live="polite">
      <div class="min-w-0">
        <p class="text-xs font-medium text-ink-500">三筆合計每月可領</p>
        <p class="mt-0.5 text-2xl font-bold leading-tight text-ink-800 tabular-nums whitespace-nowrap">{{ fmtMoney(result.totalMonthly) }}<span class="ml-1 text-xs font-normal text-ink-500">/ 月</span></p>
        <p class="text-xs text-ink-500">
          每月缺口 <strong class="tabular-nums whitespace-nowrap" :class="result.monthlyGap > 0 ? 'text-amber-700' : 'text-brand-700'">{{ fmtMoney(result.monthlyGap) }}</strong>
        </p>
      </div>
      <a href="#rc-full-result" class="inline-flex min-h-[44px] shrink-0 items-center text-sm font-bold text-[#1D4B34] underline underline-offset-4">看完整明細 ↓</a>
    </div>

    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <!-- 結果：手機排在輸入後面（頂部已有精簡摘要），桌機右欄固定跟隨 -->
      <aside id="rc-full-result" class="order-2 lg:order-2">
        <div class="lg:sticky lg:top-6">
          <p class="text-sm font-medium text-ink-500">三筆合計每月可領</p>
          <p class="mt-1 text-xs text-ink-400">勞保年金＋勞退月領＋國民年金，都開始領之後的每月金額</p>
          <div aria-live="polite" class="mt-3">
            <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums" data-mobile-result="三筆合計每月可領">{{ fmtMoney(result.totalMonthly) }}</span>
            <span class="ml-1 text-sm text-ink-500">/ 月</span>
          </div>
          <p class="mt-2 text-sm text-ink-500">
            每年約 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.totalMonthly * 12) }}</span>
            <template v-if="result.targetMonthlyExpense > 0">
              ，覆蓋目標生活費 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ Math.round(result.coverageRate) }}%</span>
            </template>
          </p>

          <!-- 組成比例 -->
          <div v-if="result.totalMonthly > 0" class="mt-5">
            <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-paper-200" role="img" :aria-label="compositionLabel">
              <span class="h-full bg-brand-600" :style="{ width: share(result.laborInsurance.monthly) + '%' }"></span>
              <span class="h-full bg-brand-300" :style="{ width: share(result.laborSavings.monthly) + '%' }"></span>
              <span class="h-full bg-amber-400" :style="{ width: share(result.nationalPension.monthly) + '%' }"></span>
            </div>
            <ul class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
              <li class="flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-brand-600"></span>勞保年金 {{ fmtMoney(result.laborInsurance.monthly) }}</li>
              <li class="flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-brand-300"></span>勞退月領 {{ fmtMoney(result.laborSavings.monthly) }}</li>
              <li class="flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>國民年金 {{ fmtMoney(result.nationalPension.monthly) }}</li>
            </ul>
          </div>

          <!-- 缺口 -->
          <div class="mt-6 border-t border-paper-300 pt-5">
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-sm text-ink-600">每月缺口</span>
              <span class="whitespace-nowrap text-xl font-bold tabular-nums" :class="result.monthlyGap > 0 ? 'text-amber-700' : 'text-brand-700'">{{ fmtMoney(result.monthlyGap) }}</span>
            </div>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">
              目標生活費 {{ fmtMoney(result.targetMonthlyExpense) }} − 合計月領 {{ fmtMoney(result.totalMonthly) }}
            </p>
            <div class="mt-4 flex items-baseline justify-between gap-3">
              <span class="text-sm text-ink-600">{{ result.flags.needsLumpSum ? '需一次補足資本' : '從現在每月需再存' }}</span>
              <span class="whitespace-nowrap text-xl font-bold text-ink-800 tabular-nums">{{ fmtMoney(result.requiredMonthlySaving) }}</span>
            </div>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">
              <template v-if="result.monthlyGap > 0 && !result.flags.needsLumpSum">
                到退休共 {{ result.monthsToRetirement }} 個月，以年報酬 {{ result.annualReturnRate }}% 複利累積，退休後支應缺口約 {{ result.fundingYears }} 年；未計現有存款與投資。
              </template>
              <template v-else-if="result.flags.needsLumpSum">
                已達預計退休年齡，缺口需以現有資產支應，或一次準備約 {{ fmtMoney(result.requiredCapital) }} 資本。
              </template>
              <template v-else>三筆合計已達目標生活費，不需再額外儲蓄補缺口。</template>
            </p>
          </div>

          <!-- 明細 -->
          <div class="mt-6 space-y-5 border-t border-paper-300 pt-5">
            <section>
              <div class="flex items-baseline justify-between gap-3">
                <h3 class="text-sm font-semibold text-ink-700">勞保老年年金</h3>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.laborInsurance.eligible ? fmtMoney(result.laborInsurance.monthly) : '—' }}</span>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-ink-500">
                <template v-if="result.laborInsurance.eligible">
                  推估年資 {{ fmtYears(result.laborInsurance.projectedYears) }} 年<template v-if="result.continueWorking">（目前 {{ fmtYears(result.laborInsurance.currentYears) }} 年＋到退休 {{ fmtYears(result.yearsToRetirement) }} 年）</template><template v-else>（以目前年資計算，不再加計）</template>；
                  A 式 {{ fmtMoney(result.laborInsurance.formulaA) }}／B 式 {{ fmtMoney(result.laborInsurance.formulaB) }}，擇優 {{ result.laborInsurance.formula }}；
                  法定年齡 {{ result.laborInsurance.statutoryAge }} 歲、{{ result.laborInsurance.startAge }} 歲起領，增減給 {{ fmtAdjustment(result.laborInsurance.ageAdjustment) }}。
                </template>
                <template v-else-if="result.laborInsurance.projectedYears > 0">
                  推估年資 {{ fmtYears(result.laborInsurance.projectedYears) }} 年，併計國保共 {{ fmtYears(result.laborInsurance.combinedYears) }} 年，未滿 15 年不能領月領年金；
                  65 歲老年一次金約 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.laborInsurance.lumpSum) }}</span>，不計入月領合計。
                </template>
                <template v-else>
                  勞保年資 0 年，沒有勞保老年年金；國民年金不因勞保年金被擋下，可依資格適用 A 式。
                </template>
              </p>
              <a href="/tools/labor-insurance-pension-calculator" class="mt-1 inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">單算勞保年金 →</a>
            </section>

            <section>
              <div class="flex items-baseline justify-between gap-3">
                <h3 class="text-sm font-semibold text-ink-700">勞退專戶月領估計</h3>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.laborSavings.monthlyEligible ? fmtMoney(result.laborSavings.monthly) : '—' }}</span>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-ink-500">
                提繳工資級距 {{ fmtMoney(result.laborSavings.grade) }}，每月提繳 {{ fmtMoney(result.laborSavings.monthlyContribution) }}（雇主 6% {{ fmtMoney(result.laborSavings.employerMonthly) }}＋自提 {{ result.laborSavings.selfRate }}% {{ fmtMoney(result.laborSavings.selfMonthly) }}）；
                {{ result.laborSavings.claimAge }} 歲請領時專戶約 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.laborSavings.accountAtClaim) }}</span>，提繳年資共 {{ fmtYears(result.laborSavings.totalYears) }} 年<template v-if="!result.continueWorking">（未勾選持續工作：不再新增提繳，專戶只以報酬率成長）</template>。
                <template v-if="result.laborSavings.monthlyEligible">
                  月領以平均餘命 {{ result.laborSavings.lifeExpectancyYears }} 年、利率 1.1473% 的期初年金現值因子換算。
                </template>
                <template v-else>
                  提繳年資未滿 15 年，60 歲後只能一次領約 <span class="whitespace-nowrap font-semibold text-ink-700 tabular-nums">{{ fmtMoney(result.laborSavings.lumpSum) }}</span>，不計入月領合計。
                </template>
                <template v-if="!result.laborSavings.usedCurrentBalance">過去本金以目前提繳水準估算、未計過去收益，偏保守。</template>
              </p>
              <a href="/tools/labor-pension-calculator" class="mt-1 inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">單算勞退與自提 →</a>
            </section>

            <section>
              <div class="flex items-baseline justify-between gap-3">
                <h3 class="text-sm font-semibold text-ink-700">國民年金老年年金</h3>
                <span class="whitespace-nowrap text-lg font-bold text-ink-800 tabular-nums">{{ result.nationalPension.monthly > 0 ? fmtMoney(result.nationalPension.monthly) : '—' }}</span>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-ink-500">
                <template v-if="result.nationalPension.monthly > 0">
                  年資 {{ fmtYears(result.nationalPension.years) }} 年，65 歲起領；
                  A 式 {{ fmtMoney(result.nationalPension.formulaA) }}／B 式 {{ fmtMoney(result.nationalPension.formulaB) }}，採用 {{ result.nationalPension.chosenFormula }}。
                  <template v-if="result.nationalPension.reason === 'labor-pension'">同時領勞保老年年金者依法不得選 A 式。</template>
                  <template v-else-if="result.nationalPension.reason === 'a-ineligible'">不符合 A 式資格者按 B 式發給。</template>
                </template>
                <template v-else>國保年資填 0，月領為 0；有國保年資再填入試算。</template>
              </p>
            </section>
          </div>

          <!-- 提醒 -->
          <ul v-if="warnings.length" class="mt-6 space-y-2 border-t border-paper-300 pt-5 text-xs leading-relaxed text-amber-800">
            <li v-for="warning in warnings" :key="warning" class="flex gap-2">
              <span aria-hidden="true" class="mt-0.5 shrink-0">•</span><span>{{ warning }}</span>
            </li>
          </ul>

          <!-- 最小動作：改一個數字，缺口變多少（不排序、不推銷） -->
          <section class="mt-6 border-t border-paper-300 pt-5" aria-label="最小動作">
            <h3 class="text-sm font-semibold text-ink-700">{{ result.monthlyGap > 0 ? '改一個數字，缺口變多少' : '想再多一點緩衝，可以這樣' }}</h3>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">每一列只改一個數字重算，代價一起寫。不排序、沒有推薦，自己看哪個做得到。</p>
            <div v-for="action in minimalActions" :key="action.id" class="border-b border-[#E3DCCB]/70 py-3 last:border-0">
              <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p class="text-sm font-semibold text-ink-700">{{ action.title }}</p>
                <p v-if="action.applicable && result.monthlyGap > 0" class="whitespace-nowrap text-sm font-bold text-ink-800 tabular-nums">缺口 {{ fmtMoney(action.gapBefore) }} → {{ fmtMoney(action.gapAfter) }}<span class="ml-1 font-semibold text-ink-500">（縮小 {{ fmtMoney(action.shrink) }}）</span></p>
                <p v-else-if="action.applicable" class="whitespace-nowrap text-sm font-bold text-ink-800 tabular-nums">緩衝再多 {{ fmtMoney(action.buffer) }}/月</p>
                <p v-else class="text-sm font-semibold text-ink-400">不適用</p>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-ink-500">{{ action.applicable ? action.detailLine : action.reason }}</p>
              <p v-if="action.applicable" class="mt-0.5 text-xs leading-relaxed text-ink-400">代價：{{ action.costLine }}</p>
              <a v-if="action.applicable" :href="action.href" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">用這個數字去工具看 →</a>
            </div>
          </section>

          <SnapshotButton
            tool-name="退休金合併試算"
            :href="restoreHref"
            :input-summary="inputSummary"
            :metrics="snapshotMetrics"
          />
          <ResultExplainShare
            tool-name="退休金合併試算"
            :input-summary="inputSummary"
            :metrics="snapshotMetrics"
            formula="合計月領＝勞保老年年金＋勞退專戶月領＋國民年金老年年金，是三筆都開始領之後的每月金額。"
            :assumptions="['報酬率是情境假設、不是保證；缺口未計現有存款與投資。']"
            source-label="勞保局（勞保老年年金給付標準）"
            source-href="https://www.bli.gov.tw/0101502.html"
            source-note="實際給付以勞保局核定為準"
          />

          <!-- NestEgg CTA -->
          <div class="mt-6 border-t border-paper-300 pt-5">
            <p class="text-sm font-semibold text-ink-700">想把存款、投資與通膨一起算？</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-500">NestEgg 把三筆退休金、資產與支出放進逐年現金流，看資產幾歲用完、還差多少。</p>
            <a href="/nestegg" class="btn-primary mt-3 min-h-[44px] w-full sm:w-auto">用 NestEgg 看逐年現金流</a>
          </div>

          <p class="mt-4 text-xs leading-relaxed text-ink-400">試算依 2026 年現行制度與官方參數，實際給付以勞保局核定為準；報酬率為情境假設，非收益保證。</p>
        </div>
      </aside>

      <!-- 輸入：手機優先顯示（摘要緊跟輸入），桌機左欄 -->
      <div class="order-1 lg:order-1">
        <p class="text-sm leading-relaxed text-ink-500">以下為範例數字，請改成自己的。勞保與勞退年資填「目前已累積」{{ continueWorking ? '，系統自動加計到退休年齡（假設持續工作）' : '，以目前年資計算，不再加計' }}。</p>
        <div class="mt-4 flex items-start gap-3">
          <input id="rc-continue-working" v-model="continueWorking" type="checkbox" class="mt-1 h-5 w-5 shrink-0 accent-[#1D4B34]" />
          <div>
            <label for="rc-continue-working" class="flex min-h-[44px] items-center text-sm font-medium text-ink-700">退休前持續工作（勞保與勞退持續累積）</label>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">已離開勞保、只剩國保年資持續累積的人請取消勾選：勞保年資以目前為準、勞退不再新增提繳（既有餘額仍以報酬率成長），國保才可能適用 A 式。</p>
          </div>
        </div>

        <section class="mt-6">
          <h3 class="calculator-section-title">01 年齡與目標</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rc-current-age" class="calculator-label">目前年齡（歲）</label>
              <input id="rc-current-age" v-model.number="currentAge" type="number" min="0" max="100" step="1" class="input-clean min-h-[44px]" />
            </div>
            <div>
              <label for="rc-retirement-age" class="calculator-label">預計退休年齡（歲）</label>
              <input id="rc-retirement-age" v-model.number="retirementAge" type="number" min="0" max="100" step="1" class="input-clean min-h-[44px]" />
            </div>
            <div>
              <label for="rc-target" class="calculator-label">目標每月生活費（元）</label>
              <input id="rc-target" v-model.number="targetMonthlyExpense" type="number" min="0" step="1000" class="input-clean min-h-[44px]" />
              <div class="quick-chips" role="group" aria-label="目標生活費快速選">
                <button v-for="v in [30000, 40000, 50000]" :key="v" type="button" class="quick-chip" :aria-pressed="targetMonthlyExpense === v" @click="targetMonthlyExpense = v">{{ v.toLocaleString() }}</button>
              </div>
            </div>
            <div>
              <label for="rc-return" class="calculator-label">預估年報酬率（%）</label>
              <input id="rc-return" v-model.number="annualReturnRate" type="number" min="0" max="20" step="0.5" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">預設 4% 為保守情境（新制勞退近十年多平均 4.26%，102 年至 112 年 1 月，取整下修），非保證；2026 年勞退保證收益下限 1.7108%。</p>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 勞保年金</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rc-labor-years" class="calculator-label">勞保已累積年資（年）</label>
              <input id="rc-labor-years" v-model.number="laborInsuranceYears" type="number" min="0" max="60" step="0.5" class="input-clean min-h-[44px]" />
            </div>
            <div>
              <label for="rc-avg-salary" class="calculator-label">平均月投保薪資（元）</label>
              <input id="rc-avg-salary" v-model.number="averageInsuredSalary" type="number" min="0" step="100" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">按加保期間最高 60 個月平均，上限 45,800 元；不知道可先用目前投保薪資估。</p>
            </div>
            <div>
              <label for="rc-claim-age" class="calculator-label">勞保年金請領年齡（歲）</label>
              <input id="rc-claim-age" v-model.number="laborPensionClaimAge" type="number" min="60" max="70" step="1" class="input-clean min-h-[44px]" />
              <div class="quick-chips" role="group" aria-label="請領年齡快速選">
                <button v-for="v in [60, 65, 70]" :key="v" type="button" class="quick-chip" :aria-pressed="laborPensionClaimAge === v" @click="laborPensionClaimAge = v">{{ v }} 歲領</button>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">以法定年齡為基準，每提前 1 年減給 4%、延後增給 4%，最多 ±20%；須離職退保後請領。</p>
            </div>
          </div>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">03 勞退專戶</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rc-wage" class="calculator-label">月薪（元，換算提繳工資）</label>
              <input id="rc-wage" v-model.number="laborSavingsMonthlyWage" type="number" min="0" step="100" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">依 2026 年月提繳工資分級表換算，目前級距 <span class="whitespace-nowrap font-semibold text-ink-600 tabular-nums">{{ fmtMoney(result.laborSavings.grade) }}</span>。</p>
            </div>
            <div>
              <label for="rc-savings-years" class="calculator-label">勞退已提繳年資（年）</label>
              <input id="rc-savings-years" v-model.number="laborSavingsYears" type="number" min="0" max="60" step="0.5" class="input-clean min-h-[44px]" />
            </div>
            <div class="sm:col-span-2">
              <span class="calculator-label">自願提繳率（雇主固定 6%）</span>
              <div class="flex gap-2" role="group" aria-label="自願提繳率快速選擇">
                <button v-for="rate in [0, 3, 6]" :key="rate" type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="selfRate === rate ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="selfRate = rate">{{ rate }}%</button>
              </div>
              <div class="mt-3 flex items-center gap-3">
                <label for="rc-self-rate" class="shrink-0 whitespace-nowrap text-xs text-ink-500">自訂</label>
                <input id="rc-self-rate" v-model.number="selfRate" type="number" min="0" max="6" step="0.5" class="input-clean min-h-[44px] max-w-28" />
                <span class="text-xs text-ink-500">%（上限 6%，當年度不計入薪資所得）</span>
              </div>
            </div>
          </div>
          <details class="mt-4">
            <summary class="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-brand-700">進階：目前勞退專戶餘額</summary>
            <div class="mt-2">
              <label for="rc-balance" class="calculator-label">目前專戶餘額（元，0＝自動估算）</label>
              <input id="rc-balance" v-model.number="laborSavingsCurrentBalance" type="number" min="0" step="10000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">可到勞保局 e 化服務系統查詢；填入後以實際餘額取代過去本金估算。</p>
            </div>
          </details>
        </section>

        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">04 國民年金</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="rc-national-years" class="calculator-label">國保年資（65 歲時累計，年）</label>
              <input id="rc-national-years" v-model.number="nationalPensionYears" type="number" min="0" max="40" step="0.5" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">勞保期間不累積國保，未來空窗期自己估入；沒有國保年資就填 0。</p>
            </div>
            <div class="flex items-start gap-3 pt-1">
              <input id="rc-a-eligible" v-model="nationalPensionAEligible" type="checkbox" class="mt-1 h-5 w-5 shrink-0 accent-[#1D4B34]" />
              <div>
                <label for="rc-a-eligible" class="flex min-h-[44px] items-center text-sm font-medium text-ink-700">我符合國保 A 式資格</label>
                <p class="mt-1 text-xs leading-relaxed text-ink-400">無欠繳保費、未領低收／中低收老人生活津貼等相關福利津貼；若同時領勞保老年年金，依法仍按 B 式。</p>
              </div>
            </div>
          </div>
          <p class="mt-4 text-xs leading-relaxed text-ink-400">國保參數（2026 年）：月投保金額 21,103 元、費率 10.5%、一般被保險人自付 60% 每月 1,329 元；老年年金 A 式加計金額 4,049 元；基本保障調增至 5,000 元（追溯 2026/7/1、12/28–31 補發）差額由勞保局另行補發，本工具未計入，同時領勞保年金者只能選 B 式、不適用加計。</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import SnapshotButton from '../SnapshotButton.vue';
import ResultExplainShare from '../ResultExplainShare.vue';
import { buildRetirementWarnings, calculateRetirementCombined } from '../../utils/calculators/retirementCombined';
import { buildShareUrl, readShareParams } from '../../utils/shareLink';
import { RETIREMENT_COMBINED_SHARE_SPEC } from '../../utils/shareSpecs';
import { computeMinimalActions } from '../../utils/timeline';

const currentAge = ref(45);
const retirementAge = ref(65);
const laborInsuranceYears = ref(10);
const averageInsuredSalary = ref(45800);
const laborPensionClaimAge = ref(65);
const laborSavingsMonthlyWage = ref(45000);
const laborSavingsYears = ref(10);
const selfRate = ref(0);
const laborSavingsCurrentBalance = ref(0);
const nationalPensionYears = ref(5);
const nationalPensionAEligible = ref(true);
const targetMonthlyExpense = ref(50000);
const annualReturnRate = ref(4);
const continueWorking = ref(true);

onMounted(() => {
  const p = readShareParams(window.location.search, RETIREMENT_COMBINED_SHARE_SPEC);
  if (p.age !== undefined) currentAge.value = Number(p.age);
  if (p.ret !== undefined) retirementAge.value = Number(p.ret);
  if (p.liy !== undefined) laborInsuranceYears.value = Number(p.liy);
  if (p.avg !== undefined) averageInsuredSalary.value = Number(p.avg);
  if (p.claim !== undefined) laborPensionClaimAge.value = Number(p.claim);
  if (p.wage !== undefined) laborSavingsMonthlyWage.value = Number(p.wage);
  if (p.lsy !== undefined) laborSavingsYears.value = Number(p.lsy);
  if (p.self !== undefined) selfRate.value = Number(p.self);
  if (p.bal !== undefined) laborSavingsCurrentBalance.value = Number(p.bal);
  if (p.npy !== undefined) nationalPensionYears.value = Number(p.npy);
  if (p.npa !== undefined) nationalPensionAEligible.value = Boolean(p.npa);
  if (p.target !== undefined) targetMonthlyExpense.value = Number(p.target);
  if (p.roi !== undefined) annualReturnRate.value = Number(p.roi);
  if (p.work !== undefined) continueWorking.value = Boolean(p.work);
});

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const engineInput = computed(() => ({
  currentAge: num(currentAge.value),
  retirementAge: num(retirementAge.value),
  laborInsuranceYears: num(laborInsuranceYears.value),
  averageInsuredSalary: num(averageInsuredSalary.value),
  laborPensionClaimAge: num(laborPensionClaimAge.value),
  laborSavingsMonthlyWage: num(laborSavingsMonthlyWage.value),
  laborSavingsYears: num(laborSavingsYears.value),
  laborSavingsSelfRate: num(selfRate.value),
  laborSavingsCurrentBalance: num(laborSavingsCurrentBalance.value),
  nationalPensionYears: num(nationalPensionYears.value),
  nationalPensionAEligible: nationalPensionAEligible.value,
  targetMonthlyExpense: num(targetMonthlyExpense.value),
  annualReturnRate: num(annualReturnRate.value),
  continueWorking: continueWorking.value,
}));
const result = computed(() => calculateRetirementCombined(engineInput.value));
// 最小動作（階段三）：與 /track 時間軸同一套引擎變體，不排序、不推銷、每列寫代價
const minimalActions = computed(() => computeMinimalActions(engineInput.value, result.value));

const fmtMoney = (value: number) => `$${Math.round(Number.isFinite(value) ? value : 0).toLocaleString('zh-TW')}`;
const fmtYears = (value: number) => `${Number.isInteger(value) ? value : value.toFixed(1)}`;
const fmtAdjustment = (value: number) => {
  const percent = Math.round(value * 100);
  return percent > 0 ? `+${percent}%` : percent < 0 ? `${percent}%` : '0%';
};
const share = (value: number) => result.value.totalMonthly > 0 ? Math.max(0, value / result.value.totalMonthly * 100) : 0;
const compositionLabel = computed(() => `三筆組成：勞保年金 ${fmtMoney(result.value.laborInsurance.monthly)}、勞退月領 ${fmtMoney(result.value.laborSavings.monthly)}、國民年金 ${fmtMoney(result.value.nationalPension.monthly)}`);

const warnings = computed(() => buildRetirementWarnings(result.value));

const restoreHref = computed(() => buildShareUrl('/tools/retirement-combined-calculator', [
  { key: 'age', value: num(currentAge.value) },
  { key: 'ret', value: num(retirementAge.value) },
  { key: 'liy', value: num(laborInsuranceYears.value) },
  { key: 'avg', value: Math.round(num(averageInsuredSalary.value)) },
  { key: 'claim', value: num(laborPensionClaimAge.value) },
  { key: 'wage', value: Math.round(num(laborSavingsMonthlyWage.value)) },
  { key: 'lsy', value: num(laborSavingsYears.value) },
  { key: 'self', value: num(selfRate.value) },
  { key: 'bal', value: Math.round(num(laborSavingsCurrentBalance.value)) },
  { key: 'npy', value: num(nationalPensionYears.value) },
  { key: 'npa', value: nationalPensionAEligible.value ? 1 : 0 },
  { key: 'target', value: Math.round(num(targetMonthlyExpense.value)) },
  { key: 'roi', value: num(annualReturnRate.value) },
  { key: 'work', value: continueWorking.value ? 1 : 0 },
], { origin: '' }));

const inputSummary = computed(() =>
  `${num(currentAge.value)}→${num(retirementAge.value)} 歲・月薪 ${fmtMoney(num(laborSavingsMonthlyWage.value))}・自提 ${num(selfRate.value)}%・勞保 ${fmtYears(num(laborInsuranceYears.value))} 年・目標 ${fmtMoney(num(targetMonthlyExpense.value))}/月`
);

const snapshotMetrics = computed(() => [
  { label: '合計月領', value: fmtMoney(result.value.totalMonthly) },
  { label: '勞保年金', value: fmtMoney(result.value.laborInsurance.monthly) },
  { label: '勞退月領', value: fmtMoney(result.value.laborSavings.monthly) },
  { label: '國民年金', value: fmtMoney(result.value.nationalPension.monthly) },
  { label: '每月缺口', value: fmtMoney(result.value.monthlyGap) },
  { label: result.value.flags.needsLumpSum ? '需一次補足' : '每月需再存', value: fmtMoney(result.value.requiredMonthlySaving) },
]);
</script>
