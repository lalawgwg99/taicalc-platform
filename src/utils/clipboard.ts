/**
 * 複製文字：先走 navigator.clipboard，失敗時改用 textarea + execCommand 備援
 * （iOS Safari 非安全情境、權限被拒時第一路會失敗）。
 * 回傳是否成功複製；兩路都失敗回傳 false，呼叫端須顯示提示，不可靜默。
 */
export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 掉到 execCommand 備援
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus?.();
    ta.select();
    ta.setSelectionRange?.(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
