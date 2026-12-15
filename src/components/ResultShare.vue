<!-- 結果分享：三顆按鈕共用元件（TaiCalc 第一層第 7、8 項）
  用法：<ResultShare :share-url="shareUrl" :result-text="resultText" :threads-text="threadsText" />
  shareUrl：buildShareUrl() 產生的連結（含輸入參數）
  resultText：一行結論句（LINE 版會在結論後面加一行連結，方便直接貼給朋友點開算）
  threadsText：三行版（體感句／結論句／「我在 TaiCalc 算的，換你的數字試試」＋連結），
    沒傳就不顯示 Threads 鈕，舊用法不受影響。
  剪貼簿失敗時顯示提示、不靜默（iOS／LINE 內建瀏覽器可能擋 clipboard API，
  已走 copyTextWithFallback 的 execCommand 備援，兩路都失敗才顯示失敗）。 -->
<template>
  <div class="mt-5 pt-4 border-t border-[#E3DCCB]">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button
        type="button"
        @click="copyLineText"
        class="text-sm font-semibold text-[#1D4B34] hover:underline underline-offset-4 active:scale-95 py-2 px-1 min-h-[44px] transition-all"
      >
        {{ lineStatus === 'copied' ? '✓ 已複製 LINE 摘要' : lineStatus === 'failed' ? '複製失敗，請手動長按複製' : '複製 LINE 摘要' }}
      </button>
      <button
        v-if="threadsText"
        type="button"
        @click="copyThreadsText"
        class="text-sm font-semibold text-[#1D4B34] hover:underline underline-offset-4 active:scale-95 py-2 px-1 min-h-[44px] transition-all"
      >
        {{ threadsStatus === 'copied' ? '✓ 已複製 Threads 版' : threadsStatus === 'failed' ? '複製失敗，請手動長按複製' : '複製 Threads 版' }}
      </button>
      <button
        type="button"
        @click="copyResultLink"
        class="text-sm font-semibold text-ink-600 hover:underline underline-offset-4 active:scale-95 py-2 px-1 min-h-[44px] transition-all"
      >
        {{ linkStatus === 'copied' ? '✓ 連結已複製' : linkStatus === 'failed' ? '複製失敗，請再試一次' : '複製結果連結' }}
      </button>
    </div>
    <p class="text-[11px] text-ink-400 mt-1">提醒一下：連結裡帶著你填的數字，傳到公開的地方之前，先看一眼。</p>
    <p v-if="lineStatus === 'copied' || threadsStatus === 'copied' || linkStatus === 'copied'" class="sr-only" role="status">已複製到剪貼簿</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { copyTextWithFallback } from '../utils/clipboard';

const props = defineProps({
  shareUrl: { type: String, required: true },
  resultText: { type: String, required: true },
  threadsText: { type: String, default: '' },
});

const lineStatus = ref('idle');
const threadsStatus = ref('idle');
const linkStatus = ref('idle');

// LINE 版：一行結論＋連結（貼到 LINE，朋友點連結就能用同一組數字重算）
const copyLineText = async () => {
  const ok = await copyTextWithFallback(`${props.resultText}\n${props.shareUrl}`);
  lineStatus.value = ok ? 'copied' : 'failed';
  if (ok) window.taicalcTrackEvent?.('result_copy', { copy_method: 'line_text' });
  setTimeout(() => { lineStatus.value = 'idle'; }, 2500);
};

const copyThreadsText = async () => {
  const ok = await copyTextWithFallback(props.threadsText);
  threadsStatus.value = ok ? 'copied' : 'failed';
  if (ok) window.taicalcTrackEvent?.('result_copy', { copy_method: 'threads_text' });
  setTimeout(() => { threadsStatus.value = 'idle'; }, 2500);
};

const copyResultLink = async () => {
  const ok = await copyTextWithFallback(props.shareUrl);
  linkStatus.value = ok ? 'copied' : 'failed';
  if (ok) window.taicalcTrackEvent?.('result_share', { share_method: 'clipboard' });
  setTimeout(() => { linkStatus.value = 'idle'; }, 2500);
};
</script>
