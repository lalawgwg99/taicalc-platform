<template>
  <section class="journey" aria-label="人生接力板">
    <h2 class="journey-title">你現在走到哪一步</h2>
    <p class="journey-sub">
      {{ stages.length }} 個角色輪流接棒，走到每一站換你做一個選擇，看它怎麼改變 {{ retireAge }} 歲的數字。按播放開始，點角色可以直接跳站。
    </p>

    <div class="board">
      <svg ref="boardSvg" viewBox="0 0 360 340" role="img" aria-label="人生接力板">
        <defs>
          <pattern id="journey-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1.5" fill="#DFDCD2" opacity="0.55" />
          </pattern>
        </defs>
        <rect width="360" height="340" fill="url(#journey-dots)" />
        <line
          v-for="st in stages"
          :key="'spoke' + st.idx"
          class="spoke"
          :class="{ on: st.idx === currentIdx }"
          :x1="st.pos[0]"
          :y1="st.pos[1]"
          :x2="CX"
          :y2="CY"
        />
        <template v-for="seg in segments" :key="'seg' + seg.fromIdx">
          <path :d="seg.d" fill="none" stroke="#D8D0BC" stroke-width="3" stroke-linecap="round" />
          <path
            :ref="(el) => setSegRef(seg.fromIdx, el)"
            :d="seg.d"
            fill="none"
            stroke="#1F4E3D"
            stroke-width="3"
            stroke-linecap="round"
            class="seg-on"
            :opacity="seg.fromIdx < currentIdx ? 1 : 0"
          />
          <polygon
            :points="seg.arrow"
            class="seg-arrow"
            :fill="seg.fromIdx < currentIdx ? '#1F4E3D' : '#D8D0BC'"
          />
        </template>
        <g
          v-for="seg in segments"
          :key="'edge' + seg.fromIdx"
          class="edge-label"
          :opacity="seg.fromIdx === currentIdx ? 1 : 0"
        >
          <rect :x="seg.labelPos[0] - 32" :y="seg.labelPos[1] - 11" width="64" height="20" rx="10" fill="#FFFDF7" stroke="#E3DCCB" />
          <text :x="seg.labelPos[0]" :y="seg.labelPos[1] + 3" text-anchor="middle" font-size="11" fill="#171714">{{ seg.label }}</text>
        </g>

        <circle class="pulse" :cx="CX" :cy="CY" r="30" fill="none" stroke="#1F4E3D" stroke-width="2" />
        <g>
          <circle :cx="CX" :cy="CY" r="30" fill="#FAF7F0" stroke="#1F4E3D" stroke-width="2.5" />
          <g class="spin">
            <polygon :points="starPoints" fill="#1F4E3D" />
          </g>
          <text :x="CX" :y="CY + 10" text-anchor="middle" font-size="17" font-weight="700" fill="#1F4E3D">{{ centerAge }}歲</text>
          <text :x="CX" :y="CY + 24" text-anchor="middle" font-size="10" fill="#5F594C">你 · 人生總管</text>
        </g>
        <text :x="CX + 27" :y="CY - 24" text-anchor="middle" font-size="18" font-weight="700" fill="#C84B31" :opacity="bangVisible ? 1 : 0">!</text>
        <text :x="CX" :y="CY + 48" text-anchor="middle" font-size="11" font-weight="700" fill="#171714">{{ centerSub }}</text>

        <g
          v-for="st in stages"
          :key="'node' + st.idx"
          class="stage-node"
          :class="{ dim: !st.playable, active: st.idx === currentIdx, passed: isPassed(st) }"
          :transform="`translate(${st.pos[0]},${st.pos[1]})`"
          @click="onNodeClick(st)"
        >
          <circle r="42" fill="transparent" />
          <circle class="halo" r="40" :fill="st.color" />
          <circle class="ring" r="38" fill="none" :stroke="st.color" stroke-width="2.5" />
          <ellipse class="shadow" cx="0" cy="30" rx="17" ry="3.5" fill="#000" opacity="0.1" :style="{ animationDelay: st.idx * 0.35 + 's' }" />
          <g transform="translate(-17,-28)">
            <g class="figscale" :ref="(el) => setFigRef(st.idx, el)">
              <g class="fig" :style="{ animationDelay: st.idx * 0.35 + 's' }" v-html="pixelPerson(st)"></g>
            </g>
          </g>
          <g class="check">
            <circle cx="27" cy="-27" r="9" fill="#1F4E3D" />
            <text x="27" y="-23" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">✓</text>
          </g>
          <text class="nm" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="#171714">{{ st.anchor }}歲 {{ st.name }}</text>
          <text class="tag" y="59" text-anchor="middle" font-size="11" font-weight="700" :fill="st.color">{{ st.tag }}</text>
        </g>

        <rect ref="trail2" width="3" height="3" fill="#1F4E3D" opacity="0" />
        <rect ref="trail1" width="4.5" height="4.5" fill="#1F4E3D" opacity="0" />
        <circle ref="baton" r="5.5" fill="#1F4E3D" stroke="#fff" stroke-width="2" opacity="0" />
      </svg>
    </div>

    <div class="controls">
      <button type="button" class="play-btn" @click="onPlayToggle">{{ playLabel }}</button>
      <button type="button" class="speed-btn" @click="toggleSpeed">{{ speed }}x</button>
      <span class="hint">{{ hint }}</span>
    </div>
    <div class="prog"><div class="prog-fill" :style="{ width: progressPct + '%' }"></div></div>

    <div :key="currentIdx" class="panel swap">
      <p class="stage-name">{{ currentStage.tag }} · {{ currentStage.name }}（{{ bandLabel }}）</p>
      <p class="stage-line">{{ currentStage.line }}</p>

      <div v-if="pickedChoice === null" class="choice-card">
        <p class="choice-q">{{ currentChoiceDef.q }}</p>
        <div class="choice-opts">
          <button
            v-for="(opt, k) in currentChoiceDef.opts"
            :key="k"
            type="button"
            class="choice-opt"
            @click="pickChoice(currentIdx, k)"
          >
            <b>{{ opt.t }}</b>
            <span>{{ opt.d }}</span>
            <span v-if="opt.kind !== 'spend'" class="choice-eff">{{ optEffText(currentIdx, opt, k) }}</span>
          </button>
        </div>
      </div>
      <button v-else type="button" class="choice-done" @click="unpickChoice(currentIdx)">
        你的選擇：<b>{{ pickedOpt.t }}</b>{{ pickedEffText }}
        <span class="rechoice">改選</span>
        <span class="gain">{{ pickedOpt.gain }}</span>
      </button>

      <p class="big" :class="flashClass">{{ fmtWan(displayAssets) }}</p>
      <p class="big-sub">{{ currentStage.bandEnd }}歲時的資產（今天的物價）</p>
      <div class="nums">
        <div><b>{{ fmt(spendable) }} 元</b><span>{{ retireAge }} 歲每月可花</span></div>
        <div><b>{{ progressText }}</b><span>目標達成率</span></div>
        <div><b>{{ fmt(monthlySaveShown) }} 元</b><span>{{ boost > 0 ? '每月存（含加碼）' : '每月存' }}</span></div>
      </div>

      <p class="log-head">EVENT LOG · <b>{{ bandLabel }}{{ bandEvents.length ? ' · ' + bandEvents.length + ' 件' : '' }}</b></p>
      <ul class="ev-list">
        <li v-if="pickedChoice !== null" style="--i:0">
          <span class="dot" style="background:#1F4E3D"></span>
          <span class="age">{{ decAge }}歲</span>
          <span class="lbl">你的選擇：{{ pickedOpt.t }}{{ pickedOpt.kind === 'spend' ? '' : `（${retireAge}歲時）` }}</span>
          <span class="amt neutral">{{ pickedAmtText }}</span>
        </li>
        <li v-for="(ev, k) in bandEventsReversed" :key="ev.age + ev.label" :style="{ '--i': k + (pickedChoice !== null ? 1 : 0) }">
          <span class="dot" :style="{ background: ev.realImpact > 0 ? '#1F7A4D' : ev.realImpact < 0 ? '#C84B31' : '#CCC6B8' }"></span>
          <span class="age">{{ ev.age }}歲</span>
          <span class="lbl">{{ ev.label }}</span>
          <span class="amt" :class="ev.realImpact > 0 ? 'pos' : ev.realImpact < 0 ? 'neg' : ''">{{ evAmtText(ev.realImpact) }}</span>
        </li>
        <li v-if="!bandEvents.length && pickedChoice === null" class="empty-row">
          <span class="empty">這一站沒有事件，一切照計畫走。</span>
        </li>
      </ul>
      <p v-if="bandEvents.length" class="ev-net">這一站淨{{ bandNet > 0 ? ' +' : bandNet < 0 ? ' −' : ' ' }}{{ (Math.abs(bandNet) / 10000).toFixed(1) }} 萬</p>
    </div>

    <div v-if="currentIdx === 4" class="end">
      <p class="end-title">{{ retireAge }} 歲，到站了</p>
      <p>平順試算 <b>{{ fmtWan(endSmooth) }}</b> ／ 逐年模擬 <b>{{ fmtWan(endYearly) }}</b></p>
      <p>{{ endGapText }}</p>
      <p v-if="endChoicesText">{{ endChoicesText }}</p>
      <p v-if="endSpendText">{{ endSpendText }}</p>
      <p v-if="boost > 0">已加碼：每月多存 {{ fmt(boost) }} 元。</p>
      <button v-if="boostNeed > 0" type="button" class="boost-btn" @click="applyBoost">
        每月多存 {{ fmt(boostNeed) }} 元，補回缺口再走一次
      </button>
      <div v-if="endChips.length" class="end-chips">
        <button
          v-for="chip in endChips"
          :key="chip.si"
          type="button"
          class="chip-toggle"
          @click="flipChoice(chip.si)"
        >
          {{ chip.label }} ⇄
        </button>
      </div>
      <p v-if="endChips.length" class="fine">點膠囊切換另一邊，數字即時變——這是平行宇宙，不是考試。</p>
      <p>兩版差很多，代表計畫對波折比較敏感，緊急預備金要留厚一點。</p>
    </div>

    <p class="fine">
      口徑：全部換算成今天的物價（報酬 {{ headlineInput.annualReturn }}%、通膨 {{ headlineInput.inflation }}%，用你的假設）。逐年事件用站上的逐年引擎、固定種子，每次看都一樣。遊戲化呈現，不是人生預測。<span v-if="pensionMonthly > 0">另有法定退休金每月約 {{ fmt(pensionMonthly) }} 元，不含在上面的每月可花裡。</span>
    </p>
    <p class="anchor-hint">
      想換成你的數字？<a href="#life-inputs">往下改年齡、月薪、每月存</a>，板子即時跟著變。
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  toRealValue,
  type HeadlineInput,
  type HeadlineResult,
} from '../../utils/calculators/lifeHeadline';
import {
  advanceLifeYear,
  createLifeState,
} from '../../utils/calculators/lifeSimulator';

// 人生接力板：五個像素角色輪流接棒，每站一個選擇。
// 數字全部接既有引擎：平順版 computeHeadline（props.result）、
// 逐年版 lifeSimulator（映射與 LifeYearlySim 完全一致：生活費＝月薪−月存、
// 已有資產全放現金、balanced；種子固定 20260814，播放中事件不跳動）。
const props = defineProps<{
  headlineInput: HeadlineInput;
  result: HeadlineResult;
}>();

const CX = 180;
const CY = 160;
const POS: [number, number][] = [[64, 52], [296, 52], [304, 168], [248, 272], [88, 272]];
const EDGE_LABELS: { pos: [number, number]; t: string }[] = [
  { pos: [180, 36], t: '開始存錢' },
  { pos: [322, 128], t: '成家立業' },
  { pos: [286, 238], t: '收入高峰' },
  { pos: [168, 254], t: '準備退休' },
];
const STAGE_MS = 3600;
const BATON_MS = 700;

interface StageBase {
  idx: number;
  anchor: number;
  name: string;
  tag: string;
  color: string;
  hair: string;
  acc: string;
  line: string;
  bandLo: number;
  bandHi: number;
}
const STAGE_BASE: StageBase[] = [
  { idx: 0, anchor: 28, name: '起步', tag: '#存錢', color: '#C88A1E', hair: '#333333', acc: 'cap', line: '第一份薪水，決定了四十年的複利斜率', bandLo: 0, bandHi: 34 },
  { idx: 1, anchor: 35, name: '累積', tag: '#成家', color: '#C95D63', hair: '#6B4226', acc: 'case', line: '結婚、育兒與居住成本同步攀升，別中斷投入', bandLo: 35, bandHi: 44 },
  { idx: 2, anchor: 45, name: '高峰', tag: '#衝刺', color: '#625A96', hair: '#2B2D5C', acc: 'tie', line: '職涯最成熟的高薪期，資產雪球開始滾', bandLo: 45, bandHi: 54 },
  { idx: 3, anchor: 55, name: '退休前夕', tag: '#守成', color: '#2D7A5E', hair: '#B9BDC4', acc: 'shield', line: '不再追報酬，守住退休金最重要', bandLo: 55, bandHi: 64 },
  { idx: 4, anchor: 65, name: '退休生活', tag: '#退休', color: '#D46A2E', hair: '#EDEDED', acc: 'sun', line: '不再為薪水工作，讓資產為你支付日常', bandLo: 65, bandHi: 65 },
];

interface Stage extends StageBase {
  anchor: number;
  bandStart: number;
  bandEnd: number;
  pos: [number, number];
  playable: boolean;
}

const age = computed(() => props.headlineInput.age);
const retireAge = computed(() => props.headlineInput.retireAge);
const pensionMonthly = computed(() => Math.max(0, props.headlineInput.pensionMonthly ?? 0));

// 站別依退休年齡伸縮：退休前夕 band=[55, retireAge-1]，retireAge<=55 該站不出現；
// 更早退休時高峰/累積同理依序消失，板面座標照五站位置、缺站空著，路線連接相鄰存在的站。
const stages = computed<Stage[]>(() => {
  const list: Stage[] = [];
  for (const base of STAGE_BASE) {
    if (base.idx < 4) {
      if (base.bandLo >= retireAge.value) continue;
      const bandEnd = Math.min(base.bandHi, retireAge.value - 1);
      list.push({
        ...base,
        bandStart: Math.max(age.value, base.bandLo),
        bandEnd,
        pos: POS[base.idx],
        playable: bandEnd >= age.value,
      });
    } else {
      list.push({
        ...base,
        anchor: retireAge.value,
        bandStart: retireAge.value,
        bandEnd: retireAge.value,
        pos: POS[4],
        playable: true,
      });
    }
  }
  return list;
});
const playableIdx = computed(() => stages.value.filter((s) => s.playable).map((s) => s.idx));
const stageByIdx = (idx: number) => stages.value.find((s) => s.idx === idx);

const currentIdx = ref(1);
const currentStage = computed<Stage>(
  () => stageByIdx(currentIdx.value) ?? stages.value[stages.value.length - 1],
);
const currentPos = computed(() => playableIdx.value.indexOf(currentIdx.value));
const isPassed = (st: Stage) =>
  st.playable && playableIdx.value.indexOf(st.idx) < currentPos.value;
const bandLabel = computed(() => {
  const s = currentStage.value;
  return s.bandStart === s.bandEnd ? `${s.bandStart}歲` : `${s.bandStart}–${s.bandEnd}歲`;
});
const decAge = computed(() => Math.max(currentStage.value.anchor, age.value));

// ---- 逐年引擎（映射與 LifeYearlySim 一致） ----
interface BoardEvent { age: number; label: string; realImpact: number }
const yearly = computed(() => {
  const inp = props.headlineInput;
  const age0 = inp.age;
  const endAge = inp.retireAge;
  const inflation = inp.inflation ?? 0;
  let state = createLifeState({
    startAge: age0,
    targetAge: endAge,
    monthlyIncome: inp.monthlyIncome,
    monthlyLivingCost: Math.max(0, inp.monthlyIncome - inp.monthlySave),
    initialCash: Math.max(0, inp.currentAssets ?? 0),
    initialInvestments: 0,
    annualIncomeGrowth: inp.incomeGrowth ?? 0,
    annualInvestmentReturn: inp.annualReturn ?? 0,
    inflation,
    eventIntensity: 'balanced',
    seed: 20260814,
  });
  const byAge = new Map<number, number>();
  byAge.set(age0, Math.max(0, inp.currentAssets ?? 0));
  const events: BoardEvent[] = [];
  while (state.age < endAge) {
    state = advanceLifeYear(state);
    const snap = state.history[state.history.length - 1];
    byAge.set(state.age, toRealValue(snap.netWorth, state.age - age0, inflation));
    if (state.latestEvent) {
      events.push({
        age: state.age,
        label: state.latestEvent.label,
        realImpact: toRealValue(state.latestEvent.cashImpact, state.age - age0, inflation),
      });
    }
  }
  return { byAge, events };
});
const yearlyRealAt = (a: number): number => {
  const map = yearly.value.byAge;
  if (map.has(a)) return map.get(a) as number;
  // bandEnd 早於目前年齡（已走過的站）不會顯示大數字，保險回傳起點值
  return map.get(age.value) ?? 0;
};
const bandEvents = computed(() => {
  const s = currentStage.value;
  return yearly.value.events.filter((ev) => ev.age >= s.bandStart && ev.age <= s.bandEnd);
});
const bandEventsReversed = computed(() => [...bandEvents.value].reverse());
const bandNet = computed(() => bandEvents.value.reduce((sum, ev) => sum + ev.realImpact, 0));

// ---- 選擇 ----
type ChoiceKind = 'monthly' | 'once' | 'returnRate' | 'spend';
interface ChoiceOpt {
  t: string;
  d: string;
  kind: ChoiceKind;
  amt?: number;
  amtFromSave?: boolean;
  startAge?: number;
  atAge?: number;
  rate?: number | null;
  mult?: number;
  gain: string;
}
interface ChoiceDef { q: string; opts: ChoiceOpt[] }

const realRate = computed(
  () => (1 + (props.headlineInput.annualReturn ?? 5) / 100) / (1 + (props.headlineInput.inflation ?? 2) / 100) - 1,
);
const annuityFactor = (r: number, years: number) =>
  r === 0 ? years : (Math.pow(1 + r, years) - 1) / r;

const choicesDef = computed<Record<number, ChoiceDef>>(() => {
  const inp = props.headlineInput;
  const retire = retireAge.value;
  const accum = stageByIdx(1);
  const buyAge = accum
    ? Math.min(accum.bandEnd, Math.max(accum.bandStart, 38))
    : 38;
  const preRetire = stageByIdx(3);
  const preDecAge = preRetire ? Math.max(preRetire.anchor, age.value) : 55;
  const earlyAge = Math.max(retire - 5, preDecAge);
  const earlyYears = Math.max(0, retire - earlyAge);
  return {
    0: {
      q: '同樣每月存，錢放哪裡？',
      opts: [
        { t: '定期定額大盤 ETF', d: `報酬約 ${inp.annualReturn ?? 5}%，途中會遇到股災`, kind: 'returnRate', rate: null, gain: '換得：跟著大盤一起長大' },
        { t: '存定存／儲蓄險', d: '報酬約 1.6%，不用看盤', kind: 'returnRate', rate: 1.016 / (1 + (inp.inflation ?? 2) / 100) - 1, gain: '換得：睡得安穩' },
      ],
    },
    1: {
      q: '成家這一步，房子怎麼解決？',
      opts: [
        { t: '租房＋投資', d: '每月多存 5,000 投入', kind: 'monthly', amt: 5000, gain: '換得：隨時能搬、不用背房貸' },
        { t: '買房自住', d: `${buyAge} 歲付頭期款 80 萬（不計房價漲跌）`, kind: 'once', amt: -800000, atAge: buyAge, gain: '換得：一間自己的房，老後免房租' },
      ],
    },
    2: {
      q: '收入高峰，時間給誰？',
      opts: [
        { t: '衝刺升遷', d: '接主管職，每月多存 8,000，健康要顧', kind: 'monthly', amt: 8000, gain: '換得：職涯天花板打開' },
        { t: '陪家人', d: '準時下班，每月少存 5,000', kind: 'monthly', amt: -5000, gain: '換得：孩子的童年、少加班' },
      ],
    },
    3: {
      q: '退休前最後十年，怎麼走？',
      opts: [
        { t: '存好存滿', d: `做到 ${retire}，每月再多存 5,000`, kind: 'monthly', amt: 5000, gain: '換得：退休後每月多花一點' },
        {
          t: earlyAge === retire - 5 ? `${earlyAge} 歲提早退休` : `${earlyAge} 歲就退休`,
          d: `少存 ${earlyYears} 年`,
          kind: 'monthly',
          amtFromSave: true,
          startAge: earlyAge,
          gain: `換得：+${earlyYears} 年自由人生`,
        },
      ],
    },
    4: {
      q: '退休金，怎麼花？',
      opts: [
        { t: '花好花滿', d: '每月多花兩成', kind: 'spend', mult: 1.2, gain: '換得：趁能走多走走' },
        { t: '留給家人', d: '每月少花兩成', kind: 'spend', mult: 0.8, gain: '換得：給孩子一筆底氣' },
      ],
    },
  };
});

const choices = ref<Record<number, number>>({});
const boost = ref(0);

function choiceEffectAt(stageIdx: number, opt: ChoiceOpt, atAge: number): number {
  const st = stageByIdx(stageIdx);
  if (!st) return 0;
  const dec = Math.max(st.anchor, age.value);
  const retire = retireAge.value;
  const R = realRate.value;
  if (opt.kind === 'monthly') {
    const start = Math.max(opt.startAge ?? dec, dec);
    const amt = opt.amtFromSave ? -props.headlineInput.monthlySave : (opt.amt ?? 0);
    const years = Math.max(0, Math.min(atAge, retire) - start);
    return amt * 12 * annuityFactor(R, years);
  }
  if (opt.kind === 'once') {
    const at = Math.max(opt.atAge ?? dec, dec);
    return atAge < at ? 0 : (opt.amt ?? 0) * Math.pow(1 + R, atAge - at);
  }
  if (opt.kind === 'returnRate') {
    const years = Math.max(0, Math.min(atAge, retire) - dec);
    const rOpt = opt.rate === null || opt.rate === undefined ? R : opt.rate;
    return props.headlineInput.monthlySave * 12 * (annuityFactor(rOpt, years) - annuityFactor(R, years));
  }
  return 0;
}
function boostEffectAt(atAge: number): number {
  if (!boost.value) return 0;
  const years = Math.max(0, Math.min(atAge, retireAge.value) - age.value);
  return boost.value * 12 * annuityFactor(realRate.value, years);
}
function totalEffectAt(atAge: number): number {
  let sum = boostEffectAt(atAge);
  for (const st of stages.value) {
    const picked = choices.value[st.idx];
    if (picked === undefined) continue;
    sum += choiceEffectAt(st.idx, choicesDef.value[st.idx].opts[picked], atAge);
  }
  return sum;
}
const rentMonthly = computed(() =>
  choices.value[1] === 0 && stageByIdx(1)
    ? Math.round(props.headlineInput.monthlyIncome * 0.3)
    : 0,
);
const spendMult = computed(() => {
  const picked = choices.value[4];
  return picked === undefined ? 1 : (choicesDef.value[4].opts[picked].mult ?? 1);
});

// ---- 顯示數字 ----
const fmt = (n: number) => Math.round(Number.isFinite(n) ? n : 0).toLocaleString('zh-TW');
const fmtWan = (n: number) => {
  const v = Math.round(Number.isFinite(n) ? n : 0);
  if (Math.abs(v) >= 1000000) return `${(v / 10000).toFixed(0)} 萬`;
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(1)} 萬`;
  return `${v.toLocaleString('zh-TW')} 元`;
};

const assetsNow = computed(
  () => yearlyRealAt(currentStage.value.bandEnd) + totalEffectAt(currentStage.value.bandEnd),
);
const displayAssets = ref(0);
const spendable = computed(
  () =>
    (props.result.monthlySpendable + totalEffectAt(retireAge.value) / 300) * spendMult.value -
    rentMonthly.value,
);
const progressText = computed(() => {
  const target = props.result.target;
  if (!target) return '—';
  return `${Math.min(999, Math.round((assetsNow.value / target) * 100))}%`;
});
const monthlySaveShown = computed(() => props.headlineInput.monthlySave + boost.value);

const currentChoiceDef = computed(() => choicesDef.value[currentIdx.value]);
const pickedChoice = computed<number | null>(() => choices.value[currentIdx.value] ?? null);
const pickedOpt = computed<ChoiceOpt>(
  () => currentChoiceDef.value.opts[pickedChoice.value ?? 0],
);
const pickedEffText = computed(() => {
  if (pickedChoice.value === null || pickedOpt.value.kind === 'spend') return '';
  const eff = choiceEffectAt(currentIdx.value, pickedOpt.value, retireAge.value);
  return `（${retireAge.value}歲約 ${eff >= 0 ? '+' : '−'}${fmtWan(Math.abs(eff))}）`;
});
const pickedAmtText = computed(() => {
  if (pickedOpt.value.kind === 'spend') return '—';
  const eff = choiceEffectAt(currentIdx.value, pickedOpt.value, retireAge.value);
  return `${eff >= 0 ? '+' : '−'}${fmtWan(Math.abs(eff))}`;
});
function optEffText(stageIdx: number, opt: ChoiceOpt, k: number): string {
  const eff = choiceEffectAt(stageIdx, opt, retireAge.value);
  let text = `${retireAge.value}歲約 ${eff >= 0 ? '+' : '−'}${fmtWan(Math.abs(eff))}`;
  if (stageIdx === 1 && k === 0) {
    text += ` · 退休每月付租約 ${fmt(Math.round(props.headlineInput.monthlyIncome * 0.3))}`;
  }
  if (stageIdx === 1 && k === 1) text += ' · 老後免房租';
  return text;
}
const evAmtText = (v: number) =>
  v === 0 ? '—' : `${v > 0 ? '+' : '−'}${(Math.abs(v) / 10000).toFixed(1)} 萬`;

// ---- 結尾 ----
const endTot = computed(() => totalEffectAt(retireAge.value));
const endSmooth = computed(() => props.result.assetsReal + endTot.value);
const endYearly = computed(() => yearlyRealAt(retireAge.value) + endTot.value);
const endGap = computed(() => endSmooth.value - endYearly.value);
const endGapText = computed(() =>
  endGap.value > 0
    ? `一路上 ${yearly.value.events.length} 件波折，讓你少存 ${fmtWan(endGap.value)}，退休後每月少花 ${fmt(endGap.value / 300)} 元。`
    : '一路順風，幾乎照計畫走完。',
);
const endChoicesText = computed(() => {
  const pickedStages = stages.value.filter(
    (s) => s.idx !== 4 && choices.value[s.idx] !== undefined,
  );
  if (!pickedStages.length) return '';
  const choicesTot = endTot.value - boostEffectAt(retireAge.value);
  return `你的 ${pickedStages.length} 個選擇合計，讓 ${retireAge.value} 歲資產${choicesTot >= 0 ? '多了 ' : '少了 '}${fmtWan(Math.abs(choicesTot))}。`;
});
const endSpendText = computed(() => {
  const picked = choices.value[4];
  if (picked === undefined) return '';
  const mult = choicesDef.value[4].opts[picked].mult ?? 1;
  const monthly =
    (props.result.monthlySpendable + endTot.value / 300) * mult - rentMonthly.value;
  return `照這個花法，每月可花 ${fmt(monthly)} 元${rentMonthly.value ? '（已扣房租）' : ''}，資產大約撐到 ${Math.round(retireAge.value + 25 / mult)} 歲（不計投資報酬）。`;
});
const boostNeed = computed(() => {
  if (endGap.value <= 0) return 0;
  const years = retireAge.value - age.value;
  if (years <= 0) return 0;
  return Math.ceil(endGap.value / (12 * annuityFactor(realRate.value, years)) / 100) * 100;
});
const endChips = computed(() =>
  stages.value
    .filter((s) => choices.value[s.idx] !== undefined)
    .map((s) => ({
      si: s.idx,
      label: `${s.name}：${choicesDef.value[s.idx].opts[choices.value[s.idx]].t}`,
    })),
);

// ---- 板面幾何 ----
const starPoints = computed(() => {
  const pts: [number, number][] = [
    [0, -24], [2.2, -18], [7.5, -18], [3.5, -14.5], [5, -9],
    [0, -12], [-5, -9], [-3.5, -14.5], [-7.5, -18], [-2.2, -18],
  ];
  return pts.map(([x, y]) => `${CX + x},${CY + y}`).join(' ');
});
interface Segment { fromIdx: number; toIdx: number; d: string; arrow: string; label: string; labelPos: [number, number] }
const segments = computed<Segment[]>(() => {
  const list: Segment[] = [];
  const sts = stages.value;
  for (let i = 0; i < sts.length - 1; i += 1) {
    const a = sts[i].pos;
    const b = sts[i + 1].pos;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const dx = mx - CX;
    const dy = my - CY;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const cxp = mx + (dx / len) * 20;
    const cyp = my + (dy / len) * 20;
    const d = `M${a[0]},${a[1]} Q${cxp.toFixed(1)},${cyp.toFixed(1)} ${b[0]},${b[1]}`;
    const adx = b[0] - cxp;
    const ady = b[1] - cyp;
    const alen = Math.sqrt(adx * adx + ady * ady) || 1;
    const ux = adx / alen;
    const uy = ady / alen;
    const tipX = b[0] - ux * 34;
    const tipY = b[1] - uy * 34;
    const baseX = tipX - ux * 10;
    const baseY = tipY - uy * 10;
    const px = -uy * 5;
    const py = ux * 5;
    const arrow = `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(baseX + px).toFixed(1)},${(baseY + py).toFixed(1)} ${(baseX - px).toFixed(1)},${(baseY - py).toFixed(1)}`;
    const edge = EDGE_LABELS[Math.min(sts[i].idx, 3)];
    list.push({
      fromIdx: sts[i].idx,
      toIdx: sts[i + 1].idx,
      d,
      arrow,
      label: sts[i + 1].idx === 4 ? '準備退休' : edge.t,
      labelPos: edge.pos,
    });
  }
  return list;
});

function pixelPerson(st: Stage): string {
  let rows = [
    '  HHH  ',
    ' HHHHH ',
    ' XE EX ',
    ' XXMXX ',
    '  XXX  ',
    'XXXXXXX',
    'X XXX X',
    'X XXX X',
    '  XXX  ',
    '  X X  ',
    ' XX XX ',
  ];
  if (st.acc === 'case') {
    rows = [
      '  HHH  ',
      ' HHHHH ',
      'HXE EXH',
      'HXXMXXH',
      ' HXXXH ',
      'XXXXXXX',
      'X XXX X',
      'X XXX X',
      '  XXX  ',
      '  X X  ',
      ' XX XX ',
    ];
  }
  const cell = 5;
  let s = '';
  if (st.acc === 'cap') s += '<rect x="-5" y="26" width="9" height="17" fill="#4A7FB5"/>';
  for (let r = 0; r < rows.length; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const ch = rows[r].charAt(c);
      const fill =
        ch === 'X' ? st.color
        : ch === 'H' ? st.hair
        : ch === 'E' ? '#fff'
        : ch === 'M' ? 'rgba(0,0,0,.35)'
        : null;
      if (fill) {
        s += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
      }
    }
  }
  if (st.acc === 'cap') s += '<polygon points="17,-7 39,1 17,9 -5,1" fill="#222"/><rect x="37" y="1" width="2" height="13" fill="#222"/>';
  if (st.acc === 'case') s += '<rect x="31" y="32" width="15" height="11" fill="#8B5E34"/><rect x="35" y="29" width="7" height="3" fill="#8B5E34"/>';
  if (st.acc === 'tie') s += '<polygon points="17,26 13,31 17,44 21,31" fill="#fff"/><polygon points="9,29 10.5,32.5 14,33 11.5,35.5 12.5,39 9,36.5 5.5,39 6.5,35.5 4,33 7.5,32.5" fill="#FFD54F"/>';
  if (st.acc === 'shield') s += `<path d="M-10,27 h12 v9 c0,7 -6,10 -6,10 c0,0 -6,-3 -6,-10 z" fill="#fff" opacity="0.95"/><text x="-4" y="40" font-size="11" font-weight="700" fill="${st.color}" text-anchor="middle">✓</text>`;
  if (st.acc === 'sun') s += '<circle cx="43" cy="3" r="6" fill="#F5A623"/><g stroke="#F5A623" stroke-width="2"><line x1="43" y1="-7" x2="43" y2="-4"/><line x1="53" y1="3" x2="56" y2="3"/><line x1="50" y1="-4" x2="52" y2="-6"/></g><rect x="28" y="34" width="11" height="8" fill="#fff"/><path d="M31,31 q2,-3 0,-6 M36,31 q2,-3 0,-6" stroke="#B9BDC4" stroke-width="1.6" fill="none"/>';
  return s;
}

// ---- 播放狀態機 ----
const playing = ref(false);
const speed = ref(1);
const progressPct = ref(0);
const centerAge = ref(35);
const flashClass = ref('');
const bangVisible = ref(false);
let raf: number | null = null;
let countRaf: number | null = null;
let resumeTimer: ReturnType<typeof setTimeout> | null = null;
let flashTimers: ReturnType<typeof setTimeout>[] = [];
let waitingPos: number | null = null;

const boardSvg = ref<SVGSVGElement | null>(null);
const baton = ref<SVGCircleElement | null>(null);
const trail1 = ref<SVGRectElement | null>(null);
const trail2 = ref<SVGRectElement | null>(null);
const segRefs = new Map<number, SVGPathElement>();
const figRefs = new Map<number, SVGGElement>();
function setSegRef(fromIdx: number, el: unknown) {
  if (el instanceof SVGPathElement) segRefs.set(fromIdx, el);
  else segRefs.delete(fromIdx);
}
function setFigRef(idx: number, el: unknown) {
  if (el instanceof SVGGElement) figRefs.set(idx, el);
  else figRefs.delete(idx);
}

const playLabel = computed(() => {
  if (playing.value) return '❚❚ 暫停';
  const play = playableIdx.value;
  return currentIdx.value === play[play.length - 1] ? '↻ 再走一次' : '▶ 開始走';
});
const hint = computed(() =>
  pickedChoice.value === null
    ? '這一站，換你決定'
    : `第 ${currentPos.value + 1} 站 / 共 ${playableIdx.value.length} 站`,
);
const centerSub = computed(() => {
  const mood =
    currentIdx.value === 4 ? '抵達退休'
    : bandNet.value <= -150000 ? '遇到亂流'
    : bandNet.value >= 50000 ? '順風順水'
    : currentIdx.value === 3 ? '守住成果'
    : '穩步累積';
  return `${currentStage.value.name}站 · ${mood}`;
});

function clampStage() {
  if (!playableIdx.value.includes(currentIdx.value)) {
    currentIdx.value = playableIdx.value[0] ?? 4;
  }
}
function stopPlay() {
  if (raf !== null) cancelAnimationFrame(raf);
  raf = null;
  if (resumeTimer !== null) clearTimeout(resumeTimer);
  resumeTimer = null;
  playing.value = false;
  waitingPos = null;
  baton.value?.setAttribute('opacity', '0');
  trail1.value?.setAttribute('opacity', '0');
  trail2.value?.setAttribute('opacity', '0');
  const len = playableIdx.value.length || 1;
  progressPct.value = ((currentPos.value + 1) / len) * 100;
}
function sparkBurst(idx: number) {
  const board = boardSvg.value;
  const st = stageByIdx(idx);
  if (!board || !st) return;
  const x = st.pos[0];
  const y = st.pos[1] - 10;
  const dirs: [number, number][] = [[-1, -1], [1, -1], [-1, 0.4], [1, 0.4]];
  const rects = dirs.map(([dx, dy]) => {
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('width', '4');
    r.setAttribute('height', '4');
    r.setAttribute('fill', st.color);
    board.appendChild(r);
    return { el: r, dx, dy };
  });
  const t0 = performance.now();
  const step = (now: number) => {
    const f = Math.min(1, (now - t0) / 380);
    for (const s of rects) {
      s.el.setAttribute('x', (x + s.dx * 34 * f - 2).toFixed(1));
      s.el.setAttribute('y', (y + s.dy * 34 * f - 2).toFixed(1));
      s.el.setAttribute('opacity', (1 - f).toFixed(2));
    }
    if (f < 1) requestAnimationFrame(step);
    else rects.forEach((s) => s.el.remove());
  };
  requestAnimationFrame(step);
}
function animateBaton(fromIdx: number, done: () => void) {
  const seg = segRefs.get(fromIdx);
  if (!seg || !baton.value) {
    done();
    return;
  }
  const L = seg.getTotalLength();
  const t0 = performance.now();
  const dur = BATON_MS / speed.value;
  baton.value.setAttribute('opacity', '1');
  trail1.value?.setAttribute('opacity', '.5');
  trail2.value?.setAttribute('opacity', '.3');
  const place = (el: SVGElement, f: number, size: number) => {
    const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    const pt = seg.getPointAtLength(L * Math.max(0, Math.min(1, e)));
    if (size) {
      el.setAttribute('x', (pt.x - size / 2).toFixed(1));
      el.setAttribute('y', (pt.y - size / 2).toFixed(1));
    } else {
      el.setAttribute('cx', pt.x.toFixed(1));
      el.setAttribute('cy', pt.y.toFixed(1));
    }
  };
  const step = (now: number) => {
    if (!playing.value) {
      baton.value?.setAttribute('opacity', '0');
      trail1.value?.setAttribute('opacity', '0');
      trail2.value?.setAttribute('opacity', '0');
      return;
    }
    const f = Math.min(1, (now - t0) / dur);
    if (baton.value) place(baton.value, f, 0);
    if (trail1.value) place(trail1.value, Math.max(0, f - 0.07), 4.5);
    if (trail2.value) place(trail2.value, Math.max(0, f - 0.14), 3);
    if (f < 1) {
      raf = requestAnimationFrame(step);
    } else {
      baton.value?.setAttribute('opacity', '0');
      trail1.value?.setAttribute('opacity', '0');
      trail2.value?.setAttribute('opacity', '0');
      done();
    }
  };
  raf = requestAnimationFrame(step);
}
function advanceFrom(pos: number) {
  const play = playableIdx.value;
  if (pos >= play.length - 1) {
    stopPlay();
    return;
  }
  animateBaton(play[pos], () => playFrom(pos + 1));
}
function playFrom(pos: number) {
  const play = playableIdx.value;
  playing.value = true;
  currentIdx.value = play[pos];
  const fs = figRefs.get(play[pos]);
  if (fs) {
    fs.classList.remove('land');
    void fs.getBoundingClientRect();
    fs.classList.add('land');
    setTimeout(() => fs.classList.remove('land'), 380);
  }
  sparkBurst(play[pos]);
  if (choices.value[play[pos]] === undefined) {
    waitingPos = pos;
    progressPct.value = (pos / play.length) * 100;
    centerAge.value = currentStage.value.bandStart;
    return;
  }
  const bandStart = currentStage.value.bandStart;
  const bandEnd = currentStage.value.bandEnd;
  const dur = STAGE_MS / speed.value;
  const t0 = performance.now();
  const tick = (now: number) => {
    if (!playing.value) return;
    const elapsed = now - t0;
    const frac = Math.min(1, elapsed / dur);
    progressPct.value = ((pos + frac) / play.length) * 100;
    centerAge.value = Math.round(bandStart + (bandEnd - bandStart) * frac);
    if (elapsed < dur) {
      raf = requestAnimationFrame(tick);
      return;
    }
    advanceFrom(pos);
  };
  raf = requestAnimationFrame(tick);
}
function onPlayToggle() {
  if (playing.value) {
    stopPlay();
    return;
  }
  const play = playableIdx.value;
  let pos = play.indexOf(currentIdx.value);
  if (pos < 0 || pos >= play.length - 1) pos = 0;
  playFrom(pos);
}
function toggleSpeed() {
  speed.value = speed.value === 1 ? 2 : 1;
}
function onNodeClick(st: Stage) {
  if (!st.playable) return;
  stopPlay();
  currentIdx.value = st.idx;
}
function pickChoice(idx: number, k: number) {
  choices.value = { ...choices.value, [idx]: k };
  if (playing.value && waitingPos !== null) {
    const pos = waitingPos;
    waitingPos = null;
    resumeTimer = setTimeout(() => advanceFrom(pos), 1500 / speed.value);
  }
}
function unpickChoice(idx: number) {
  const next = { ...choices.value };
  delete next[idx];
  choices.value = next;
  if (playing.value && resumeTimer !== null) {
    clearTimeout(resumeTimer);
    resumeTimer = null;
    waitingPos = playableIdx.value.indexOf(idx);
  }
}
function flipChoice(si: number) {
  choices.value = { ...choices.value, [si]: choices.value[si] === 0 ? 1 : 0 };
}
function applyBoost() {
  boost.value += boostNeed.value;
  playFrom(0);
}

// ---- 大數字跑動 ----
function countUp(to: number) {
  if (countRaf !== null) cancelAnimationFrame(countRaf);
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    displayAssets.value = to;
    return;
  }
  const from = displayAssets.value;
  const t0 = performance.now();
  const step = (now: number) => {
    const f = Math.min(1, (now - t0) / 600);
    const e = 1 - Math.pow(1 - f, 3);
    displayAssets.value = from + (to - from) * e;
    if (f < 1) countRaf = requestAnimationFrame(step);
  };
  countRaf = requestAnimationFrame(step);
}
watch(assetsNow, (v) => countUp(v));

// 換站時：中央年齡歸位、波折大時大數字震動閃色、進度條（非播放時）
watch(currentIdx, () => {
  centerAge.value = currentStage.value.bandStart;
  if (!playing.value) {
    const len = playableIdx.value.length || 1;
    progressPct.value = ((currentPos.value + 1) / len) * 100;
  }
  flashClass.value = '';
  bangVisible.value = false;
  flashTimers.forEach(clearTimeout);
  flashTimers = [];
  const net = bandNet.value;
  if (net <= -150000 || net >= 50000) {
    flashTimers.push(
      setTimeout(() => {
        flashClass.value = net <= -150000 ? 'flash-neg' : 'flash-pos';
        if (net <= -150000) bangVisible.value = true;
        flashTimers.push(
          setTimeout(() => {
            flashClass.value = '';
            bangVisible.value = false;
          }, 850),
        );
      }, 380),
    );
  }
});

// 輸入改變：停播放、站別夾回可玩範圍（選擇與 boost 保留、後果重算）
watch(
  () => props.headlineInput,
  () => {
    stopPlay();
    clampStage();
    if (!playing.value) centerAge.value = currentStage.value.bandStart;
  },
  { deep: true },
);

onMounted(() => {
  clampStage();
  displayAssets.value = assetsNow.value;
  centerAge.value = currentStage.value.bandStart;
  const len = playableIdx.value.length || 1;
  progressPct.value = ((currentPos.value + 1) / len) * 100;
});
onUnmounted(() => {
  stopPlay();
  if (countRaf !== null) cancelAnimationFrame(countRaf);
  flashTimers.forEach(clearTimeout);
});

// SSR 初始值（避免水合前數字跳動）
displayAssets.value = assetsNow.value;
centerAge.value = currentStage.value.bandStart;
clampStage();
</script>

<style scoped>
.journey {
  --acc: #1f4e3d;
  --acc-soft: #e7efea;
  --bad: #c84b31;
  --good: #1f7a4d;
  --board-bg: #faf9f5;
  --line: #e3dccb;
  --ink: #171714;
  --muted: #5f594c;
  --surface: #fffdf7;
}
.journey-title {
  margin: 0 0 8px;
  font-family: Georgia, 'Songti TC', 'Noto Serif TC', serif;
  font-size: 28px;
  line-height: 1.3;
  font-weight: 700;
  color: var(--ink);
}
.journey-sub {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--muted);
}
.board {
  background: var(--board-bg);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 6px 2px 2px;
  margin-bottom: 12px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6), 0 4px 14px rgba(28, 25, 23, 0.05);
}
.board svg {
  display: block;
  width: 100%;
  height: auto;
}
.stage-node {
  cursor: pointer;
  transition: opacity 0.4s;
}
.stage-node.dim {
  opacity: 0.3;
  cursor: default;
}
.stage-node .ring {
  opacity: 0;
  transition: opacity 0.3s;
}
.stage-node.active .ring {
  opacity: 1;
}
.stage-node.passed .ring {
  opacity: 0.4;
}
.stage-node .halo {
  opacity: 0;
  transition: opacity 0.4s;
}
.stage-node.active .halo {
  opacity: 0.16;
}
.stage-node .check {
  opacity: 0;
  transition: opacity 0.3s;
}
.stage-node.passed .check {
  opacity: 1;
}
.figscale {
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  transform-box: fill-box;
  transform-origin: center;
}
.stage-node.active .figscale {
  transform: scale(1.18);
}
.figscale.land {
  animation: land 0.34s ease;
}
@keyframes land {
  0% { transform: scale(1.18); }
  40% { transform: scale(1.32, 0.94); }
  70% { transform: scale(1.1, 1.24); }
  100% { transform: scale(1.18); }
}
.fig {
  animation: bob 2.8s steps(2, end) infinite;
  shape-rendering: crispEdges;
  filter: grayscale(0.75) opacity(0.55);
  transition: filter 0.4s;
}
.stage-node.active .fig {
  animation-duration: 0.9s;
  filter: none;
}
.stage-node.passed .fig {
  filter: grayscale(0.25) opacity(0.85);
}
.stage-node.dim .fig {
  filter: grayscale(1) opacity(0.6);
}
@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
.shadow {
  transform-box: fill-box;
  transform-origin: center;
  animation: shadowPulse 2.8s steps(2, end) infinite;
}
.stage-node.active .shadow {
  animation-duration: 0.9s;
}
@keyframes shadowPulse {
  0%, 100% { transform: scaleX(1); opacity: 0.1; }
  50% { transform: scaleX(0.85); opacity: 0.07; }
}
.stage-node .tag,
.stage-node .nm {
  transition: opacity 0.4s;
}
.stage-node:not(.active) .tag {
  opacity: 0.55;
}
.spoke {
  stroke: #ccc6b8;
  stroke-width: 1;
  stroke-dasharray: 2 4;
  opacity: 0.55;
}
.spoke.on {
  stroke: var(--acc);
  stroke-width: 1.6;
  stroke-dasharray: 3 3;
  opacity: 1;
  animation: flow 1s linear infinite;
}
@keyframes flow {
  to { stroke-dashoffset: -6; }
}
.seg-on {
  transition: opacity 0.5s;
}
.seg-arrow {
  transition: fill 0.5s;
}
.edge-label {
  transition: opacity 0.4s;
}
.pulse {
  animation: pulse 2.2s ease-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes pulse {
  0% { transform: scale(1); opacity: 0.45; }
  100% { transform: scale(1.45); opacity: 0; }
}
.spin {
  animation: spin 14s linear infinite;
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.controls {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.play-btn {
  min-height: 48px;
  min-width: 128px;
  padding: 10px 18px;
  border: none;
  border-radius: 999px;
  background: var(--acc);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  flex: none;
  box-shadow: 0 2px 10px rgba(31, 78, 61, 0.35);
  transition: transform 0.15s;
  font-family: inherit;
}
.play-btn:active {
  transform: scale(0.96);
}
.speed-btn {
  min-height: 48px;
  min-width: 52px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  flex: none;
  font-family: inherit;
}
.hint {
  flex: 1;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.5;
}
.prog {
  height: 4px;
  background: #e8e4da;
  border-radius: 2px;
  margin-bottom: 20px;
  overflow: hidden;
}
.prog-fill {
  height: 100%;
  background: var(--acc);
  border-radius: 2px;
}
.swap {
  animation: swapIn 0.45s ease;
}
@keyframes swapIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
.stage-name {
  margin: 0 0 4px;
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--muted);
}
.stage-line {
  margin: 0 0 12px;
  font-family: Georgia, 'Songti TC', 'Noto Serif TC', serif;
  font-size: 20px;
  line-height: 1.4;
  font-weight: 700;
  color: var(--ink);
}
.choice-q {
  margin: 4px 0 10px;
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}
.choice-opts {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}
.choice-opt {
  flex: 1;
  min-height: 76px;
  padding: 12px;
  text-align: left;
  border: 1.5px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;
  font-family: inherit;
}
.choice-opt:active {
  transform: scale(0.97);
}
.choice-opt b {
  display: block;
  font-size: 16px;
  margin-bottom: 4px;
}
.choice-opt span {
  display: block;
  font-size: 13px;
  line-height: 1.5;
  color: var(--muted);
}
.choice-opt .choice-eff {
  margin-top: 6px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.choice-done {
  display: block;
  width: 100%;
  min-height: 48px;
  padding: 10px 14px;
  margin-bottom: 18px;
  text-align: left;
  border: 1px solid var(--acc);
  border-radius: 14px;
  background: var(--acc-soft);
  color: var(--ink);
  font-size: 14px;
  cursor: pointer;
  font-family: inherit;
}
.choice-done .gain {
  display: block;
  margin-top: 3px;
  font-size: 13px;
  color: var(--muted);
}
.choice-done .rechoice {
  float: right;
  color: var(--acc);
  font-weight: 700;
}
.big {
  margin: 0;
  font-family: Georgia, 'Songti TC', serif;
  font-size: 48px;
  line-height: 1.1;
  font-weight: 700;
  color: var(--acc);
  font-variant-numeric: tabular-nums;
  transition: color 0.3s;
  white-space: nowrap;
}
.big.flash-neg {
  color: var(--bad);
  animation: shake 0.3s ease;
}
.big.flash-pos {
  color: var(--good);
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
}
.big-sub {
  margin: 4px 0 16px;
  font-size: 13px;
  color: var(--muted);
}
.nums {
  display: flex;
  gap: 16px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;
}
.nums div {
  flex: 1;
  min-width: 0;
}
.nums b {
  display: block;
  font-size: 19px;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  white-space: nowrap;
}
.nums span {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted);
}
.log-head {
  margin: 0 0 8px;
  font-size: 12px;
  letter-spacing: 0.12em;
  color: var(--muted);
}
.log-head b {
  color: var(--ink);
}
.ev-list {
  list-style: none;
  margin: 0 0 4px;
  padding: 0;
  min-height: 120px;
}
.ev-list li {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  font-size: 14px;
  color: var(--ink);
  animation: evIn 0.4s ease both;
  animation-delay: calc(var(--i) * 70ms);
}
@keyframes evIn {
  from { opacity: 0; transform: translateX(-6px); }
  to { opacity: 1; transform: none; }
}
.ev-list .dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  align-self: center;
}
.ev-list .age {
  flex: none;
  width: 44px;
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}
.ev-list .lbl {
  flex: 1;
}
.ev-list .amt {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}
.ev-list .amt.neg {
  color: var(--bad);
}
.ev-list .amt.pos {
  color: var(--good);
}
.ev-list .amt.neutral {
  color: var(--muted);
}
.ev-list .empty {
  color: var(--muted);
}
.ev-net {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--muted);
}
.end {
  margin-top: 20px;
  padding: 18px 0 4px;
  border-top: 2px solid var(--acc);
}
.end-title {
  margin: 0 0 8px;
  font-family: Georgia, 'Songti TC', serif;
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}
.end p {
  margin: 0 0 8px;
  font-size: 15px;
  line-height: 1.7;
  color: var(--ink);
}
.boost-btn {
  min-height: 48px;
  padding: 10px 18px;
  margin: 6px 0 14px;
  border: none;
  border-radius: 999px;
  background: var(--acc);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}
.end-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0 4px;
}
.chip-toggle {
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--acc);
  border-radius: 999px;
  background: var(--acc-soft);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}
.chip-toggle:active {
  transform: scale(0.96);
}
.fine {
  margin: 20px 0 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
}
.end .fine {
  margin-top: 4px;
}
.anchor-hint {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--ink);
}
.anchor-hint a {
  color: var(--acc);
  font-weight: 700;
  text-underline-offset: 4px;
}
@media (prefers-reduced-motion: reduce) {
  .fig,
  .shadow,
  .pulse,
  .spin,
  .swap,
  .ev-list li,
  .figscale.land,
  .spoke.on {
    animation: none;
  }
}
</style>
