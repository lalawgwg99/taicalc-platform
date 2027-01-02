<template>
  <div class="calculator-shell decision-calculator">
    <div v-if="type !== 'car'" class="scenario-toolbar">
      <div>
        <strong>方案 A／B 比較</strong>
      </div>
      <div>
        <button type="button" @click="saveCurrentScenario">{{ scenarioSaved ? '方案 A 已儲存' : hasSavedScenario ? '更新方案 A' : '儲存為方案 A' }}</button>
        <button v-if="hasSavedScenario" type="button" @click="loadCurrentScenario">載入方案 A</button>
      </div>
    </div>
    <section v-if="type === 'car'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>車輛與貸款</h2><p>先填成交價，再補上日常使用習慣</p></div></div>
        <div class="preset-panel">
          <label>
            熱門車款快速帶入
            <select v-model="selectedCarPreset" class="input-clean" @change="applyCarPreset">
              <option value="">自訂條件</option>
              <option v-for="preset in carPresets" :key="preset.id" :value="preset.id">{{ preset.label }}</option>
            </select>
          </label>
          <p v-if="activeCarPreset" class="preset-source">
            已帶入原廠售價、排氣量與測試油耗；實際成交價和道路油耗仍可修改。
            <a :href="activeCarPreset.sourceUrl" target="_blank" rel="noopener noreferrer">{{ activeCarPreset.sourceLabel }}</a>
          </p>
        </div>
        <div class="field-grid">
          <label>車價（元）<input v-model="car.price" type="text" inputmode="decimal" class="input-clean"></label>
          <label>頭期款（元）<input v-model="car.downPayment" type="text" inputmode="decimal" class="input-clean"></label>
          <label>車貸年利率（%）<input v-model.number="car.annualRate" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>貸款年限<input v-model.number="car.loanYears" type="text" inputmode="decimal" class="input-clean"></label>
          <label>持有年限<input v-model.number="car.years" type="text" inputmode="decimal" class="input-clean"></label>
          <label>動力
            <select v-model="car.fuel" class="input-clean">
              <option value="gasoline">汽油</option><option value="hybrid">油電（汽油稅制）</option><option value="diesel">柴油</option><option value="electric">純電</option>
            </select>
          </label>
          <label v-if="car.fuel !== 'electric'">排氣量（cc）<input v-model="car.cc" type="text" inputmode="decimal" class="input-clean"></label>
          <label>每年里程（km）<input v-model="car.annualKm" type="text" inputmode="decimal" class="input-clean"></label>
          <label>{{ car.fuel === 'electric' ? '效率（km/kWh）' : '平均油耗（km/L）' }}<input v-model.number="car.efficiency" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>{{ car.fuel === 'electric' ? '每度電價' : '每公升油價' }}（元）<input v-model.number="car.energyPrice" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>每年保險<input v-model="car.insuranceAnnual" type="text" inputmode="decimal" class="input-clean"></label>
          <label>每年保養／維修<input v-model="car.maintenanceAnnual" type="text" inputmode="decimal" class="input-clean"></label>
          <label>每月停車<input v-model="car.parkingMonthly" type="text" inputmode="decimal" class="input-clean"></label>
          <div class="resale-note"><span>預估殘值</span><strong>約 {{ carResaleRate }}%</strong><em>開 {{ car.years }} 年・依常見折舊自動估算，不用填</em></div>
        </div>
        <p v-if="!(car.price > 0)" class="preset-source">車價須大於 0，請填成交價；目前折舊與車貸按 0 計算。</p>
        <div class="scenario-actions">
          <button type="button" @click="saveCarScenario">{{ carScenarioSaved ? '方案 A 已儲存' : hasSavedCarScenario ? '更新方案 A' : '儲存為方案 A' }}</button>
          <button v-if="hasSavedCarScenario" type="button" @click="loadCarScenario">載入方案 A</button>
          <span>調整目前條件，即時比較方案 B。</span>
        </div>
      </div>
      <ResultPanel
        eyebrow="真正的車價"
        label="平均每個月總共花"
        :value="currency(carResult.monthlyTrueCost)"
        :insight="carInsight"
        :share-url="carShareUrl"
        :report-title="`${activeCarPreset?.label ?? '自訂車款'}養車成本`"
        :share-image-data="carShareImageData"
        :comparison-items="carComparisonItems"
      >
        <Metric label="這幾年總共花" :value="currency(carResult.total)" />
        <Metric label="車貸每個月付" :value="currency(carResult.payment)" />
        <Metric label="牌照稅＋燃料費" :value="currency(carResult.licenseTax + carResult.fuelFee)" />
        <Metric label="一年油錢電費" :value="currency(carResult.energyAnnual)" />
        <Metric label="折舊掉的錢" :value="currency(carResult.depreciation)" />
        <Metric label="貸款利息總共" :value="currency(carResult.loanInterest)" />
        <DecisionChart title="持有期成本組成" caption="每一元花在哪裡" kind="stack" :items="carChartItems" />
        <a class="result-transfer" :href="carDebtTransferUrl" data-next-tool>把車貸條件帶到債務比較 <span>→</span></a>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'separation'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>離職結算條件</h2><p>適用勞退新制資遣費；自願離職通常沒有資遣費與預告工資</p></div></div>
        <div class="field-grid">
          <label>離職前 6 個月平均工資<input v-model="separation.averageMonthlyWage" type="text" inputmode="decimal" class="input-clean"></label>
          <label>正常月薪<input v-model="separation.regularMonthlyWage" type="text" inputmode="decimal" class="input-clean"></label>
          <label>年資（年，可填小數）<input v-model.number="separation.serviceYears" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>雇主已預告天數<input v-model="separation.noticeDaysGiven" type="text" inputmode="decimal" class="input-clean"></label>
          <label>未休特休（天）<input v-model="separation.unusedLeaveDays" type="text" inputmode="decimal" class="input-clean"></label>
          <label>最後月份已工作天數<input v-model="separation.workedDays" type="text" inputmode="decimal" class="input-clean"></label>
        </div>
        <p class="scope-note">若屬舊制年資、定期契約、退休或非資遣原因，請另依個案確認。</p>
      </div>
      <ResultPanel eyebrow="該拿的項目" label="大概能拿到" :value="currency(separationResult.total)" :insight="separationInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: separationChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="資遣費" :value="currency(separationResult.severance)" />
        <Metric label="預告工資" :value="currency(separationResult.noticePay)" />
        <Metric label="未休特休" :value="currency(separationResult.unusedLeavePay)" />
        <Metric label="最後薪資" :value="currency(separationResult.finalSalary)" />
        <DecisionChart title="結算金額怎麼組成" caption="每一項佔多少" kind="stack" :items="separationChartItems" />
        <div class="result-callout">法律規定的預告期：{{ separationResult.statutoryNoticeDays }} 天<span v-if="separation.serviceYears >= 12">・資遣費已達新制 6 個月上限</span></div>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'debt'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>整合前債務</h2><p>填銀行 App 看得到的數字就好：餘額、剩幾期、每個月繳多少</p></div></div>
        <div v-for="(debt, index) in debts" :key="index" class="debt-row">
          <strong>債務 {{ index + 1 }}</strong>
          <label>餘額<input v-model="debt.balance" type="text" inputmode="decimal" class="input-clean"></label>
          <label>剩餘期數<input v-model="debt.months" type="text" inputmode="decimal" class="input-clean"></label>
          <label>目前月付<input v-model="debt.payment" type="text" inputmode="decimal" class="input-clean"></label>
        </div>
        <ul v-if="debtResult.impliedRates.length" class="debt-rate-note">
          <li>依你填的數字推算年利率：</li>
          <li v-for="r in debtResult.impliedRates" :key="r.index" class="whitespace-nowrap">債務{{ ['一', '二', '三'][r.index] }}約 {{ r.rate.toFixed(1) }}%</li>
        </ul>
        <div class="panel-title panel-title-secondary"><span>02</span><div><h2>整合方案</h2><p>費用與違約金也要算進去</p></div></div>
        <div class="field-grid">
          <label>新年利率（%）<input v-model.number="debtPlan.rate" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>新期限（年）<input v-model="debtPlan.years" type="text" inputmode="decimal" class="input-clean"></label>
          <label>開辦費（元）<input v-model="debtPlan.fee" type="text" inputmode="decimal" class="input-clean"></label>
          <label>原貸款提前清償違約金<input v-model="debtPlan.penalty" type="text" inputmode="decimal" class="input-clean"></label>
          <label>整合後每月多還<input v-model="debtPlan.extra" type="text" inputmode="decimal" class="input-clean"></label>
        </div>
        <p class="scope-note">開辦費預設 5,000 元是試算假設；市場常見 0～9,000 元、部分專案零開辦費，實際以契約為準，請改成銀行報給你的數字。</p>
      </div>
      <ResultPanel eyebrow="整合前跟整合後" label="整合後每個月付" :value="debtResult.newTermValid ? currency(debtResult.newPayment) : '—'" :insight="debtInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: debtChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="目前月付合計" :value="currency(debtResult.currentPayment)" />
        <Metric label="整合本金" :value="currency(debtResult.balance)" />
        <Metric :label="debtResult.monthlySavings >= 0 ? '每月少付' : '每月多付'" :value="currency(Math.abs(debtResult.monthlySavings))" :tone="debtResult.monthlySavings >= 0 ? 'good' : 'bad'" />
        <Metric label="繼續繳總利息" :value="currency(debtResult.currentInterest)" />
        <Metric label="整合總利息＋費用" :value="debtResult.newTermValid ? currency(debtResult.newCosts) : '—'" />
        <Metric v-if="debtResult.newTermValid && debtResult.balance > 0 && debtPlan.extra > 0" label="多還幾時能還完" :value="duration(debtResult.extraMonths)" />
        <Metric v-if="debtResult.newTermValid && debtResult.balance > 0 && debtPlan.extra > 0" label="多還可省利息" :value="currency(debtResult.extraSavings)" tone="good" />
        <DecisionChart title="每月還款比較" caption="柱子越短，每個月壓力越小" kind="columns" :items="debtChartItems" />
        <div v-if="debtResult.hasBroken" class="result-callout">有筆債務的月付連本金都 cover 不了，請檢查餘額、期數、月付是不是填錯。</div>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'labor-pension'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>老年年金條件</h2><p>勞保老年給付（非勞退專戶）</p></div></div>
        <div class="field-grid">
          <label>平均月投保薪資<input v-model="laborPension.averageInsuredSalary" type="text" inputmode="decimal" class="input-clean"></label>
          <label>勞保年資（年，可填小數）<input v-model.number="laborPension.insuredYears" type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>出生年次（民國）<input v-model="laborPension.birthYearRoc" type="text" inputmode="decimal" class="input-clean"></label>
          <label>請領年齡
            <select v-model.number="laborPension.claimAge" class="input-clean">
              <option v-for="age in 11" :key="age" :value="age + 59">{{ age + 59 }} 歲</option>
            </select>
          </label>
          <label class="check-field"><input v-model="laborPension.lumpSumEligible" type="checkbox"> 2009/1/1 前已有勞保年資，可比較一次請領</label>
        </div>
        <p class="scope-note">你的法定請領年齡是 {{ statutoryAgeDisplay }} 歲（民國 46 年以前出生 60 歲，之後每晚一年加 1 歲，51 年以後 65 歲）；提早領每年減 4%、延後每年增 4%，最多 5 年。</p>
        <p v-if="laborPensionResult.insuredSalaryCapped" class="scope-note">平均月投保薪資上限為 45,800 元，已按上限計算；月薪高於上限時年金仍以 45,800 元為基準。</p>
        <p v-if="pensionUnder15" class="scope-note">勞保老年年金須年資合計滿 15 年才可請領；未滿 15 年者得請領老年一次金（按年資每年 1 個月，2009 年後初次加保者於年滿 65 歲請領）。右邊月領數字是以目前年資試算，須年資滿 15 年才可按月領；一次請領估算才是目前年資可領的金額。</p>
      </div>
      <ResultPanel eyebrow="退休現金流" :label="pensionUnder15 ? '目前年資每月大概領' : '每個月大概領'" :value="currency(laborPensionResult.monthly)" :insight="pensionInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: pensionChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="用的公式" :value="laborPensionResult.formula" />
        <Metric label="年領合計" :value="currency(laborPensionResult.annual)" />
        <Metric label="早領晚領的調整" :value="percent(laborPensionResult.ageAdjustment)" />
        <Metric v-if="showLumpSum" label="一次請領估算" :value="currency(laborPensionResult.lumpSum)" />
        <Metric v-if="showLumpSum" label="月領幾年打平" :value="`${laborPensionResult.breakEvenYears.toFixed(1)} 年`" />
        <DecisionChart title="月領累積進度" caption="沒算通膨，單純看長期領多少" kind="columns" :items="pensionChartItems" />
        <div class="result-callout">勞保、國保老年年金可分開算、一起領</div>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'national-pension'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>國保年資</h2><p>只算國民年金年資，不含勞保或其他社會保險年資</p></div></div>
        <div class="field-grid">
          <label>國保年資（年）<input v-model="nationalPension.insuredYears" type="text" inputmode="decimal" step="1" class="input-clean"></label>
          <label>國保年資（月）<input v-model="nationalPension.insuredMonths" type="text" inputmode="decimal" step="1" class="input-clean"></label>
          <label class="check-field"><input v-model="nationalPension.receivesLaborAnnuity" type="checkbox"> 同時領勞保老年年金或公保養老年金（只能用 B 式）</label>
        </div>
        <p class="scope-note">月投保金額 21,103 元（自 115 年 1 月起）、A 式加計金額 4,049 元；欠費期間不計入年資。65 歲起按月領到死亡當月。</p>
        <p v-if="nationalPensionResult.aFormulaBlocked" class="scope-note">你已領勞保老年年金或公保養老年金，依規定不得選 A 式，這裡只算 B 式。</p>
      </div>
      <ResultPanel eyebrow="65 歲起每月領" label="65 歲每月大概領" :value="currency(nationalPensionResult.monthly)" :insight="nationalPensionInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: nationalPensionChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="A 式每月" :value="currency(nationalPensionResult.formulaA)" :tone="nationalPensionResult.formula === 'A 式' ? 'good' : undefined" />
        <Metric label="B 式每月" :value="currency(nationalPensionResult.formulaB)" :tone="nationalPensionResult.formula === 'B 式' ? 'good' : undefined" />
        <Metric label="用的公式" :value="nationalPensionResult.formula" />
        <Metric label="年領合計" :value="currency(nationalPensionResult.annual)" />
        <DecisionChart title="月領累積進度" caption="沒算通膨，單純看長期領多少" kind="columns" :items="nationalPensionChartItems" />
        <div class="result-callout">年資不到約 29.5 年通常 A 式較高，超過就換 B 式較高</div>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'estate-tax'" class="calc-grid">
      <div class="input-panel">
        <div class="seg-control">
          <button type="button" :aria-pressed="tax.type === 'estate'" :class="['seg-btn', tax.type === 'estate' && 'seg-btn-active']" @click="tax.type = 'estate'">遺產稅</button>
          <button type="button" :aria-pressed="tax.type === 'gift'" :class="['seg-btn', tax.type === 'gift' && 'seg-btn-active']" @click="tax.type = 'gift'">贈與稅</button>
        </div>
        <div class="seg-control">
          <button type="button" :aria-pressed="tax.year === 115" :class="['seg-btn', tax.year === 115 && 'seg-btn-active']" @click="tax.year = 115">115 年案件</button>
          <button type="button" :aria-pressed="tax.year === 116" :class="['seg-btn', tax.year === 116 && 'seg-btn-active']" @click="tax.year = 116">116 年案件</button>
        </div>
        <p class="scope-note">116 年起遺產稅免稅額 1,492 萬、贈與稅 273 萬（財政部 2026 年 12 月 1 日公告）；級距與扣除額不變。案件年度以繼承或贈與發生日為準。</p>
        <div class="panel-title"><span>01</span><div><h2>{{ tax.type === 'estate' ? '遺產總額與扣除額' : '本年度贈與總額' }}</h2><p>金額以申報認定價值為準</p></div></div>
        <div class="field-grid">
          <label>{{ tax.type === 'estate' ? '遺產總額' : '贈與總額' }}<input v-model="tax.gross" type="text" inputmode="decimal" class="input-clean"></label>
          <label>{{ tax.type === 'estate' ? '債務及必要費用' : '可扣除負擔' }}<input v-model="tax.debts" type="text" inputmode="decimal" class="input-clean"></label>
          <template v-if="tax.type === 'estate'">
            <label class="check-field"><input v-model="tax.spouse" type="checkbox"> 有配偶</label>
            <label>直系卑親屬人數<input v-model="tax.children" type="text" inputmode="decimal" class="input-clean"></label>
            <label>受扶養父母人數<input v-model="tax.parents" type="text" inputmode="decimal" class="input-clean"></label>
            <label>重度以上身心障礙人數<input v-model="tax.disabled" type="text" inputmode="decimal" class="input-clean"></label>
            <label>未成年直系卑親屬人數<input v-model="tax.minorChildren" type="text" inputmode="decimal" class="input-clean"></label>
            <label>未成年距成年平均年數<input v-model.number="tax.minorYears" type="text" inputmode="decimal" class="input-clean"></label>
            <label>受扶養兄弟姊妹及祖父母人數<input v-model="tax.siblings" type="text" inputmode="decimal" class="input-clean"></label>
            <label>其中未成年兄弟姊妹人數<input v-model="tax.minorSiblings" type="text" inputmode="decimal" class="input-clean"></label>
            <label>未成年兄弟姊妹距成年平均年數<input v-model.number="tax.minorSiblingYears" type="text" inputmode="decimal" class="input-clean"></label>
            <label class="check-field"><input v-model="tax.dutyDeath" type="checkbox"> 軍警公教因公死亡（免稅額加倍）</label>
          </template>
          <label>其他依法扣除額<input v-model="tax.otherDeductions" type="text" inputmode="decimal" class="input-clean"></label>
        </div>
        <p v-if="tax.type === 'estate'" class="scope-note">未成年直系卑親屬與未成年兄弟姊妹加扣＝人數 × 距成年年數（不滿一年以一年計）× 56 萬元；受扶養兄弟姊妹及祖父母每人扣 56 萬元；軍警公教因公死亡免稅額加倍。</p>
      </div>
      <ResultPanel :eyebrow="tax.year === 116 ? '116 年度' : '115 年度'" label="大概要繳的稅" :value="currency(taxResult.tax)" :insight="taxInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: taxChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="免稅額" :value="currency(taxResult.exemption)" />
        <Metric label="扣除額合計" :value="currency(taxResult.deductions)" />
        <Metric label="要課稅的淨額" :value="currency(taxResult.net)" />
        <Metric v-if="tax.type === 'estate' && taxResult.minorExtra > 0" label="未成年加扣" :value="currency(taxResult.minorExtra)" />
        <Metric v-if="tax.type === 'estate' && taxResult.siblingDed > 0" label="兄弟姊妹扣除" :value="currency(taxResult.siblingDed)" />
        <DecisionChart title="金額怎麼拆" caption="從財產總額一路算到要繳的稅" kind="columns" :items="taxChartItems" />
        <div class="result-callout">用 10%、15%、20% 的級距一段一段算</div>
        <div v-if="tax.type === 'gift'" class="mt-4 text-sm leading-6 text-ink-600">
          <p>一次給 {{ currency(giftSplit.once) }}・分兩年 {{ currency(giftSplit.split) }}・省 {{ currency(giftSplit.saved) }}</p>
          <p class="text-xs text-ink-400">分兩年＝平分兩年贈與，第一年扣 {{ currency(giftSplit.firstExemption) }}、第二年扣 {{ currency(giftSplit.secondExemption) }} 免稅額。</p>
        </div>
      </ResultPanel>
    </section>

    <section v-else-if="type === 'parental'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>育嬰留停與津貼</h2><p>每人每胎最多 6 個月・投保薪資 80%</p></div></div>
        <div class="field-grid">
          <label>平均月投保薪資<input v-model="parental.insuredSalary" type="text" inputmode="decimal" class="input-clean"></label>
          <label>家長 A 請領月數<input v-model="parental.parent1Months" type="text" inputmode="decimal" min="0" max="6" class="input-clean"></label>
          <label>家長 B 請領月數<input v-model="parental.parent2Months" type="text" inputmode="decimal" min="0" max="6" class="input-clean"></label>
          <label>第幾名子女<input v-model="parental.childOrder" type="text" inputmode="decimal" min="1" class="input-clean"></label>
          <label>育兒津貼月數<input v-model="parental.allowanceMonths" type="text" inputmode="decimal" min="0" max="25" class="input-clean"></label>
          <label class="check-field"><input v-model="parental.publicCare" type="checkbox"> 使用公共化托育</label>
          <p class="col-span-full text-[11px] text-ink-400 -mt-1">使用公共化托育時，育兒津貼不重複計。</p>
          <p v-if="parental.parent1Months > 6 || parental.parent2Months > 6 || parental.allowanceMonths > 25" class="col-span-full text-[11px] font-medium text-[#B3261E] -mt-1">2026 年現行制度每人每胎最多請領 6 個月、育兒津貼發放至滿 2 歲當月最多 25 個月，超過的月數已按上限計算；2027 年 1 月 1 日起留停津貼改為雙親各請滿 6 個月後再加 3 個月（每人最長 9 個月，單方請領仍為 6 個月；行政院已發布施行令、2027 年 1 月 1 日施行），屆時本工具會同步更新。</p>
          <p v-if="parentalResult.insuredSalaryCapped" class="col-span-full text-[11px] font-medium text-[#B3261E] -mt-1">平均月投保薪資上限為 45,800 元，已按上限計算（月薪高於上限時給付仍以 45,800 元為基準）。</p>
          <p class="col-span-full text-[11px] text-ink-400 -mt-1">合計為留停給付（請領月數）＋育兒津貼（發放月數）的總和，兩筆期間不同；留停期間的收入缺口已扣掉同時領的育兒津貼。</p>
        </div>
      </div>
      <ResultPanel eyebrow="家裡總共能領" label="加起來大概" :value="currency(parentalResult.total)" :insight="parentalInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: parentalChartItems }" :comparison-items="scenarioComparisonItems">
        <Metric label="留停給付" :value="currency(parentalResult.leaveBenefit)" />
        <Metric label="每月育兒津貼" :value="currency(parentalResult.allowanceMonthly)" />
        <Metric label="育兒津貼合計" :value="currency(parentalResult.allowanceTotal)" />
        <Metric label="留停期間收入缺口" :value="currency(parentalResult.incomeGap)" />
        <DecisionChart title="家庭現金流比較" caption="補助多少、還差多少" kind="columns" :items="parentalChartItems" />
      </ResultPanel>
    </section>

    <section v-else-if="type === 'home-cost'" class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>房屋持有條件</h2><p>房屋稅用房屋評定現值，不是成交價</p></div></div>
        <div class="field-grid">
          <label>房屋評定現值<ThousandsInput v-model="home.assessedHouseValue" aria-label="房屋評定現值" input-class="input-clean" /></label>
          <label>房屋稅率
            <select v-model.number="home.houseTaxRate" class="input-clean">
              <option :value="1">全國單一自住 1%</option><option :value="1.2">一般自住 1.2%</option>
              <option :value="1.5">出租 1–4 戶 1.5%</option><option :value="2">出租 5–6 戶 2%</option><option :value="2.4">出租 7 戶以上 2.4%</option>
              <option :value="2.6">非自住 1 戶 2.6%</option><option :value="3.2">非自住 2–4 戶 3.2%</option><option :value="3.8">非自住 5–6 戶 3.8%</option><option :value="4.8">非自住 7 戶以上 4.8%</option>
            </select>
          </label>
          <label>申報地價<ThousandsInput v-model="home.declaredLandValue" aria-label="申報地價" input-class="input-clean" /></label>
          <label>地價稅率（%）<input v-model.number="home.landTaxRate" v-sync-change type="text" inputmode="decimal" step="0.1" class="input-clean"></label>
          <label>房貸餘額<ThousandsInput v-model="home.mortgageBalance" aria-label="房貸餘額" input-class="input-clean" /><p v-if="homeMortgageInvalid" class="mt-1.5 text-xs font-medium text-[#B3261E]">房貸餘額不可為負數</p></label>
          <label>房貸年利率（%）<input v-model.number="home.mortgageRate" v-sync-change type="text" inputmode="decimal" step="0.01" class="input-clean"></label>
          <label>剩餘年限<input v-model="home.mortgageYears" v-sync-change type="text" inputmode="decimal" class="input-clean"></label>
          <label>每月管理費<ThousandsInput v-model="home.managementMonthly" aria-label="每月管理費" input-class="input-clean" /></label>
          <label>每年維修準備<ThousandsInput v-model="home.repairAnnual" aria-label="每年維修準備" input-class="input-clean" /></label>
          <label>每年住宅保險<ThousandsInput v-model="home.insuranceAnnual" aria-label="每年住宅保險" input-class="input-clean" /></label>
        </div>
      </div>
      <ResultPanel eyebrow="不只房貸" label="平均每個月要花" :value="homeMortgageInvalid ? '—' : currency(homeResult.monthlyCost)" :insight="homeMortgageInvalid ? '請先修正上方輸入再試算' : homeInsight" :share-url="scenarioShareUrl" :report-title="scenarioReportTitle" :share-image-data="{ breakdown: homeChartItems }" :comparison-items="scenarioComparisonItems">
        <template v-if="!homeMortgageInvalid">
        <Metric label="房貸月付現金流" :value="currency(homeResult.mortgagePayment)" />
        <Metric label="每年房屋稅" :value="currency(homeResult.houseTax)" />
        <Metric label="每年地價稅" :value="currency(homeResult.landTax)" />
        <Metric label="首年房貸利息" :value="currency(homeResult.firstYearInterest)" />
        <Metric label="每年持有成本" :value="currency(homeResult.annualCost)" />
        <Metric label="每年現金流出" :value="currency(homeResult.annualCashOutflow)" />
        <DecisionChart title="第一年持有成本有哪些" caption="沒算還掉的本金" kind="stack" :items="homeChartItems" />
        <div class="result-callout">成本沒算你還掉的本金；但每個月實際掏出去的錢是含完整房貸的。</div>
        <div style="grid-column:1/-1" class="flex justify-center rounded-lg bg-[#f6f0e4] px-3 py-2">
          <SnapshotButton tool-name="買房持有成本試算" :metrics="homeSnapshotMetrics" />
        </div>
        </template>
        <p v-else style="grid-column:1/-1" class="rounded-lg bg-[#f6f0e4] px-3 py-2 text-center text-sm font-semibold text-[#B3261E]">請先修正上方輸入再試算</p>
      </ResultPanel>
    </section>

    <section v-else class="calc-grid">
      <div class="input-panel">
        <div class="panel-title"><span>01</span><div><h2>試算工具</h2><p>請從工具目錄選擇要使用的試算</p></div></div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, defineComponent, h, onMounted, reactive, ref, watch } from 'vue';
import ThousandsInput from '../ThousandsInput.vue';
import SnapshotButton from '../SnapshotButton.vue';
import { vSyncChange } from '../../utils/vueSyncChange';
import { copyTextWithFallback } from '../../utils/clipboard';
import { normalizeMoneyField, parseMoneyInput } from '../../utils/moneyInput';
import { shareOrOpenFile } from '../../utils/shareFile';
import { carPresets, getCarPreset } from '../../data/carPresets';
import {
  calculateCarCost, calculateDebtConsolidation, calculateEstateTax, calculateGiftSplit, calculateHomeCost,
  calculateLaborPension, laborPensionStatutoryAge, calculateParentalBenefits, calculateSeparation,
  estimateResaleRate,
} from '../../utils/calculators/decisionTools';
import { calculateNationalPension } from '../../utils/calculators/nationalPension';

const props = defineProps({
  type: {
    type: String,
    required: true,
  },
});

const Metric = defineComponent({
  props: { label: String, value: [String, Number], tone: String },
  setup(p) { return () => h('div', { class: ['metric', p.tone && `metric-${p.tone}`] }, [h('span', p.label), h('strong', String(p.value))]); },
});
const chartPalette = ['#72dfba', '#32c99c', '#2a9b7e', '#b8c8be', '#e8b26f', '#e1806c', '#91a69a'];
const DecisionChart = defineComponent({
  props: {
    title: String,
    caption: String,
    kind: { type: String, default: 'columns' },
    items: { type: Array, default: () => [] },
  },
  setup(p) {
    return () => {
      const items = p.items
        .map((item, index) => ({
          ...item,
          value: Math.max(0, Number(item.value) || 0),
          color: item.color || chartPalette[index % chartPalette.length],
        }))
        .filter((item) => item.value > 0);
      if (!items.length) {
        return null;
      }
      const total = Math.max(1, items.reduce((sum, item) => sum + item.value, 0));
      const maximum = Math.max(1, ...items.map((item) => item.value));
      const ariaLabel = `${p.title}：${items.map((item) => `${item.label} ${item.displayValue}`).join('、')}`;
      const header = h('figcaption', { class: 'decision-chart-heading' }, [
        h('strong', p.title),
        h('span', p.caption),
      ]);
      if (p.kind === 'stack') {
        return h('figure', { class: 'decision-chart', role: 'img', 'aria-label': ariaLabel }, [
          header,
          h('div', { class: 'chart-stack', 'aria-hidden': 'true' }, items.map((item) => h('i', {
            key: item.label,
            style: { width: `${Math.max(1.5, item.value / total * 100)}%`, background: item.color },
            title: `${item.label} ${item.displayValue}`,
          }))),
          h('div', { class: 'chart-legend' }, items.map((item) => h('div', { key: item.label, class: 'chart-legend-item' }, [
            h('i', { style: { background: item.color }, 'aria-hidden': 'true' }),
            h('span', item.label),
            h('strong', item.displayValue),
          ]))),
        ]);
      }
      return h('figure', { class: 'decision-chart', role: 'img', 'aria-label': ariaLabel }, [
        header,
        h('div', { class: 'chart-columns' }, items.map((item) => h('div', { key: item.label, class: 'chart-column' }, [
          h('strong', { class: 'chart-column-value' }, item.displayValue),
          h('div', { class: 'chart-column-track', 'aria-hidden': 'true' }, [h('i', {
            style: { height: `${Math.max(7, item.value / maximum * 100)}%`, background: item.color },
          })]),
          h('span', { class: 'chart-column-label' }, item.label),
        ]))),
      ]);
    };
  },
});
const ResultPanel = defineComponent({
  props: {
    eyebrow: String,
    label: String,
    value: String,
    insight: String,
    shareUrl: String,
    reportTitle: String,
    shareImageData: Object,
    comparisonItems: { type: Array, default: () => [] },
  },
  setup(p, { slots }) {
    const copied = reactive({ value: false });
    const copyFailed = reactive({ value: false });
    const shared = reactive({ value: false });
    const shareFailed = reactive({ value: false });
    const imageStatus = reactive({ value: '' });
    // 結果分享四顆按鈕加大為可點尺寸（min-height 44px）：render function 內以
    // inline style 寫死，書式覆寫（.book-tool .result-copy，含 !important）才壓不過。
    // border 用 currentColor，淺底書式與深底面板都看得見邊框。
    const touchStyle = {
      minHeight: '44px',
      padding: '10px 16px !important',
      border: '1px solid currentColor !important',
      background: 'rgba(255,255,255,.08) !important',
    };
    const copySummary = async () => {
      const summary = `${p.label}：${p.value}\n判斷提示：${p.insight ?? ''}\n${window.location.href}`;
      const ok = await copyTextWithFallback(summary);
      if (ok) {
        window.taicalcTrackEvent?.('result_copy', { copy_method: 'decision_summary' });
        copied.value = true;
        window.setTimeout(() => { copied.value = false; }, 1600);
      } else {
        copyFailed.value = true;
        window.setTimeout(() => { copyFailed.value = false; }, 2500);
      }
    };
    const shareResult = async () => {
      const url = p.shareUrl || window.location.href;
      const shareData = {
        title: p.reportTitle || document.title,
        text: `${p.label}：${p.value}｜TaiCalc`,
        url,
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
          window.taicalcTrackEvent?.('result_share', { share_method: 'native' });
        } else {
          const ok = await copyTextWithFallback(url);
          if (ok) {
            window.taicalcTrackEvent?.('result_share', { share_method: 'clipboard' });
            shared.value = true;
            window.setTimeout(() => { shared.value = false; }, 1600);
          } else {
            shareFailed.value = true;
            window.setTimeout(() => { shareFailed.value = false; }, 2500);
          }
        }
      } catch (error) {
        if (error?.name !== 'AbortError') {
          shared.value = false;
        }
      }
    };
    const printReport = () => {
      window.taicalcTrackEvent?.('report_print', { report_type: 'decision_result' });
      window.print();
    };
    const downloadShareImage = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const context = canvas.getContext('2d');
      if (!context) {
        return;
      }
      const breakdown = Array.isArray(p.shareImageData?.breakdown)
        ? p.shareImageData.breakdown.slice(0, 5)
        : [];
      const maxValue = Math.max(1, ...breakdown.map((item) => Number(item.value) || 0));

      context.fillStyle = '#f6f0e4';
      context.fillRect(0, 0, 1200, 630);
      context.fillStyle = '#1C1B1A';
      context.fillRect(52, 48, 1096, 534);
      context.fillStyle = '#f2c230';
      context.fillRect(52, 48, 12, 534);

      context.fillStyle = '#f2c230';
      context.font = '700 24px Arial, sans-serif';
      context.fillText('TAICALC · 決策試算報告', 102, 108);
      context.fillStyle = '#ffffff';
      context.font = '700 46px Arial, sans-serif';
      context.fillText(p.reportTitle || 'TaiCalc 試算結果', 102, 172);
      context.fillStyle = '#b8c8be';
      context.font = '24px Arial, sans-serif';
      context.fillText(p.label || '平均每月總成本', 102, 222);
      context.fillStyle = '#ffffff';
      context.font = '700 66px Arial, sans-serif';
      context.fillText(p.value || '', 102, 296);

      let y = 354;
      breakdown.forEach((item) => {
        const amount = Number(item.value) || 0;
        const width = Math.max(8, 430 * amount / maxValue);
        context.fillStyle = '#b8c8be';
        context.font = '20px Arial, sans-serif';
        context.fillText(String(item.label), 102, y);
        context.fillStyle = '#2f7550';
        context.fillRect(260, y - 17, width, 16);
        context.fillStyle = '#eef7f1';
        context.font = '700 18px Arial, sans-serif';
        context.fillText(String(item.displayValue), 718, y);
        y += 42;
      });

      context.fillStyle = '#91a69a';
      context.font = '20px Arial, sans-serif';
      context.fillText('把複雜規則，算成清楚選擇', 830, 520);
      context.fillStyle = '#f2c230';
      context.font = '700 24px Arial, sans-serif';
      context.fillText('taicalc.com', 932, 554);

      canvas.toBlob(async (blob) => {
        if (!blob) {
          imageStatus.value = 'failed';
          window.setTimeout(() => { imageStatus.value = ''; }, 2500);
          return;
        }
        // iOS Safari 不支援 a.download：先走系統分享，不支援時開新分頁長按儲存
        const result = await shareOrOpenFile(blob, 'taicalc-result.png');
        if (result === 'cancelled') return;
        imageStatus.value = result;
        window.taicalcTrackEvent?.('result_share', { share_method: result === 'shared' ? 'native' : 'image_open_tab' });
        window.setTimeout(() => { imageStatus.value = ''; }, 3000);
      }, 'image/png');
    };
    return () => h('aside', { class: 'result-panel', id: 'decision-result', 'aria-live': 'polite' }, [
      h('div', { class: 'result-heading' }, [
        h('p', { class: 'result-eyebrow' }, p.eyebrow),
        h('div', { class: 'result-actions' }, [
          h('button', { type: 'button', class: 'result-copy', style: touchStyle, onClick: copySummary, title: '複製結果摘要', 'aria-label': '複製結果摘要' }, copyFailed.value ? '複製失敗' : copied.value ? '已複製' : '複製'),
          p.shareUrl ? h('button', { type: 'button', class: 'result-copy', style: touchStyle, onClick: shareResult, title: '分享完整試算結果', 'aria-label': '分享完整試算結果' }, shareFailed.value ? '複製失敗' : shared.value ? '已複製' : '分享') : null,
          p.shareImageData ? h('button', { type: 'button', class: 'result-copy', style: touchStyle, onClick: downloadShareImage, title: imageStatus.value === 'opened' ? '已在新分頁開啟圖片，長按圖片儲存' : '下載分享圖片', 'aria-label': '下載分享圖片' }, imageStatus.value === 'shared' ? '已分享' : imageStatus.value === 'opened' ? '已開啟' : imageStatus.value === 'failed' ? '下載失敗' : '分享圖') : null,
          h('button', { type: 'button', class: 'result-copy', style: touchStyle, onClick: printReport, title: '列印或儲存 PDF', 'aria-label': '列印或儲存 PDF' }, 'PDF'),
        ]),
      ]),
      h('span', { class: 'result-label' }, p.label),
      h('strong', { class: 'result-total', 'data-mobile-result': p.label }, p.value),
      p.insight ? h('div', { class: 'result-insight' }, [
        h('span', '判斷提示'),
        h('p', p.insight),
      ]) : null,
      h('div', { class: 'result-metrics' }, [
        ...(slots.default?.() ?? []),
        p.comparisonItems.length ? h(DecisionChart, {
          title: '方案 A／B 比較',
          caption: 'A 為儲存方案，B 為目前輸入',
          kind: 'columns',
          items: p.comparisonItems,
        }) : null,
      ]),
    ]);
  },
});

const currency = (value) => new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'TWD', maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);
const compactCurrency = (value) => new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'TWD', notation: 'compact', maximumFractionDigits: 1 }).format(Number.isFinite(value) ? value : 0);
const percent = (value) => `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}%`;
const duration = (months) => !Number.isFinite(months) ? '無法清償' : `${Math.floor(months / 12)} 年 ${months % 12} 月`;

const car = reactive({ price: 1_000_000, downPayment: 200_000, annualRate: 3, loanYears: 5, years: 8, cc: 1800, fuel: 'gasoline', annualKm: 15_000, efficiency: 14, energyPrice: 31, insuranceAnnual: 25_000, maintenanceAnnual: 15_000, parkingMonthly: 3_000 });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['price', 'downPayment', 'cc', 'annualKm', 'insuranceAnnual', 'maintenanceAnnual', 'parkingMonthly']) normalizeMoneyField(car, k);
const selectedCarPreset = ref('');
const carScenarioSaved = ref(false);
const hasSavedCarScenario = ref(false);
const savedCarScenario = ref(null);
const activeCarPreset = computed(() => getCarPreset(selectedCarPreset.value));
const carStateKeys = ['price', 'downPayment', 'annualRate', 'loanYears', 'years', 'cc', 'fuel', 'annualKm', 'efficiency', 'energyPrice', 'insuranceAnnual', 'maintenanceAnnual', 'parkingMonthly'];

const applyCarPreset = () => {
  const preset = activeCarPreset.value;
  if (!preset) {
    return;
  }
  car.price = preset.price;
  car.downPayment = Math.round(preset.price * 0.2);
  car.cc = preset.cc;
  car.fuel = preset.fuel;
  car.efficiency = preset.efficiency;
  carScenarioSaved.value = false;
  window.taicalcTrackEvent?.('scenario_preset', {
    preset_id: preset.id,
    preset_type: 'car',
  });
};

const serializeCar = () => Object.fromEntries(carStateKeys.map((key) => [key, car[key]]));
const applyCarState = (state) => {
  carStateKeys.forEach((key) => {
    if (!(key in state)) {
      return;
    }
    if (key === 'fuel') {
      if (['gasoline', 'hybrid', 'diesel', 'electric'].includes(state[key])) {
        car[key] = state[key];
      }
      return;
    }
    const value = Number(state[key]);
    if (Number.isFinite(value)) {
      car[key] = value;
    }
  });
};

const carShareUrl = computed(() => {
  if (typeof window === 'undefined') {
    return '';
  }
  const url = new URL(window.location.href);
  url.search = '';
  if (selectedCarPreset.value) {
    url.searchParams.set('preset', selectedCarPreset.value);
  }
  Object.entries(serializeCar()).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  return url.toString();
});

const saveCarScenario = () => {
  try {
    const snapshot = {
      preset: selectedCarPreset.value,
      values: serializeCar(),
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem('taicalc_car_scenario', JSON.stringify(snapshot));
    savedCarScenario.value = snapshot;
    hasSavedCarScenario.value = true;
    carScenarioSaved.value = true;
    window.taicalcTrackEvent?.('scenario_save', { scenario_type: 'car', storage: 'local' });
    window.setTimeout(() => { carScenarioSaved.value = false; }, 1800);
  } catch {
    carScenarioSaved.value = false;
  }
};

const loadCarScenario = () => {
  try {
    const saved = savedCarScenario.value ?? JSON.parse(localStorage.getItem('taicalc_car_scenario') || '{}');
    savedCarScenario.value = saved;
    selectedCarPreset.value = typeof saved.preset === 'string' ? saved.preset : '';
    if (saved.values && typeof saved.values === 'object') {
      applyCarState(saved.values);
    }
    window.taicalcTrackEvent?.('scenario_load', { scenario_type: 'car', storage: 'local' });
  } catch {
    hasSavedCarScenario.value = false;
  }
};

// 中間輸入狀態（如打到小數點 900000.）欄位暫為字串，計算前先解析，避免歸零閃爍
const carResult = computed(() => calculateCarCost({ ...car, price: parseMoneyInput(car.price), downPayment: parseMoneyInput(car.downPayment), cc: parseMoneyInput(car.cc), annualKm: parseMoneyInput(car.annualKm), insuranceAnnual: parseMoneyInput(car.insuranceAnnual), maintenanceAnnual: parseMoneyInput(car.maintenanceAnnual), parkingMonthly: parseMoneyInput(car.parkingMonthly), resaleRate: estimateResaleRate(car.years) }));
const carResaleRate = computed(() => estimateResaleRate(car.years));
const carCostBreakdown = computed(() => {
  const years = Math.min(50, Math.max(1, Number.isFinite(car.years) ? car.years : 1));
  const nonNeg = (v) => parseMoneyInput(v);
  const values = [
    { label: '折舊', value: carResult.value.depreciation },
    { label: '停車', value: nonNeg(car.parkingMonthly) * 12 * years },
    { label: '能源', value: carResult.value.energyAnnual * years },
    { label: '保險', value: nonNeg(car.insuranceAnnual) * years },
    { label: '保養維修', value: nonNeg(car.maintenanceAnnual) * years },
    { label: '稅費', value: (carResult.value.licenseTax + carResult.value.fuelFee) * years },
    { label: '貸款利息', value: carResult.value.loanInterest },
  ].filter((item) => item.value > 0);
  const total = values.reduce((sum, item) => sum + item.value, 0) || 1;
  return values
    .map((item) => ({ ...item, percent: Math.max(2, Math.round(item.value / total * 100)) }))
    .sort((a, b) => b.value - a.value);
});
const carChartItems = computed(() => carCostBreakdown.value.map((item) => ({
  ...item,
  displayValue: compactCurrency(item.value),
})));
const carComparisonItems = computed(() => {
  const savedValues = savedCarScenario.value?.values;
  if (!savedValues) {
    return [];
  }
  const savedResult = calculateCarCost({ ...savedValues, resaleRate: estimateResaleRate(savedValues.years) });
  return [
    { label: '方案 A', value: savedResult.monthlyTrueCost, displayValue: compactCurrency(savedResult.monthlyTrueCost) },
    { label: '目前方案 B', value: carResult.value.monthlyTrueCost, displayValue: compactCurrency(carResult.value.monthlyTrueCost), color: '#e8b26f' },
  ];
});
const carDebtTransferUrl = computed(() => {
  const scenario = {
    debts: [
      { balance: Math.max(0, car.price - car.downPayment), months: Math.max(1, car.loanYears * 12), payment: carResult.value.payment },
      { balance: 0, months: 0, payment: 0 },
      { balance: 0, months: 0, payment: 0 },
    ],
  };
  return `/tools/debt-consolidation-calculator?scenario=${encodeURIComponent(JSON.stringify(scenario))}`;
});
const carShareImageData = computed(() => ({
  breakdown: carChartItems.value,
}));
const carInsight = computed(() => {
  const yearly = carResult.value.monthlyTrueCost * 12;
  const depreciation = carResult.value.depreciation / Math.max(car.years, 1);
  return depreciation > yearly * .35
    ? '折舊是你養車花最多的一塊。比車的時候，中古車還值多少，通常比油耗差一點點更影響總花費。'
    : '平常養車的開銷佔比偏高。可以先從里程、停車、保險下手，看看每個月還剩多少能花。';
});

onMounted(() => {
  if (props.type !== 'car') {
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem('taicalc_car_scenario') || 'null');
    savedCarScenario.value = saved;
    hasSavedCarScenario.value = Boolean(saved?.values);
  } catch {
    hasSavedCarScenario.value = false;
  }
  const params = new URLSearchParams(window.location.search);
  const preset = params.get('preset');
  if (preset && getCarPreset(preset)) {
    selectedCarPreset.value = preset;
  }
  const state = {};
  carStateKeys.forEach((key) => {
    const value = params.get(key);
    if (value !== null) {
      state[key] = value;
    }
  });
  applyCarState(state);
});
const separation = reactive({ averageMonthlyWage: 50_000, regularMonthlyWage: 50_000, serviceYears: 3, noticeDaysGiven: 0, unusedLeaveDays: 7, workedDays: 15 });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['averageMonthlyWage', 'regularMonthlyWage', 'noticeDaysGiven', 'unusedLeaveDays', 'workedDays']) normalizeMoneyField(separation, k);
const separationResult = computed(() => calculateSeparation(separation));
const separationChartItems = computed(() => [
  { label: '資遣費', value: separationResult.value.severance },
  { label: '預告工資', value: separationResult.value.noticePay },
  { label: '未休特休', value: separationResult.value.unusedLeavePay },
  { label: '最後薪資', value: separationResult.value.finalSalary },
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const separationInsight = computed(() => separationResult.value.severance > 0
  ? '先拿薪資單跟出勤紀錄一項一項對；資遣費、預告工資、沒休完的特休要分開列。'
  : '現在算出來資遣費是 0，先確認你是哪種離職；自己辭職跟被資遣，能拿的不一樣。');
const debts = reactive([{ balance: 300_000, months: 36, payment: 9_500 }, { balance: 200_000, months: 24, payment: 9_000 }, { balance: 0, months: 0, payment: 0 }]);
for (const d of debts) for (const k of ['balance','months','payment']) normalizeMoneyField(d, k);
const debtPlan = reactive({ rate: 5, years: 5, fee: 5_000, penalty: 0, extra: 2_000 });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['years', 'fee', 'penalty', 'extra']) normalizeMoneyField(debtPlan, k);
const debtResult = computed(() => calculateDebtConsolidation(debts, debtPlan.rate, debtPlan.years, debtPlan.fee, debtPlan.penalty, debtPlan.extra));
const debtChartItems = computed(() => [
  { label: '目前月付', value: debtResult.value.currentPayment },
  ...(debtResult.value.newTermValid ? [{ label: '整合後', value: debtResult.value.newPayment }] : []),
  ...(debtResult.value.newTermValid && debtResult.value.balance > 0 && debtPlan.extra > 0 ? [{ label: '加速還款', value: debtResult.value.newPayment + debtPlan.extra, color: '#e8b26f' }] : []),
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const debtInsight = computed(() => {
  const r = debtResult.value;
  if (!r.newTermValid) return '請輸入整合後新期限（至少 1 年），整合後月付與總成本才會算出來。';
  if (r.hasBroken) return '有筆債務月付連本金都 cover 不了，先檢查數字有沒有填錯。';
  if (!(r.balance > 0)) return '先填至少一筆債務的餘額、剩餘期數和目前月付，整合前後才有得比。';
  if (r.monthlySavings > 0 && r.totalCostDiff <= 0) return '每月輕鬆、總成本也沒變多，這整合划算。辦之前還是要看綁約期和總費用年百分率。';
  if (r.monthlySavings > 0) return '每月少付，但總成本變多了（期限拉長）。拿現金流換總利息，值不值得看你現在的壓力。';
  if (r.totalCostDiff < 0) return '每月要多付一點，但總成本變少了。現金流撐得住，這種整合反而划算；辦之前還是要看綁約期和總費用年百分率。';
  return '整合後每月沒比較輕鬆，總成本也沒少，這方案不用考慮。';
});
const laborPension = reactive({ averageInsuredSalary: 45_800, insuredYears: 30, claimAge: 65, birthYearRoc: 51, lumpSumEligible: true });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['averageInsuredSalary', 'birthYearRoc']) normalizeMoneyField(laborPension, k);
// 年資未滿 15 年尚不符合老年年金資格，但可請領老年一次金：一次金估算一律顯示
const pensionUnder15 = computed(() => laborPension.insuredYears > 0 && laborPension.insuredYears < 15);
const showLumpSum = computed(() => laborPension.lumpSumEligible || pensionUnder15.value);
const statutoryAgeDisplay = computed(() => laborPensionStatutoryAge(laborPension.birthYearRoc));
const laborPensionResult = computed(() => calculateLaborPension(laborPension.averageInsuredSalary, laborPension.insuredYears, laborPension.claimAge, showLumpSum.value, statutoryAgeDisplay.value));
const pensionChartItems = computed(() => [
  { label: '月領 1 年', value: laborPensionResult.value.annual },
  { label: '月領 5 年', value: laborPensionResult.value.annual * 5 },
  { label: '月領 10 年', value: laborPensionResult.value.annual * 10 },
  ...(showLumpSum.value ? [{ label: '一次領', value: laborPensionResult.value.lumpSum, color: '#e8b26f' }] : []),
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const pensionInsight = computed(() => pensionUnder15.value
  ? '年資未滿 15 年還不能領月領年金；一次請領估算是目前年資能領的金額。繼續加保到滿 15 年改領年金，幾年打平看「月領幾年打平」。'
  : laborPension.claimAge < 65
    ? '提早領會永久打折；如果錢夠用，可以把延後領之後每個月多領的也一起比比看。'
    : '月領適合拿來規劃長期生活費；能不能一次領、實際領多少，還是要查你勞保局的個人資料。');
const nationalPension = reactive({ insuredYears: 10, insuredMonths: 0, receivesLaborAnnuity: false });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['insuredYears', 'insuredMonths']) normalizeMoneyField(nationalPension, k);
const nationalPensionResult = computed(() => calculateNationalPension(nationalPension.insuredYears, nationalPension.insuredMonths, nationalPension.receivesLaborAnnuity));
const nationalPensionChartItems = computed(() => [
  { label: '月領 1 年', value: nationalPensionResult.value.annual },
  { label: '月領 5 年', value: nationalPensionResult.value.annual * 5 },
  { label: '月領 10 年', value: nationalPensionResult.value.annual * 10 },
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const nationalPensionInsight = computed(() => {
  const r = nationalPensionResult.value;
  if (!(r.years > 0)) return '先填國保年資：勞保局 e 化服務系統查得到，不知道就先填大概的年數。';
  if (r.aFormulaBlocked) return '同時領勞保老年年金或公保養老年金，只能用 B 式計給；這筆和勞保年金分開算、一起領。';
  return r.formula === 'A 式'
    ? `年資 ${r.years.toFixed(1)} 年，A 式有 4,049 元加計金額所以較高；年資到約 29.5 年後換 B 式較高。`
    : `年資 ${r.years.toFixed(1)} 年已超過約 29.5 年分界，B 式較高；A 式加計金額 4,049 元已經追不上。`;
});
const tax = reactive({ type: 'estate', gross: 30_000_000, debts: 2_000_000, spouse: true, children: 2, parents: 0, disabled: 0, otherDeductions: 0, minorChildren: 0, minorYears: 0, siblings: 0, minorSiblings: 0, minorSiblingYears: 0, dutyDeath: false, year: 116 });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['gross', 'debts', 'children', 'parents', 'disabled', 'minorChildren', 'siblings', 'minorSiblings', 'otherDeductions']) normalizeMoneyField(tax, k);
watch(() => tax.type, (type) => {
  tax.gross = type === 'gift' ? 3_000_000 : 30_000_000;
  tax.debts = type === 'gift' ? 0 : 2_000_000;
  tax.otherDeductions = 0;
  tax.minorChildren = 0;
  tax.minorYears = 0;
  tax.siblings = 0;
  tax.minorSiblings = 0;
  tax.minorSiblingYears = 0;
  tax.dutyDeath = false;
}, { flush: 'sync' });
const taxResult = computed(() => calculateEstateTax(tax));
const giftSplit = computed(() => calculateGiftSplit({ gross: tax.gross, debts: tax.debts, otherDeductions: tax.otherDeductions }, tax.year));
const taxChartItems = computed(() => [
  { label: tax.type === 'estate' ? '遺產總額' : '贈與總額', value: tax.gross },
  { label: '要課稅的淨額', value: taxResult.value.net },
  { label: '要繳的稅', value: taxResult.value.tax, color: '#e8b26f' },
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const taxInsight = computed(() => taxResult.value.tax > 0
  ? '已經要課稅了。財產怎麼估、哪些能扣、什麼時候贈與都會影響結果，正式申報前一項一項對。'
  : '現在算起來還不用繳稅，但財產價值跟扣除額的證明要留好，也要注意同一年累計贈與了多少。');
const parental = reactive({ insuredSalary: 40_000, parent1Months: 6, parent2Months: 6, childOrder: 1, allowanceMonths: 24, publicCare: false });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['insuredSalary', 'parent1Months', 'parent2Months', 'childOrder', 'allowanceMonths']) normalizeMoneyField(parental, k);
const parentalResult = computed(() => calculateParentalBenefits(parental));
const parentalChartItems = computed(() => [
  { label: '留停給付', value: parentalResult.value.leaveBenefit },
  { label: '育兒津貼', value: parentalResult.value.allowanceTotal },
  { label: '收入缺口', value: parentalResult.value.incomeGap, color: '#e8b26f' },
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const parentalInsight = computed(() => parental.publicCare
  ? '送公托或準公托的話，補助是另一套算法，要看你孩子實際送哪種去對能領的項目。'
  : parentalResult.value.incomeGap > 0
    ? '留停那段時間收入還是不夠，建議把這個缺口算進至少 6 個月的家庭預備金。'
    : '目前沒有留停收入缺口；填入請領月數後，這裡會估算留停期間少領的收入。');
const home = reactive({ assessedHouseValue: 2_000_000, houseTaxRate: 1.2, declaredLandValue: 1_500_000, landTaxRate: 0.2, mortgageBalance: 10_000_000, mortgageRate: 2.3, mortgageYears: 30, managementMonthly: 3_000, repairAnnual: 50_000, insuranceAnnual: 5_000 });
// 千分位逗號不截斷（2026-12-29 巡檢第8組同型掃除）
for (const k of ['mortgageYears']) normalizeMoneyField(home, k);
const homeResult = computed(() => calculateHomeCost(home));
// 房貸餘額負數不可靜默以 $0 計算（monthlyPayment 會把 ≤0 本金當 0 回傳）：
// 顯示紅字提示，結果區改顯示「請先修正上方輸入再試算」。
const homeMortgageInvalid = computed(() => Number(home.mortgageBalance) < 0);
const homeSnapshotMetrics = computed(() => [
  { label: '平均每月持有成本', value: currency(homeResult.value.monthlyCost) },
  { label: '房貸月付', value: currency(homeResult.value.mortgagePayment) },
  { label: '每年持有成本', value: currency(homeResult.value.annualCost) },
]);
const homeChartItems = computed(() => [
  { label: '首年利息', value: homeResult.value.firstYearInterest },
  { label: '管理費', value: home.managementMonthly * 12 },
  { label: '維修準備', value: home.repairAnnual },
  { label: '房屋稅', value: homeResult.value.houseTax },
  { label: '地價稅', value: homeResult.value.landTax },
  { label: '住宅保險', value: home.insuranceAnnual },
].map((item) => ({ ...item, displayValue: compactCurrency(item.value) })));
const homeInsight = computed(() => `房貸之外，每個月還要多花約 ${currency(homeResult.value.monthlyCost)} 在養房；看房子的時候，把它跟家裡固定開銷一起算算看撐不撐得住。`);


const scenarioSaved = ref(false);
const hasSavedScenario = ref(false);
const savedScenarioPayload = ref(null);
const scenarioStorageKey = computed(() => `taicalc_${props.type}_scenario`);
const scenarioReportTitle = computed(() => ({
  separation: '離職結算試算',
  debt: '債務整合比較',
  'labor-pension': '勞保老年年金試算',
  'national-pension': '國民年金老年年金試算',
  'estate-tax': '遺產與贈與稅試算',
  parental: '育兒與育嬰留停收入試算',
  'home-cost': '買房持有成本試算',
})[props.type] || 'TaiCalc 決策試算');

const cloneScenario = (value) => JSON.parse(JSON.stringify(value));
const currentScenarioPayload = () => {
  switch (props.type) {
    case 'separation': return { separation: cloneScenario(separation) };
    case 'debt': return { debts: cloneScenario(debts), debtPlan: cloneScenario(debtPlan) };
    case 'labor-pension': return { laborPension: cloneScenario(laborPension) };
    case 'national-pension': return { nationalPension: cloneScenario(nationalPension) };
    case 'estate-tax': return { tax: cloneScenario(tax) };
    case 'parental': return { parental: cloneScenario(parental) };
    case 'home-cost': return { home: cloneScenario(home) };
    default: return {};
  }
};

const scenarioPrimaryValue = (payload) => {
  if (!payload) {
    return 0;
  }
  switch (props.type) {
    case 'separation':
      return calculateSeparation(payload.separation).total;
    case 'debt': {
      const plan = payload.debtPlan;
      return calculateDebtConsolidation(payload.debts, plan.rate, plan.years, plan.fee, plan.penalty, plan.extra).newPayment;
    }
    case 'labor-pension': {
      const data = payload.laborPension;
      return calculateLaborPension(data.averageInsuredSalary, data.insuredYears, data.claimAge, data.lumpSumEligible, laborPensionStatutoryAge(data.birthYearRoc)).monthly;
    }
    case 'national-pension': {
      const data = payload.nationalPension;
      return calculateNationalPension(data.insuredYears, data.insuredMonths, data.receivesLaborAnnuity).monthly;
    }
    case 'estate-tax':
      return calculateEstateTax(payload.tax).tax;
    case 'parental':
      return calculateParentalBenefits(payload.parental).total;
    case 'home-cost':
      return calculateHomeCost(payload.home).monthlyCost;
    default:
      return 0;
  }
};

const scenarioComparisonItems = computed(() => {
  if (!savedScenarioPayload.value) {
    return [];
  }
  try {
    const savedValue = scenarioPrimaryValue(savedScenarioPayload.value);
    const currentValue = scenarioPrimaryValue(currentScenarioPayload());
    return [
      { label: '方案 A', value: savedValue, displayValue: compactCurrency(savedValue) },
      { label: '目前方案 B', value: currentValue, displayValue: compactCurrency(currentValue), color: '#e8b26f' },
    ];
  } catch {
    return [];
  }
});

const assignKnown = (target, source) => {
  if (!source || typeof source !== 'object') {
    return;
  }
  Object.keys(target).forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(source, key) && typeof source[key] !== 'object') {
      target[key] = source[key];
    }
  });
};

const applyScenarioPayload = (payload) => {
  if (!payload || typeof payload !== 'object') {
    return;
  }
  switch (props.type) {
    case 'separation':
      assignKnown(separation, payload.separation);
      break;
    case 'debt':
      if (Array.isArray(payload.debts)) {
        payload.debts.slice(0, 3).forEach((item, index) => assignKnown(debts[index], item));
      }
      assignKnown(debtPlan, payload.debtPlan);
      break;
    case 'labor-pension':
      assignKnown(laborPension, payload.laborPension);
      break;
    case 'national-pension':
      assignKnown(nationalPension, payload.nationalPension);
      break;
    case 'estate-tax':
      assignKnown(tax, payload.tax);
      if (tax.type !== 'estate' && tax.type !== 'gift') tax.type = 'estate';
      if (tax.year !== 115 && tax.year !== 116) tax.year = 116;
      break;
    case 'parental':
      assignKnown(parental, payload.parental);
      break;
    case 'home-cost':
      assignKnown(home, payload.home);
      break;
  }
};

const scenarioShareUrl = computed(() => {
  if (typeof window === 'undefined' || props.type === 'car') {
    return '';
  }
  const url = new URL(window.location.href);
  // 保留 tab 參數：合併進宿主頁分頁的試算（如房貸頁持有成本）分享連結要能回到同一分頁
  const tab = url.searchParams.get('tab');
  url.search = '';
  if (tab) url.searchParams.set('tab', tab);
  url.searchParams.set('scenario', JSON.stringify(currentScenarioPayload()));
  return url.toString();
});

const saveCurrentScenario = () => {
  try {
    const values = currentScenarioPayload();
    localStorage.setItem(scenarioStorageKey.value, JSON.stringify({
      values,
      savedAt: new Date().toISOString(),
    }));
    savedScenarioPayload.value = cloneScenario(values);
    hasSavedScenario.value = true;
    scenarioSaved.value = true;
    window.taicalcTrackEvent?.('scenario_save', { scenario_type: props.type, storage: 'local' });
    window.setTimeout(() => { scenarioSaved.value = false; }, 1600);
  } catch {
    scenarioSaved.value = false;
  }
};

const loadCurrentScenario = () => {
  try {
    const saved = savedScenarioPayload.value
      ? { values: savedScenarioPayload.value }
      : JSON.parse(localStorage.getItem(scenarioStorageKey.value) || '{}');
    savedScenarioPayload.value = cloneScenario(saved.values);
    applyScenarioPayload(saved.values);
    window.taicalcTrackEvent?.('scenario_load', { scenario_type: props.type, storage: 'local' });
  } catch {
    hasSavedScenario.value = false;
  }
};

onMounted(() => {
  if (props.type === 'car') {
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(scenarioStorageKey.value) || 'null');
    savedScenarioPayload.value = saved?.values ? cloneScenario(saved.values) : null;
    hasSavedScenario.value = Boolean(savedScenarioPayload.value);
  } catch {
    hasSavedScenario.value = false;
  }
  const serialized = new URLSearchParams(window.location.search).get('scenario');
  if (!serialized) {
    return;
  }
  try {
    applyScenarioPayload(JSON.parse(serialized));
  } catch {
    // Invalid shared state falls back to safe defaults.
  }
});
</script>

<style>
.calc-grid{display:grid;gap:1rem;align-items:start}.input-panel,.result-panel{border:1px solid #d8e1db;background:rgba(255,255,255,.94);border-radius:1.35rem;padding:1.1rem;box-shadow:0 18px 48px -36px rgba(9,35,26,.4)}.panel-title{display:flex;gap:.8rem;align-items:flex-start;margin-bottom:1rem}.panel-title>span{display:grid;place-items:center;width:2rem;height:2rem;border-radius:.7rem;background:#102419;color:#fff;font-size:.68rem;font-weight:700}.panel-title h2{font-size:1rem;font-weight:700;color:#102419}.panel-title p{font-size:.75rem;color:#687b6e;margin-top:.15rem}.panel-title-secondary{margin-top:1.5rem;padding-top:1.5rem;border-top:1px solid #D8E1DB}.preset-panel{margin-bottom:1rem;padding:1rem;border:1px solid #c9e9dc;border-radius:1rem;background:#EEF7F1}.preset-panel label{font-size:.72rem;font-weight:700;color:#1D4B34}.preset-source{margin-top:.65rem;font-size:.68rem;line-height:1.55;color:#5C665D}.preset-source a{color:#0B7C62;text-decoration:underline;text-underline-offset:2px}.field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.85rem}.field-grid label,.debt-row label,.scenario-row label{font-size:.72rem;font-weight:600;color:#45594b}.input-clean{margin-top:.35rem}.check-field{display:flex;align-items:center;gap:.55rem;grid-column:1/-1;padding:.8rem;border:1px solid #D8E1DB;border-radius:.8rem;background:#FDFCF8}.check-field input{width:1rem;height:1rem;accent-color:#139b79}.resale-note{grid-column:1/-1;border-top:1px solid #D8E1DB;padding-top:.75rem;margin-top:.25rem;font-size:.72rem;font-weight:600;color:#44403C}.resale-note span{display:block}.resale-note strong{display:block;margin-top:.35rem;font-size:1.05rem;color:#1C1B1A}.resale-note em{display:block;font-style:normal;font-weight:400;color:#5C665D;font-size:.65rem;margin-top:.2rem;line-height:1.5}.debt-rate-note{grid-column:1/-1;margin:.2rem 0 0;font-size:.68rem;color:#5C665D;line-height:1.6;list-style:none;padding-left:0}.debt-rate-note::before{content:"ⓘ ";color:#139b79}.scenario-actions{display:flex;align-items:center;flex-wrap:wrap;gap:.55rem;margin-top:1rem;padding-top:1rem;border-top:1px solid #D8E1DB}.scenario-actions button{border:1px solid #B8C8BE;border-radius:999px;padding:.45rem .75rem;color:#1D4B34;background:#fff;font-size:.68rem;font-weight:700;transition:.18s ease}.scenario-actions button:hover{border-color:#139b79;background:#EEF7F1}.scenario-actions span{flex-basis:100%;font-size:.65rem;color:#5C665D}.scope-note,.result-callout{margin-top:1rem;border-radius:.8rem;background:#EEF7F1;color:#09634f;padding:.75rem;font-size:.72rem;line-height:1.6}.result-panel{position:sticky;top:5rem;background:#102419;color:#fff;border-color:#102419;overflow:hidden}.result-panel:before{content:"";position:absolute;width:12rem;height:12rem;border-radius:50%;background:rgba(54,196,155,.16);right:-4rem;top:-5rem}.result-heading{position:relative;display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}.result-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:.35rem}.result-eyebrow{color:#72dfba;font-size:.68rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;padding-top:.4rem}.result-copy{border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:.35rem .65rem;color:#c8d4cb;font-size:.65rem;font-weight:600;transition:.18s ease}.result-copy:hover{border-color:#72dfba;color:#fff;background:rgba(114,223,186,.1)}.result-label{position:relative;display:block;color:#c8d4cb;font-size:.78rem;margin-top:1rem}.result-total{position:relative;display:block;font-size:clamp(2.5rem,10vw,2.75rem);line-height:1.15;margin:.3rem 0 1rem;letter-spacing:-.04em;white-space:nowrap}.result-insight{position:relative;margin-bottom:1rem;border-left:2px solid #72dfba;background:rgba(114,223,186,.08);border-radius:0 .75rem .75rem 0;padding:.7rem .8rem}.result-insight span{display:block;color:#72dfba;font-size:.62rem;font-weight:700;letter-spacing:.08em}.result-insight p{margin-top:.25rem;color:#D8E1DB;font-size:.72rem;line-height:1.55}.result-metrics{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}.metric{background:rgba(255,255,255,.075);border:1px solid rgba(255,255,255,.09);border-radius:.8rem;padding:.75rem}.metric span{display:block}.metric strong{display:block;white-space:nowrap}.metric span{color:#a5b5aa;font-size:.65rem}.metric strong{font-size:.86rem;margin-top:.25rem}.metric-good strong{color:#72dfba}.metric-bad strong{color:#fda4af}.cost-breakdown{grid-column:1/-1;margin-top:.35rem;padding:.85rem;border:1px solid rgba(255,255,255,.09);border-radius:.9rem;background:rgba(255,255,255,.055)}.breakdown-heading,.breakdown-row>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:1rem}.breakdown-heading{margin-bottom:.7rem}.breakdown-heading strong{font-size:.72rem}.breakdown-heading span{font-size:.62rem;color:#91a69a}.breakdown-row+.breakdown-row{margin-top:.55rem}.breakdown-row span{font-size:.64rem;color:#b8c8be}.breakdown-row strong{font-size:.64rem;color:#eef7f1}.breakdown-track{height:.28rem;margin-top:.25rem;overflow:hidden;border-radius:999px;background:rgba(255,255,255,.09)}.breakdown-track i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#32c99c,#72dfba)}.result-panel .result-callout{grid-column:1/-1;background:rgba(114,223,186,.1);color:#a9efd4;border:1px solid rgba(114,223,186,.18)}.debt-row,.scenario-row{display:grid;grid-template-columns:5rem repeat(3,minmax(0,1fr));gap:.55rem;align-items:end;padding:.7rem 0;border-bottom:1px solid #e4ebe6}.debt-row strong,.scenario-row strong{font-size:.75rem;color:#192e21;padding-bottom:.75rem}.return-result{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.075);border-radius:.8rem;padding:.8rem}.return-result div:last-child{text-align:right}.return-result strong,.return-result span,.return-result small{display:block}.return-result small{color:#a5b5aa;font-size:.65rem}.return-result span{font-weight:700}
.scenario-toolbar{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.8rem;padding:.8rem 1rem;border:1px solid #d8e1db;border-radius:1rem;background:#FDFCF8}.scenario-toolbar strong,.scenario-toolbar span{display:block}.scenario-toolbar strong{font-size:.72rem;color:#1D4B34}.scenario-toolbar span{margin-top:.15rem;font-size:.65rem;color:#5C665D}.scenario-toolbar>div:last-child{display:flex;gap:.45rem;flex-wrap:wrap;justify-content:flex-end}.scenario-toolbar button{border:1px solid #B8C8BE;border-radius:999px;padding:.4rem .7rem;background:#fff;color:#1D4B34;font-size:.66rem;font-weight:700}.scenario-toolbar button:hover{border-color:#139b79;background:#EEF7F1}
.decision-chart{grid-column:1/-1;margin-top:.35rem;padding:.9rem;border:1px solid rgba(255,255,255,.1);border-radius:1rem;background:linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.035));overflow:hidden}.decision-chart-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;margin-bottom:.85rem}.decision-chart-heading strong{font-size:.72rem;color:#eef7f1}.decision-chart-heading span{font-size:.6rem;color:#91a69a;text-align:right}.chart-stack{display:flex;width:100%;height:.7rem;overflow:hidden;border-radius:999px;background:rgba(255,255,255,.08);box-shadow:inset 0 1px 2px rgba(0,0,0,.16)}.chart-stack i{display:block;height:100%;min-width:2px;transition:width .25s ease}.chart-stack i+i{border-left:2px solid #102419}.chart-legend{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem .7rem;margin-top:.75rem}.chart-legend-item{display:grid;grid-template-columns:.45rem minmax(0,1fr) auto;align-items:center;gap:.4rem;min-width:0}.chart-legend-item>i{width:.42rem;height:.42rem;border-radius:999px}.chart-legend-item span{overflow:hidden;color:#b8c8be;font-size:.61rem;white-space:normal}.chart-legend-item strong{color:#eef7f1;font-size:.62rem}.chart-columns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:.5rem;align-items:end;min-height:8.5rem}.chart-column{display:grid;grid-template-rows:auto 5.8rem auto;gap:.35rem;min-width:0;text-align:center}.chart-column-value{overflow:hidden;color:#eef7f1;font-size:.61rem;text-overflow:ellipsis;white-space:nowrap}.chart-column-track{position:relative;display:flex;align-items:flex-end;overflow:hidden;border-radius:.55rem .55rem .25rem .25rem;background:rgba(255,255,255,.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}.chart-column-track i{display:block;width:100%;border-radius:.5rem .5rem .2rem .2rem;box-shadow:0 -8px 24px rgba(50,201,156,.14);transition:height .25s ease}.chart-column-label{overflow:hidden;color:#a5b5aa;font-size:.6rem;line-height:1.25;white-space:normal}
.result-transfer{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:1rem;border:1px solid rgba(114,223,186,.2);border-radius:.8rem;background:rgba(114,223,186,.09);padding:.75rem .8rem;color:#a9efd4;font-size:.68rem;font-weight:700;transition:.18s ease}.result-transfer:hover{border-color:#72dfba;background:rgba(114,223,186,.14);color:#fff}.result-transfer span{font-size:.9rem}
@media(min-width:900px){.calc-grid{grid-template-columns:minmax(0,1.3fr) minmax(280px,.7fr)}.input-panel,.result-panel{padding:1.35rem}}
@media(max-width:899px){.result-panel{position:relative;top:auto}.calc-grid{gap:.8rem}}
@media(max-width:640px){.scenario-toolbar{align-items:flex-start;flex-direction:column}.scenario-toolbar>div:last-child{justify-content:flex-start}.field-grid{grid-template-columns:1fr}.debt-row,.scenario-row{grid-template-columns:1fr}.debt-row strong,.scenario-row strong{grid-column:1/-1;padding-bottom:0}.result-heading{display:block}.result-actions{justify-content:flex-start;margin-top:.65rem}.result-eyebrow{padding-top:0;white-space:nowrap}.result-metrics{grid-template-columns:1fr}.result-panel{border-radius:1.1rem}.result-total{font-size:2.5rem}}
@media print{body *{visibility:hidden!important}.decision-calculator,.decision-calculator *{visibility:visible!important}.decision-calculator{position:absolute;inset:0;width:100%;background:#fff}.decision-calculator .input-panel,.decision-calculator .scenario-toolbar{display:none}.decision-calculator .calc-grid{display:block}.decision-calculator .result-panel{position:static;background:#fff;color:#102419;border:1px solid #aebfb5;box-shadow:none}.decision-calculator .result-panel:before,.decision-calculator .result-actions{display:none}.decision-calculator .result-eyebrow,.decision-calculator .result-label,.decision-calculator .metric span,.decision-calculator .breakdown-row span,.decision-calculator .breakdown-heading span{color:#5C665D}.decision-calculator .result-insight,.decision-calculator .metric,.decision-calculator .cost-breakdown{background:#FDFCF8;border-color:#d8e1db;color:#102419}.decision-calculator .result-insight p,.decision-calculator .metric strong,.decision-calculator .breakdown-row strong{color:#102419}}
@media print{.decision-calculator .decision-chart{background:#FDFCF8;border-color:#d8e1db}.decision-calculator .decision-chart-heading strong,.decision-calculator .chart-legend-item strong,.decision-calculator .chart-column-value{color:#102419}.decision-calculator .decision-chart-heading span,.decision-calculator .chart-legend-item span,.decision-calculator .chart-column-label{color:#5C665D}.decision-calculator .chart-stack i+i{border-color:#FDFCF8}.decision-calculator .chart-column-track{background:#D8E1DB}}

/* TaiCalc ledger: keep dense calculators readable on wide displays. */
@media screen {
  .calc-grid{gap:.85rem}
  .scenario-toolbar{border:1.5px solid #1C1B1A;border-radius:.45rem;background:#fffdf7;box-shadow:3px 4px 0 rgba(23,23,20,.07)}
  .scenario-toolbar strong{color:#1C1B1A}
  .scenario-toolbar button{border:1.5px solid #1C1B1A;border-radius:.35rem;background:#f2c230;color:#1C1B1A}
  .scenario-toolbar button:hover{border-color:#1C1B1A;background:#ffd94d}
  .input-panel{border:1.5px solid #1C1B1A;border-radius:.55rem;background:#fffdf7;box-shadow:4px 5px 0 rgba(23,23,20,.08)}
  .panel-title>span{border-radius:.25rem;background:#1C1B1A;color:#f2c230}
  .panel-title h2{color:#1C1B1A}
  .panel-title p{color:#6B6760}
  .panel-title-secondary{border-color:#C9C2B0}
  .field-grid label,.debt-row label,.scenario-row label{color:#44403C}
  .input-clean{min-height:2.9rem;border:1.5px solid #9D927E;border-radius:.35rem;background:#fffdf7;padding:.68rem .8rem}
  .input-clean:focus{border-color:#1C1B1A;box-shadow:0 0 0 3px rgba(242,194,48,.28)}
  .debt-row,.scenario-row{grid-template-columns:4.4rem repeat(3,minmax(0,1fr));border-color:#D8D2C0;padding:.65rem 0}
  .debt-row strong,.scenario-row strong{color:#1C1B1A}
  .check-field,.preset-panel{border-radius:.35rem;background:#f6f0e4}
  .scenario-actions button{border-radius:.35rem;min-height:44px}
  .result-panel{border:2px solid #1C1B1A;border-radius:.55rem;background:#1C1B1A;box-shadow:5px 6px 0 rgba(23,23,20,.13)}
  .result-panel:before{display:none}
  .result-eyebrow{color:#f2c230}
  .result-copy{border-color:#6B6760;border-radius:.3rem;color:#F6F0E4}
  .result-copy:hover{border-color:#f2c230;background:rgba(242,194,48,.1)}
  .result-label{margin-top:.8rem;color:#C9C2B0}
  .result-total{font-size:clamp(2.5rem,10vw,2.75rem);margin:.25rem 0 .85rem}
  .result-insight{margin-bottom:.8rem;border-left-color:#f2c230;border-radius:0 .35rem .35rem 0;background:rgba(242,194,48,.08);padding:.65rem .75rem}
  .result-insight span{color:#f2c230}
  .result-insight p{color:#EEE7D7}
  .result-metrics{gap:.45rem}
  .metric{border-color:#44403C;border-radius:.35rem;background:#272620;padding:.65rem}
  .metric span{color:#aaa396}
  .metric-good strong{color:#79d3a0}
  .metric-bad strong{color:#ef8b81}
  .decision-chart{margin-top:.25rem;border-color:#44403C;border-radius:.35rem;background:#272620;padding:.75rem}
  .chart-columns{min-height:7.2rem}
  .chart-column{grid-template-rows:auto 4.8rem auto}
  .chart-column-track{border-radius:.25rem;background:#39362F}
  .chart-column-track i{border-radius:.2rem .2rem 0 0}
  .result-transfer{border-radius:.35rem}
}
@media screen and (min-width:1200px){.calc-grid{grid-template-columns:minmax(0,1.42fr) minmax(300px,.68fr)}.input-panel,.result-panel{padding:1.15rem}}
@media screen and (max-width:640px){.debt-row,.scenario-row{grid-template-columns:1fr}.debt-row strong,.scenario-row strong{grid-column:1/-1}.input-clean{min-height:2.75rem}.result-metrics{grid-template-columns:1fr}}

/* ── 書式覆寫：DecisionCalculator（home-cost／car／debt／estate／pension／parental／severance 共 7 支）── */
.book-tool .input-panel,.book-tool .result-panel{background:transparent !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;padding:0 !important}
.book-tool .result-panel{color:#1C1B1A !important;position:relative;top:auto}
/* 桌機雙欄結果欄固定跟隨捲動（2026-12-14 巡檢第1組：書式覆寫把 sticky 洗掉，資遣等 7 支結果欄捲走） */
@media screen and (min-width:900px){.book-tool .result-panel{position:sticky;top:1.5rem;max-height:calc(100vh - 3rem);overflow-y:auto}}
.book-tool .result-panel:before{display:none !important}
.book-tool .panel-title>span{background:#A58436 !important;color:#FDFCF8 !important;border-radius:0 !important}
.book-tool .panel-title h2{color:#1C1B1A !important;font-family:"Noto Serif TC","Songti TC","PMingLiU",serif !important}
.book-tool .panel-title p{color:#5C665D !important}
.book-tool .panel-title-secondary{border-color:#E3DCCB !important}
.book-tool .preset-panel{background:transparent !important;border:0 !important;border-left:2px solid #A58436 !important;border-radius:0 !important;padding:.25rem 0 .25rem .9rem !important}
.book-tool .preset-panel label{color:#A58436 !important}
.book-tool .preset-source{color:#5C665D !important}
.book-tool .preset-source a{color:#1D4B34 !important}
.book-tool .field-grid label,.book-tool .debt-row label,.book-tool .scenario-row label{color:#5C665D !important}
.book-tool .input-clean{min-height:2.75rem !important;background:transparent !important;border:0 !important;border-bottom:1px solid rgba(28,27,26,.55) !important;border-radius:0 !important;box-shadow:none !important;padding-left:0 !important;padding-right:0 !important}
.book-tool .input-clean:focus{border-bottom-color:#1C1B1A !important;box-shadow:none !important}
.book-tool .check-field{background:transparent !important;border:0 !important;border-radius:0 !important;padding:.25rem 0 !important;min-height:2.75rem}
.book-tool .check-field input{accent-color:#1D4B34 !important}
.book-tool .resale-note{border-color:#E3DCCB !important}
.book-tool .resale-note strong{color:#1C1B1A !important}
.book-tool .resale-note em{color:#8A948B !important}
.book-tool .debt-rate-note{color:#5C665D !important}
.book-tool .debt-rate-note::before{color:#A58436 !important}
.book-tool .scenario-actions{border-color:#E3DCCB !important}
.book-tool .scenario-actions button{border:0 !important;border-radius:0 !important;background:transparent !important;color:#1D4B34 !important;padding:.45rem 0 !important}
.book-tool .scenario-actions button:hover{background:transparent !important;text-decoration:underline;text-underline-offset:3px}
.book-tool .scenario-actions span{color:#8A948B !important}
.book-tool .scope-note,.book-tool .result-callout{background:transparent !important;border:0 !important;border-left:2px solid #A58436 !important;border-radius:0 !important;color:#5C665D !important;padding:.25rem 0 .25rem .9rem !important}
.book-tool .result-eyebrow{color:#A58436 !important}
.book-tool .result-copy{border:0 !important;border-radius:0 !important;color:#1D4B34 !important;padding:.35rem 0 !important}
.book-tool .result-copy:hover{background:transparent !important;text-decoration:underline;text-underline-offset:3px}
.book-tool .result-label{color:#5C665D !important}
.book-tool .result-total{color:#1C1B1A !important;font-family:"Noto Serif TC","Songti TC","PMingLiU",serif !important}
.book-tool .result-insight{background:transparent !important;border:0 !important;border-left:2px solid #A58436 !important;border-radius:0 !important;padding:.25rem 0 .25rem .9rem !important}
.book-tool .result-insight span{color:#A58436 !important}
.book-tool .result-insight p{color:#5C665D !important}
.book-tool .metric{background:transparent !important;border:0 !important;border-radius:0 !important;padding:.25rem 0 !important}
.book-tool .metric span{color:#8A948B !important}
.book-tool .metric strong{color:#1C1B1A !important}
.book-tool .metric-good strong{color:#1D4B34 !important}
.book-tool .metric-bad strong{color:#B3261E !important}
.book-tool .cost-breakdown{background:transparent !important;border:0 !important;border-top:1px solid #E3DCCB !important;border-radius:0 !important;padding:.85rem 0 0 !important}
.book-tool .breakdown-heading span{color:#8A948B !important}
.book-tool .breakdown-row span{color:#5C665D !important}
.book-tool .breakdown-row strong{color:#1C1B1A !important}
.book-tool .breakdown-track{background:#E3DCCB !important}
.book-tool .breakdown-track i{background:#A58436 !important}
.book-tool .result-panel .result-callout{background:transparent !important;border:0 !important;border-left:2px solid #A58436 !important;color:#5C665D !important}
.book-tool .debt-row,.book-tool .scenario-row{border-color:#E3DCCB !important}
.book-tool .debt-row strong,.book-tool .scenario-row strong{color:#1C1B1A !important}
.book-tool .return-result{background:transparent !important;border:0 !important;border-radius:0 !important;padding:.8rem 0 !important}
.book-tool .return-result small{color:#8A948B !important}
.book-tool .scenario-toolbar{background:transparent !important;border:0 !important;border-bottom:1px solid #E3DCCB !important;border-radius:0 !important;box-shadow:none !important;padding:.8rem 0 !important}
.book-tool .scenario-toolbar strong{color:#1C1B1A !important}
.book-tool .scenario-toolbar span{color:#8A948B !important}
.book-tool .scenario-toolbar button{border:0 !important;border-radius:0 !important;background:transparent !important;color:#1D4B34 !important;padding:.4rem 0 !important}
.book-tool .scenario-toolbar button:hover{background:transparent !important;text-decoration:underline;text-underline-offset:3px}
.book-tool .decision-chart{background:transparent !important;border:0 !important;border-top:1px solid #E3DCCB !important;border-radius:0 !important;padding:.9rem 0 0 !important}
.book-tool .decision-chart-heading strong{color:#1C1B1A !important}
.book-tool .decision-chart-heading span{color:#8A948B !important}
.book-tool .chart-stack{background:#E3DCCB !important;box-shadow:none !important}
.book-tool .chart-stack i+i{border-color:#FDFCF8 !important}
.book-tool .chart-legend-item span{color:#5C665D !important}
.book-tool .chart-legend-item strong{color:#1C1B1A !important}
.book-tool .chart-column-value{color:#1C1B1A !important}
.book-tool .chart-column-track{background:#EEE7D7 !important;box-shadow:none !important}
.book-tool .chart-column-label{color:#8A948B !important}
.book-tool .result-transfer{background:transparent !important;border:0 !important;border-top:1px solid #E3DCCB !important;border-radius:0 !important;color:#1D4B34 !important;padding:.75rem 0 !important}
.book-tool .result-transfer:hover{background:transparent !important}
@media(min-width:900px){.book-tool .result-panel{border-left:1px solid #E3DCCB !important;padding-left:1.25rem !important}}
@media(max-width:899px){.book-tool .result-panel{border-top:1px solid #E3DCCB !important;padding-top:1.25rem !important}}
</style>
