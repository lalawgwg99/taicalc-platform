<template>
  <div
    class="fixed flex flex-col items-end gap-2.5 transition-all duration-200"
    :class="[
      open ? 'z-50' : 'z-30',
      minimized ? 'right-0' : 'right-3 sm:right-5',
      hasBottomBar ? 'bottom-[4.5rem] lg:bottom-5' : 'bottom-4 sm:bottom-5',
    ]"
  >
    <!-- 聊天面板 -->
    <transition name="pop">
      <div
        v-if="open"
        class="mr-3 sm:mr-0 w-[calc(100vw-1.5rem)] max-w-[380px] h-[min(520px,72dvh)] bg-paper-50 border border-ink-100 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        role="dialog"
        aria-label="小算 AI 助手"
      >
        <!-- 標題列 -->
        <div class="flex items-center justify-between px-4 py-3 bg-brand-700 text-white shrink-0">
          <div class="flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <div>
              <p class="text-sm font-bold leading-tight">小算助手</p>
              <p class="text-[11px] opacity-80 leading-tight">問理財、問工具怎麼用都可以</p>
            </div>
          </div>
          <button @click="open = false" aria-label="關閉" class="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/15 transition-colors">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
        </div>

        <!-- 訊息區 -->
        <div ref="msgBox" class="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 bg-paper-100/50">
          <div
            v-for="(m, i) in messages"
            :key="i"
            class="flex"
            :class="m.role === 'user' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap"
              :class="m.role === 'user'
                ? 'bg-brand-700 text-white rounded-br-md'
                : 'bg-white text-ink-800 border border-ink-100 rounded-bl-md shadow-sm'"
            ><template v-for="(seg, j) in linkify(m.content)" :key="j"><a v-if="seg.href" :href="seg.href" class="underline underline-offset-2 font-semibold break-all">{{ seg.text }}</a><span v-else>{{ seg.text }}</span></template></div>
          </div>
          <div v-if="loading" class="flex justify-start">
            <div class="bg-white border border-ink-100 rounded-2xl rounded-bl-md px-4 py-2.5 shadow-sm">
              <span class="text-xs text-ink-500 mr-2">小算思考中</span><span class="typing"><i></i><i></i><i></i></span>
            </div>
          </div>
          <div v-if="error" class="flex justify-start">
            <div class="bg-white border border-red-200 rounded-2xl px-3 py-2 text-xs text-red-500">
              {{ error }}
              <button @click="retry" class="ml-1 underline underline-offset-2 text-brand-700">重試</button>
            </div>
          </div>
        </div>

        <!-- 快速問句 -->
        <div v-if="messages.length <= 1" class="px-3 pb-1 pt-2 flex flex-wrap gap-1.5 shrink-0 bg-paper-100/50">
          <button
            v-for="q in quickAsks"
            :key="q"
            @click="ask(q)"
            class="min-h-[44px] text-xs px-3 py-2 rounded-lg border border-brand-200 text-brand-700 bg-white hover:bg-brand-50 transition-colors text-left"
          >{{ q }}</button>
        </div>

        <!-- 輸入列 -->
        <div class="p-3 border-t border-ink-100 bg-paper-50 shrink-0">
          <div class="flex gap-2">
            <input
              v-model="input"
              @keydown.enter="send"
              type="text"
              maxlength="500"
              placeholder="輸入你的問題…" enterkeyhint="send" autocomplete="off"
              aria-label="輸入問題"
              class="flex-1 min-w-0 bg-white border border-ink-100 rounded-xl py-2.5 px-3 text-base text-ink-800 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
            <button
              @click="send"
              :disabled="loading || !input.trim()"
              aria-label="送出"
              class="w-11 h-11 rounded-xl bg-brand-700 text-white flex items-center justify-center shrink-0 transition-all"
              :class="loading || !input.trim() ? 'opacity-40 cursor-not-allowed' : 'hover:bg-brand-800'"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 12l18-9-6 18-3.5-7.5L3 12z" fill="currentColor"/></svg>
            </button>
          </div>
          <p class="mt-1.5 text-[11px] text-ink-400 text-center">AI 回答僅供參考，重要決策請再查證</p>
        </div>
      </div>
    </transition>

    <!-- 首次提示泡泡 -->
    <transition name="fade">
      <button
        v-if="!open && !minimized && showHint"
        @click="openChat"
        class="bg-white border border-ink-100 shadow-lg rounded-2xl rounded-br-md px-3.5 py-2.5 text-sm text-ink-700 text-left max-w-[220px] hover:shadow-xl transition-shadow"
      >
        有問題嗎？問小算
      </button>
    </transition>

    <!-- 收合狀態：靠右側邊緣的小標籤，不遮擋數字與按鈕 -->
    <button
      v-if="minimized && !open"
      type="button"
      @click="expandLauncher"
      aria-label="展開 AI 助手按鈕"
      title="展開小算助手"
      class="flex min-h-[44px] items-center gap-1 rounded-l-full bg-brand-700/90 pl-2.5 pr-2 text-xs font-semibold text-white shadow-md backdrop-blur-sm transition hover:bg-brand-700"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>問</span>
    </button>

    <!-- 展開狀態：精簡浮動鈕＋可收合鈕 -->
    <div v-else-if="!open" class="flex items-center gap-1.5">
      <button
        v-if="!open"
        type="button"
        @click="minimizeLauncher"
        aria-label="收合 AI 助手按鈕"
        title="收合到側邊"
        class="flex h-11 w-8 items-center justify-center rounded-full border border-ink-200 bg-white/95 text-ink-500 shadow-sm transition hover:text-ink-800"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
      </button>
      <button
        type="button"
        @click="toggleChat"
        :aria-label="open ? '關閉 AI 助手' : '開啟 AI 助手'"
        class="h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-brand-700/95 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
      >
        <transition name="fade" mode="out-in">
          <svg v-if="!open" key="chat" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <svg v-else key="close" width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </transition>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue';

const open = ref(false);
const minimized = ref(false);
const hasBottomBar = ref(false);
const input = ref('');
const loading = ref(false);
const error = ref('');
const messages = ref([
  { role: 'assistant', content: '嗨，我是小算。\n理財問題、工具怎麼用，都可以直接問我。' },
]);
const msgBox = ref(null);
const showHint = ref(false);
const quickAsks = (() => {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  if (/retirement|labor-pension|labor-insurance|national-pension/.test(path))
    return ['提早領差多少？', '勞退自提 6% 好嗎？', '退休後每月領多少？', '延後領年金差多少？'];
  if (/salary|year-end|overtime|severance/.test(path))
    return ['月薪 5 萬實拿多少？', '年終扣稅怎麼算？', '加班費怎麼算？', '0050 定期定額好嗎？'];
  if (/mortgage|house|rent|car/.test(path))
    return ['房貸升息每月多多少？', '房貸怎麼算？', '買房持有成本多少？', '租屋補助怎麼算？'];
  if (/stock|etf|dividend|long-term/.test(path))
    return ['0050 定期定額好嗎？', '股利稅怎麼算？', 'ETF 配息要繳稅嗎？', '存股好嗎？'];
  if (/birth|childcare|parental/.test(path))
    return ['生小孩補助有多少？', '育兒津貼多少？', '育嬰留停津貼怎麼算？', '產假幾週？'];
  if (/electricity|water|aircon/.test(path))
    return ['電費怎麼省？', '冷氣電費怎麼省？', '夏月電價差多少？', '水費怎麼算？'];
  return ['月薪 5 萬實拿多少？', '0050 定期定額好嗎？', '提早領差多少？', '房貸升息每月多多少？'];
})();

function linkify(text) {
  const parts = String(text || '').split(/(https:\/\/taicalc\.com[^\s，。、）)]*)/g);
  return parts.filter(Boolean).map((part) =>
    part.startsWith('https://taicalc.com')
      ? { text: part.replace('https://taicalc.com', ''), href: part }
      : { text: part }
  );
}

let autoCollapsed = false;
let userMinimized = false;
function onScrollCollapse() {
  if (open.value) return;
  const y = window.scrollY || 0;
  if (y > 480 && !minimized.value) { minimized.value = true; autoCollapsed = true; showHint.value = false; }
  else if (y < 140 && minimized.value && autoCollapsed && !userMinimized) { minimized.value = false; autoCollapsed = false; }
}
const API = 'https://ai.taicalc.com/api/ai';
const MINIMIZE_KEY = 'taicalc-assistant-minimized';
let lastUserMsg = '';
let barObserver = null;

function openChat() {
  minimized.value = false;
  open.value = true;
  showHint.value = false;
  try { localStorage.setItem('taicalc-assistant-seen', '1'); } catch {}
  scrollDown();
}

function toggleChat() {
  if (open.value) {
    open.value = false;
  } else {
    openChat();
  }
}

function minimizeLauncher() {
  open.value = false;
  showHint.value = false;
  minimized.value = true;
  userMinimized = true;
  autoCollapsed = false;
  try { sessionStorage.setItem(MINIMIZE_KEY, '1'); } catch {}
}

function expandLauncher() {
  minimized.value = false;
  userMinimized = false;
  autoCollapsed = false;
  try { sessionStorage.removeItem(MINIMIZE_KEY); } catch {}
  openChat();
}

function syncBottomBar() {
  if (typeof document === 'undefined') return;
  const bar = document.querySelector('.mobile-result-bar');
  if (!bar) {
    hasBottomBar.value = false;
    return;
  }
  const style = window.getComputedStyle(bar);
  hasBottomBar.value = style.display !== 'none' && style.visibility !== 'hidden';
}

function scrollDown() {
  nextTick(() => {
    if (msgBox.value) msgBox.value.scrollTop = msgBox.value.scrollHeight;
  });
}

async function ask(text) {
  input.value = text;
  await send();
}

async function send() {
  const text = input.value.trim();
  if (!text || loading.value) return;
  lastUserMsg = text;
  messages.value.push({ role: 'user', content: text });
  input.value = '';
  error.value = '';
  loading.value = true;
  scrollDown();
  try {
    const history = messages.value.slice(-6).map((m) => ({ role: m.role, content: m.content }));
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    let res;
    try {
      res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'chat-taicalc', payload: { messages: history } }),
        signal: ctl.signal,
      });
    } finally { clearTimeout(timer); }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '查詢失敗');
    messages.value.push({ role: 'assistant', content: data.text || '抱歉，我現在有點忙，請稍後再試。' });
  } catch (e) {
    error.value = '連線有點不穩。';
  } finally {
    loading.value = false;
    scrollDown();
  }
}

async function retry() {
  if (!lastUserMsg) return;
  input.value = lastUserMsg;
  await send();
}

onMounted(() => {
  try {
    // 手機小螢幕預設收合在右側邊緣小標籤，不遮擋數字、下拉選單與底部列；使用者可一鍵展開
    const stored = sessionStorage.getItem(MINIMIZE_KEY);
    if (stored === '1') {
      minimized.value = true;
      userMinimized = true;
    } else if (stored === null && window.matchMedia('(max-width: 767px)').matches) {
      minimized.value = true;
    }
    // 首次提示泡泡只在桌面顯示，手機版不擋工具區
    if (window.matchMedia('(min-width: 768px)').matches && !minimized.value && !localStorage.getItem('taicalc-assistant-seen')) {
      setTimeout(() => { if (!open.value && !minimized.value) showHint.value = true; }, 2500);
      setTimeout(() => { showHint.value = false; }, 12000);
    }
  } catch {}

  syncBottomBar();
  window.addEventListener('resize', syncBottomBar, { passive: true });
  window.addEventListener('scroll', onScrollCollapse, { passive: true });
  if (typeof MutationObserver !== 'undefined') {
    barObserver = new MutationObserver(syncBottomBar);
    barObserver.observe(document.body, { childList: true, subtree: true });
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', syncBottomBar);
  window.removeEventListener('scroll', onScrollCollapse);
  barObserver?.disconnect();
});
</script>

<style scoped>
.typing { display: inline-flex; gap: 4px; }
.typing i {
  width: 6px; height: 6px; border-radius: 50%;
  background: #9B9890; animation: blink 1.2s infinite;
}
.typing i:nth-child(2) { animation-delay: 0.2s; }
.typing i:nth-child(3) { animation-delay: 0.4s; }
@keyframes blink { 0%, 60%, 100% { opacity: 0.25; } 30% { opacity: 1; } }
.pop-enter-active, .pop-leave-active { transition: all 0.22s ease; transform-origin: bottom right; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: scale(0.9) translateY(10px); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
