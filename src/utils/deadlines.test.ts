import { describe, expect, it} from 'vitest';
import { DEADLINES, buildIcs, daysUntil} from './deadlines';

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
});
