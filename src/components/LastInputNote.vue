<!-- 上次輸入提示（TaiCalc 第一層第 14 項，共用元件）
  用法：<LastInputNote v-if="remembered" :summary="remembered.summary"
         :rate-changed="remembered.rateChanged" :rate-year="PARAM_YEAR" @clear="clearRememberedInputs" />
  只有還原到上次輸入時才顯示；第一次進站、帶分享參數開啟、按過清除後都不顯示。
  沒有框：只是一行小字＋一個文字按鈕（少框 24 條）。清除鈕 44px 高，共用手機也找得到。 -->
<template>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
    <p class="text-sm text-ink-600">上次你填的是 {{ summary }}，改了再算<span v-if="rateChanged">。{{ rateYear }} 年費率已更新，數字還是上次的</span></p>
    <button
      type="button"
      @click="$emit('clear')"
      class="min-h-[44px] px-2 text-sm font-medium text-ink-500 underline underline-offset-4 active:scale-95"
    >清除</button>
  </div>
</template>

<script setup>
defineProps({
  summary: { type: String, required: true },
  rateChanged: { type: Boolean, default: false },
  rateYear: { type: Number, default: undefined },
});
defineEmits(['clear']);
</script>
