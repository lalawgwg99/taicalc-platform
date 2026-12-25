<template>
  <div class="snapshot-bar">
    <button
      type="button"
      @click="save"
      :disabled="saved"
      class="snapshot-btn"
    >
      <svg v-if="!saved" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      <span>{{ saveFailed ? '存不了（瀏覽器擋了儲存）' : saved ? '已儲存 ✓' : '存下這次試算' }}</span>
    </button>
    <a href="/track" class="snapshot-link">我的試算 →</a>
    <span class="snapshot-note">只存在這台裝置，不用帳號</span>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import {
  addSavedResult,
  loadSavedResults,
  savedSignature,
  toRelativeToolHref,
  toolSlugFromHref,
} from '../utils/savedResults';
import { platformGovernance } from '../data/regulatoryMetadata';
import { appendGenericRestore } from '../utils/genericRestore';

const props = defineProps<{
  toolName: string;
  metrics: Array<{ label: string; value: string }>;
  /** 點回工具還原輸入的路徑（含查詢參數）；未傳時使用目前網址 */
  href?: string;
  /** 本次試算的輸入條件摘要 */
  inputSummary?: string;
}>();

const saved = ref(false);
const saveFailed = ref(false);

const cleanSummary = () => (props.inputSummary || '').replace(/\s+/g, ' ').trim().slice(0, 140);

const restoreFromStored = () => {
  const list = loadSavedResults();
  const sig = savedSignature(props.metrics || []);
  const summary = cleanSummary();
  saved.value = list.some(
    (s) =>
      s.toolName === props.toolName &&
      savedSignature(s.metrics || []) === sig &&
      (s.summary || '').replace(/\s+/g, ' ').trim().slice(0, 140) === summary,
  );
};

onMounted(restoreFromStored);

// 數字或輸入條件變了＝不是同一筆已存試算，恢復成可存狀態
watch(
  () => [props.metrics, props.inputSummary, props.href],
  restoreFromStored,
  { deep: true },
);

const save = () => {
  const baseHref =
    toRelativeToolHref(props.href) ||
    (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : undefined);
  // 通用還原：沒傳專屬 restoreHref 的工具也把面板輸入編進連結，點回來填得回來
  const targetHref = baseHref
    ? appendGenericRestore(baseHref, document.getElementById('calculator-panel'))
    : baseHref;
  const result = addSavedResult({
    toolName: props.toolName,
    toolSlug: toolSlugFromHref(targetHref),
    paramVersion: platformGovernance.version,
    href: targetHref,
    summary: props.inputSummary,
    metrics: props.metrics,
  });
  if (result === 'failed') {
    saveFailed.value = true;
    window.setTimeout(() => { saveFailed.value = false; }, 2500);
    return;
  }
  saved.value = true;
  try {
    (window as any).taicalcTrackEvent?.('save_result', {
      tool_path: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  } catch { /* 量測失敗不擋存檔 */ }
};
</script>

<style scoped>
.snapshot-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  width: 100%;
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid #E3DCCB;
  text-align: left;
}
.snapshot-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 44px;
  padding: 0.5rem 1rem;
  font-size: 0.95rem;
  font-weight: 700;
  color: #fff;
  background: #1D4B34;
  border: 1px solid #1D4B34;
  border-radius: 0;
  cursor: pointer;
}
.snapshot-btn:disabled {
  opacity: 0.78;
  cursor: default;
}
.snapshot-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 0.95rem;
  font-weight: 700;
  color: #1D4B34;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.snapshot-note {
  font-size: 0.82rem;
  color: #5C665D;
}
</style>
