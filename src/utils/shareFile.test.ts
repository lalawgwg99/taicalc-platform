import { describe, expect, it, vi, afterEach } from 'vitest';
import { shareOrOpenFile } from './shareFile';

describe('shareOrOpenFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('可分享時走 navigator.share', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { canShare: vi.fn().mockReturnValue(true), share });
    expect(await shareOrOpenFile(new Blob(['x'], { type: 'image/png' }), 'a.png')).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
  });

  it('使用者取消分享回傳 cancelled，不開新分頁', async () => {
    const err = new Error('cancelled');
    err.name = 'AbortError';
    vi.stubGlobal('navigator', { canShare: vi.fn().mockReturnValue(true), share: vi.fn().mockRejectedValue(err) });
    const open = vi.fn();
    vi.stubGlobal('window', { open, setTimeout: vi.fn() });
    expect(await shareOrOpenFile(new Blob(['x'], { type: 'image/png' }), 'a.png')).toBe('cancelled');
    expect(open).not.toHaveBeenCalled();
  });

  it('不支援分享時開新分頁', async () => {
    vi.stubGlobal('navigator', { canShare: vi.fn().mockReturnValue(false) });
    const open = vi.fn().mockReturnValue({});
    vi.stubGlobal('window', { open, setTimeout: vi.fn() });
    expect(await shareOrOpenFile(new Blob(['x'], { type: 'image/png' }), 'a.png')).toBe('opened');
    expect(open).toHaveBeenCalledOnce();
  });

  it('新分頁被擋回傳 failed', async () => {
    vi.stubGlobal('navigator', {});
    const open = vi.fn().mockReturnValue(null);
    vi.stubGlobal('window', { open, setTimeout: vi.fn() });
    expect(await shareOrOpenFile(new Blob(['x'], { type: 'image/png' }), 'a.png')).toBe('failed');
  });
});
