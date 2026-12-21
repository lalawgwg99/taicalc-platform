<template>
  <section class="compare-2027" aria-label="116 年對照">
    <span class="red-flag" aria-hidden="true"></span>
    <p class="compare-kicker">116 年對照 · 2027 年 1 月 1 日生效</p>
    <h3 class="compare-title">{{ title }}</h3>

    <!-- 主角數字：每月差額 -->
    <div class="hero-diff" aria-live="polite">
      <span class="hero-diff-label">{{ heroLabel }}</span>
      <span class="hero-diff-value" :class="{ 'is-negative': diffMonthly < 0 }">
        {{ diffMonthly === 0 ? '0' : `${diffMonthly < 0 ? '−' : '+'}${fmt(Math.abs(diffMonthly))}` }}<small> 元／月</small>
      </span>
      <span v-if="diffMonthly !== 0" class="hero-diff-year">
        一年{{ diffMonthly < 0 ? '少' : '多' }} {{ fmt(Math.abs(diffMonthly * 12)) }} 元{{ metaphor }}；十年{{ diffMonthly < 0 ? '少' : '多' }} {{ fmt(Math.abs(diffMonthly * 120)) }} 元
      </span>
    </div>

    <p class="compare-lead">{{ lead }}</p>

    <!-- 月薪拉桿：與上方輸入框同步 -->
    <div class="slider-block">
      <div class="slider-head">
        <label for="compare2027-salary-range">拉動月薪看差額</label>
        <span class="slider-value">{{ fmt(salary) }} 元</span>
      </div>
      <input
        id="compare2027-salary-range"
        type="range"
        min="25000"
        max="120000"
        step="100"
        :value="sliderValue"
        aria-label="月薪拉桿"
        @input="onSlider"
      />
      <div class="slider-scale" aria-hidden="true"><span>25,000</span><span class="slider-mark" style="left:6.2%; transform: translateX(-12%)">最低工資 30,900</span><span class="slider-mark" style="left:21.9%">勞保上限 45,800</span><span>120,000</span></div>
    </div>

    <!-- 視覺對照條：2026 vs 116 年，差額段紅色標示 -->
    <figure class="bars" role="img" :aria-label="barAriaLabel">
      <div class="bar-row">
        <span class="bar-label">2026 年</span>
        <div class="bar-track"><div class="bar-fill bar-2026" :style="{ width: barWidth(bar2026) }"></div></div>
        <span class="bar-value">{{ fmt(bar2026) }}</span>
      </div>
      <div class="bar-row">
        <span class="bar-label">116 年起</span>
        <div class="bar-track">
          <div class="bar-fill bar-2027" :style="{ width: barWidth(Math.min(bar2026, bar2027)) }"></div>
          <div
            v-if="bar2027 !== bar2026"
            class="bar-fill bar-diff"
            :style="{ width: barWidth(Math.abs(bar2027 - bar2026)) }"
          ></div>
        </div>
        <span class="bar-value">{{ fmt(bar2027) }}</span>
      </div>
      <figcaption class="bars-caption">{{ barCaption }}紅色段就是差額。資料：勞動部 116 年勞保費率與分級表公告；健保依 116 年負擔金額草案表。</figcaption>
    </figure>

    <!-- 逐項對照表 -->
    <div class="compare-scroll">
      <table class="compare-table">
        <thead>
          <tr>
            <th scope="col" class="col-label">項目（每月）</th>
            <th scope="col">2026 年</th>
            <th scope="col">116 年起</th>
            <th scope="col">差額</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label" :class="{ 'row-strong': row.strong }">
            <th scope="row" class="col-label">
              {{ row.label }}
              <span v-if="row.note" class="row-note">{{ row.note }}</span>
            </th>
            <td>{{ fmt(row.v2026) }}</td>
            <td>{{ fmt(row.v2027) }}</td>
            <td :class="{ 'diff-strong': row.strong && row.v2027 !== row.v2026 }">
              {{ fmtDiff(row.v2027 - row.v2026) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 打平反推 -->
    <p v-if="breakEven" class="break-even">
      想在 116 年實拿跟現在一樣，月薪要到 <strong>{{ fmt(breakEven.needed) }} 元</strong>，
      也就是每月多 <strong>{{ fmt(breakEven.extra) }} 元</strong>就打平。
    </p>
    <p v-if="medianLine" class="median-line">{{ medianLine }}</p>

    <!-- 分享圖卡＋社群分享 -->
    <div class="share-block">
      <button type="button" class="share-btn share-btn-main" :disabled="shareState === 'working'" @click="makeShareCard">
        {{ shareState === 'working' ? '產圖中…' : '產生我的差額圖卡' }}
      </button>
      <a class="share-btn" :href="lineShareHref" target="_blank" rel="noopener">傳 LINE</a>
      <a class="share-btn" :href="threadsShareHref" target="_blank" rel="noopener">發 Threads</a>
    </div>
    <p v-if="shareState === 'opened'" class="share-note">圖卡已在新分頁開啟，長按圖片儲存後就能傳給朋友。</p>
    <div v-else-if="shareState === 'preview' && sharePreviewUrl" class="share-preview">
      <img :src="sharePreviewUrl" alt="116 年差額分享圖卡" />
      <p class="share-note">長按圖片儲存，或點下方連結下載，再傳給朋友。</p>
      <a class="share-btn" :href="sharePreviewUrl" download="taicalc-116-compare.png">下載圖卡</a>
    </div>
    <p v-else-if="shareState === 'failed'" class="share-note share-note-error">圖卡產生失敗，請再試一次，或截圖上方對照表分享。</p>

    <!-- 到時通知 -->
    <div class="notify-block">
      <p class="notify-title">健保級距正式公告、116 年切換時通知我</p>
      <p class="notify-text">健保 57 級還在草案階段，正式公告出來本站會更新數字。寄一封信登記，公告與切換當天寄給你，不寄其他信。</p>
      <a class="notify-btn" :href="notifyHref" @click="trackNotify">寄信登記通知</a>
    </div>

    <!-- 下一步工具 -->
    <nav v-if="nextLinks && nextLinks.length" class="next-links" aria-label="下一步試算">
      <span class="next-label">接著算</span>
      <a v-for="link in nextLinks" :key="link.href" :href="link.href">{{ link.label }} →</a>
    </nav>

    <p class="compare-foot">{{ footnote }}</p>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { shareOrOpenFile } from '../../utils/shareFile';

const props = defineProps({
  title: { type: String, required: true },
  lead: { type: String, required: true },
  rows: { type: Array, required: true },
  footnote: { type: String, required: true },
  salary: { type: Number, default: 0 },
  /** 每月實拿差額（116 年 − 2026），負數＝少拿 */
  diffMonthly: { type: Number, default: 0 },
  heroLabel: { type: String, default: '116 年起每月實拿差額' },
  bar2026: { type: Number, default: 0 },
  bar2027: { type: Number, default: 0 },
  barCaption: { type: String, default: '' },
  breakEven: { type: Object, default: null },
  medianLine: { type: String, default: '' },
  shareText: { type: String, default: '' },
  shareUrl: { type: String, default: '' },
  nextLinks: { type: Array, default: () => [] },
});
const emit = defineEmits(['update:salary']);

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('zh-TW');
const fmtDiff = (d) => (d > 0 ? `+${fmt(d)}` : d < 0 ? `−${fmt(Math.abs(d))}` : '0');

// 生活化比喻：以一個便當 100 元計，假設明示
const metaphor = computed(() => {
  const yearly = Math.abs(props.diffMonthly * 12);
  if (yearly < 100) return '';
  const bentos = yearly / 100;
  const text = bentos >= 10 ? Math.round(bentos).toString() : bentos.toFixed(1).replace(/\.0$/, '');
  return `，約 ${text} 個便當（一個以 100 元計）`;
});

const sliderValue = computed(() => Math.min(120000, Math.max(25000, Math.round(props.salary || 25000))));
const onSlider = (event) => emit('update:salary', Number(event.target.value));

const barMax = computed(() => Math.max(props.bar2026, props.bar2027, 1));
const barWidth = (v) => `${Math.max(0, (v / barMax.value) * 100)}%`;
const barAriaLabel = computed(
  () => `對照條：2026 年 ${fmt(props.bar2026)} 元，116 年起 ${fmt(props.bar2027)} 元，差額 ${fmtDiff(props.bar2027 - props.bar2026)} 元`
);

const lineShareHref = computed(
  () => `https://line.me/R/share?text=${encodeURIComponent(`${props.shareText}\n${props.shareUrl}`)}`
);
const threadsShareHref = computed(
  () => `https://www.threads.net/intent/post?text=${encodeURIComponent(`${props.shareText}\n${props.shareUrl}`)}`
);
const notifyHref =
  'mailto:mumu9988@muse.ai?subject=' +
  encodeURIComponent('116 年健保公告與切換通知登記') +
  '&body=' +
  encodeURIComponent('請在健保分級表正式公告、以及 2027 年 1 月 1 日參數切換時寄信通知我。');
const trackNotify = () => {
  if (typeof window !== 'undefined' && typeof window.taicalcTrackEvent === 'function') {
    window.taicalcTrackEvent('compare2027_notify_click', {});
  }
};

// 分享圖卡：Canvas 程式疊字（繁中不靠 AI 生圖），1080×1350
const shareState = ref('idle');
const sharePreviewUrl = ref('');
const makeShareCard = async () => {
  shareState.value = 'working';
  try {
    const blob = await drawShareCard();
    const result = await shareOrOpenFile(blob, 'taicalc-116-compare.png');
    if (result === 'failed') {
      // 分享與開新分頁都被擋（桌機常見）：直接把圖卡顯示在頁面上讓使用者存
      if (sharePreviewUrl.value) URL.revokeObjectURL(sharePreviewUrl.value);
      sharePreviewUrl.value = URL.createObjectURL(blob);
      shareState.value = 'preview';
    } else {
      shareState.value = result === 'opened' ? 'opened' : 'idle';
    }
    if (typeof window !== 'undefined' && typeof window.taicalcTrackEvent === 'function') {
      window.taicalcTrackEvent('compare2027_share_card', { result });
    }
  } catch {
    shareState.value = 'failed';
  }
};

const drawShareCard = () =>
  new Promise((resolve, reject) => {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('no 2d context'));

    const PAPER = '#FDFCF8';
    const INK = '#1C1B1A';
    const GREEN = '#1D4B34';
    const GOLD = '#A58436';
    const MUTED = '#5C665D';
    const RED = '#B3261E';
    const LINE = '#E3DCCB';
    const sans = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    const serif = '"Noto Serif TC", "Songti TC", serif';

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 0, W, 18);

    const X = 84;
    let y = 120;
    ctx.fillStyle = GOLD;
    ctx.font = `600 30px ${sans}`;
    ctx.fillText('116 年對照 · 2027 年 1 月 1 日生效', X, y);

    y += 92;
    ctx.fillStyle = INK;
    ctx.font = `700 58px ${serif}`;
    wrapText(ctx, props.title, X, y, W - X * 2, 72, 2);
    y += 150;

    ctx.fillStyle = MUTED;
    ctx.font = `400 32px ${sans}`;
    ctx.fillText(props.heroLabel, X, y);
    y += 118;
    ctx.fillStyle = props.diffMonthly < 0 ? RED : GREEN;
    ctx.font = `700 132px ${serif}`;
    const diffText =
      props.diffMonthly === 0 ? '0' : `${props.diffMonthly < 0 ? '−' : '+'}${fmt(Math.abs(props.diffMonthly))}`;
    ctx.fillText(diffText, X, y);
    const diffWidth = ctx.measureText(diffText).width;
    ctx.fillStyle = MUTED;
    ctx.font = `400 36px ${sans}`;
    ctx.fillText('元／月', X + diffWidth + 18, y);

    if (props.diffMonthly !== 0) {
      y += 62;
      ctx.fillStyle = INK;
      ctx.font = `400 36px ${sans}`;
      ctx.fillText(
        `一年${props.diffMonthly < 0 ? '少' : '多'} ${fmt(Math.abs(props.diffMonthly * 12))} 元${metaphor.value}`,
        X,
        y
      );
    }

    y += 84;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(X, y);
    ctx.lineTo(W - X, y);
    ctx.stroke();

    // 逐項列（最多 6 列，強列加粗）
    const cardRows = props.rows.slice(0, 6);
    ctx.font = `400 27px ${sans}`;
    y += 52;
    ctx.fillStyle = MUTED;
    ctx.fillText('項目（每月）', X, y);
    ctx.textAlign = 'right';
    ctx.fillText('2026', W - X - 300, y);
    ctx.fillText('116 年起', W - X - 130, y);
    ctx.fillText('差額', W - X, y);
    ctx.textAlign = 'left';

    for (const row of cardRows) {
      y += 66;
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X, y - 44);
      ctx.lineTo(W - X, y - 44);
      ctx.stroke();
      ctx.fillStyle = row.strong ? INK : MUTED;
      ctx.font = `${row.strong ? '700' : '400'} 34px ${sans}`;
      ctx.fillText(row.label, X, y);
      ctx.textAlign = 'right';
      ctx.fillText(fmt(row.v2026), W - X - 300, y);
      ctx.fillText(fmt(row.v2027), W - X - 130, y);
      ctx.fillStyle = row.v2027 - row.v2026 !== 0 && row.strong ? RED : row.strong ? INK : MUTED;
      ctx.fillText(fmtDiff(row.v2027 - row.v2026), W - X, y);
      ctx.textAlign = 'left';
    }

    y = H - 190;
    ctx.fillStyle = MUTED;
    ctx.font = `400 27px ${sans}`;
    ctx.fillText('健保依健保署 116 年負擔金額表（表頭標草案），正式公告後核對。勞保 13% 已公告。', X, y);
    y += 84;
    ctx.fillStyle = GREEN;
    ctx.font = `700 44px ${serif}`;
    ctx.fillText('TaiCalc', X, y);
    ctx.fillStyle = MUTED;
    ctx.font = `400 32px ${sans}`;
    ctx.textAlign = 'right';
    ctx.fillText('taicalc.com', W - X, y);
    ctx.textAlign = 'left';

    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });

const wrapText = (ctx, text, x, y, maxWidth, lineHeight, maxLines) => {
  const chars = [...text];
  let line = '';
  let lines = 0;
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
};
</script>

<style scoped>
.compare-2027 {
  border-top: 2px solid #1C1B1A;
  padding-top: 1.5rem;
}
.red-flag {
  display: block;
  width: 40px;
  height: 4px;
  background: #B3261E;
  margin-bottom: 0.75rem;
}
.compare-kicker {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: #a58436;
  margin: 0 0 0.5rem;
}
.compare-title {
  font-size: 1.625rem;
  font-weight: 700;
  line-height: 1.3;
  color: #1C1B1A;
  margin: 0;
}
.hero-diff {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 1rem;
  margin: 1.25rem 0 0.75rem;
}
.hero-diff-label {
  width: 100%;
  font-size: 0.8125rem;
  color: #5c665d;
}
.hero-diff-value {
  font-size: 3.25rem;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.01em;
  color: #1d4b34;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.hero-diff-value.is-negative { color: #B3261E; }
.hero-diff-value small {
  font-size: 1rem;
  font-weight: 400;
  color: #5c665d;
}
.hero-diff-year {
  font-size: 0.9375rem;
  color: #1C1B1A;
}
.compare-lead {
  font-size: 0.9375rem;
  line-height: 1.75;
  color: #44403C;
  margin: 0 0 1.5rem;
}
.slider-block { margin: 0 0 1.75rem; }
.slider-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.25rem;
}
.slider-head label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #5c665d;
}
.slider-value {
  font-size: 1.125rem;
  font-weight: 700;
  color: #1C1B1A;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.slider-block input[type='range'] {
  width: 100%;
  height: 44px;
  margin: 0;
  accent-color: #1d4b34;
  cursor: pointer;
}
.slider-scale {
  position: relative;
  display: flex;
  justify-content: space-between;
  font-size: 0.6875rem;
  color: #8a8474;
  font-variant-numeric: tabular-nums;
  min-height: 2.4em;
}
.slider-mark {
  position: absolute;
  top: 1.35em;
  transform: translateX(-50%);
  white-space: nowrap;
}
@media (max-width: 720px) {
  .slider-mark { display: none; }
}
.bars { margin: 0 0 1.75rem; }
.bar-row {
  display: grid;
  grid-template-columns: 4.5rem 1fr 5.5rem;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.625rem;
}
.bar-label {
  font-size: 0.8125rem;
  color: #5c665d;
  white-space: nowrap;
}
.bar-track {
  display: flex;
  height: 1.375rem;
  background: #EEE7D7;
}
.bar-fill { height: 100%; transition: width 0.25s ease; }
.bar-2026 { background: #8a8474; }
.bar-2027 { background: #1d4b34; }
.bar-diff { background: #B3261E; }
.bar-value {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #1C1B1A;
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.bars-caption {
  font-size: 0.75rem;
  color: #8a8474;
  margin-top: 0.25rem;
}
.compare-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.compare-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.compare-table th,
.compare-table td {
  padding: 0.55rem 0.35rem;
  text-align: right;
  white-space: nowrap;
  border-bottom: 1px solid #e3dccb;
  color: #44403C;
  font-weight: 400;
}
.compare-table thead th {
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  color: #8a8474;
  border-bottom: 1px solid #C9C2B0;
  padding-top: 0;
}
.compare-table .col-label {
  text-align: left;
  padding-left: 0;
  white-space: normal;
  min-width: 6.25rem;
}
.compare-table td:last-child,
.compare-table th:last-child { padding-right: 0; }
.row-note {
  display: block;
  font-size: 0.6875rem;
  color: #8a8474;
  margin-top: 0.1rem;
}
.compare-table .row-strong th,
.compare-table .row-strong td {
  font-weight: 700;
  color: #1C1B1A;
  font-size: 0.9375rem;
  border-bottom: 1px solid #C9C2B0;
}
.diff-strong {
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: #B3261E;
  text-decoration-thickness: 2px;
}
.break-even,
.median-line {
  font-size: 0.9375rem;
  line-height: 1.75;
  color: #1C1B1A;
  margin: 1.25rem 0 0;
}
.median-line { color: #44403C; }
.share-block {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.5rem;
}
.share-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0.5rem 1.25rem;
  border: 1px solid #1d4b34;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d4b34;
  background: transparent;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s ease, color 0.15s ease;
}
.share-btn:hover { background: #EEF7F1; }
.share-btn-main {
  background: #1d4b34;
  color: #fdfcf8;
}
.share-btn-main:hover { background: #245740; }
.share-btn:disabled { opacity: 0.6; cursor: default; }
.share-note {
  font-size: 0.8125rem;
  color: #5c665d;
  margin: 0.5rem 0 0;
}
.share-note-error { color: #B3261E; }
.share-preview { margin-top: 1rem; }
.share-preview img {
  width: min(100%, 360px);
  height: auto;
  display: block;
  border: 1px solid #e3dccb;
}
.share-preview .share-btn { margin-top: 0.75rem; }
.notify-block {
  margin-top: 2rem;
  padding-top: 1.25rem;
  border-top: 1px solid #e3dccb;
}
.notify-title {
  font-size: 1rem;
  font-weight: 700;
  color: #1C1B1A;
  margin: 0 0 0.375rem;
}
.notify-text {
  font-size: 0.875rem;
  line-height: 1.7;
  color: #44403C;
  margin: 0 0 0.75rem;
}
.notify-btn {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0.5rem 1.25rem;
  border: 1px solid #a58436;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #7A5C1E;
  text-decoration: none;
}
.notify-btn:hover { background: #F6F0E4; }
.next-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
  margin-top: 2rem;
}
.next-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: #a58436;
}
.next-links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d4b34;
  text-decoration: none;
}
.next-links a:hover { text-decoration: underline; text-underline-offset: 4px; }
.compare-foot {
  font-size: 0.75rem;
  line-height: 1.7;
  color: #8a8474;
  margin: 1.5rem 0 0;
}
@media (min-width: 1024px) {
  .compare-title { font-size: 2rem; }
  .hero-diff-value { font-size: 4.5rem; }
  .compare-table { font-size: 0.9375rem; }
  .compare-table th, .compare-table td { padding: 0.65rem 0.75rem; }
  .compare-table .col-label { padding-left: 0; }
  .compare-table td:last-child, .compare-table th:last-child { padding-right: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .bar-fill { transition: none; }
}
</style>
