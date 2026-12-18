<template>
  <section class="sc" aria-label="退休情境對照">
    <h2 class="sc-title">情境對照：兩條路並排，看差多少</h2>
    <p class="sc-lead">同樣的數字，換一個選擇，退休後每月差多少。這裡只把兩邊算出來並排，不替你選哪邊比較好。全部在你的瀏覽器裡計算，輸入馬上更新。</p>

    <div class="sc-tabs" role="group" aria-label="選情境">
      <button type="button" :aria-pressed="tab === 'a'" :class="{ on: tab === 'a' }" @click="tab = 'a'">提早領 vs 延後領</button>
      <button type="button" :aria-pressed="tab === 'b'" :class="{ on: tab === 'b' }" @click="tab = 'b'">勞退自提 0% vs 6%</button>
      <button type="button" :aria-pressed="tab === 'c'" :class="{ on: tab === 'c' }" @click="tab = 'c'">換工作 vs 留任</button>
    </div>

    <!-- 情境 a -->
    <div v-if="tab === 'a'">
      <div class="sc-inputs">
        <label>出生年次（民國）
          <input type="number" inputmode="numeric" min="30" max="100" v-model.number="a.rocBirthYear" />
          <span class="sc-hint">你的法定請領年齡是 {{ ra.statutoryAge }} 歲</span>
        </label>
        <label>平均月投保薪資（元）
          <input type="number" inputmode="numeric" min="0" step="100" v-model.number="a.averageInsuredSalary" />
          <span class="sc-hint">加保期間薪資最高的 60 個月平均，不是退休前薪水；上限 45,800 元，不知道可填目前投保薪資估算</span>
        </label>
        <label>法定年齡時的勞保年資（年）
          <input type="number" inputmode="decimal" min="0" step="0.5" v-model.number="a.yearsAtStatutoryAge" />
        </label>
        <label>提前幾年領（0–5）
          <input type="number" inputmode="numeric" min="0" max="5" step="1" v-model.number="a.earlyYears" />
        </label>
        <label>延後幾年領（0–5）
          <input type="number" inputmode="numeric" min="0" max="5" step="1" v-model.number="a.lateYears" />
        </label>
      </div>
      <div class="sc-toggle" role="group" aria-label="工作狀態">
        <button type="button" :aria-pressed="a.continueWorking" :class="{ on: a.continueWorking }" @click="a.continueWorking = true">繼續工作到請領（年資跟著增減）</button>
        <button type="button" :aria-pressed="!a.continueWorking" :class="{ on: !a.continueWorking }" @click="a.continueWorking = false">已停工，年資固定</button>
      </div>

      <div class="sc-cols3" aria-live="polite">
        <div v-for="col in [ra.early, ra.statutory, ra.late]" :key="col.claimAge" class="sc-col">
          <p class="sc-col-head">{{ col.claimAge }} 歲領<span v-if="col.adjustmentPercent !== 0" class="sc-adj">{{ col.adjustmentPercent > 0 ? '增給 +' : '減給 ' }}{{ col.adjustmentPercent }}%</span><span v-else class="sc-adj">法定年齡</span></p>
          <template v-if="col.eligible">
            <p class="sc-big">{{ fmt(col.monthly) }}<span class="sc-unit">元／月</span></p>
            <div class="sc-bar" aria-hidden="true"><span :style="{ width: barWidth(col.monthly, ra.late.monthly) + '%' }"></span></div>
            <p class="sc-sub">年資 {{ fmtYears(col.years) }} 年・{{ col.formula }}擇優</p>
          </template>
          <template v-else>
            <p class="sc-big sc-big-sm">年資未滿 15 年</p>
            <p class="sc-sub">不能領月領年金；老年一次金約 {{ fmt(col.lumpSum) }} 元（平均投保薪資 × 年資）。併計國保年資滿 15 年者 65 歲可領年金，見上方合併試算。</p>
          </template>
        </div>
      </div>

      <dl class="sc-diffs" aria-live="polite">
        <div><dt>延後領每月比提早領</dt><dd>{{ signed(ra.monthlyDiffLateMinusEarly) }} 元／月</dd></div>
        <div v-if="showLifetime"><dt>累計領到 85 歲，延後比提早</dt><dd>{{ signed(ra.cumulativeDiffLateMinusEarly) }} 元</dd></div>
        <div v-if="showLifetime"><dt>延後領累計追上提早領</dt><dd>{{ ra.breakEvenAge === null ? '月領沒有比較高，追不上' : ra.breakEvenBefore85 ? '約 ' + ra.breakEvenAge + ' 歲追平' : '85 歲前追不回來（約 ' + ra.breakEvenAge + ' 歲）' }}</dd></div>
      </dl>
      <label class="sc-check">
        <input type="checkbox" v-model="showLifetime" />
        <span>顯示累計領到 85 歲的總額（未折現、未計物價調整；85 歲是比較終點，不是壽命預測）</span>
      </label>
      <p class="sc-note">假設平均月投保薪資不變、未計物價調整（年金物價調整依法在物價累計變動達 5% 時才調整）。繼續工作模式下年資隨請領年齡增減；繼續工作若薪資再漲，最高 60 個月平均可能更高，實際會比試算多，已達 45,800 元上限者無此差。提前／延後以整年計算，實際未滿一年按月比例。實際金額以勞保局核定為準。</p>
      <details class="sc-details">
        <summary>公式與數據表</summary>
        <p>A 式＝平均月投保薪資 × 年資 × 0.775% ＋ 3,000 元；B 式＝平均月投保薪資 × 年資 × 1.55%，擇優後再套增減給（每提前 1 年減 4%、延後增 4%，最多 ±20%）。例：{{ fmt(ra.avgSalary) }} × {{ fmtYears(ra.statutory.years) }} 年 × 1.55% ＝ {{ fmt(ra.avgSalary * ra.statutory.years * 0.0155) }} 元（B 式，未增減給）。</p>
        <table>
          <thead><tr><th>請領年齡</th><th>年資</th><th>增減給</th><th>每月領</th><th v-if="showLifetime">累計到 85 歲</th></tr></thead>
          <tbody>
            <tr v-for="col in [ra.early, ra.statutory, ra.late]" :key="'t' + col.claimAge">
              <td>{{ col.claimAge }} 歲</td><td>{{ fmtYears(col.years) }} 年</td>
              <td>{{ col.adjustmentPercent > 0 ? '+' : '' }}{{ col.adjustmentPercent }}%</td>
              <td>{{ col.eligible ? fmt(col.monthly) + ' 元' : '未滿 15 年，一次金約 ' + fmt(col.lumpSum) + ' 元' }}</td>
              <td v-if="showLifetime">{{ fmt(col.cumulativeTo85) }} 元</td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>

    <!-- 情境 b -->
    <div v-else-if="tab === 'b'">
      <div class="sc-inputs">
        <label>目前月薪（元）
          <input type="number" inputmode="numeric" min="0" step="1000" v-model.number="b.monthlySalary" @input="onSalaryInput" />
          <span class="sc-hint">提繳工資級距 {{ fmt(rb.grade) }} 元，自提 6% 是每月 {{ fmt(rb.selfMonthly) }} 元{{ rb.gradeCapped ? '（已達上限 9,000 元）' : '' }}</span>
        </label>
        <label>年薪資所得（元，含獎金）
          <input type="number" inputmode="numeric" min="0" step="10000" v-model.number="b.annualSalaryIncome" @input="annualDirty = true" />
          <span class="sc-hint">節稅用；預設月薪 × 12</span>
        </label>
        <label>目前年齡（歲）
          <input type="number" inputmode="numeric" min="18" max="80" v-model.number="b.currentAge" />
          <span class="sc-hint">提繳到 60 歲請領，共 {{ rb.contributionYears }} 年</span>
        </label>
        <label>假設年報酬率（%）
          <input type="number" inputmode="decimal" min="0" max="20" step="0.5" v-model.number="b.annualReturnRate" />
          <span class="sc-hint">情境假設、非保證。<button type="button" class="sc-linkbtn" @click="b.annualReturnRate = 0">看 0 成長</button></span>
        </label>
        <label>專戶現有餘額（元，可不填）
          <input type="number" inputmode="numeric" min="0" step="10000" v-model.number="b.currentBalance" />
          <span class="sc-hint">兩邊共用，只影響月領總額，不影響差異</span>
        </label>
      </div>

      <p v-if="rb.alreadyClaimable" class="sc-note" aria-live="polite">你已年滿 60 歲，勞退專戶已可請領，這裡不做累積對照。提繳年資滿 15 年可選月領，未滿只能一次領。</p>
      <template v-else>
        <div class="sc-cols2" aria-live="polite">
          <div class="sc-col">
            <p class="sc-col-head">自提 0%</p>
            <p class="sc-big sc-big-sm">每月實拿不變</p>
            <p class="sc-sub">雇主提繳 6% 兩邊相同，不列入差異。</p>
          </div>
          <div class="sc-col">
            <p class="sc-col-head">自提 6%</p>
            <p class="sc-big">{{ signed(rb.takeHomeDiffPerMonth) }}<span class="sc-unit">元／月實拿</span></p>
            <p class="sc-sub">每月少拿 {{ fmt(rb.selfMonthly) }} 元進專戶，節稅攤回每月約 {{ fmt(rb.taxSavingPerMonth) }} 元。</p>
          </div>
        </div>
        <dl class="sc-diffs" aria-live="polite">
          <div><dt>每年節稅（自提 6% 比 0%）</dt><dd>{{ rb.noTaxToSave ? '目前所得不需繳稅，沒有節稅效果' : signed(rb.taxSavingPerYear) + ' 元／年' }}</dd></div>
          <div><dt>60 歲時專戶多多少</dt><dd>{{ signed(rb.accountDiffAt60) }} 元</dd></div>
          <div v-if="rb.monthlyEligible"><dt>60 歲起每月多領</dt><dd>{{ signed(rb.monthlyDiff) }} 元／月</dd></div>
          <div v-else><dt>提繳年資未滿 15 年，60 歲一次領多多少</dt><dd>{{ signed(rb.accountDiffAt60) }} 元</dd></div>
        </dl>
        <p class="sc-note">自己繳的本金共 {{ fmt(rb.principalTotal) }} 元（每月 {{ fmt(rb.selfMonthly) }} 元 × {{ rb.contributionYears * 12 }} 個月），專戶差額含假設報酬 {{ rb.annualReturnRate }}% 的收益。自提的錢 60 歲前領不出來；節稅是延後課稅，領取時依退職所得規定課稅，實際稅負依當時規定。節稅以 115 年度稅制、單身、標準扣除、只有薪資所得估算（你目前適用邊際稅率 {{ rb.marginalRatePercent }}%），不符合者僅供參考。假設薪資不變、提繳級距不跳級。</p>
        <details class="sc-details">
          <summary>公式與數據表</summary>
          <p>節稅＝稅額（年薪資所得）− 稅額（年薪資所得 − 年自提 {{ fmt(rb.annualSelf) }} 元），自願提繳金額不計入提繳年度薪資所得。專戶差＝每月月底提繳 {{ fmt(rb.selfMonthly) }} 元、以年報酬 {{ rb.annualReturnRate }}% 月複利累積到 60 歲。月領差＝專戶差 ÷ 期初年金現值因子（60 歲平均餘命 23 年、利率 1.1473%）÷ 12。</p>
          <table>
            <thead><tr><th>項目</th><th>自提 0%</th><th>自提 6%</th><th>差異</th></tr></thead>
            <tbody>
              <tr><td>每月實拿</td><td>基準</td><td>{{ signed(rb.takeHomeDiffPerMonth) }} 元</td><td>{{ signed(rb.takeHomeDiffPerMonth) }} 元／月</td></tr>
              <tr><td>每年所得稅</td><td>基準</td><td>少繳 {{ fmt(rb.taxSavingPerYear) }} 元</td><td>{{ signed(rb.taxSavingPerYear) }} 元／年</td></tr>
              <tr><td>60 歲專戶（自提部分）</td><td>0 元</td><td>{{ fmt(rb.accountDiffAt60) }} 元</td><td>{{ signed(rb.accountDiffAt60) }} 元</td></tr>
              <tr v-if="rb.monthlyEligible"><td>60 歲起每月領（自提部分）</td><td>0 元</td><td>{{ fmt(rb.monthlyDiff) }} 元</td><td>{{ signed(rb.monthlyDiff) }} 元／月</td></tr>
            </tbody>
          </table>
        </details>
      </template>
    </div>

    <!-- 情境 c -->
    <div v-else>
      <div class="sc-inputs">
        <label>目前年齡（歲）
          <input type="number" inputmode="numeric" min="18" max="65" v-model.number="c.currentAge" />
          <span class="sc-hint">兩邊都工作到 65 歲領勞保年金</span>
        </label>
        <label>目前勞保年資（年）
          <input type="number" inputmode="decimal" min="0" step="0.5" v-model.number="c.currentLaborYears" />
        </label>
        <label>目前月薪（元）
          <input type="number" inputmode="numeric" min="0" step="1000" v-model.number="c.currentMonthlySalary" />
        </label>
        <label>新工作月薪（元）
          <input type="number" inputmode="numeric" min="0" step="1000" v-model.number="c.newMonthlySalary" />
        </label>
        <label>中斷月數（個月）
          <input type="number" inputmode="numeric" min="0" max="120" step="1" v-model.number="c.gapMonths" />
          <span class="sc-hint">空窗期轉國民年金，假設保費按時繳清、年資全數計入</span>
        </label>
        <label>假設年報酬率（%）
          <input type="number" inputmode="decimal" min="0" max="20" step="0.5" v-model.number="c.annualReturnRate" />
          <span class="sc-hint">勞退專戶情境假設、非保證</span>
        </label>
      </div>

      <div class="sc-cols2" aria-live="polite">
        <div class="sc-col">
          <p class="sc-col-head">留任</p>
          <p class="sc-big">{{ fmt(rc.stay.totalMonthly) }}<span class="sc-unit">元／月</span></p>
          <p class="sc-sub">65 歲起每月合計：勞保年金 {{ rc.stay.eligible ? fmt(rc.stay.laborMonthly) : '未滿 15 年，一次金約 ' + fmt(rc.stay.lumpSum) }} 元＋勞退月領 {{ fmt(rc.stay.pensionMonthly) }} 元。勞保年資 {{ fmtYears(rc.stay.laborYears) }} 年、平均投保薪資 {{ fmt(rc.stay.avgInsuredSalary) }} 元。</p>
        </div>
        <div class="sc-col">
          <p class="sc-col-head">換工作</p>
          <p class="sc-big">{{ fmt(rc.change.totalMonthly) }}<span class="sc-unit">元／月</span></p>
          <p class="sc-sub">65 歲起每月合計：勞保年金 {{ rc.change.eligible ? fmt(rc.change.laborMonthly) : '未滿 15 年，一次金約 ' + fmt(rc.change.lumpSum) }} 元＋國保 {{ fmt(rc.change.nationalMonthly) }} 元＋勞退月領 {{ fmt(rc.change.pensionMonthly) }} 元。勞保年資 {{ fmtYears(rc.change.laborYears) }} 年、平均投保薪資 {{ fmt(rc.change.avgInsuredSalary) }} 元、國保年資 {{ fmtYears(rc.change.nationalYears) }} 年。</p>
        </div>
      </div>
      <dl class="sc-diffs" aria-live="polite">
        <div><dt>65 歲起每月合計，換工作比留任</dt><dd>{{ signed(rc.totalMonthlyDiff) }} 元／月</dd></div>
        <div><dt>勞退專戶 65 歲時，換工作比留任</dt><dd>{{ signed(rc.accountDiff) }} 元</dd></div>
        <div><dt>中斷期國保保費總支出</dt><dd>{{ fmt(rc.nationalPremiumTotal) }} 元</dd></div>
      </dl>
      <p class="sc-note">只比退休給付，不含換工作期間的薪資差、資遣費、特休與年資重置、就業保險給付。平均投保薪資按最高 60 個月算：新薪資較低時，過去高薪月份還在最高 60 個月內，平均不下降；投保薪資以月薪歸級近似，實際以勞保局分級表與核定為準。領勞保年金者國保一律按 B 式（月投保金額 21,103 元 × 國保年資 × 1.3%）。勞退只算雇主 6%（自提假設 0%，兩邊相同不計差異），專戶既有餘額兩邊相同不計。</p>
      <details class="sc-details">
        <summary>公式與數據表</summary>
        <p>勞保年金 A／B 式擇優（見提早領 vs 延後領）；國保 B 式＝21,103 × 國保年資 × 1.3%，65 歲起領；勞退月領＝65 歲專戶 ÷ 期初年金現值因子（平均餘命 19 年、利率 1.1473%）÷ 12；國保保費一般被保險人自付每月 1,329 元。</p>
        <table>
          <thead><tr><th>項目</th><th>留任</th><th>換工作</th><th>差異</th></tr></thead>
          <tbody>
            <tr><td>勞保年資</td><td>{{ fmtYears(rc.stay.laborYears) }} 年</td><td>{{ fmtYears(rc.change.laborYears) }} 年</td><td>{{ signedYears(rc.change.laborYears - rc.stay.laborYears) }} 年</td></tr>
            <tr><td>平均投保薪資</td><td>{{ fmt(rc.stay.avgInsuredSalary) }} 元</td><td>{{ fmt(rc.change.avgInsuredSalary) }} 元</td><td>{{ signed(rc.change.avgInsuredSalary - rc.stay.avgInsuredSalary) }} 元</td></tr>
            <tr><td>勞保年金／月</td><td>{{ fmt(rc.stay.laborMonthly) }} 元</td><td>{{ fmt(rc.change.laborMonthly) }} 元</td><td>{{ signed(rc.change.laborMonthly - rc.stay.laborMonthly) }} 元</td></tr>
            <tr><td>國保／月</td><td>0 元</td><td>{{ fmt(rc.change.nationalMonthly) }} 元</td><td>{{ signed(rc.change.nationalMonthly) }} 元</td></tr>
            <tr><td>勞退專戶（65 歲）</td><td>{{ fmt(rc.stay.pensionAccountAt65) }} 元</td><td>{{ fmt(rc.change.pensionAccountAt65) }} 元</td><td>{{ signed(rc.accountDiff) }} 元</td></tr>
            <tr><td>每月合計</td><td>{{ fmt(rc.stay.totalMonthly) }} 元</td><td>{{ fmt(rc.change.totalMonthly) }} 元</td><td>{{ signed(rc.totalMonthlyDiff) }} 元／月</td></tr>
          </tbody>
        </table>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import {
  calculateEarlyVsLate,
  calculateJobChangeCompare,
  calculateSelfContributionCompare,
} from '../../utils/calculators/scenarioCompare';

const tab = ref<'a' | 'b' | 'c'>('a');
const showLifetime = ref(false);

const a = reactive({
  rocBirthYear: 51,
  averageInsuredSalary: 45800,
  yearsAtStatutoryAge: 35,
  earlyYears: 5,
  lateYears: 5,
  continueWorking: true,
});
const ra = computed(() => calculateEarlyVsLate(a));

const b = reactive({
  monthlySalary: 45000,
  annualSalaryIncome: 540000,
  currentAge: 40,
  currentBalance: 0,
  annualReturnRate: 4,
});
const annualDirty = ref(false);
function onSalaryInput() {
  if (!annualDirty.value) b.annualSalaryIncome = (Number(b.monthlySalary) || 0) * 12;
}
const rb = computed(() => calculateSelfContributionCompare(b));

const c = reactive({
  currentAge: 45,
  currentLaborYears: 20,
  currentMonthlySalary: 45000,
  newMonthlySalary: 35000,
  gapMonths: 12,
  annualReturnRate: 4,
});
const rc = computed(() => calculateJobChangeCompare(c));

const fmt = (n: number) => Math.round(n).toLocaleString('zh-TW');
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const fmtYears = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));
const signedYears = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtYears(Math.abs(n));
const barWidth = (v: number, max: number) => (max > 0 ? Math.max(4, Math.round((v / max) * 100)) : 0);
</script>

<style scoped>
.sc { margin: 2.5rem 0; color: #1c1b1a; }
.sc-title { font-size: 1.625rem; font-weight: 800; line-height: 1.3; margin: 0 0 0.5rem; }
.sc-lead { font-size: 1rem; line-height: 1.7; color: #3d3a33; margin: 0 0 1.25rem; max-width: 44rem; }
.sc-tabs, .sc-toggle { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0 0 1.5rem; }
.sc-tabs button, .sc-toggle button {
  min-height: 44px; padding: 0.5rem 1rem; font-size: 1rem; font-weight: 700;
  border: 1px solid #1d4b34; border-radius: 0; background: #fff; color: #1d4b34; cursor: pointer;
}
.sc-tabs button.on, .sc-toggle button.on { background: #1d4b34; color: #fff; }
.sc-tabs button:focus-visible, .sc-toggle button:focus-visible, .sc-linkbtn:focus-visible,
.sc input:focus-visible, .sc summary:focus-visible { outline: 3px solid #1d4b34; outline-offset: 2px; }
.sc-inputs { display: grid; gap: 1rem; margin: 0 0 1.25rem; }
@media (min-width: 720px) { .sc-inputs { grid-template-columns: 1fr 1fr; } }
.sc-inputs label { display: block; font-weight: 700; font-size: 0.95rem; }
.sc-inputs input {
  display: block; width: 100%; min-height: 44px; margin-top: 0.35rem;
  font-size: 1.1rem; padding: 0.4rem 0.6rem; border: 1px solid #6b675c;
  border-radius: 0; background: #fff; color: #1c1b1a; box-sizing: border-box;
}
.sc-hint { display: block; font-weight: 400; font-size: 0.85rem; line-height: 1.6; color: #4a463e; margin-top: 0.3rem; }
.sc-linkbtn { min-height: 44px; padding: 0 0.25rem; background: none; border: 0; font-size: 0.85rem; font-weight: 700; color: #1d4b34; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.sc-cols3, .sc-cols2 { display: grid; gap: 1.5rem; border-top: 1px solid #d8d2c0; padding-top: 1.25rem; }
@media (min-width: 720px) {
  .sc-cols3 { grid-template-columns: 1fr 1fr 1fr; }
  .sc-cols2 { grid-template-columns: 1fr 1fr; }
}
.sc-col-head { font-size: 1rem; font-weight: 800; margin: 0 0 0.4rem; }
.sc-adj { font-weight: 700; color: #3d3a33; margin-left: 0.5rem; }
.sc-big { font-size: 2.5rem; font-weight: 800; line-height: 1.15; margin: 0; white-space: nowrap; }
.sc-big-sm { font-size: 1.5rem; white-space: normal; }
.sc-unit { font-size: 0.95rem; font-weight: 600; color: #4a463e; margin-left: 0.35rem; }
.sc-bar { height: 8px; background: #e8e2d2; margin: 0.6rem 0; }
.sc-bar span { display: block; height: 100%; background: #3a372f; }
.sc-sub { font-size: 0.92rem; line-height: 1.7; color: #3d3a33; margin: 0.4rem 0 0; }
.sc-diffs { margin: 1.5rem 0 0; border-top: 1px solid #d8d2c0; }
.sc-diffs div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; padding: 0.7rem 0; border-bottom: 1px solid #e8e2d2; }
.sc-diffs dt { font-size: 1rem; color: #3d3a33; }
.sc-diffs dd { font-size: 1.25rem; font-weight: 800; margin: 0; white-space: nowrap; }
.sc-check { display: flex; gap: 0.6rem; align-items: flex-start; margin: 1rem 0 0; font-size: 0.95rem; line-height: 1.6; cursor: pointer; }
.sc-check input { width: 24px; height: 24px; margin: 0.15rem 0 0; flex: none; accent-color: #1d4b34; }
.sc-note { font-size: 0.9rem; line-height: 1.75; color: #3d3a33; margin: 1rem 0 0; max-width: 48rem; }
.sc-details { margin: 1rem 0 0; }
.sc-details summary { min-height: 44px; display: flex; align-items: center; font-weight: 700; color: #1d4b34; cursor: pointer; }
.sc-details p { font-size: 0.92rem; line-height: 1.75; color: #3d3a33; }
.sc-details table { border-collapse: collapse; width: 100%; font-size: 0.92rem; margin: 0.75rem 0; }
.sc-details th, .sc-details td { border-bottom: 1px solid #d8d2c0; padding: 0.5rem 0.6rem 0.5rem 0; text-align: left; white-space: nowrap; }
.sc-details th { font-weight: 800; }
@media (max-width: 480px) {
  .sc-big { font-size: 2.1rem; }
  .sc-details { overflow-x: auto; }
}
</style>
