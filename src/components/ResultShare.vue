<!-- 結果分享：兩顆按鈕共用元件（TaiCalc 第一層第 7 項）
  用法：<ResultShare :share-url="shareUrl" :result-text="resultText" />
  shareUrl：buildShareUrl() 產生的連結（含輸入參數）
  resultText：要貼給別人看的一段結果文字
  剪貼簿失敗時顯示提示、不靜默（iOS／LINE 內建瀏覽器可能擋 clipboard API，
  已走 copyTextWithFallback 的 execCommand 備援，兩路都失敗才顯示失敗）。 -->
<template>
  <div class="mt-5 pt-4 border-t border-[#E3DCCB]">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button
        type="button"
        @click="copyResultText"
        class="text-sm font-semibold text-[#1D4B34] hover:underline underline-offset-4 active:scale-95 py-2 px-1 min-h-[44px] transition-all"
      >
        {{ textStatus === 'copied' ? '✓ 已複製結果文字' : textStatus === 'failed' ? '複製失敗，請手動長按複製' : '複製結果文字' }}
      </button>
      <button
        type="button"
        @click="copyResultLink"
        class="text-sm font-semibold text-ink-600 hover:underline underline-offset-4 active:scale-95 py-2 px-1 min-h-[44px] transition-all"
      >
        {{ linkStatus === 'copied' ? '✓ 連結已複製' : linkStatus === 'failed' ? '複製失敗，請再試一次' : '複製結果連結' }}
      </button>
    </div>
    <p class="text-[11px] text-ink-400 mt-1">連結裡有你輸入的數字，公開轉傳前請確認。</p>
    <p v-if="textStatus === 'copied' || linkStatus === 'copied'" class="sr-only" role="status">已複製到剪貼簿</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { copyTextWithFallback } from '../utils/clipboard';

const props = defineProps({
  shareUrl: { type: String, required: true },
  resultText: { type: String, required: true },
});

const textStatus = ref('idle');
const linkStatus = ref('idle');

const copyResultText = async () => {
  const ok = await copyTextWithFallback(props.resultText);
  textStatus.value = ok ? 'copied' : 'failed';
  if (ok) window.taicalcTrackEvent?.('result_copy', { copy_method: 'result_text' });
  setTimeout(() => { textStatus.value = 'idle'; }, 2500);
};

const copyResultLink = async () => {
  const ok = await copyTextWithFallback(props.shareUrl);
  linkStatus.value = ok ? 'copied' : 'failed';
  if (ok) window.taicalcTrackEvent?.('result_share', { share_method: 'clipboard' });
  setTimeout(() => { linkStatus.value = 'idle'; }, 2500);
};
</script>
