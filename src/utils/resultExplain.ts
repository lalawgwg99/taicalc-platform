// 「這筆錢怎麼來的」＋安靜分享摘要的共用純函式。
// 參數版本由呼叫端傳入中央參數（platformGovernance），不在這裡寫死年度，
// 1/1 切換新參數時摘要與展開區自動跟著換。

export interface ExplainMetric {
  label: string;
  value: string;
}

export interface ShareSummaryInput {
  toolName: string;
  inputSummary?: string;
  metrics: ExplainMetric[];
  /** 關鍵假設一句（取展開區第一條） */
  assumption?: string;
  /** 中央參數版本，例如 TW-2026.12 */
  version: string;
  /** 參數年度，例如 2026 年度 */
  dataYear: string;
  /** 工具頁網址（不帶輸入參數，避免把個人數字傳出去） */
  url?: string;
}

const clean = (v: unknown): string => String(v ?? '').replace(/\s+/g, ' ').trim();

/** 組一則貼到 LINE 也讀得懂的純文字摘要：工具名、輸入、結果、參數年度、假設。 */
export const buildShareSummary = (input: ShareSummaryInput): string => {
  const lines: string[] = [`TaiCalc｜${clean(input.toolName)}`];
  const summary = clean(input.inputSummary);
  if (summary) lines.push(`輸入：${summary}`);
  const metrics = (input.metrics || [])
    .map((m) => ({ label: clean(m.label), value: clean(m.value) }))
    .filter((m) => m.label && m.value)
    .slice(0, 6);
  if (metrics.length) {
    lines.push(`結果：${metrics.map((m) => `${m.label} ${m.value}`).join('；')}`);
  }
  lines.push(`參數：${clean(input.dataYear)}（${clean(input.version)}）`);
  const assumption = clean(input.assumption);
  if (assumption) lines.push(`假設：${assumption}`);
  const url = clean(input.url);
  if (url) lines.push(url);
  return lines.join('\n');
};
