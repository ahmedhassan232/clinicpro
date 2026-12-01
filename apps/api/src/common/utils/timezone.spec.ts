import { localDayBounds, localWeekday, timezoneOffsetMs, zonedTimeToUtc } from './timezone';

describe('timezone helpers (Africa/Cairo)', () => {
  it('uses UTC+2 outside daylight saving time', () => {
    const instant = new Date('2026-01-15T12:00:00.000Z');
    expect(timezoneOffsetMs(instant, 'Africa/Cairo')).toBe(2 * 3600 * 1000);
  });

  it('uses UTC+3 while Egypt observes daylight saving time', () => {
    const instant = new Date('2026-07-15T12:00:00.000Z');
    expect(timezoneOffsetMs(instant, 'Africa/Cairo')).toBe(3 * 3600 * 1000);
  });

  it('converts clinic wall-clock times to UTC outside DST', () => {
    // 09:00 in Cairo (UTC+2) = 07:00Z
    expect(zonedTimeToUtc('2026-11-29', '09:00').toISOString()).toBe('2026-11-29T07:00:00.000Z');
  });

  it('converts clinic wall-clock times to UTC during DST', () => {
    // 09:00 in Cairo (UTC+3) = 06:00Z
    expect(zonedTimeToUtc('2026-07-15', '09:00').toISOString()).toBe('2026-07-15T06:00:00.000Z');
  });

  it('computes the local weekday of a calendar date', () => {
    expect(localWeekday('2026-11-29')).toBe(0); // Sunday
    expect(localWeekday('2026-12-03')).toBe(4); // Thursday
  });

  it('returns local day bounds that cover exactly one local day', () => {
    const { dayStart, dayEnd } = localDayBounds('2026-11-29');
    expect(dayStart.toISOString()).toBe('2026-11-28T22:00:00.000Z');
    expect(dayEnd.toISOString()).toBe('2026-11-29T21:59:59.999Z');
  });
});
