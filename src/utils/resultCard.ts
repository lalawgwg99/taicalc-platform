// 結果分享圖卡：Canvas 程式疊繁中文字（不用 AI 生圖，文字不會亂碼），1080×1350。
// 數字一律由呼叫端從計算器現有 computed 傳入，這裡只負責排版，不重算任何公式。
export const RESULT_CARD_WIDTH = 1080;
export const RESULT_CARD_HEIGHT = 1350;

export interface ResultCardDetail {
  label: string;
  value: string;
}

export interface ResultCardData {
  /** 工具名，例如「電費計算機」 */
  toolName: string;
  /** 主結果的說明，例如「每月電費（非夏月，350 度）」 */
  mainLabel: string;
  /** 主結果，已格式化（含 $ 或單位），例如「$751」 */
  mainValue: string;
  /** 關鍵明細 2–4 列；超過 4 列只取前 4 列 */
  details: ResultCardDetail[];
  /** 白話一句，講清楚這個結果是什麼意思 */
  plainLine: string;
}

type Measure = (text: string, fontSize: number) => number;

/**
 * 長數字縮字：從 startSize 往下縮，直到量起來不超過 maxWidth，或縮到 minSize。
 * measure 由呼叫端提供（Canvas measureText 或測試用的假量測），方便單元測試。
 */
export function fitFontSize(
  measure: Measure,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
): number {
  let size = startSize;
  while (size > minSize && measure(text, size) > maxWidth) {
    size -= 4;
  }
  return Math.max(size, minSize);
}

/**
 * 白話句換行：逐字量寬切行，最多 maxLines 行；還塞不下的尾巴用「…」收尾，
 * 不讓文字溢出圖卡。
 */
export function wrapCardLines(
  measure: Measure,
  text: string,
  maxWidth: number,
  fontSize: number,
  maxLines: number,
): string[] {
  const chars = [...text.trim()];
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    if (line && measure(line + ch, fontSize) > maxWidth) {
      lines.push(line);
      if (lines.length >= maxLines) {
        // 已經滿行、後面還有字：最後一行加省略號
        const last = lines[maxLines - 1];
        lines[maxLines - 1] = measure(last + '…', fontSize) <= maxWidth ? last + '…' : last.slice(0, -1) + '…';
        return lines;
      }
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

/** 明細列數收斂到 2–4 列的版面範圍（少於 2 列照樣畫，不補假資料）。 */
export function normalizeCardDetails(details: ResultCardDetail[]): ResultCardDetail[] {
  return (details ?? [])
    .filter((d) => d && typeof d.label === 'string' && typeof d.value === 'string' && d.label && d.value)
    .slice(0, 4);
}

const PAPER = '#FDFCF8';
const INK = '#161511';
const GREEN = '#1D4B34';
const GOLD = '#A58436';
const MUTED = '#5C665D';
const LINE = '#E3DCCB';
const SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';

/** 畫一張 1080×1350 結果圖卡，回傳 PNG Blob。 */
export function drawResultCard(data: ResultCardData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const W = RESULT_CARD_WIDTH;
    const H = RESULT_CARD_HEIGHT;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('no 2d context'));

    const measureSans: Measure = (text, size) => {
      ctx.font = `400 ${size}px ${SANS}`;
      return ctx.measureText(text).width;
    };
    const measureSerifBold: Measure = (text, size) => {
      ctx.font = `700 ${size}px ${SERIF}`;
      return ctx.measureText(text).width;
    };

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = GREEN;
    ctx.fillRect(0, 0, W, 18);

    const X = 84;
    const maxWidth = W - X * 2;
    let y = 132;

    // 工具名
    ctx.fillStyle = GOLD;
    const toolSize = fitFontSize(measureSans, data.toolName, maxWidth, 34, 24);
    ctx.font = `600 ${toolSize}px ${SANS}`;
    ctx.fillText(data.toolName, X, y);

    // 主結果說明
    y += 96;
    ctx.fillStyle = MUTED;
    const labelSize = fitFontSize(measureSans, data.mainLabel, maxWidth, 40, 28);
    ctx.font = `400 ${labelSize}px ${SANS}`;
    ctx.fillText(data.mainLabel, X, y);

    // 主結果：長數字自動縮字，不溢出
    y += 176;
    ctx.fillStyle = GREEN;
    const mainSize = fitFontSize(measureSerifBold, data.mainValue, maxWidth, 168, 52);
    ctx.font = `700 ${mainSize}px ${SERIF}`;
    ctx.fillText(data.mainValue, X, y);

    // 白話一句（最多 2 行）
    y += 88;
    ctx.fillStyle = INK;
    ctx.font = `400 38px ${SANS}`;
    const plainLines = wrapCardLines(measureSans, data.plainLine, maxWidth, 38, 2);
    for (const line of plainLines) {
      ctx.fillText(line, X, y);
      y += 56;
    }

    // 分隔線
    y += 28;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(X, y);
    ctx.lineTo(W - X, y);
    ctx.stroke();

    // 關鍵明細：名稱靠左、數字靠右；數字太長就縮字
    const details = normalizeCardDetails(data.details);
    for (const detail of details) {
      y += 92;
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X, y - 58);
      ctx.lineTo(W - X, y - 58);
      ctx.stroke();

      const valueSize = fitFontSize(measureSans, detail.value, maxWidth * 0.52, 42, 28);
      ctx.font = `700 ${valueSize}px ${SANS}`;
      const valueWidth = ctx.measureText(detail.value).width;
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      ctx.fillText(detail.value, W - X, y);
      ctx.textAlign = 'left';

      const labelMax = maxWidth - valueWidth - 32;
      const detailLabelSize = fitFontSize(measureSans, detail.label, labelMax, 36, 24);
      ctx.fillStyle = MUTED;
      ctx.font = `400 ${detailLabelSize}px ${SANS}`;
      ctx.fillText(detail.label, X, y);
    }

    // 頁尾：站名＋網址
    const footY = H - 96;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X, footY - 64);
    ctx.lineTo(W - X, footY - 64);
    ctx.stroke();
    ctx.fillStyle = GREEN;
    ctx.font = `700 46px ${SERIF}`;
    ctx.fillText('TaiCalc', X, footY);
    ctx.fillStyle = MUTED;
    ctx.font = `400 34px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText('taicalc.com', W - X, footY);
    ctx.textAlign = 'left';

    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
