/**
 * Timezone helpers for clinic scheduling.
 *
 * Egypt observes DST (Africa/Cairo switches between UTC+2 and UTC+3), so the
 * offset must never be hardcoded. These helpers convert between a wall-clock
 * date/time in a named IANA zone and an absolute UTC instant using Intl.
 */

const DEFAULT_TIMEZONE = 'Africa/Cairo';

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function zonedParts(date: Date, timeZone: string): ZonedParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes): number => {
    const value = parts.find((part) => part.type === type)?.value ?? '0';
    return Number(value);
  };
  const hour = pick('hour');
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: hour === 24 ? 0 : hour,
    minute: pick('minute'),
    second: pick('second'),
  };
}

/** Offset (ms) of `timeZone` at the given instant: local wall clock minus UTC. */
export function timezoneOffsetMs(date: Date, timeZone: string = DEFAULT_TIMEZONE): number {
  const parts = zonedParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - date.getTime();
}

/** Converts a wall-clock time in `timeZone` to the corresponding UTC instant. */
export function zonedTimeToUtc(
  date: string,
  time: string,
  timeZone: string = DEFAULT_TIMEZONE,
): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if ([year, month, day, hour, minute].some((value) => !Number.isFinite(value))) {
    throw new Error(`Invalid date/time: ${date} ${time}`);
  }
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  // Two passes settle the offset across a DST transition.
  let instant = naiveUtc - timezoneOffsetMs(new Date(naiveUtc), timeZone);
  instant = naiveUtc - timezoneOffsetMs(new Date(instant), timeZone);
  return new Date(instant);
}

/** Calendar weekday (0 = Sunday) of a `YYYY-MM-DD` local date. */
export function localWeekday(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** Inclusive start / end instants of a local calendar day. */
export function localDayBounds(date: string, timeZone: string = DEFAULT_TIMEZONE): { dayStart: Date; dayEnd: Date } {
  const dayStart = zonedTimeToUtc(date, '00:00', timeZone);
  const [year, month, day] = date.split('-').map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day));
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const nextDate = nextDay.toISOString().slice(0, 10);
  return { dayStart, dayEnd: new Date(zonedTimeToUtc(nextDate, '00:00', timeZone).getTime() - 1) };
}
