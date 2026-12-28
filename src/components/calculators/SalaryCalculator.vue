<template>
    <div class="calculator-shell">

        <p class="text-sm text-ink-600 mb-3">月薪 5 萬、無勞退自提，每月實拿 <strong class="text-ink-800">48,070 元</strong>（勞保 1,145 元、健保 785 元）。輸入你的月薪，立刻算自己的實拿。</p>

        <!-- 上次輸入（共用元件 LastInputNote，第一層第 14 項）：只有還原到上次輸入時顯示 -->
        <LastInputNote v-if="remembered" :summary="remembered.summary" :rate-changed="remembered.rateChanged" :rate-year="PARAM_YEAR" @clear="clearRememberedInputs" />

        <div class="calc-two-col">
        <!-- 輸入卡片 -->
        <div class="card-surface p-5">
            <!-- 模式切換 -->
            <div class="seg-control mb-5">
                <button type="button" :aria-pressed="mode === 'single'" @click="mode = 'single'" :class="['seg-btn', mode === 'single' ? 'seg-btn-active' : '']">單一薪資</button>
                <button type="button" :aria-pressed="mode === 'compare'" @click="mode = 'compare'" :class="['seg-btn', mode === 'compare' ? 'seg-btn-active' : '']">比較 Offer</button>
            </div>

            <div class="grid gap-5" :class="mode === 'compare' ? 'grid-cols-1 sm:grid-cols-2' : ''">
                <!-- A 方案 -->
                <div class="space-y-4">
                    <div v-if="mode === 'compare'" class="text-xs font-medium text-ink-400 uppercase tracking-widest pb-1 border-b border-paper-300">方案 A（現職）</div>
                    <div>
                        <label for="salaryA" class="block text-xs font-medium text-ink-400 mb-1.5">月薪（NT$）</label>
                        <input id="salaryA" type="text" inputmode="decimal" v-model="salary" class="input-clean text-xl font-semibold tabular-nums" placeholder="50,000">
                        <div class="quick-chips" role="group" aria-label="月薪快速選">
                            <button v-for="v in [30900, 40000, 50000, 60000]" :key="v" type="button" class="quick-chip" :aria-pressed="salary === v" @click="salary = v">{{ v.toLocaleString() }}</button>
                        </div>
                    </div>
                    <div>
                        <label for="bonusA" class="block text-xs font-medium text-ink-400 mb-1.5">年終獎金（月數）</label>
                        <input id="bonusA" type="text" inputmode="decimal" v-model.number="bonus" step="0.5" min="0" max="12" class="input-clean" placeholder="2">
                    </div>
                    <div>
                        <span class="block text-xs font-medium text-ink-400 mb-1.5">勞退自提比例</span>
                        <div class="grid grid-cols-4 gap-1.5">
                            <button v-for="n in [0, 2, 4, 6]" :key="n" @click="pension = n" :aria-pressed="pension === n"
                                :class="['min-h-[44px] min-w-[44px] px-2 py-1 text-sm font-medium transition-colors',
                                    pension === n
                                        ? 'text-ink-800 font-bold border-b-2 border-[#A58436]'
                                        : 'text-ink-500 hover:text-ink-700']">
                                {{ n }}%
                            </button>
                        </div>
                    </div>
                    <div>
                        <span class="block text-xs font-medium text-ink-400 mb-1.5">健保眷屬人數</span>
                        <div class="grid grid-cols-4 gap-1.5">
                            <button v-for="n in [0, 1, 2, 3]" :key="n" @click="healthDependents = n" :aria-pressed="healthDependents === n"
                                :class="['min-h-[44px] min-w-[44px] px-2 py-1 text-sm font-medium transition-colors',
                                    healthDependents === n
                                        ? 'text-ink-800 font-bold border-b-2 border-[#A58436]'
                                        : 'text-ink-500 hover:text-ink-700']">
                                {{ n }} 人
                            </button>
                        </div>
                        <p class="text-[11px] text-ink-400 mt-1.5">依附你投保的眷屬，每人健保費與本人同額；3 人以上以 3 人計。</p>
                    </div>
                </div>

                <!-- B 方案 -->
                <div v-if="mode === 'compare'" class="space-y-4 sm:border-l sm:border-paper-300 sm:pl-5">
                    <div class="text-xs font-medium text-[#075985] uppercase tracking-widest pb-1 border-b border-paper-300">方案 B（新 Offer）</div>
                    <div>
                        <label for="salaryB" class="block text-xs font-medium text-ink-400 mb-1.5">月薪（NT$）</label>
                        <input id="salaryB" type="text" inputmode="decimal" v-model="salaryB" class="input-clean text-xl font-semibold tabular-nums" placeholder="50,000">
                    </div>
                    <div>
                        <label for="bonusB" class="block text-xs font-medium text-ink-400 mb-1.5">年終獎金（月數）</label>
                        <input id="bonusB" type="text" inputmode="decimal" v-model.number="bonusB" step="0.5" min="0" max="12" class="input-clean" placeholder="1">
                    </div>
                    <div>
                        <span class="block text-xs font-medium text-ink-400 mb-1.5">勞退自提比例</span>
                        <div class="grid grid-cols-4 gap-1.5">
                            <button v-for="n in [0, 2, 4, 6]" :key="n" @click="pensionB = n" :aria-pressed="pensionB === n"
                                :class="['min-h-[44px] min-w-[44px] px-2 py-1 text-sm font-medium transition-colors',
                                    pensionB === n
                                        ? 'text-ink-800 font-bold border-b-2 border-[#A58436]'
                                        : 'text-ink-500 hover:text-ink-700']">
                                {{ n }}%
                            </button>
                        </div>
                    </div>
                    <div>
                        <span class="block text-xs font-medium text-ink-400 mb-1.5">健保眷屬人數</span>
                        <div class="grid grid-cols-4 gap-1.5">
                            <button v-for="n in [0, 1, 2, 3]" :key="n" @click="healthDependentsB = n" :aria-pressed="healthDependentsB === n"
                                :class="['min-h-[44px] min-w-[44px] px-2 py-1 text-sm font-medium transition-colors',
                                    healthDependentsB === n
                                        ? 'text-ink-800 font-bold border-b-2 border-[#A58436]'
                                        : 'text-ink-500 hover:text-ink-700']">
                                {{ n }} 人
                            </button>
                        </div>
                        <p class="text-[11px] text-ink-400 mt-1.5">依附你投保的眷屬，每人健保費與本人同額；3 人以上以 3 人計。</p>
                    </div>
                </div>
            </div>

            <div class="mt-5 pt-4 border-t border-paper-300">
                <label for="monthlyExpense" class="block text-xs font-medium text-ink-400 mb-1.5">每月固定支出（NT$）</label>
                <input id="monthlyExpense" type="text" inputmode="decimal" v-model="monthlyExpense" class="input-clean" placeholder="20,000">
                <p class="text-[11px] text-ink-400 mt-1.5">用來估算每月可存金額與緊急預備金目標。</p>
            </div>
        </div>

        <!-- ── 單一模式結果 ── -->
        <div v-if="mode === 'single'" id="salary-result" class="calc-result-col">
            <!-- 主要數字（收據式） -->
            <div class="receipt-card">
                <div class="receipt-head">
                    <p class="receipt-title">每月實拿</p>
                    <span class="data-pill !px-2.5 !py-1 text-brand-700 bg-brand-50 border-brand-200">月薪實拿</span>
                </div>
                <hr class="receipt-divider" />
                <div class="flex items-start justify-between mb-5">
                    <div>
                        <p class="stat-value-lg" aria-live="polite">
                            <span class="text-2xl text-ink-400 font-light mr-1">$</span>{{ monthlyNet.toLocaleString() }}
                        </p>
                    </div>
                    <div class="flex flex-col items-end gap-2">
                        <div class="text-right">
                            <p class="stat-label">整年總共（含年終）</p>
                            <p class="stat-value-md text-ink-500">${{ yearlyNet.toLocaleString() }}</p>
                            <p class="text-xs text-ink-400 mt-0.5">≈ {{ (yearlyNet / 10000).toFixed(1) }} 萬</p>
                        </div>
                    </div>
                </div>

                <!-- 判斷句＋假設（2026-12-21 設計課）：大數字旁一句白話判斷，心算替客人做完 -->
                <div v-if="salary > 0" class="border-t border-paper-300 pt-3 mb-4">
                    <p class="text-[17px] leading-snug font-bold text-ink-800">月薪 ${{ salary.toLocaleString() }}，共扣 ${{ totalDeduction.toLocaleString() }}，約佔薪水 {{ deductionPct.toFixed(1) }}%。</p>
                    <p class="text-[13px] text-ink-500 mt-1">假設：{{ PARAM_YEAR }} 費率、{{ healthDependents > 0 ? `健保眷屬 ${healthDependents} 人` : '健保無眷屬' }}、勞退自提 {{ pension }}%。</p>
                </div>

                <!-- 結果分享（共用元件 ResultShare）：舊「分享結果」鈕只貼不帶參數的連結，
                     改為三顆鈕——複製 LINE 摘要／複製 Threads 版／複製結果連結（含輸入參數） -->
                <ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
                <p class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>

                <!-- 甜甜圈圖 -->
                <div class="h-44 relative mb-5 mt-4">
                    <canvas ref="donutChartRef" role="img" aria-label="薪資組成圖"></canvas>
                </div>

                <!-- 明細 4 格 -->
                <div class="grid grid-cols-2 gap-2">
                    <div class="bg-red-50 rounded-xl p-3">
                        <p class="text-xs text-red-700 mb-0.5">勞保費（自付／月）</p>
                        <p class="text-base font-semibold text-red-600 tabular-nums">{{ fmtNeg(laborIns) }}</p>
                    </div>
                    <div class="bg-red-50 rounded-xl p-3">
                        <p class="text-xs text-red-700 mb-0.5">健保費（自付／月）<span v-if="res.healthDependents > 0">，含眷屬 {{ res.healthDependents }} 人</span></p>
                        <p class="text-base font-semibold text-red-600 tabular-nums">{{ fmtNeg(healthIns) }}</p>
                    </div>
                    <div class="bg-amber-50 rounded-xl p-3">
                        <p class="text-xs text-amber-700 mb-0.5">勞退自提／月</p>
                        <p class="text-base font-semibold text-amber-600 tabular-nums">{{ fmtNeg(pensionSelf) }}</p>
                    </div>
                    <div class="bg-green-50 rounded-xl p-3">
                        <p class="text-xs text-green-700 mb-0.5">年省所得稅</p>
                        <p class="text-base font-semibold text-green-600 tabular-nums">+ {{ actualTaxSave.toLocaleString() }}</p>
                        <p class="text-[11px] text-green-700/80 mt-0.5">依下方稅務試算實算（無自提稅額－有自提稅額）</p>
                    </div>
                </div>
                <p v-if="salary > 0 && salary < MINIMUM_WAGE" class="text-[11px] font-medium text-red-700 mt-2">月薪低於基本工資 {{ MINIMUM_WAGE.toLocaleString() }} 元：保費以最低投保級距計算，實拿可能低於月薪；部分工時投保級距不同，請以投保單位申報為準。</p>
                <p v-if="!(salary > 0)" class="text-[11px] font-medium text-red-700 mt-2">月薪填 0 時保費以 0 顯示；實際投保以最低級距 {{ MINIMUM_WAGE.toLocaleString() }} 元起算，請填實際月薪試算。</p>
                <p class="text-[11px] text-ink-400 mt-2">每月實拿為扣勞健保後、未扣年度所得稅、不含年終；勞保以投保薪資 $ {{ res.laborGrade.toLocaleString() }} 計、健保以投保金額 $ {{ res.healthGrade.toLocaleString() }} 計<span v-if="res.healthDependents > 0">（本人＋眷屬 {{ res.healthDependents }} 人，每人 $ {{ res.healthPerPerson.toLocaleString() }}）</span>、勞退自提按提繳工資 $ {{ res.pensionBasis.toLocaleString() }} 計（級距制，故與月薪不一定相同）。</p>

                <SnapshotButton
                    tool-name="薪資實拿試算"
                    :href="restoreHref"
                    :input-summary="inputSummary"
                    :metrics="snapshotMetrics"
                />
                <ResultExplainShare
                    tool-name="薪資實拿試算"
                    :input-summary="inputSummary"
                    :metrics="snapshotMetrics"
                    formula="每月實拿＝月薪－勞保自付－健保自付（含眷屬）－勞退自提；保費先對到投保級距，再乘費率與自付比例。"
                    :assumptions="['未扣年度所得稅，年終另外算；勞退自提不算進每月實拿，但會進你的退休專戶。', '眷屬健保費每人與本人同額，最多以 3 人計。']"
                    source-label="勞保局（投保薪資分級表）"
                    source-href="https://www.bli.gov.tw/0108700.html"
                    source-note="健保費率與投保金額以健保署公告為準"
                />
            </div>

            <!-- 同齡薪資中位數對照（一行，不做排行榜） -->
            <div class="mt-5 pt-4 border-t border-paper-300">
                <p class="text-sm font-medium text-ink-600 mb-2">想對照同齡薪水嗎？選你的年齡區間</p>
                <div class="grid grid-cols-3 gap-1.5" role="group" aria-label="年齡區間">
                    <button v-for="g in SALARY_MEDIAN_AGE_GROUPS" :key="g.id" type="button"
                        @click="ageGroup = ageGroup === g.id ? null : g.id"
                        :aria-pressed="ageGroup === g.id"
                        :class="['min-h-[44px] px-2 py-1 text-sm transition-colors',
                            ageGroup === g.id
                                ? 'text-ink-800 font-bold border-b-2 border-[#A58436]'
                                : 'text-ink-500 hover:text-ink-700']">
                        {{ g.label }}
                    </button>
                </div>
                <p v-if="medianLine" class="text-sm text-ink-600 leading-relaxed mt-3">{{ medianLine }}</p>
                <p v-if="medianLine" class="text-[11px] text-ink-400 mt-1.5">資料：主計總處 {{ SALARY_MEDIAN_YEAR }} 年工業及服務業受僱員工全年總薪資中位數，全體受僱員工、不分行業；全年總薪資含年終與獎金，月均＝年薪÷12。中位數是排中間的那一個人，不是平均數。</p>
            </div>
        </div>

        <div v-if="mode === 'single'" class="space-y-4">
            <!-- 116 年對照：同月薪即時重算，逐項差額 -->
            <Compare2027Table
                v-model:salary="salary"
                :title="compare2027Title"
                :lead="compare2027Lead"
                :rows="compare2027Rows"
                :footnote="compare2027Footnote"
                :diff-monthly="res2027.mNet - res.mNet"
                :bar2026="res.mNet"
                :bar2027="res2027.mNet"
                bar-caption="每月實拿對照。"
                :break-even="compare2027BreakEven"
                :median-line="compare2027MedianLine"
                :share-text="compare2027ShareText"
                :share-url="shareUrl"
                :next-links="compare2027NextLinks"
            />

            <!-- 六個薪資級距實拿對照 -->
            <div class="card-surface p-5">
                <h3 class="text-sm font-medium text-ink-600 mb-2">六個薪資級距實拿對照（{{ PARAM_YEAR }} 年，月）</h3>
                <p class="text-xs text-ink-500 leading-relaxed mb-3">下表以本工具公式實算：勞保費率 {{ (LABOR_INSURANCE_RATE * 100).toFixed(1) }}%（勞工負擔 20%）、健保費率 {{ (HEALTH_INSURANCE_RATE * 100).toFixed(2) }}%（勞工負擔 30%）、勞保投保薪資上限 {{ LABOR_INSURANCE_MAX.toLocaleString() }} 元。勞保費依勞保局分擔表、將勞保與就業保險分開四捨五入再相加。實拿為月薪扣勞健保及勞退自提後的金額，尚未計入年度綜合所得稅結算。</p>
                <div class="overflow-x-auto">
                    <table class="w-full text-sm border-collapse">
                        <thead>
                            <tr class="border-b border-paper-300 text-left text-ink-400">
                                <th class="py-2 pr-3 font-medium whitespace-nowrap">月薪</th>
                                <th class="py-2 pr-3 font-medium whitespace-nowrap">勞保費</th>
                                <th class="py-2 pr-3 font-medium whitespace-nowrap">健保費</th>
                                <th class="py-2 pr-3 font-medium whitespace-nowrap">實拿（無自提）</th>
                                <th class="py-2 font-medium whitespace-nowrap">實拿（自提 6%）</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-paper-200 text-ink-600 tabular-nums">
                            <tr v-for="row in tierRows" :key="row.salary">
                                <td class="py-2 pr-3 whitespace-nowrap">{{ row.salary.toLocaleString() }} 元</td>
                                <td class="py-2 pr-3 whitespace-nowrap">{{ row.labor.toLocaleString() }} 元</td>
                                <td class="py-2 pr-3 whitespace-nowrap">{{ row.health.toLocaleString() }} 元</td>
                                <td class="py-2 pr-3 whitespace-nowrap">{{ row.net0.toLocaleString() }} 元</td>
                                <td class="py-2 whitespace-nowrap">{{ row.net6.toLocaleString() }} 元</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="text-xs text-ink-500 leading-relaxed mt-3">看得出一個關鍵轉折：月薪 50,000 元與 60,000 元的勞保費同為 {{ tierRows[2].labor.toLocaleString() }} 元，因為勞保投保薪資已到頂。談薪水時，超過 {{ LABOR_INSURANCE_MAX.toLocaleString() }} 元的部分不再被勞保多扣，是實拿增加較快的區間。</p>
                <p class="text-xs text-ink-500 leading-relaxed mt-3">想比較兩個 Offer？切到上方「比較 Offer」：方案 A 填目前工作，方案 B 填新工作，工具會算每月實拿差、年薪差與轉職回本時間。</p>
            </div>

            <!-- 雇主成本視角 -->
            <div class="card-surface p-5">
                <h3 class="text-sm font-medium text-ink-600 mb-4">雇主視角：實際人力成本</h3>
                <div class="grid grid-cols-3 gap-3 text-center">
                    <div>
                        <p class="stat-label">月薪</p>
                        <p class="text-base font-semibold text-ink-700 tabular-nums whitespace-nowrap">${{ (salary || 0).toLocaleString() }}</p>
                    </div>
                    <div>
                        <p class="stat-label">公司多付</p>
                        <p class="text-base font-semibold text-red-700 tabular-nums whitespace-nowrap">+ {{ employerCost.toLocaleString() }}</p>
                    </div>
                    <div>
                        <p class="stat-label">總成本</p>
                        <p class="text-base font-semibold text-ink-800 tabular-nums whitespace-nowrap">${{ totalCost.toLocaleString() }}</p>
                    </div>
                </div>
                <p class="note-box mt-3">雇主每月額外負擔：勞保＋就保 70%、健保 60%（以平均眷口 0.56 人計，本人加平均眷屬合計 1.56 人）、勞退 6%。</p>
            </div>

        <!-- 可存金額與緊急預備金 -->
        <div class="card-surface p-5">
            <h3 class="text-sm font-medium text-ink-600 mb-4">每月可存＋預備金</h3>
                <div class="grid grid-cols-2 gap-3">
                    <div class="bg-paper-100 rounded-xl p-3">
                        <p class="text-xs text-ink-400 mb-0.5">每月固定支出</p>
                        <p class="text-base font-semibold text-ink-700 tabular-nums">$ {{ (monthlyExpense || 0).toLocaleString() }}</p>
                    </div>
                    <div class="rounded-xl p-3" :class="monthlyDisposable >= 0 ? 'bg-green-50' : 'bg-red-50'">
                        <p class="text-xs mb-0.5" :class="monthlyDisposable >= 0 ? 'text-green-700' : 'text-red-700'">
                            {{ monthlyDisposable >= 0 ? '每月可存' : '每月赤字' }}
                        </p>
                        <p class="text-base font-semibold tabular-nums" :class="monthlyDisposable >= 0 ? 'text-green-600' : 'text-red-600'">
                            {{ monthlyDisposable >= 0 ? '+' : '−' }} {{ Math.abs(monthlyDisposable).toLocaleString() }}
                        </p>
                        <p v-if="monthlyNet > 0" class="text-[11px] text-ink-400 mt-0.5">存錢率 {{ Math.max(0, savingsRate).toFixed(0) }}%</p>
                    </div>
                </div>

                <div class="mt-4">
                    <div v-if="emergencyFund" class="grid grid-cols-3 gap-2 text-center text-xs">
                        <div class="py-2">
                            <p class="text-ink-400">3 個月預備金</p>
                            <p class="text-sm font-semibold text-ink-700">{{ emergencyFund.m3 }} 個月</p>
                        </div>
                        <div class="py-2">
                            <p class="text-ink-400">6 個月預備金</p>
                            <p class="text-sm font-semibold text-ink-700">{{ emergencyFund.m6 }} 個月</p>
                        </div>
                        <div class="py-2">
                            <p class="text-ink-400">12 個月預備金</p>
                            <p class="text-sm font-semibold text-ink-700">{{ emergencyFund.m12 }} 個月</p>
                        </div>
                    </div>
                    <p v-else-if="(monthlyExpense || 0) <= 0" class="text-xs text-ink-400">尚未輸入每月固定支出，輸入後即可估算存滿預備金需要的時間。</p>
                    <p v-else class="text-xs text-ink-400">目前支出高於實領，先降低支出或提升收入，才能建立安全墊。</p>
                </div>
            </div>

            <!-- 稅後年薪與目標 -->
            <div class="card-surface p-5">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-sm font-medium text-ink-600">扣稅後年薪與存錢目標</h3>
                    <span class="text-[11px] text-ink-400">以標準扣除估算</span>
                </div>

                <div class="grid grid-cols-2 gap-3 mb-4">
                    <div>
                        <label for="fld-da8c6ae3" class="block text-xs font-medium text-ink-400 mb-1.5">報稅狀態</label>
                        <select id="fld-da8c6ae3" v-model="taxFilingStatus" class="input-clean-sm">
                            <option value="single">單身</option>
                            <option value="married">已婚合併</option>
                        </select>
                    </div>
                    <div>
                        <label for="fld-3aaf1fbd" class="block text-xs font-medium text-ink-400 mb-1.5">扶養人數</label>
                        <input id="fld-3aaf1fbd" type="text" inputmode="decimal" v-model.number="taxDependents" class="input-clean-sm" min="0" max="10" />
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                    <div class="bg-paper-100 rounded-xl p-3">
                        <p class="text-xs text-ink-400 mb-0.5">扣完稅一年領多少（含年終）</p>
                        <p class="text-base font-semibold text-ink-700 tabular-nums">$ {{ estimatedAfterTaxAnnual.toLocaleString() }}</p>
                        <p class="text-[11px] text-ink-400 mt-0.5">要繳的稅大概 $ {{ estimatedIncomeTax.toLocaleString() }}</p>
                    </div>
                    <div class="p-3">
                        <p class="text-xs text-ink-400 mb-0.5">平均每月實拿（扣稅後、含年終）</p>
                        <p class="text-base font-semibold text-ink-700 tabular-nums whitespace-nowrap">${{ Math.round(estimatedAfterTaxAnnual / 12).toLocaleString() }}</p>
                    </div>
                </div>

                <div class="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <div v-for="g in savingsGoals" :key="g.amount" class="py-2">
                        <p class="text-ink-400 whitespace-nowrap">{{ g.label }}</p>
                        <p class="text-sm font-semibold text-ink-700 whitespace-nowrap">{{ g.months }}</p>
                    </div>
                </div>
                <p class="text-[11px] text-ink-400 mt-2">目標以「每月可存」估算，實際仍依個人狀況調整。</p>
            </div>

            <!-- 5年預測 -->
            <div class="card-surface p-5">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-sm font-medium text-ink-600">5 年薪資預測</h3>
                    <div class="flex items-center gap-3 text-xs text-ink-400">
                        <label class="flex items-center gap-1">
                            調薪
                            <input type="text" inputmode="decimal" v-model.number="raiseRate" step="0.5" aria-label="每年調薪幅度"
                                class="w-16 input-clean-sm text-center px-2 py-1 text-base">%
                        </label>
                        <label class="flex items-center gap-1">
                            通膨
                            <input type="text" inputmode="decimal" v-model.number="inflationRate" step="0.5" aria-label="通膨率"
                                class="w-16 input-clean-sm text-center px-2 py-1 text-base">%
                        </label>
                    </div>
                </div>
                <div class="h-44 relative mb-4">
                    <canvas ref="lineChartRef" role="img" aria-label="薪資五年預測圖"></canvas>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-xs">
                        <thead>
                            <tr class="text-ink-400 border-b border-paper-300">
                                <th class="text-left py-2 font-medium">年份</th>
                                <th class="text-right py-2 font-medium whitespace-nowrap">年實拿</th>
                                <th class="text-right py-2 font-medium whitespace-nowrap">折現值</th>
                                <th class="text-right py-2 font-medium">實質成長</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(row, i) in forecast" :key="i" class="border-b border-paper-200">
                                <td class="py-2 text-ink-400">{{ PARAM_YEAR + i }}</td>
                                <td class="py-2 text-right tabular-nums text-ink-600 whitespace-nowrap">${{ row.nominal.toLocaleString() }}</td>
                                <td class="py-2 text-right tabular-nums whitespace-nowrap"
                                    :class="row.real < row.nominal ? 'text-amber-600' : 'text-green-600'">
                                    ${{ row.real.toLocaleString() }}
                                </td>
                                <td class="py-2 text-right"
                                    :class="row.growth.startsWith('+') ? 'text-green-600' : 'text-ink-400'">
                                    {{ row.growth }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="text-[11px] text-ink-400 mt-2">本表為扣勞健保後的整年實拿，未扣年度所得稅；扣完稅請看上方「扣完稅一年領多少」。「折現值」以首年為基準；「實質成長」為扣除通膨後的購買力變化。</p>
            </div>
        </div>

        </div>

        <!-- ── 比較模式結果 ── -->
        <div v-if="mode === 'compare'" class="card-surface p-5">
            <!-- 差異標語 -->
            <div v-if="monthlyNetB !== monthlyNet" class="flex justify-center mb-5">
                <span :class="['px-3 py-1 rounded-full text-sm font-medium',
                    monthlyNetB > monthlyNet ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600']">
                    B 方案每月
                    {{ monthlyNetB > monthlyNet ? '多拿' : '少拿' }}
                    $ {{ Math.abs(monthlyNetB - monthlyNet).toLocaleString() }}
                </span>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <!-- 方案 A -->
                <div class="text-center">
                    <p class="text-xs text-ink-400 mb-1">方案 A（現職）</p>
                    <p class="text-2xl font-semibold text-ink-700 tabular-nums whitespace-nowrap">${{ monthlyNet.toLocaleString() }}</p>
                    <p class="text-xs text-ink-400 mt-2">年薪 {{ (yearlyNet / 10000).toFixed(1) }} 萬</p>
                    <div class="space-y-1 mt-3 text-xs text-ink-400">
                        <div class="flex justify-between">
                            <span>勞保</span><span>{{ fmtNeg(laborIns) }}</span>
                        </div>
                        <div class="flex justify-between">
                            <span>健保</span><span>{{ fmtNeg(healthIns) }}</span>
                        </div>
                    </div>
                </div>
                <!-- 方案 B -->
                <div class="text-center border-l border-paper-300 pl-4">
                    <p class="text-xs text-[#075985] mb-1">方案 B（新 Offer）</p>
                    <p class="text-2xl font-semibold tabular-nums whitespace-nowrap"
                       :class="monthlyNetB >= monthlyNet ? 'text-[#075985]' : 'text-red-700'">
                        ${{ monthlyNetB.toLocaleString() }}
                    </p>
                    <p class="text-xs text-ink-400 mt-2">年薪 {{ (yearlyNetB / 10000).toFixed(1) }} 萬</p>
                    <div class="space-y-1 mt-3 text-xs text-ink-400">
                        <div class="flex justify-between">
                            <span>勞保</span><span>{{ fmtNeg(laborInsB) }}</span>
                        </div>
                        <div class="flex justify-between">
                            <span>健保</span><span>{{ fmtNeg(healthInsB) }}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 年薪比較 -->
            <div class="border-t border-paper-300 mt-5 pt-4 grid grid-cols-2 gap-4 text-center text-xs">
                <div>
                    <p class="text-ink-400 mb-1">年薪（含年終）</p>
                    <p class="text-base font-semibold text-ink-700 tabular-nums">$ {{ yearlyNet.toLocaleString() }}</p>
                </div>
                <div class="border-l border-paper-300">
                    <p class="text-ink-400 mb-1">年薪（含年終）</p>
                    <p class="text-base font-semibold tabular-nums"
                       :class="yearlyNetB >= yearlyNet ? 'text-[#075985]' : 'text-red-700'">
                        $ {{ yearlyNetB.toLocaleString() }}
                    </p>
                </div>
            </div>

            <div class="border-t border-paper-300 mt-4 pt-4 grid grid-cols-2 gap-4 text-center text-xs">
                <div>
                    <p class="text-ink-400 mb-1">每月可存</p>
                    <p class="text-base font-semibold tabular-nums" :class="monthlyDisposable >= 0 ? 'text-ink-700' : 'text-red-700'">
                        {{ monthlyDisposable >= 0 ? '+' : '−' }} {{ Math.abs(monthlyDisposable).toLocaleString() }}
                    </p>
                </div>
                <div class="border-l border-paper-300">
                    <p class="text-ink-400 mb-1">每月可存</p>
                    <p class="text-base font-semibold tabular-nums" :class="monthlyDisposableB >= 0 ? 'text-[#075985]' : 'text-red-700'">
                        {{ monthlyDisposableB >= 0 ? '+' : '−' }} {{ Math.abs(monthlyDisposableB).toLocaleString() }}
                    </p>
                </div>
            </div>
        </div>

        <!-- 回本分析分析 (僅比較模式) -->
        <div v-if="mode === 'compare'" class="card-surface p-5">
            <h3 class="text-sm font-medium text-ink-600 mb-4 flex items-center gap-2">
                換工作回本分析
            </h3>
            
            <div class="mb-5">
                <label for="fld-3178e1bd" class="block text-xs font-medium text-ink-400 mb-1.5">換工作的一次性花費 (NT$)</label>
                <input id="fld-3178e1bd" type="text" inputmode="decimal" v-model="relocationCost" class="input-clean tabular-nums" placeholder="50,000">
                <p class="text-[11px] text-ink-400 mt-1.5">例如：放棄的未領年終、搬家租屋違約金、待業期空白成本</p>
            </div>

            <div class="flex flex-col items-center justify-center p-4 text-center">
                <template v-if="monthlyNetB <= monthlyNet && yearlyNetB <= yearlyNet">
                    <p class="text-sm font-medium text-ink-600">新 Offer 收入未達現職水準</p>
                    <p class="text-xs text-ink-400 mt-1">無法計算回本時間，請謹慎評估發展性</p>
                </template>
                <template v-else-if="breakEvenMonths === 0 && relocationCost === 0">
                    <p class="text-sm font-medium text-green-600">跳槽立刻加薪無痛上壘！</p>
                    <p class="text-xs text-ink-400 mt-1">每月淨賺多 $ {{ Math.max(0, monthlyNetB - monthlyNet).toLocaleString() }}</p>
                </template>
                <template v-else-if="breakEvenMonths > 0">
                    <p class="text-xs text-ink-500 mb-1">要把換工作的花費賺回來，大概要</p>
                    <p class="text-3xl font-bold text-amber-600 my-1">{{ breakEvenMonths }} <span class="text-sm font-medium text-ink-500">個月</span></p>
                    <p class="text-xs text-ink-400">才能透過新工作的薪資差距回本</p>
                </template>
                <template v-else>
                    <p class="text-sm font-medium text-green-600">僅靠年薪差距即可首年回本！</p>
                </template>
            </div>
            
            <!-- 3 年淨利基差 -->
            <div v-if="threeYearsNetGap" class="mt-4 flex justify-between items-center text-xs px-1">
                <span class="text-ink-400">3 年後兩邊累計差多少：</span>
                <span class="font-semibold tabular-nums" :class="threeYearsNetGap > 0 ? 'text-[#075985]' : 'text-red-700'">
                    {{ threeYearsNetGap > 0 ? '+' : '' }}$ {{ threeYearsNetGap.toLocaleString() }}
                </span>
            </div>
        </div>

        <!-- 結果分享（比較模式）：連結帶 A、B 兩邊 4 個關鍵欄位 -->
        <ResultShare v-if="mode === 'compare'" :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
        <p v-if="mode === 'compare'" class="text-[11px] text-ink-400 mt-2">你填的數字只存在這台裝置上，不會上傳。</p>

        <!-- 費率說明 -->
        <div class="note-box space-y-2">
            <p class="font-medium text-ink-500">{{ PARAM_YEAR }} 費率依據</p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
                <div class="p-2.5 text-center">
                    <p class="text-xs text-ink-400">基本工資</p>
                    <p class="text-sm font-bold text-ink-700 mt-0.5">${{ MINIMUM_WAGE.toLocaleString() }}</p>
                </div>
                <div class="p-2.5 text-center">
                    <p class="text-xs text-ink-400">勞保費率</p>
                    <p class="text-sm font-bold text-ink-700 mt-0.5">{{ (LABOR_INSURANCE_RATE * 100).toFixed(1) }}%</p>
                    <p class="text-[11px] text-ink-400">含就保 {{ (EMPLOYMENT_INSURANCE_RATE * 100).toFixed(0) }}%</p>
                </div>
                <div class="p-2.5 text-center">
                    <p class="text-xs text-ink-400">健保費率</p>
                    <p class="text-sm font-bold text-ink-700 mt-0.5">{{ (HEALTH_INSURANCE_RATE * 100).toFixed(2) }}%</p>
                </div>
                <div class="p-2.5 text-center">
                    <p class="text-xs text-ink-400">勞退提撥</p>
                    <p class="text-sm font-bold text-ink-700 mt-0.5">{{ (EMPLOYER_PENSION_RATE * 100).toFixed(0) }}%</p>
                    <p class="text-[11px] text-ink-400">雇主全額</p>
                </div>
            </div>
            <p class="text-[11px] text-ink-400 mt-2">
                年終獎金不扣月勞健保費；單筆年終超過投保薪資 4 倍時，超過部分扣繳 {{ (SUPPLEMENTARY_HEALTH_RATE * 100).toFixed(2) }}% 二代健保補充保費。
            </p>
        </div>

        <!-- 手機常駐結果條（2026-12-16 設計課）：結果在長表單下方，手機首屏看不到實拿；
             底部常駐一句答案，點了跳到明細。桌機右欄 sticky 已看得到，不顯示。 -->
        <a v-if="mode === 'single'" href="#salary-result" class="mobile-result-bar">
            <span class="mobile-result-label">每月實拿</span>
            <strong class="mobile-result-value" aria-live="polite">${{ monthlyNet.toLocaleString() }}</strong>
            <span v-if="salary > 0" class="mobile-result-pct">・扣 {{ deductionPct.toFixed(1) }}%</span>
            <span class="mobile-result-more">看明細 ↓</span>
        </a>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import {
  Chart,
  LineController,
  DoughnutController,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
  Legend,
  Tooltip,
} from 'chart.js';

Chart.register(LineController, DoughnutController, LineElement, PointElement, ArcElement, CategoryScale, LinearScale, Filler, Legend, Tooltip);
import Decimal from 'decimal.js';
import { calculateIncomeTax } from '../../utils/calculators/incomeTax';
import { calculateSalaryBreakdown, calculateSalaryBreakdown2027, estimateAnnualSalaryIncome } from '../../utils/calculators/salary';
import Compare2027Table from './Compare2027Table.vue';
import {
    SALARY_MEDIAN_AGE_GROUPS,
    SALARY_MEDIAN_YEAR,
    formatSalaryMedianLine,
    getSalaryMedianAgeGroup,
} from '../../utils/calculators/salaryMedian';
import { buildShareUrl, buildThreadsText, readShareParams } from '../../utils/shareLink';
import { SALARY_SHARE_SPEC } from '../../utils/shareSpecs';
import { clearRemembered, createSaveGate, loadRemembered, saveRemembered, summarizeRemembered } from '../../utils/rememberInput';
import LastInputNote from '../LastInputNote.vue';
import ResultShare from '../ResultShare.vue';
import {
    EMPLOYER_PENSION_RATE,
    EMPLOYMENT_INSURANCE_RATE,
    HEALTH_INSURANCE_RATE,
    LABOR_INSURANCE_MAX,
    LABOR_INSURANCE_RATE,
    MINIMUM_WAGE,
    PARAM_YEAR,
    SUPPLEMENTARY_HEALTH_RATE,
} from '../../data/calculators/taiwanInsurance';
import SnapshotButton from '../SnapshotButton.vue';
import ResultExplainShare from '../ResultExplainShare.vue';

// ── 響應式狀態 ─────────────────────────────────────────────────
const mode = ref('single')

// 方案 A
const salary  = ref(50000)
const bonus   = ref(2)
const pension = ref(0)
const healthDependents = ref(0)

// 方案 B（比較用）
const salaryB  = ref(50000)
const bonusB   = ref(1)
const pensionB = ref(0)
const healthDependentsB = ref(0)

const raiseRate     = ref(3)
const inflationRate = ref(2)

// 金額不接受負數：負值自動歸零，避免出現負實領
for (const r of [salary, bonus, salaryB, bonusB]) {
    watch(r, (v) => { if (typeof v === 'number' && v < 0) r.value = 0 })
}

const relocationCost = ref(0)
const monthlyExpense = ref(20000)
// 金額欄接受千分位逗號/空格/全形數字（placeholder 示範 50,000；v-model.number 會把 50,000 截成 50，2026-12-28 稽核）
const normalizeMoney = (r) => watch(r, (v) => {
    if (typeof v !== 'string') return;
    const cleaned = v.replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xFF10)).replace(/[,，\s]/g, '');
    if (cleaned === '' || cleaned === '-') { r.value = 0; return; }
    const n = Number(cleaned);
    r.value = Number.isFinite(n) ? Math.max(0, n) : 0;
});
for (const r of [salary, salaryB, relocationCost, monthlyExpense]) normalizeMoney(r);
// 每月支出不接受負數：負值會把儲蓄率算到超過 100%（2026-11-16 稽核；與上方薪資／年終 watch 同款做法）
watch(monthlyExpense, (v) => { if (typeof v === 'number' && v < 0) monthlyExpense.value = 0 })
const taxFilingStatus = ref('single')
const taxDependents = ref(0)

// ── 記住上次輸入（共用模組 rememberInput，第一層第 14 項）────────────────
// URL 分享參數優先於 localStorage（第 7 項已定）；帶參數開啟時不讀、不顯示提示。
const REMEMBER_KEY = 'salary'
const REMEMBER_LEGACY_KEY = 'taicalc_salary_inputs'
const rememberGate = createSaveGate()
const remembered = ref(null) // { summary, rateChanged } | null，null＝不顯示提示

const donutChartRef = ref(null)
const lineChartRef  = ref(null)
let donutInstance = null
let lineInstance  = null

// ── Computed ───────────────────────────────────────────────────
const res  = computed(() => calculateSalaryBreakdown({
    salary: salary.value,
    bonusMonths: bonus.value,
    pensionRate: pension.value,
    healthDependents: healthDependents.value,
}))
const resB = computed(() => calculateSalaryBreakdown({
    salary: salaryB.value,
    bonusMonths: bonusB.value,
    pensionRate: pensionB.value,
    healthDependents: healthDependentsB.value,
}))

// 六個薪資級距實拿對照：由 calculateSalaryBreakdown 即時產出，參數切換時自動跟著變（勿寫死數字）
const tierRows = computed(() => [30000, 40000, 50000, 60000, 80000, 100000].map((s) => {
    const base = calculateSalaryBreakdown({ salary: s, bonusMonths: 0, pensionRate: 0 })
    const withPension = calculateSalaryBreakdown({ salary: s, bonusMonths: 0, pensionRate: 6 })
    return { salary: s, labor: base.labor, health: base.health, net0: base.mNet, net6: withPension.mNet }
}))

// 116 年對照：同月薪、同自提、同眷屬，用 2027 已公告參數重算（健保 57 級草案暫估）
const res2027 = computed(() => calculateSalaryBreakdown2027({
    salary: salary.value,
    bonusMonths: bonus.value,
    pensionRate: pension.value,
    healthDependents: healthDependents.value,
}))
const compare2027Title = computed(() => {
    const diff = res2027.value.mNet - res.value.mNet
    if (!(salary.value > 0)) return '116 年起，你每月實拿變多少'
    if (diff < 0) return `116 年起，沒加薪每月少拿 ${Math.abs(diff).toLocaleString()} 元`
    if (diff > 0) return `116 年起，同月薪每月多拿 ${diff.toLocaleString()} 元`
    return '116 年起，同月薪每月實拿不變'
})
const compare2027Lead = computed(() => {
    if (!(salary.value > 0)) return '輸入月薪，這裡立刻用 116 年新參數重算你的實拿，逐項跟現在對照。'
    const diff = res2027.value.mNet - res.value.mNet
    const diffText = diff < 0 ? `比現在少 ${Math.abs(diff).toLocaleString()} 元`
        : diff > 0 ? `比現在多 ${diff.toLocaleString()} 元` : '跟現在一樣'
    return `月薪 ${(salary.value || 0).toLocaleString()} 元不變，116 年 1 月起每月實拿 ${res2027.value.mNet.toLocaleString()} 元，${diffText}。主因是勞保費率 12.5% 升到 13%（已公告）；健保依健保署 116 年負擔金額表（表頭標草案），分級表正式公告後再核對。`
})
const compare2027Rows = computed(() => {
    const a = res.value
    const b = res2027.value
    const rows = [
        { label: '勞保普通事故（自付）', note: '費率 11.5% → 12%', v2026: a.laborOrdinary, v2027: b.laborOrdinary },
        { label: '就業保險（自付）', note: '費率 1% 不變', v2026: a.laborEmployment, v2027: b.laborEmployment },
        { label: '健保（自付）', note: a.healthDependents > 0 ? `含眷屬 ${a.healthDependents} 人・116 年草案表` : '116 年草案表', v2026: a.health, v2027: b.health },
    ]
    if (pension.value > 0) {
        rows.push({ label: `勞退自提 ${pension.value}%`, note: '進你的退休金專戶', v2026: a.penS, v2027: b.penS })
    }
    rows.push(
        { label: '每月實拿', strong: true, v2026: a.mNet, v2027: b.mNet },
        { label: '雇主勞保＋就保', v2026: a.employerLabor, v2027: b.employerLabor },
        { label: '雇主健保', note: '平均眷口 0.56 人計（合計 1.56 人）', v2026: a.employerHealth, v2027: b.employerHealth },
        { label: '雇主勞退提繳 6%', v2026: a.employerPension, v2027: b.employerPension },
        { label: '雇主每月總成本', note: '月薪＋雇主多付', strong: true, v2026: a.tCost, v2027: b.tCost },
    )
    return rows
})
const compare2027Footnote = '116 年參數：最低工資 30,900 元、勞保費率 13%（普通事故 12%＋就保 1%）、勞保分級表剩 10 級（上限 45,800 元），皆已正式公告，2027 年 1 月 1 日生效。健保依健保署 2026 年 12 月 16 日發布的 116 年保險費負擔金額表（12 月 21 日更新、表頭仍標「草案」），分級表正式公告未發布、不寫成定案；就業保險投保上限 50,600 元草案若照案實施，月薪 50,600 元以上每月再多扣約 9 元。勞保普通事故與就保分開四捨五入（勞保局分擔表算法）。'

// 打平反推：116 年月薪要到多少，實拿才跟現在一樣（級距制，二分搜尋整數元）
const compare2027BreakEven = computed(() => {
    const s = Math.round(salary.value || 0)
    if (!(s > 0) || res2027.value.mNet >= res.value.mNet) return null
    const target = res.value.mNet
    let lo = s
    let hi = s + 5000
    const netAt = (v) => calculateSalaryBreakdown2027({
        salary: v, bonusMonths: 0, pensionRate: pension.value, healthDependents: healthDependents.value,
    }).mNet
    if (netAt(hi) < target) return null
    while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2)
        if (netAt(mid) >= target) hi = mid
        else lo = mid + 1
    }
    return { needed: lo, extra: lo - s }
})
const compare2027MedianLine = computed(() => {
    if (!(salary.value > 0)) return ''
    return `對照官方統計：主計總處 ${SALARY_MEDIAN_YEAR} 年各年齡組受僱員工全年總薪資中位數，月均約 3.2～5.3 萬元（30–39 歲約 5.0 萬、40–49 歲約 5.3 萬）；你的月薪 ${(salary.value || 0).toLocaleString()} 元。選上方年齡區間可看同齡中位數。`
})
const compare2027ShareText = computed(() => {
    const diff = res2027.value.mNet - res.value.mNet
    const diffText = diff < 0 ? `比現在少 ${Math.abs(diff).toLocaleString()} 元`
        : diff > 0 ? `比現在多 ${diff.toLocaleString()} 元` : '跟現在一樣'
    return `月薪 ${(salary.value || 0).toLocaleString()} 元，116 年起每月實拿 ${res2027.value.mNet.toLocaleString()} 元，${diffText}。勞保 13% 已公告，健保依 116 年負擔金額草案表。`
})
const compare2027NextLinks = computed(() => {
    const s = Math.round(salary.value || 0)
    return [
        { label: '年終獎金實拿', href: `/tools/year-end-bonus-calculator?salary=${s}` },
        { label: '勞退自提試算', href: `/tools/labor-pension-calculator?salary=${s}` },
        { label: '勞健保逐項對照', href: `/tools/insurance-calculator?salary=${s}` },
    ]
})

const laborIns    = computed(() => res.value.labor)
// 扣除額顯示：正數前加減號；為 0 時直接顯示「0」，避免出現 −0（2026-10-23 每日優化發現）
const fmtNeg = (n) => (Number(n) > 0 ? '− ' + Number(n).toLocaleString() : '− 0')
const healthIns   = computed(() => res.value.health)
const pensionSelf = computed(() => res.value.penS)
const monthlyNet  = computed(() => res.value.mNet)
// 判斷句數字由既有計算產生（勞保＋健保＋勞退自提），不另寫算法
const totalDeduction = computed(() => laborIns.value + healthIns.value + pensionSelf.value)
const deductionPct = computed(() => (salary.value > 0 ? (totalDeduction.value / salary.value) * 100 : 0))
const yearlyNet   = computed(() => res.value.yNet)
const employerCost = computed(() => res.value.empCost)
const totalCost   = computed(() => res.value.tCost)

const monthlyDisposable = computed(() => monthlyNet.value - (monthlyExpense.value || 0))
const savingsRate = computed(() => {
    if (monthlyNet.value <= 0) return 0
    return (monthlyDisposable.value / monthlyNet.value) * 100
})

const monthlyNetB = computed(() => resB.value.mNet)
const yearlyNetB  = computed(() => resB.value.yNet)
const laborInsB   = computed(() => resB.value.labor)
const healthInsB  = computed(() => resB.value.health)
const monthlyDisposableB = computed(() => monthlyNetB.value - (monthlyExpense.value || 0))

const emergencyFund = computed(() => {
    const expense = monthlyExpense.value || 0
    const disposable = monthlyDisposable.value
    if (expense <= 0 || disposable <= 0) return null
    return {
        m3: Math.ceil((expense * 3) / disposable),
        m6: Math.ceil((expense * 6) / disposable),
        m12: Math.ceil((expense * 12) / disposable),
    }
})

const annualSalaryIncome = computed(() => {
    return estimateAnnualSalaryIncome(salary.value || 0, bonus.value || 0)
})

// ── 同齡薪資中位數對照（第一層第 17 項） ────────────────────────
// 年齡區間由使用者自己選，不選就不顯示對照行；只給中位數一個錨，
// 不給排名、不給百分比、不寫「你低於／高於中位數」判決句。
const ageGroup = ref(null)
const medianLine = computed(() => {
    const group = getSalaryMedianAgeGroup(ageGroup.value)
    if (!group) return ''
    return formatSalaryMedianLine(group, annualSalaryIncome.value)
})

const estimatedIncomeTax = computed(() => calculateIncomeTax({
    salaryIncome: annualSalaryIncome.value,
    filingStatus: taxFilingStatus.value,
    dependents: taxDependents.value,
    deductionType: 'standard',
    dividendTaxMode: 'combined',
    laborPensionSelfContribution: pensionSelf.value * 12,
}).totalTax)

// 年省所得稅改以稅務試算實算（無自提稅額－有自提稅額），不再用自提金額×12% 概估：
// 概估值與稅務區實算稅額不一致，且舊整年總共已把概估值加進去、扣完稅又扣一次實算稅額，
// 等於同一筆節稅算兩次（2026-11-03 每日優化發現）。
const estimatedIncomeTaxNoPension = computed(() => calculateIncomeTax({
    salaryIncome: annualSalaryIncome.value,
    filingStatus: taxFilingStatus.value,
    dependents: taxDependents.value,
    deductionType: 'standard',
    dividendTaxMode: 'combined',
    laborPensionSelfContribution: 0,
}).totalTax)
const actualTaxSave = computed(() => Math.max(0, estimatedIncomeTaxNoPension.value - estimatedIncomeTax.value))

const estimatedAfterTaxAnnual = computed(() => {
    const base = yearlyNet.value
    return Math.max(0, Math.round(base - estimatedIncomeTax.value))
})

const savingsGoals = computed(() => {
    const goals = [
        { label: '30 萬', amount: 300000 },
        { label: '100 萬', amount: 1000000 },
        { label: '300 萬', amount: 3000000 },
    ]
    const disposable = monthlyDisposable.value
    return goals.map(g => {
        if (disposable <= 0) return { ...g, months: '無法達成' }
        const m = Math.ceil(g.amount / disposable)
        return { ...g, months: m > 240 ? '超過 20 年' : `${m} 個月` }
    })
})

// ── 5年預測 ────────────────────────────────────────────────────
// 首年以實際試算的整年實拿（yearlyNet：月實拿×12＋年終－補充保費，稅前）為基準，
// 之後每年按調薪幅度成長；過去寫死的 0.88 概估會與主結果對不上（2026-10-28 每日優化發現：
// 月薪 50,000 時預測首年 528,000，但主結果整年總共 576,840），故改以實際值為基準。
const forecast = computed(() => {
    const rows = []
    // 清空欄位時 v-model.number 給 ''，new Decimal('') 會拋錯凍結預測區；一律先轉有限數字
    const dec = (v) => new Decimal(Number.isFinite(Number(v)) ? Number(v) : 0)
    let nominal = dec(yearlyNet.value || 0)
    let cumInf = new Decimal(1)
    const rr = Decimal.max(dec(raiseRate.value).div(100).plus(1), new Decimal('0.01'))
    const ir = Decimal.max(dec(inflationRate.value).div(100).plus(1), new Decimal('0.01'))

    for (let i = 0; i < 5; i++) {
        if (i > 0) nominal = nominal.mul(rr).round()
        // 「換算成今天的錢」以首年為基準年：首年實質值等於名目值，之後每年再按通膨折現。
        // 過去首年也被先折現一年（2026 年顯示 565,529 而非 576,840），與基準年定義矛盾，2026-10-29 修正。
        if (i > 0) cumInf = cumInf.mul(ir)

        const real = nominal.div(cumInf).round()

        let growth = '—'
        if (i > 0) {
            const prevReal = new Decimal(rows[i - 1].real)
            if (!prevReal.isZero()) {
                const g = real.div(prevReal).minus(1).mul(100).round().toNumber()
                growth = (g > 0 ? '+' : '') + g + '%'
            }
        }
        rows.push({ nominal: nominal.toNumber(), real: real.toNumber(), growth })
    }
    return rows
})

// ── 回本分析 ──────────────────────────────────────────────────
const breakEvenMonths = computed(() => {
    const monthlyGap = monthlyNetB.value - monthlyNet.value
    const yearlyGap  = yearlyNetB.value - yearlyNet.value
    
    // 如果連年薪都不如現職，那就永遠不會回本
    if (yearlyGap <= 0 && monthlyGap <= 0) return -1
    
    // 如果單月薪水變少，但年薪變高，表示靠年終回血，以年來計算更準確
    if (monthlyGap <= 0 && yearlyGap > 0) {
        if (relocationCost.value <= yearlyGap) return 12 // 首年發年終時回本
        return Math.ceil(relocationCost.value / (yearlyGap/12))
    }
    
    // 如果月薪變高，單靠月薪差幾個月回本
    if (monthlyGap > 0) {
        const months = Math.ceil(relocationCost.value / monthlyGap)
        // 防呆，如果回本期過長超過 5 年
        if (months > 60) return 60
        return months
    }
    return 0
})

const threeYearsNetGap = computed(() => {
     // 新方案 3 年總拿到的錢 - 原方案 3 年總拿到的 - 轉職成本
     return (yearlyNetB.value * 3) - (yearlyNet.value * 3) - (relocationCost.value || 0)
})

// ── 結果分享（共用模組 shareLink）─────────────────────────────────
// 連結只帶關鍵 4 欄（月薪、年終月數、勞退自提、健保眷屬）；
// 比較模式再帶 B 邊 4 欄。月支出、報稅身分等不進連結。
const shareUrl = computed(() => {
  const entries = [
    { key: 'salary', value: Math.round(salary.value || 0) },
    { key: 'bonus', value: bonus.value || 0 },
    { key: 'pen', value: pension.value || 0 },
    { key: 'dep', value: healthDependents.value || 0 },
  ];
  if (mode.value === 'compare') {
    entries.push(
      { key: 'mode', value: 'compare' },
      { key: 's2', value: Math.round(salaryB.value || 0) },
      { key: 'b2', value: bonusB.value || 0 },
      { key: 'p2', value: pensionB.value || 0 },
      { key: 'd2', value: healthDependentsB.value || 0 },
    );
  }
  return buildShareUrl('/tools/salary-calculator', entries);
});
const restoreHref = computed(() => {
  const entries = [
    { key: 'salary', value: Math.round(salary.value || 0) },
    { key: 'bonus', value: bonus.value || 0 },
    { key: 'pen', value: pension.value || 0 },
    { key: 'dep', value: healthDependents.value || 0 },
    { key: 'exp', value: Math.round(monthlyExpense.value || 0) },
  ];
  if (mode.value === 'compare') {
    entries.push(
      { key: 'mode', value: 'compare' },
      { key: 's2', value: Math.round(salaryB.value || 0) },
      { key: 'b2', value: bonusB.value || 0 },
      { key: 'p2', value: pensionB.value || 0 },
      { key: 'd2', value: healthDependentsB.value || 0 },
    );
  }
  return buildShareUrl('/tools/salary-calculator', entries, { origin: '' });
});
const snapshotMetrics = computed(() => [
  { label: '每月實拿', value: '$' + monthlyNet.value.toLocaleString() },
  { label: '整年總共', value: '$' + yearlyNet.value.toLocaleString() },
  { label: '每月可存', value: '$' + Math.round(monthlyDisposable.value).toLocaleString() },
]);
const inputSummary = computed(() => {
  const parts = [
    `月薪 $${Math.round(salary.value || 0).toLocaleString()}`,
    `年終 ${bonus.value || 0} 個月`,
    `自提 ${pension.value || 0}%`,
  ];
  if (healthDependents.value > 0) parts.push(`健保眷屬 ${healthDependents.value} 人`);
  return parts.join('・');
});
const resultText = computed(() => {
  if (mode.value === 'compare') {
    return `【薪資實拿試算】A（現職）月薪 $${(salary.value || 0).toLocaleString()}，每月實拿 $${monthlyNet.value.toLocaleString()}；B（新 Offer）月薪 $${(salaryB.value || 0).toLocaleString()}，每月實拿 $${monthlyNetB.value.toLocaleString()}。B 每月${monthlyNetB.value >= monthlyNet.value ? '多拿' : '少拿'} $${Math.abs(monthlyNetB.value - monthlyNet.value).toLocaleString()}。`;
  }
  return `【薪資實拿試算】月薪 $${(salary.value || 0).toLocaleString()}，每月實拿 $${monthlyNet.value.toLocaleString()}、整年總共 $${yearlyNet.value.toLocaleString()}，每月可存約 $${Math.round(monthlyDisposable.value).toLocaleString()}。`;
});


// ── Threads 三行版（第一層第 8 項）：兩句人工寫，不套數字、不寫建議 ──
const threadsText = computed(() => buildThreadsText('薪資單上的數字，和真正入帳的總是差一截。', '勞健保、勞退扣完，每月實拿多少，一算就清楚。', shareUrl.value));

// ── 圖表 ───────────────────────────────────────────────────────
const CHART_COLORS = {
    primary: '#0891B2',
    red:     '#EF4444',
    amber:   '#F59E0B',
    ink:     '#6B6760',
}

const updateCharts = () => {
    if (donutInstance) donutInstance.destroy()
    if (donutChartRef.value) {
        donutInstance = new Chart(donutChartRef.value, {
            type: 'doughnut',
            data: {
                labels: ['實拿薪資', '勞保費', '健保費', '勞退自提'],
                datasets: [{
                    data: [monthlyNet.value, laborIns.value, healthIns.value, pensionSelf.value],
                    backgroundColor: [CHART_COLORS.primary, CHART_COLORS.red, '#F97316', CHART_COLORS.amber],
                    borderWidth: 2,
                    borderColor: '#EEF7F1',
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: '#6B6760',
                            font: { size: 11, family: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' },
                            usePointStyle: true,
                            pointStyleWidth: 8,
                            padding: 12
                        }
                    }
                }
            }
        })
    }

    if (lineInstance) lineInstance.destroy()
    if (lineChartRef.value) {
        lineInstance = new Chart(lineChartRef.value, {
            type: 'line',
            data: {
                labels: Array.from({ length: 5 }, (_, i) => String(PARAM_YEAR + i)),
                datasets: [
                    {
                        label: '整年領到的薪水',
                        data: forecast.value.map(r => r.nominal),
                        borderColor: CHART_COLORS.primary,
                        backgroundColor: 'rgba(59,147,247,0.07)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 3,
                        pointBackgroundColor: CHART_COLORS.primary,
                    },
                    {
                        label: '換算成今天的錢',
                        data: forecast.value.map(r => r.real),
                        borderColor: CHART_COLORS.amber,
                        borderDash: [4, 4],
                        fill: false,
                        tension: 0.4,
                        pointRadius: 3,
                        pointBackgroundColor: CHART_COLORS.amber,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: '#9B9890', font: { size: 11 } } },
                    y: {
                        grid: { color: 'rgba(0,0,0,0.04)' },
                        ticks: {
                            color: '#9B9890',
                            font: { size: 11 },
                            callback: v => '$' + (v / 10000).toFixed(0) + '萬'
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            color: '#6B6760',
                            font: { size: 11 },
                            usePointStyle: true,
                            pointStyleWidth: 8,
                            padding: 12
                        }
                    }
                }
            }
        })
    }
}

// ── 儲存 / 持久化 ───────────────────────────────────────────────
watch(monthlyNet, (v) => {
    try {
        if (v > 0) localStorage.setItem('taicalc_salary_net', v)
        else       localStorage.removeItem('taicalc_salary_net')
    } catch (e) {}
})

watch([salary, bonus, pension, healthDependents, raiseRate, inflationRate], updateCharts, { deep: true })
watch(mode, () => { if (mode.value === 'single') setTimeout(updateCharts, 100) })

onMounted(() => {
    rememberGate.beginProgrammatic();
    // 1. URL 參數優先（分享連結，共用模組 shareLink 驗證＋箝制；竄改值直接忽略）
    if (typeof window !== 'undefined') {
        const p = readShareParams(window.location.search, SALARY_SHARE_SPEC);
        if (p.salary !== undefined || p.mode !== undefined) {
            if (p.salary !== undefined && p.salary > 0) salary.value = p.salary;
            if (p.bonus !== undefined) bonus.value = p.bonus;
            if (p.pen !== undefined) pension.value = p.pen;
            if (p.dep !== undefined) healthDependents.value = p.dep;
            if (p.exp !== undefined) monthlyExpense.value = p.exp;
            if (p.mode !== undefined) mode.value = p.mode;
            if (p.s2 !== undefined && p.s2 > 0) salaryB.value = p.s2;
            if (p.b2 !== undefined) bonusB.value = p.b2;
            if (p.p2 !== undefined) pensionB.value = p.p2;
            if (p.d2 !== undefined) healthDependentsB.value = p.d2;
            setTimeout(updateCharts, 100);
            nextTick(() => rememberGate.sync());
            return; // skip localStorage
        }
    }
    // 2. 上次輸入（共用模組 rememberInput；舊 key 自動搬到新 key）
    const saved = loadRemembered(REMEMBER_KEY, {
        salary: { kind: 'number', min: 0, max: 10000000 },
        bonus: { kind: 'number', min: 0, max: 24 },
        pension: { kind: 'number', min: 0, max: 6 },
        healthDependents: { kind: 'int', min: 0, max: 3 },
        relocationCost: { kind: 'number', min: 0, max: 100000000 },
        monthlyExpense: { kind: 'number', min: 0, max: 100000000 },
        taxFilingStatus: { kind: 'enum', allowed: ['single', 'married'] },
        taxDependents: { kind: 'int', min: 0, max: 20 },
    }, { legacyKey: REMEMBER_LEGACY_KEY, currentRateYear: PARAM_YEAR });
    if (saved) {
        const d = saved.values;
        if (typeof d.salary === 'number' && d.salary > 0) salary.value = d.salary;
        if (typeof d.bonus === 'number') bonus.value = d.bonus;
        if (typeof d.pension === 'number') pension.value = d.pension;
        if (typeof d.healthDependents === 'number') healthDependents.value = d.healthDependents;
        if (typeof d.relocationCost === 'number') relocationCost.value = d.relocationCost;
        if (typeof d.monthlyExpense === 'number') monthlyExpense.value = d.monthlyExpense;
        if (typeof d.taxFilingStatus === 'string') taxFilingStatus.value = d.taxFilingStatus;
        if (typeof d.taxDependents === 'number') taxDependents.value = d.taxDependents;
        const summary = summarizeRemembered([
            { label: '月薪', value: typeof d.salary === 'number' && d.salary > 0 ? d.salary : null },
            { label: '年終', value: typeof d.bonus === 'number' && d.bonus > 0 ? d.bonus : null, format: (v) => `${v} 個月` },
        ]);
        if (summary) remembered.value = { summary, rateChanged: saved.rateChanged };
    }
    nextTick(() => rememberGate.sync());
    setTimeout(updateCharts, 100);
})

watch([salary, bonus, pension, healthDependents, relocationCost, monthlyExpense, taxFilingStatus, taxDependents], ([s, b, p, hd, r, e, f, d]) => {
    // 程式寫入（還原／帶參數開啟／按清除）不存檔，只有親手改的才存
    if (!rememberGate.shouldSave()) return;
    saveRemembered(REMEMBER_KEY, { salary: s, bonus: b, pension: p, healthDependents: hd, relocationCost: r, monthlyExpense: e, taxFilingStatus: f, taxDependents: d }, PARAM_YEAR);
})

// 清除鈕：一按全刪、回到預設值、提示消失；清完不立刻把預設值存回去
function clearRememberedInputs() {
    rememberGate.beginProgrammatic();
    salary.value = 50000;
    bonus.value = 2;
    pension.value = 0;
    healthDependents.value = 0;
    relocationCost.value = 0;
    monthlyExpense.value = 20000;
    taxFilingStatus.value = 'single';
    taxDependents.value = 0;
    remembered.value = null;
    clearRemembered(REMEMBER_KEY, REMEMBER_LEGACY_KEY);
    nextTick(() => rememberGate.sync());
}
</script>

<style scoped>
.mobile-result-bar{display:none}
@media (max-width:1023px){
  .mobile-result-bar{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;align-items:center;gap:.75rem;min-height:56px;padding:.5rem 1rem calc(.5rem + env(safe-area-inset-bottom));background:#1C1B1A;color:#FDFCF8;text-decoration:none}
  .mobile-result-label{font-size:.85rem;letter-spacing:.08em;white-space:nowrap}
  .mobile-result-value{font-size:1.5rem;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
  .mobile-result-pct{font-size:.9rem;color:#D8C98A;white-space:nowrap;font-variant-numeric:tabular-nums}
  .mobile-result-more{margin-left:auto;font-size:.85rem;color:#D8C98A;white-space:nowrap}
}
</style>
