<!-- 「這筆錢怎麼來的」展開＋安靜分享摘要（六支主力工具共用，放在存結果列下方）
  用法：
  <ResultExplainShare tool-name="薪資實拿試算" :input-summary="inputSummary" :metrics="snapshotMetrics"
    formula="每月實拿＝月薪－勞保自付－健保自付－勞退自提。"
    :assumptions="['未扣年度所得稅，年終另外算。']"
    source-label="勞保局（投保薪資分級表）" source-href="https://www.bli.gov.tw/0108700.html" />
  參數版本讀中央參數 platformGovernance，不寫死年度；摘要網址不帶輸入參數。 -->
<template>
  <div class="explain-share">
    <div class="explain-actions">
      <button
        type="button"
        class="explain-btn"
        :aria-expanded="open"
        @click="toggle"
      >
        <span>這筆錢怎麼來的</span>
        <span class="explain-chevron" :class="{ open }" aria-hidden="true">▾</span>
      </button>
      <button type="button" class="explain-btn explain-btn-copy" @click="copySummary">
        {{ status === 'copied' ? '✓ 已複製，貼到 LINE 就能看' : '複製完整摘要' }}
      </button>
    </div>

    <div v-if="open" class="explain-body">
      <dl class="explain-list">
        <div class="explain-row">
          <dt>公式</dt>
          <dd>{{ formula }}</dd>
        </div>
        <div class="explain-row">
          <dt>參數版本</dt>
          <dd>{{ platformGovernance.dataYear }}・{{ platformGovernance.version }}</dd>
        </div>
        <div class="explain-row">
          <dt>關鍵假設</dt>
          <dd>
            <ul class="explain-assumptions">
              <li v-for="item in assumptions" :key="item">{{ item }}</li>
            </ul>
          </dd>
        </div>
        <div class="explain-row">
          <dt>官方出處</dt>
          <dd>
            <a :href="sourceHref" target="_blank" rel="noopener" class="explain-source">{{ sourceLabel }} ↗</a>
            <span v-if="sourceNote">。{{ sourceNote }}</span>
          </dd>
        </div>
      </dl>
    </div>

    <div v-if="status === 'failed'" class="explain-fallback">
      <p>自動複製被瀏覽器擋下了，下面這段可以長按選取複製：</p>
      <textarea readonly rows="6" :value="summaryText" aria-label="試算摘要文字，可選取複製" @focus="selectAll" />
    </div>
    <p v-if="status === 'copied'" class="sr-only" role="status">摘要已複製到剪貼簿</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { platformGovernance } from '../data/regulatoryMetadata';
import { copyTextWithFallback } from '../utils/clipboard';
import { buildShareSummary, type ExplainMetric } from '../utils/resultExplain';

const props = defineProps<{
  toolName: string;
  inputSummary?: string;
  metrics: ExplainMetric[];
  formula: string;
  assumptions: string[];
  sourceLabel: string;
  sourceHref: string;
  sourceNote?: string;
}>();

const open = ref(false);
const status = ref<'idle' | 'copied' | 'failed'>('idle');
let resetTimer: number | undefined;

const summaryText = computed(() =>
  buildShareSummary({
    toolName: props.toolName,
    inputSummary: props.inputSummary,
    metrics: props.metrics,
    assumption: props.assumptions[0],
    version: platformGovernance.version,
    dataYear: platformGovernance.dataYear,
    url:
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : undefined,
  }),
);

// 數字變了，舊的複製回饋與備案文字就不再對應這次試算，清掉重來
watch(summaryText, () => {
  if (status.value !== 'idle') status.value = 'idle';
});

const track = (event: string, params: Record<string, string>) => {
  try {
    (window as any).taicalcTrackEvent?.(event, params);
  } catch { /* 量測失敗不擋使用 */ }
};

const toggle = () => {
  open.value = !open.value;
  if (open.value) {
    track('result_explain_expand', {
      tool_path: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  }
};

const copySummary = async () => {
  const ok = await copyTextWithFallback(summaryText.value);
  status.value = ok ? 'copied' : 'failed';
  if (ok) track('result_copy', { copy_method: 'quiet_summary' });
  window.clearTimeout(resetTimer);
  if (ok) {
    resetTimer = window.setTimeout(() => { status.value = 'idle'; }, 2500);
  }
};

const selectAll = (event: FocusEvent) => {
  (event.target as HTMLTextAreaElement).select();
};
</script>

<style scoped>
.explain-share {
  width: 100%;
  margin-top: 0.5rem;
  text-align: left;
}
.explain-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.25rem;
}
.explain-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 44px;
  padding: 0.5rem 0.25rem;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #1d4b34;
  background: none;
  border: none;
  border-radius: 0;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.explain-btn-copy {
  color: #3d4a3f;
  font-weight: 600;
}
.explain-chevron {
  display: inline-block;
  transition: transform 0.2s ease;
}
.explain-chevron.open {
  transform: rotate(180deg);
}
@media (prefers-reduced-motion: reduce) {
  .explain-chevron { transition: none; }
}
.explain-body {
  padding: 0.25rem 0 0.5rem;
}
.explain-list {
  margin: 0;
}
.explain-row {
  display: grid;
  grid-template-columns: 5.5rem 1fr;
  gap: 0.75rem;
  padding: 0.625rem 0;
  border-top: 1px solid #e3dccb;
}
.explain-row dt {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #5c665d;
  padding-top: 0.125rem;
}
.explain-row dd {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.65;
  color: #2e3a30;
}
.explain-assumptions {
  margin: 0;
  padding-left: 1.1rem;
}
.explain-source {
  color: #1d4b34;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.explain-fallback {
  margin-top: 0.5rem;
}
.explain-fallback p {
  font-size: 0.875rem;
  color: #8a3b2e;
  margin: 0 0 0.5rem;
}
.explain-fallback textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 0.75rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #2e3a30;
  background: #fffdf6;
  border: 1px solid #c9bfa5;
  border-radius: 0;
}
@media (max-width: 480px) {
  .explain-row {
    grid-template-columns: 4.75rem 1fr;
    gap: 0.5rem;
  }
}
</style>
