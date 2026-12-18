import { describe, expect, it} from 'vitest';
import { DEADLINES, buildIcs, buildIcsBundle, daysUntil} from './deadlines';

describe('deadlines', () => {
it('三個期限日期與站上內容一致', () => {
expect(DEADLINES.map((d) => d.date)).toEqual(['2026-12-31', '2027-01-04', '2027-05-31']);
});

it('daysUntil 以台灣日期計', () => {
// 2026-12-18 台北上午 11 點 = UTC 03:00
const now = new Date('2026-12-18T03:00:00Z');
expect(daysUntil('2026-12-31', now)).toBe(13);
expect(daysUntil('2026-12-18', now)).toBe(0);
expect(daysUntil('2026-12-17', now)).toBe(-1);
});

it('buildIcs 產生全天事件＋提前 3 天與前一天提醒', () => {
const ics = buildIcs(DEADLINES[0], new Date('2026-12-18T03:00:00Z'));
expect(ics).toContain('BEGIN:VCALENDAR');
expect(ics).toContain('DTSTART;VALUE=DATE:20261231');
expect(ics).toContain('DTEND;VALUE=DATE:20270101');
expect(ics).toContain('SUMMARY:家電汰舊換新補助截止');
expect(ics).toContain('TRIGGER:-P3D');
expect(ics).toContain('TRIGGER:-P1D');
expect(ics).toContain('UID:appliance-subsidy-2026@taicalc.com');
expect(ics.endsWith('\r\n')).toBe(true);
});

it('跨年截止日的 DTEND 正確進位', () => {
const ics = buildIcs(DEADLINES[1], new Date('2026-12-18T03:00:00Z'));
expect(ics).toContain('DTSTART;VALUE=DATE:20270104');
expect(ics).toContain('DTEND;VALUE=DATE:20270105');
});

it('buildIcsBundle 多事件一個 VCALENDAR、UID 不重複', () => {
const ics = buildIcsBundle(DEADLINES, new Date('2026-12-18T03:00:00Z'));
expect(ics.match(/BEGIN:VCALENDAR/g)).toHaveLength(1);
expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
const uids = [...ics.matchAll(/^UID:(.+)$/gm)].map((m) => m[1].trim());
expect(new Set(uids).size).toBe(3);
expect(ics.endsWith('\r\n')).toBe(true);
});

it('buildIcsBundle 重複 id 只留第一筆', () => {
const ics = buildIcsBundle([DEADLINES[2], DEADLINES[2]], new Date('2026-12-18T03:00:00Z'));
expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
expect(ics).toContain('UID:income-tax-2027@taicalc.com');
});

it('effective 事件提前 7 天提醒、不寫截止', () => {
const ics = buildIcsBundle([
{ id: 'minimum-wage-2027-effective', title: '最低工資新制上路', date: '2027-01-01', note: '生效', href: '/annual-checklist', kind: 'effective' },
], new Date('2026-12-18T03:00:00Z'));
expect(ics).toContain('DTSTART;VALUE=DATE:20270101');
expect(ics).toContain('TRIGGER:-P7D');
expect(ics).not.toContain('TRIGGER:-P3D');
expect(ics).toContain('7 天後生效');
});
});
