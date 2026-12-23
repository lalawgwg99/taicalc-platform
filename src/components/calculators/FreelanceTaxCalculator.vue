<template>
  <div class="calculator-shell">
    <div class="calc-two-col">
      <!-- 輸入 -->
      <div>
        <p class="text-sm leading-relaxed text-ink-500">
          <strong class="text-ink-700">所有資料只在你的瀏覽器裡運算，不上傳、不註冊。</strong>先匯入明細或載入範例，再確認職業與扣繳。
        </p>

        <!-- 01 資料來源 -->
        <section class="mt-6">
          <h3 class="calculator-section-title">01 收入與費用資料</h3>
          <div class="mt-4 flex flex-wrap gap-2">
            <label class="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-brand-600 bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700">
              上傳銀行 CSV
              <input type="file" accept=".csv,.txt,text/csv" class="sr-only" @change="onFileChange" />
            </label>
            <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400" @click="showPaste = !showPaste">
              貼上明細文字
            </button>
            <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400" @click="loadSample">
              載入範例資料
            </button>
          </div>
          <p class="mt-2 text-xs leading-relaxed text-ink-400">
            網銀交易明細下載 CSV 後上傳即可（UTF-8 與 Big5 都支援）；Excel／Google 試算表可直接複製整段貼上，或另存 CSV 上傳。沒有明細也可以直接在下方手填總額。
          </p>

          <div v-if="showPaste" class="mt-4">
            <label for="ft-paste" class="calculator-label">貼上明細內容（CSV 或試算表複製的表格都可以）</label>
            <textarea id="ft-paste" v-model="pasteText" rows="6" class="input-clean" placeholder="從 Excel／Google 試算表複製整段貼上，或貼 CSV：&#10;日期,摘要,支出,存入&#10;2026/03/05,匯款收入,0,80000"></textarea>
            <button type="button" class="mt-2 inline-flex min-h-[44px] items-center rounded-xl border border-brand-600 bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700" @click="importFromText(pasteText)">
              匯入這段文字
            </button>
          </div>

          <p v-if="importError" class="mt-3 text-sm leading-relaxed text-red-700">{{ importError }}</p>

          <!-- 欄位對應精靈 -->
          <div v-if="pending" class="mt-5 border-t border-paper-300 pt-5">
            <p class="text-sm font-semibold text-ink-700">確認欄位對應</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-400">已自動猜測欄位，請確認日期、摘要與金額欄對應正確（共 {{ pending.rows.length }} 列資料）。</p>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label for="ft-map-date" class="calculator-label">日期欄</label>
                <select id="ft-map-date" v-model.number="pending.mapping.date" class="input-clean min-h-[44px]">
                  <option v-for="(h, i) in pending.headers" :key="i" :value="i">{{ h || `第 ${i + 1} 欄` }}</option>
                </select>
              </div>
              <div>
                <label for="ft-map-desc" class="calculator-label">摘要欄</label>
                <select id="ft-map-desc" v-model.number="pending.mapping.description" class="input-clean min-h-[44px]">
                  <option v-for="(h, i) in pending.headers" :key="i" :value="i">{{ h || `第 ${i + 1} 欄` }}</option>
                </select>
              </div>
              <div>
                <label for="ft-map-debit" class="calculator-label">支出欄（提款）</label>
                <select id="ft-map-debit" v-model.number="pending.mapping.debit" class="input-clean min-h-[44px]">
                  <option :value="-1">無此欄</option>
                  <option v-for="(h, i) in pending.headers" :key="i" :value="i">{{ h || `第 ${i + 1} 欄` }}</option>
                </select>
              </div>
              <div>
                <label for="ft-map-credit" class="calculator-label">存入欄（存款）</label>
                <select id="ft-map-credit" v-model.number="pending.mapping.credit" class="input-clean min-h-[44px]">
                  <option :value="-1">無此欄</option>
                  <option v-for="(h, i) in pending.headers" :key="i" :value="i">{{ h || `第 ${i + 1} 欄` }}</option>
                </select>
              </div>
              <div v-if="pending.mapping.debit === -1 && pending.mapping.credit === -1">
                <label for="ft-map-amount" class="calculator-label">金額欄（正負號區分）</label>
                <select id="ft-map-amount" v-model.number="pending.mapping.amount" class="input-clean min-h-[44px]">
                  <option v-for="(h, i) in pending.headers" :key="i" :value="i">{{ h || `第 ${i + 1} 欄` }}</option>
                </select>
              </div>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-brand-600 bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700" @click="confirmImport">
                確認匯入並自動歸類
              </button>
              <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400" @click="pending = null">
                取消
              </button>
            </div>
          </div>

          <!-- 明細與歸類 -->
          <div v-if="transactions.length" class="mt-5 border-t border-paper-300 pt-5">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <p class="text-sm font-semibold text-ink-700">交易明細（{{ visibleTransactions.length }} 筆）</p>
              <p class="text-xs text-ink-400">{{ dataSourceLabel }}</p>
            </div>
            <div v-if="availableYears.length > 1" class="mt-3">
              <label for="ft-year" class="calculator-label">報稅年度</label>
              <select id="ft-year" v-model="selectedYear" class="input-clean min-h-[44px]">
                <option value="all">全部年份（{{ transactions.length }} 筆）</option>
                <option v-for="year in availableYears" :key="year" :value="year">{{ year }} 年</option>
              </select>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">明細含多個年度；申報以單一年度為準，選好年份後總額只加總該年。</p>
            </div>
            <p v-if="zeroAmountCount > 0" class="mt-2 text-xs leading-relaxed text-ink-400">其中 {{ zeroAmountCount }} 筆金額為 0，若非真實交易，請檢查匯入時的欄位對應是否正確。</p>
            <div class="mt-3 space-y-1">
              <div v-for="row in categoryRows" :key="row.key" class="flex items-baseline justify-between gap-3 py-1">
                <span class="text-sm text-ink-600">{{ row.label }}</span>
                <span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(row.total) }}</span>
              </div>
            </div>
            <div class="mt-4 max-h-[26rem] overflow-auto">
              <table class="w-full min-w-[28rem] border-collapse text-sm">
                <thead>
                  <tr class="border-b border-paper-300 text-left text-xs text-ink-400">
                    <th class="py-2 pr-2 font-medium">日期</th>
                    <th class="py-2 pr-2 font-medium">摘要</th>
                    <th class="py-2 pr-2 text-right font-medium">金額</th>
                    <th class="py-2 font-medium">類別</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="tx in visibleTransactions" :key="tx.id" class="border-b border-paper-200">
                    <td class="whitespace-nowrap py-2 pr-2 text-xs text-ink-500 tabular-nums">{{ tx.date }}</td>
                    <td class="min-w-0 py-2 pr-2 text-ink-700">
                      {{ tx.description }}
                      <span v-if="tx.reason" class="block text-xs text-ink-400">依關鍵字「{{ tx.reason }}」歸類</span>
                    </td>
                    <td class="whitespace-nowrap py-2 pr-2 text-right tabular-nums" :class="tx.amount >= 0 ? 'text-brand-700' : 'text-ink-700'">{{ fmtSigned(tx.amount) }}</td>
                    <td class="py-2">
                      <select :value="tx.category" class="input-clean min-h-[44px] w-[8.5rem] !px-2 !py-1 text-base" :aria-label="`${tx.description} 的類別`" @change="onCategoryChange(tx, $event)">
                        <option v-for="(label, key) in CATEGORY_LABELS" :key="key" :value="key">{{ label }}</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="mt-2 text-xs leading-relaxed text-ink-400">歸類錯的直接改類別即可；「非業務」不計入收入與費用（利息、股利等其他所得請自行申報）。</p>
          </div>

          <!-- 總額（明細加總或手填） -->
          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="ft-income" class="calculator-label">全年接案收入總額（元）</label>
              <input id="ft-income" v-model.number="manualIncome" type="number" min="0" step="1000" class="input-clean min-h-[44px]" @input="manualOverride = true" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">扣繳前的給付總額（扣繳憑單上的所得總額），不是入帳淨額。</p>
            </div>
            <div>
              <label for="ft-expenses" class="calculator-label">核實費用總額（元）</label>
              <input id="ft-expenses" v-model.number="manualExpenses" type="number" min="0" step="1000" class="input-clean min-h-[44px]" @input="manualOverride = true" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">軟體、器材、外包、工作室租金等實際業務支出合計。</p>
            </div>
          </div>
          <p v-if="transactions.length && manualOverride" class="mt-2 text-xs leading-relaxed text-ink-400">
            目前總額為手動修改值。
            <button type="button" class="font-semibold text-brand-700 underline-offset-4 hover:underline" @click="syncTotalsFromTransactions">改回明細加總</button>
          </p>
          <p v-if="hasIncome" class="mt-3 lg:hidden">
            <a href="#ft-result" class="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">看試算結果 ↓</a>
          </p>
        </section>

        <!-- 02 職業與費用率 -->
        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">02 職業與費用率</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="ft-profession" class="calculator-label">你的業別</label>
              <select id="ft-profession" v-model="professionId" class="input-clean min-h-[44px]">
                <option v-for="p in FREELANCE_PROFESSIONS" :key="p.id" :value="p.id">{{ p.label }}{{ p.expenseRate !== null ? `（${Math.round(p.expenseRate * 100)}%）` : '' }}</option>
              </select>
              <p v-if="profession.note" class="mt-1.5 text-xs leading-relaxed text-ink-400">{{ profession.note }}</p>
            </div>
            <div v-if="profession.expenseRate === null">
              <label for="ft-custom-rate" class="calculator-label">自填費用率（%）</label>
              <input id="ft-custom-rate" v-model.number="customRate" type="number" min="0" max="100" step="1" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">設計、翻譯、攝影、顧問等未列業別由稽徵機關依相近業別認定；不確定時可先填 20% 看量級，正式申報請向國稅局或記帳士確認。</p>
            </div>
            <div v-else>
              <span class="calculator-label">適用費用率</span>
              <p class="flex min-h-[44px] items-center text-lg font-bold text-ink-800 tabular-nums">{{ Math.round(effectiveRate * 100) }}%</p>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">114 年度標準（115.3.27 公告）；本工具以其為 115 年度所得的暫估費率。</p>
            </div>
          </div>
        </section>

        <!-- 03 申報條件 -->
        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">03 申報條件與扣繳</h3>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <span class="calculator-label">申報身分</span>
              <div class="flex flex-wrap gap-2" role="group" aria-label="申報身分">
                <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="filingStatus === 'single' ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="filingStatus = 'single'">單身</button>
                <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="filingStatus === 'married' ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="filingStatus = 'married'">已婚合併申報</button>
              </div>
            </div>
            <div>
              <label for="ft-dependents" class="calculator-label">扶養親屬人數</label>
              <input id="ft-dependents" v-model.number="dependents" type="number" min="0" max="20" step="1" class="input-clean min-h-[44px]" />
            </div>
            <div>
              <label for="ft-salary" class="calculator-label">其他薪資所得（元）</label>
              <input id="ft-salary" v-model.number="salaryIncome" type="number" min="0" step="1000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">有兼職薪資才填；沒有填 0。</p>
            </div>
            <div>
              <label for="ft-other" class="calculator-label">其他所得（元）</label>
              <input id="ft-other" v-model.number="otherIncome" type="number" min="0" step="1000" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">利息、租金等併入綜所稅的所得；沒有填 0。</p>
            </div>
            <div>
              <label for="ft-withholding" class="calculator-label">全年已扣繳稅額（元）</label>
              <input id="ft-withholding" v-model.number="withholdingTax" type="number" min="0" step="100" class="input-clean min-h-[44px]" />
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">扣繳憑單合計。執行業務報酬通常按給付額扣繳 10%（每次稅額不超過 2,000 元免扣，約單次給付未達 20,010 元），5 月申報時多退少補。</p>
            </div>
            <div>
              <label for="ft-payment" class="calculator-label">單次給付扣繳估計（元）</label>
              <input id="ft-payment" v-model.number="singlePayment" type="number" min="0" step="1000" class="input-clean min-h-[44px]" />
              <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="健保投保身分">
                <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="!nhiExempt ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="nhiExempt = false">一般身分</button>
                <button type="button" class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-semibold transition" :class="nhiExempt ? 'border-brand-600 bg-brand-600 text-white' : 'border-paper-300 bg-white text-ink-600 hover:border-brand-400'" @click="nhiExempt = true">職業工會／專技自行執業</button>
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-ink-400">
                這筆約扣繳稅 {{ fmtMoney(singleEstimate.withholdingTax) }}、補充保費 {{ fmtMoney(singlePremium) }}（單次達 2 萬元按 2.11% 整筆扣取；職業工會投保或專技自行執業者，受領前出示投保證明可免扣補充保費）。
              </p>
            </div>
          </div>
        </section>

        <!-- 本機資料 -->
        <section class="mt-8 border-t border-paper-300 pt-6">
          <h3 class="calculator-section-title">04 你的資料</h3>
          <p class="mt-3 text-sm leading-relaxed text-ink-500">輸入與歸類結果只存在這台裝置的瀏覽器（localStorage），清除瀏覽器資料會遺失，建議匯出備份。</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400" @click="exportBackup">{{ exportStatus === 'shared' ? '已分享 ✓' : exportStatus === 'opened' ? '已在新分頁開啟' : exportStatus === 'failed' ? '匯出失敗，請再試一次' : '匯出備份（JSON）' }}</button>
            <label class="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400">
              匯入備份
              <input type="file" accept=".json,application/json" class="sr-only" @change="onBackupChange" />
            </label>
            <button type="button" class="inline-flex min-h-[44px] items-center rounded-xl border border-paper-300 bg-white px-4 text-sm font-semibold text-red-700 transition hover:border-red-400" @click="clearData">清除資料</button>
          </div>
        </section>
      </div>

      <!-- 結果 -->
      <aside id="ft-result" class="calc-result-col">
        <div aria-live="polite">
          <p class="text-sm font-medium text-ink-500">兩種算法差多少</p>
          <template v-if="hasIncome">
            <p class="mt-2 text-base font-semibold leading-relaxed text-ink-800">{{ conclusionSentence }}</p>
            <p class="mt-2">
              <span class="result-value whitespace-nowrap text-[2.75rem] font-bold leading-none tracking-tight text-ink-800 tabular-nums">{{ fmtMoney(Math.abs(result.taxDifference)) }}</span>
            </p>
            <p class="mt-2 text-sm leading-relaxed text-ink-500">
              你的費用占收入 {{ result.actualExpenseRatio > 9.99 ? "超過 999" : (result.actualExpenseRatio * 100).toFixed(1) }}%，費用率 {{ Math.round(effectiveRate * 100) }}%；
              費用超過 {{ fmtMoney(result.breakEvenExpenses) }}，設帳核實就划算。
            </p>
          </template>
          <template v-else>
            <p class="mt-2 text-base leading-relaxed text-ink-500">先匯入 CSV、載入範例，或手填收入與費用，這裡會算出哪種算法省稅。</p>
          </template>

          <div class="mt-6 space-y-4 border-t border-paper-300 pt-5">
            <div>
              <p class="text-sm font-semibold text-ink-700">費用率推計（未設帳）</p>
              <div class="mt-2 space-y-1.5">
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">推計費用</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.rateMethod.expenses) }}</span></div>
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">執行業務所得額</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.rateMethod.netIncome) }}</span></div>
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">應納稅額</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.rateMethod.tax) }}</span></div>
              </div>
            </div>
            <div>
              <p class="text-sm font-semibold text-ink-700">設帳核實（實際費用）</p>
              <div class="mt-2 space-y-1.5">
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">實際費用</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.actualMethod.expenses) }}</span></div>
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">執行業務所得額</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.actualMethod.netIncome) }}</span></div>
                <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">應納稅額</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.actualMethod.tax) }}</span></div>
              </div>
            </div>
            <p v-if="result.manuscriptExemptionApplied > 0" class="text-xs leading-relaxed text-ink-400">已先減除稿費等收入免稅額 {{ fmtMoney(result.manuscriptExemptionApplied) }}（全年 18 萬元內免稅）。</p>
          </div>

          <div class="mt-6 border-t border-paper-300 pt-5">
            <p class="text-sm font-medium text-ink-500">5 月補退稅預估（依較省算法）</p>
            <div class="mt-2 space-y-1.5">
              <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">應納稅額</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(result.payableTax) }}</span></div>
              <div class="flex items-baseline justify-between gap-3"><span class="text-sm text-ink-600">已扣繳</span><span class="whitespace-nowrap text-base font-semibold text-ink-800 tabular-nums">{{ fmtMoney(safeWithholding) }}</span></div>
            </div>
            <p class="mt-3">
              <span class="text-sm font-semibold" :class="result.settlementKind === 'refund' ? 'text-brand-700' : 'text-ink-700'">{{ settlementLabel }}</span>
              <span class="ml-2 whitespace-nowrap text-[1.75rem] font-bold leading-none tracking-tight tabular-nums" :class="result.settlementKind === 'refund' ? 'text-brand-700' : 'text-ink-800'">{{ fmtMoney(Math.abs(result.netSettlement)) }}</span>
            </p>
          </div>

          <!-- 付費版候補（付費意願登記：30 天判準量測點，事件 freelance_intent_register） -->
          <div class="mt-6 border-t border-paper-300 pt-5">
            <p class="text-sm font-semibold text-ink-700">付費版推出時通知我</p>
            <p class="mt-1 text-sm leading-relaxed text-ink-500">付費版開發中：存檔、多年度、扣繳憑單對帳、匯出給記帳士的格式。留下 email，推出時第一時間通知你；登記不收費、不綁約。</p>
            <form v-if="emailState !== 'done'" class="mt-3" @submit.prevent="submitEmail">
              <label for="ft-email" class="calculator-label">Email</label>
              <div class="flex gap-2">
                <input id="ft-email" v-model="email" type="email" required class="input-clean min-h-[44px] flex-1" placeholder="you@example.com" />
                <button type="submit" :disabled="emailState === 'sending'" class="inline-flex min-h-[44px] shrink-0 items-center rounded-xl border border-brand-600 bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
                  {{ emailState === 'sending' ? '送出中…' : '通知我' }}
                </button>
              </div>
              <p v-if="emailState === 'error'" class="mt-2 text-sm leading-relaxed text-red-700">送出失敗，請確認 email 格式後再試一次，或直接到表單登記。</p>
              <p class="mt-2 text-xs leading-relaxed text-ink-400">email 只用於付費版上線通知，不做其他用途。<a href="https://docs.google.com/forms/d/e/1FAIpQLScR2QjcExZzLnWnY1HWs5GkMwbHzMSiSOE5KCf6SD_G8s3a_A/viewform" target="_blank" rel="noopener" class="font-semibold text-brand-700 underline-offset-4 hover:underline" @click="trackIntentRegister('form_link')">直接到表單登記 →</a></p>
            </form>
            <p v-else class="mt-3 text-sm leading-relaxed text-brand-700">已登記，付費版上線會寄到你的信箱。</p>
          </div>

          <div class="mt-5 flex flex-wrap gap-x-4 gap-y-1">
            <a href="/tools/income-tax-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">綜合所得稅試算（全部所得一起算）→</a>
            <a href="/tools/salary-calculator" class="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-700 underline-offset-4 hover:underline">薪資實拿（兼職薪資扣多少）→</a>
          </div>

          <p class="mt-4 text-xs leading-relaxed text-ink-400">本工具為估算工具，非稅務建議。費用率依財政部 114 年度執行業務者費用標準；綜所稅以單身／已婚標準扣除額估算，未計列舉扣除、股利、基本所得額與書面審核等情形。正式申報金額以國稅局系統與專業人士意見為準。</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  FREELANCE_PROFESSIONS,
  SAMPLE_WITHHOLDING,
  buildSampleTransactions,
  calculateFreelanceTax,
  decodeCsvBytes,
  estimateWithholding,
  getProfession,
  parseCsvText,
  rowsBucket,
  rowsToTransactions,
  summarizeTransactions,
  type BankTransaction,
  type CsvColumnMapping,
  type TransactionCategory,
} from '../../utils/calculators/freelanceTax';
import type { FilingStatus } from '../../data/calculators/taiwanIncomeTax';
import { shareOrOpenFile } from '../../utils/shareFile';

const FORM_RESPONSE_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScR2QjcExZzLnWnY1HWs5GkMwbHzMSiSOE5KCf6SD_G8s3a_A/formResponse';
const FORM_EMAIL_ENTRY = 'entry.1296590456';
const STORAGE_KEY = 'taicalc-freelance-tax-v1';

const track = (eventName: string, params?: Record<string, string | number | boolean>) => {
  const fn = (window as unknown as { taicalcTrackEvent?: (n: string, p?: Record<string, string | number | boolean>) => void }).taicalcTrackEvent;
  fn?.(eventName, params);
};

const fmtMoney = (value: number): string => `$${Math.round(value).toLocaleString('zh-TW')}`;
const fmtSigned = (value: number): string => (value < 0 ? `−$${Math.abs(Math.round(value)).toLocaleString('zh-TW')}` : fmtMoney(value));

const professionId = ref('programmer');
const customRate = ref(20);
const filingStatus = ref<FilingStatus>('single');
const dependents = ref(0);
const salaryIncome = ref(0);
const otherIncome = ref(0);
const withholdingTax = ref(0);
// 已扣繳不可為負：打字可越過 min=0，計算與顯示一律箝制為 ≥0
const safeWithholding = computed(() => Math.max(0, Number(withholdingTax.value) || 0));
const singlePayment = ref(100000);
const nhiExempt = ref(false);
const selectedYear = ref('all');
const manualIncome = ref(0);
const manualExpenses = ref(0);
const manualOverride = ref(false);

const transactions = ref<BankTransaction[]>([]);
const dataSource = ref<'none' | 'csv' | 'sample'>('none');
const showPaste = ref(false);
const pasteText = ref('');
const importError = ref('');
const pending = ref<{ headers: string[]; rows: string[][]; mapping: CsvColumnMapping } | null>(null);

const email = ref('');
const emailState = ref<'idle' | 'sending' | 'done' | 'error'>('idle');

const profession = computed(() => getProfession(professionId.value));
const effectiveRate = computed(() =>
  profession.value.expenseRate !== null
    ? profession.value.expenseRate
    : Math.min(100, Math.max(0, Number(customRate.value) || 0)) / 100,
);

const availableYears = computed(() => {
  const years = new Set<string>();
  for (const tx of transactions.value) {
    const match = tx.date.match(/^(\d{4})-/);
    if (match) years.add(match[1]);
  }
  return [...years].sort();
});
const visibleTransactions = computed(() =>
  selectedYear.value === 'all'
    ? transactions.value
    : transactions.value.filter((tx) => tx.date.startsWith(`${selectedYear.value}-`)),
);
const zeroAmountCount = computed(() => visibleTransactions.value.filter((tx) => tx.amount === 0).length);

const summary = computed(() => summarizeTransactions(visibleTransactions.value));
const categoryRows = computed(() =>
  (Object.keys(CATEGORY_LABELS) as TransactionCategory[])
    .map((key) => ({ key, label: CATEGORY_LABELS[key], total: summary.value.byCategory[key] }))
    .filter((row) => row.total > 0),
);

const result = computed(() => calculateFreelanceTax({
  grossIncome: Number(manualIncome.value) || 0,
  actualExpenses: Number(manualExpenses.value) || 0,
  expenseRate: effectiveRate.value,
  isManuscript: profession.value.isManuscript === true,
  filingStatus: filingStatus.value,
  dependents: Number(dependents.value) || 0,
  salaryIncome: Number(salaryIncome.value) || 0,
  otherIncome: Number(otherIncome.value) || 0,
  withholdingTax: safeWithholding.value,
}));

const hasIncome = computed(() => (Number(manualIncome.value) || 0) > 0);
const conclusionSentence = computed(() => {
  if (result.value.betterMethod === 'actual') return '設帳核實比費用率推計省';
  if (result.value.betterMethod === 'rate') return '費用率推計比設帳核實省';
  return '兩種算法稅額相同';
});
const settlementLabel = computed(() =>
  result.value.settlementKind === 'refund' ? '預估退稅' : result.value.settlementKind === 'pay' ? '預估補稅' : '預估不補不退',
);
const singleEstimate = computed(() => estimateWithholding(Number(singlePayment.value) || 0));
// 補充保費免扣：專技自行執業者、職業工會投保者之執行業務收入
// （補充保險費辦法第 4 條第 2 項第 3 款，受領前出示投保證明）。
const singlePremium = computed(() => (nhiExempt.value ? 0 : singleEstimate.value.supplementaryPremium));
const dataSourceLabel = computed(() =>
  dataSource.value === 'sample' ? '範例資料（假資料）' : dataSource.value === 'csv' ? '已匯入明細' : '',
);

const syncTotalsFromTransactions = () => {
  manualIncome.value = summary.value.incomeTotal;
  manualExpenses.value = summary.value.expenseTotal;
  manualOverride.value = false;
};

watch(summary, () => {
  if (transactions.value.length && !manualOverride.value) syncTotalsFromTransactions();
});

const prepareImport = (text: string, method: 'upload' | 'paste') => {
  importError.value = '';
  const parsed = parseCsvText(text);
  if (parsed.rows.length === 0) {
    importError.value = '讀不到資料列，請確認明細有表頭與交易列，或改用貼上文字。';
    return;
  }
  pending.value = { headers: parsed.headers, rows: parsed.rows, mapping: { ...parsed.mapping } };
  track('freelance_paste_or_upload', {
    tool_path: '/tools/freelance-tax-calculator',
    method,
  });
};

const importFromText = (text: string) => {
  if (!text.trim()) {
    importError.value = '請先貼上明細內容。';
    return;
  }
  prepareImport(text, 'paste');
};

const onFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const buffer = await file.arrayBuffer();
    prepareImport(decodeCsvBytes(new Uint8Array(buffer)), 'upload');
  } catch {
    importError.value = '檔案讀取失敗，請確認是 CSV 檔後再試一次。';
  }
};

const confirmImport = () => {
  if (!pending.value) return;
  transactions.value = rowsToTransactions(pending.value.rows, pending.value.mapping);
  selectedYear.value = 'all';
  dataSource.value = 'csv';
  pending.value = null;
  manualOverride.value = false;
  syncTotalsFromTransactions();
  track('freelance_mapping_done', { tool_path: '/tools/freelance-tax-calculator' });
  track('freelance_rows_bucket', {
    tool_path: '/tools/freelance-tax-calculator',
    bucket: rowsBucket(transactions.value.length),
  });
};

const loadSample = () => {
  transactions.value = buildSampleTransactions();
  selectedYear.value = 'all';
  dataSource.value = 'sample';
  professionId.value = 'programmer';
  withholdingTax.value = SAMPLE_WITHHOLDING;
  manualOverride.value = false;
  syncTotalsFromTransactions();
  track('freelance_paste_or_upload', {
    tool_path: '/tools/freelance-tax-calculator',
    method: 'sample',
  });
  track('freelance_rows_bucket', {
    tool_path: '/tools/freelance-tax-calculator',
    bucket: rowsBucket(transactions.value.length),
  });
};

const onCategoryChange = (tx: BankTransaction, event: Event) => {
  const value = (event.target as HTMLSelectElement).value as TransactionCategory;
  tx.category = value;
  tx.reason = null;
};

// 付費意願登記事件（30 天判準「付費意願 ≥50」量測點；email 表單送出與表單連結點擊皆送，GA4 以使用者數去重）
const trackIntentRegister = (method: string) => {
  track('freelance_intent_register', {
    page: '/tools/freelance-tax-calculator',
    tool_path: '/tools/freelance-tax-calculator',
    method,
  });
};

const submitEmail = async () => {
  const value = email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    emailState.value = 'error';
    return;
  }
  emailState.value = 'sending';
  try {
    const body = new URLSearchParams({ [FORM_EMAIL_ENTRY]: value });
    await fetch(FORM_RESPONSE_URL, { method: 'POST', mode: 'no-cors', body });
    emailState.value = 'done';
    trackIntentRegister('email_form');
    track('freelance_paid_intent', { tool_path: '/tools/freelance-tax-calculator' });
  } catch {
    emailState.value = 'error';
  }
};

// 完成試算事件：收入 > 0 且結果簽章改變時送出（每種結果只送一次）
const lastSignature = ref('');
watch(result, (value) => {
  if (!hasIncome.value) return;
  const signature = `${value.payableTax}|${value.taxDifference}|${value.netSettlement}`;
  if (signature === lastSignature.value) return;
  lastSignature.value = signature;
  track('freelance_calc_complete', {
    tool_path: '/tools/freelance-tax-calculator',
    better_method: value.betterMethod,
    has_transactions: transactions.value.length > 0,
  });
});

// 本機儲存
const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      professionId: professionId.value,
      customRate: customRate.value,
      filingStatus: filingStatus.value,
      dependents: dependents.value,
      salaryIncome: salaryIncome.value,
      otherIncome: otherIncome.value,
      withholdingTax: withholdingTax.value,
      manualIncome: manualIncome.value,
      manualExpenses: manualExpenses.value,
      manualOverride: manualOverride.value,
      transactions: transactions.value,
      dataSource: dataSource.value,
    }));
  } catch {
    // 儲存空間不足時靜默略過，不影響試算
  }
};

watch(
  [professionId, customRate, filingStatus, dependents, salaryIncome, otherIncome, withholdingTax, manualIncome, manualExpenses, manualOverride, transactions, dataSource],
  () => persist(),
  { deep: true },
);

onMounted(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    if (typeof saved.professionId === 'string') professionId.value = saved.professionId;
    if (typeof saved.customRate === 'number') customRate.value = saved.customRate;
    if (saved.filingStatus === 'married' || saved.filingStatus === 'single') filingStatus.value = saved.filingStatus;
    if (typeof saved.dependents === 'number') dependents.value = saved.dependents;
    if (typeof saved.salaryIncome === 'number') salaryIncome.value = saved.salaryIncome;
    if (typeof saved.otherIncome === 'number') otherIncome.value = saved.otherIncome;
    if (typeof saved.withholdingTax === 'number') withholdingTax.value = saved.withholdingTax;
    if (typeof saved.manualIncome === 'number') manualIncome.value = saved.manualIncome;
    if (typeof saved.manualExpenses === 'number') manualExpenses.value = saved.manualExpenses;
    if (typeof saved.manualOverride === 'boolean') manualOverride.value = saved.manualOverride;
    if (Array.isArray(saved.transactions)) transactions.value = saved.transactions as BankTransaction[];
    if (saved.dataSource === 'csv' || saved.dataSource === 'sample') dataSource.value = saved.dataSource;
  } catch {
    // 備份損壞時忽略，從空白開始
  }
});

const exportStatus = ref('');
const exportBackup = async () => {
  const blob = new Blob([localStorage.getItem(STORAGE_KEY) ?? '{}'], { type: 'application/json' });
  const result = await shareOrOpenFile(blob, 'taicalc-freelance-tax-backup.json');
  if (result === 'cancelled') return;
  exportStatus.value = result;
  setTimeout(() => { exportStatus.value = ''; }, 3000);
};

const onBackupChange = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    JSON.parse(text);
    localStorage.setItem(STORAGE_KEY, text);
    window.location.reload();
  } catch {
    importError.value = '備份檔格式不正確，請確認是本工具匯出的 JSON。';
  }
};

const clearData = () => {
  localStorage.removeItem(STORAGE_KEY);
  transactions.value = [];
  dataSource.value = 'none';
  manualIncome.value = 0;
  manualExpenses.value = 0;
  manualOverride.value = false;
  withholdingTax.value = 0;
  salaryIncome.value = 0;
  otherIncome.value = 0;
  dependents.value = 0;
  pending.value = null;
  importError.value = '';
};
</script>
