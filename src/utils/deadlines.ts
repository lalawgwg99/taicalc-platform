// 期限提醒清單：日期一律對站上既有內容核實，不自行編造。
// - 家電汰舊換新補助 2026-12-31：專欄 2026-energy-saving-appliance-subsidy-final-call-guide
// - 勞工紓困貸款受理截止 2027-01-04：專欄 2027-labor-insurance-bailout-loan-guide
// - 綜合所得稅申報截止 2027-05-31：所得稅工具頁 FAQ（115 年度所得 2027/5/1–5/31 申報）
export interface Deadline {
id: string;
title: string;
/** 截止日 YYYY-MM-DD（台灣時間，當天結束前） */
date: string;
note: string;
href: string;
hrefLabel: string;
}

export const DEADLINES: Deadline[] = [
{
id: 'appliance-subsidy-2026',
title: '家電汰舊換新補助截止',
date: '2026-12-31',
note: '1 級冷氣、冰箱每台補助 3,000 元：發票要在這天以前開立，舊機也要在這天以前完成回收。',
href: '/blog/2026-energy-saving-appliance-subsidy-final-call-guide',
hrefLabel: '看補助怎麼領',
},
{
id: 'labor-bailout-loan-2027',
title: '勞工紓困貸款受理截止',
date: '2027-01-04',
note: '勞保年資滿 15 年可借最高 10 萬元，土地銀行受理到這天午夜 12 點。',
href: '/blog/2027-labor-insurance-bailout-loan-guide',
hrefLabel: '看申請條件',
},
{
id: 'income-tax-2027',
title: '綜合所得稅申報截止',
date: '2027-05-31',
note: '115 年度所得在 2027 年 5 月 1 日到 5 月 31 日申報，拖過這天可能有滯報金。',
href: '/tools/income-tax-calculator',
hrefLabel: '先算今年要繳多少',
},
];

/** 距截止日還有幾天（以台灣日期計；今天截止回 0，已過回負數） */
export const daysUntil = (date: string, now: Date = new Date()): number => {
const taipeiToday = new Intl.DateTimeFormat('en-CA', {
timeZone: 'Asia/Taipei',
year: 'numeric',
month: '2-digit',
day: '2-digit',
}).format(now);
const ms = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${taipeiToday}T00:00:00Z`);
return Math.round(ms / 86_400_000);
};

const icsEscape = (text: string): string =>
text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const compactDate = (date: string): string => date.replace(/-/g, '');

const nextDay = (date: string): string => {
const d = new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000);
return d.toISOString().slice(0, 10);
};

/** 產生全天事件.ics：截止日當天，提前 3 天與前一天各提醒一次。純前端產生，不需後端。 */
export const buildIcs = (deadline: Deadline, now: Date = new Date()): string => {
const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const lines = [
'BEGIN:VCALENDAR',
'VERSION:2.0',
'PRODID:-//TaiCalc//Deadline Reminder//ZH-TW',
'CALSCALE:GREGORIAN',
'BEGIN:VEVENT',
`UID:${deadline.id}@taicalc.com`,
`DTSTAMP:${stamp}`,
`DTSTART;VALUE=DATE:${compactDate(deadline.date)}`,
`DTEND;VALUE=DATE:${compactDate(nextDay(deadline.date))}`,
`SUMMARY:${icsEscape(`${deadline.title}`)}`,
`DESCRIPTION:${icsEscape(`${deadline.note}\n說明：https://taicalc.com${deadline.href}`)}`,
`URL:https://taicalc.com${deadline.href}`,
'BEGIN:VALARM',
'ACTION:DISPLAY',
`DESCRIPTION:${icsEscape(`${deadline.title}：還有 3 天截止`)}`,
'TRIGGER:-P3D',
'END:VALARM',
'BEGIN:VALARM',
'ACTION:DISPLAY',
`DESCRIPTION:${icsEscape(`${deadline.title}：明天截止`)}`,
'TRIGGER:-P1D',
'END:VALARM',
'END:VEVENT',
'END:VCALENDAR',
];
return lines.join('\r\n') + '\r\n';
};
