<!-- 結果圖卡：把算好的結果做成一張 1080×1350 圖，方便傳給朋友。
  用法：<ResultCardShare :card="cardData" filename="taicalc-electricity.png" tool="electricity" />
  card：src/utils/resultCard.ts 的 ResultCardData，數字由計算器現有 computed 組好傳入。
  分享走既有 shareOrOpenFile；分享和開新分頁都被擋時，把圖直接顯示在頁面上讓使用者存，
  產圖失敗會顯示提示，不靜默。 -->
<template>
  <div class="mt-3">
    <button
      type="button"
      :disabled="state === 'working'"
      @click="makeCard"
      class="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#1D4B34] hover:underline underline-offset-4 active:scale-95 py-2 px-1 transition-all disabled:opacity-50"
    >
      {{ state === 'working' ? '圖卡製作中…' : '把結果做成圖卡，傳給朋友' }}
    </button>
    <p v-if="state === 'opened'" class="text-[11px] text-ink-400 mt-1" role="status">
      圖卡已在新分頁打開，長按圖片就能存下來，再傳給朋友。
    </p>
    <div v-else-if="state === 'preview' && previewUrl" class="mt-2">
      <img :src="previewUrl" alt="結果圖卡" class="w-full max-w-[320px] border border-[#E3DCCB]" />
      <p class="text-[11px] text-ink-400 mt-2">長按圖片儲存，或點下面連結下載，再傳給朋友。</p>
      <a
        :href="previewUrl"
        :download="filename"
        class="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#1D4B34] hover:underline underline-offset-4 py-2 px-1"
      >下載圖卡</a>
    </div>
    <p v-else-if="state === 'failed'" class="text-[11px] text-[#A83B2B] mt-1" role="alert">
      圖卡沒做成功，再按一次試試；還是不行的話，先截圖上面的結果也可以。
    </p>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { drawResultCard } from '../utils/resultCard';
import { shareOrOpenFile } from '../utils/shareFile';

const props = defineProps({
  card: { type: Object, required: true },
  filename: { type: String, default: 'taicalc-result.png' },
  tool: { type: String, default: '' },
});

const state = ref('idle'); // idle | working | opened | preview | failed
const previewUrl = ref('');

const clearPreview = () => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = '';
};
onBeforeUnmount(clearPreview);

const makeCard = async () => {
  state.value = 'working';
  try {
    const blob = await drawResultCard(props.card);
    const result = await shareOrOpenFile(blob, props.filename);
    if (result === 'failed') {
      // 分享與開新分頁都被擋（桌機常見）：直接把圖卡顯示在頁面上讓使用者存
      clearPreview();
      previewUrl.value = URL.createObjectURL(blob);
      state.value = 'preview';
    } else {
      state.value = result === 'opened' ? 'opened' : 'idle';
    }
    window.taicalcTrackEvent?.('result_share', {
      share_method: 'image_card',
      tool: props.tool,
      result,
    });
  } catch {
    state.value = 'failed';
    window.taicalcTrackEvent?.('result_share', {
      share_method: 'image_card',
      tool: props.tool,
      result: 'failed',
    });
  }
};
</script>
