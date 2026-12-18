// 缺口時間軸安靜長圖：Canvas 程式疊繁中（不用模型畫中文），紙色細線、數字為主。
// 版式沿 resultCard（紙 #FDFCF8／墨 #161511／深綠 #1D4B34／金 #A58436／細線 #E3DCCB）。
// 不放姓名、不放廣告、不放分潤；假設一行寫在底部。
import { fitFontSize, wrapCardLines } from './resultCard';
import type { TimelineModel } from './timeline';

export const TIMELINE_CARD_WIDTH = 1080;
export const TIMELINE_CARD_MAX_HEIGHT = 2400;

export interface TimelineCardNode {
  label: string;
  value: string;
  note?: string;
  /** 缺口節點：全圖唯一大字 */
  emphasis?: boolean;
}

export interface TimelineCardData {
  /** 例如「2026/12/18・參數 TW-2026.12」 */
  dateLine: string;
  nodes: TimelineCardNode[];
  /** 底部假設一行（報酬率假設／目標／實際給付以勞保局核定為準） */
  assumptionLine: string;
}

export interface TimelineCardLayout {
  width: number;
  height: number;
  titleY: number;
  dateY: number;
  /** 每節點的圓點 y（與 nodes 同序），嚴格遞增、不重疊 */
  dotYs: number[];
  rowHeight: number;
  footerLineY: number;
  assumptionY: number;
  brandY: number;
}

/**
 * 版面純函式：節點數 → 每列 y 與總高。總高上限 2400，超限縮行距不裁字；
 * 列高下限 150，保證標籤＋數字＋兩行註記不重疊。
 */
export function layoutTimelineCard(nodes: TimelineCardNode[]): TimelineCardLayout {
  const count = Math.max(1, nodes.length);
  let headerH = 300;
  let footerH = 360;
  let rowHeight = 240;
  let height = headerH + rowHeight * count + footerH;
  if (height > TIMELINE_CARD_MAX_HEIGHT) {
    rowHeight = Math.max(150, Math.floor((TIMELINE_CARD_MAX_HEIGHT - headerH - footerH) / count));
    height = headerH + rowHeight * count + footerH;
  }
  if (height > TIMELINE_CARD_MAX_HEIGHT) {
    // 列高已到下限 150 仍超高（節點很多時）：縮頁首／頁尾留白，不裁字、不壓列高。
    const excess = height - TIMELINE_CARD_MAX_HEIGHT;
    const headerCut = Math.min(Math.ceil(excess / 2), headerH - 240);
    headerH -= headerCut;
    footerH -= excess - headerCut;
    height = headerH + rowHeight * count + footerH;
  }
  const dotYs = nodes.map((_, i) => headerH + rowHeight * i + 56);
  return {
    width: TIMELINE_CARD_WIDTH,
    height,
    titleY: 150,
    dateY: 214,
    dotYs,
    rowHeight,
    footerLineY: height - footerH + 40,
    assumptionY: height - footerH + 112,
    brandY: height - 72,
  };
}

const PAPER = '#FDFCF8';
const INK = '#161511';
const GREEN = '#1D4B34';
const GOLD = '#A58436';
const MUTED = '#5C665D';
const LINE = '#E3DCCB';
const SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", serif';

/** 畫一張時間軸長圖，回傳 PNG Blob。 */
export function drawTimelineCard(data: TimelineCardData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const layout = layoutTimelineCard(data.nodes);
    const W = layout.width;
    const H = layout.height;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('no 2d context'));

    const measureSans = (text: string, size: number) => {
      ctx.font = `400 ${size}px ${SANS}`;
      return ctx.measureText(text).width;
    };
    const measureSerifBold = (text: string, size: number) => {
      ctx.font = `700 ${size}px ${SERIF}`;
      return ctx.measureText(text).width;
    };

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);

    const X = 96;
    const lineX = 128;
    const textX = 196;
    const maxWidth = W - textX - X;

    // 標題＋日期版本
    ctx.fillStyle = INK;
    ctx.font = `700 64px ${SERIF}`;
    ctx.fillText('我的退休時間軸', X, layout.titleY);
    ctx.fillStyle = MUTED;
    ctx.font = `400 34px ${SANS}`;
    ctx.fillText(data.dateLine, X, layout.dateY);

    // 垂直細線（第一個到最後一個節點）
    if (layout.dotYs.length > 1) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lineX, layout.dotYs[0]);
      ctx.lineTo(lineX, layout.dotYs[layout.dotYs.length - 1]);
      ctx.stroke();
    }

    data.nodes.forEach((node, i) => {
      const dotY = layout.dotYs[i];
      const isFirst = i === 0;
      const isLast = i === data.nodes.length - 1;
      // 節點圓點：現在深綠實心、未來空心、最後（目標缺口）金色
      ctx.beginPath();
      ctx.arc(lineX, dotY, 13, 0, Math.PI * 2);
      if (isFirst) {
        ctx.fillStyle = GREEN;
        ctx.fill();
      } else if (isLast) {
        ctx.fillStyle = GOLD;
        ctx.fill();
      } else {
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // 小標籤
      ctx.fillStyle = MUTED;
      ctx.font = `600 32px ${SANS}`;
      ctx.fillText(node.label, textX, dotY - 8);

      // 數字（缺口最大，其餘克制；墨色深淺不用紅綠判好壞）
      const startSize = node.emphasis ? 92 : 58;
      const valueSize = fitFontSize(measureSerifBold, node.value, maxWidth, startSize, 36);
      ctx.fillStyle = node.emphasis ? INK : '#2A2E28';
      ctx.font = `700 ${valueSize}px ${SERIF}`;
      const valueY = dotY + valueSize + 14;
      ctx.fillText(node.value, textX, valueY);

      // 白話註記（最多 2 行，不溢出）
      if (node.note) {
        ctx.fillStyle = MUTED;
        ctx.font = `400 32px ${SANS}`;
        const lines = wrapCardLines(measureSans, node.note, maxWidth, 32, 2);
        lines.forEach((line, li) => {
          ctx.fillText(line, textX, valueY + 52 + li * 44);
        });
      }
    });

    // 底部：假設一行＋站名
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(X, layout.footerLineY);
    ctx.lineTo(W - X, layout.footerLineY);
    ctx.stroke();

    ctx.fillStyle = MUTED;
    ctx.font = `400 30px ${SANS}`;
    const assumptionLines = wrapCardLines(measureSans, data.assumptionLine, W - X * 2, 30, 2);
    assumptionLines.forEach((line, li) => {
      ctx.fillText(line, X, layout.assumptionY + li * 42);
    });

    ctx.fillStyle = GREEN;
    ctx.font = `700 40px ${SERIF}`;
    ctx.fillText('TaiCalc', X, layout.brandY);
    ctx.fillStyle = MUTED;
    ctx.font = `400 32px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText('taicalc.com/track', W - X, layout.brandY);
    ctx.textAlign = 'left';

    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}

export function timelineCardFilename(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `taicalc-timeline-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.png`;
}


const fmtMoney = (v: number) => `$${Math.round(v).toLocaleString('zh-TW')}`;

/** 時間軸模型 → 長圖節點（只放算得出來的節點，不補假數字）。 */
export function cardDataFromModel(model: TimelineModel, date: Date, paramVersion: string): TimelineCardData {
  const nodes: TimelineCardNode[] = [];
  if (model.salary) {
    nodes.push({
      label: '現在・每月實拿',
      value: fmtMoney(model.salary.monthlyNet),
      note: '扣掉勞健保與自提後，每個月真正進帳的錢。',
    });
    if (model.salary.monthlySave !== null) {
      nodes.push({
        label: model.salary.monthlySave < 0 ? '每月赤字' : '每月可存',
        value: fmtMoney(Math.abs(model.salary.monthlySave)),
        note:
          model.salary.monthlyExpense !== null
            ? `依每月支出 ${fmtMoney(model.salary.monthlyExpense)} 估算${model.salary.expenseMayBeDefault ? '（支出可能是預設值）' : ''}。`
            : '依你填的每月可存。',
      });
    }
  }
  let assumptionLine = '依目前制度與參數估算，實際給付以勞保局核定為準。數字只存在這台裝置。';
  if (model.retirement) {
    const { input, result } = model.retirement;
    nodes.push({
      label: '距退休',
      value: `${Math.round(result.yearsToRetirement)} 年`,
      note: `目前 ${Math.round(result.currentAge)} 歲，預計 ${Math.round(result.effectiveRetirementAge)} 歲退休。`,
    });
    nodes.push({
      label: '退休後每月領',
      value: fmtMoney(result.totalMonthly),
      note: `勞保年金 ${fmtMoney(result.laborInsurance.monthly)}・勞退月領 ${fmtMoney(result.laborSavings.monthly)}・國民年金 ${fmtMoney(result.nationalPension.monthly)}，都開始領之後的金額。`,
    });
    nodes.push({
      label: result.monthlyGap > 0 ? '目標與缺口' : '目標與緩衝',
      value:
        result.monthlyGap > 0
          ? `每月還差 ${fmtMoney(result.monthlyGap)}`
          : `已達目標，還多 ${fmtMoney(result.totalMonthly - result.targetMonthlyExpense)}`,
      note: `目標生活費 ${fmtMoney(result.targetMonthlyExpense)}/月，約 cover 目標的 ${Math.round(result.coverageRate)}%。`,
      emphasis: true,
    });
    assumptionLine = `報酬率假設 ${input.annualReturnRate}%（假設，不是保證）／目標生活費 ${fmtMoney(result.targetMonthlyExpense)}／依目前制度估算，實際給付以勞保局核定為準。`;
  }
  return {
    dateLine: `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}・參數 ${paramVersion}`,
    nodes,
    assumptionLine,
  };
}
