import { describe, expect, it, vi, afterEach } from 'vitest';
import { copyTextWithFallback } from './clipboard';

describe('copyTextWithFallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('clipboard 成功時回傳 true', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    expect(await copyTextWithFallback('hello')).toBe(true);
  });

  it('clipboard 失敗時走 execCommand 備援', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    const ta = { value: '', setAttribute: vi.fn(), style: {} as Record<string, string>, select: vi.fn(), remove: vi.fn() };
    const execCommand = vi.fn().mockReturnValue(true);
    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(ta),
      body: { appendChild: vi.fn() },
      execCommand,
    });
    expect(await copyTextWithFallback('hello')).toBe(true);
    expect(execCommand).toHaveBeenCalledWith('copy');
  });

  it('兩路都失敗回傳 false', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    const ta = { value: '', setAttribute: vi.fn(), style: {} as Record<string, string>, select: vi.fn(), remove: vi.fn() };
    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(ta),
      body: { appendChild: vi.fn() },
      execCommand: vi.fn().mockReturnValue(false),
    });
    expect(await copyTextWithFallback('hello')).toBe(false);
  });
});
