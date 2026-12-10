export type ShareFileResult = 'shared' | 'opened' | 'cancelled' | 'failed';

/**
 * 分享或下載檔案：iOS Safari 不支援 <a download>，先走 navigator.share（可帶 File），
 * 不支援分享時開新分頁顯示檔案，由使用者長按儲存；新分頁被擋回傳 failed。
 * 使用者取消分享回傳 cancelled，呼叫端不應再有任何動作。
 */
export async function shareOrOpenFile(blob: Blob, filename: string): Promise<ShareFileResult> {
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: blob.type }) : null;
  if (
    file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') return 'cancelled';
      // 其他分享失敗：掉到開新分頁
    }
  }
  if (typeof window === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return 'failed';
  }
  try {
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      URL.revokeObjectURL(url);
      return 'failed';
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'opened';
  } catch {
    return 'failed';
  }
}
