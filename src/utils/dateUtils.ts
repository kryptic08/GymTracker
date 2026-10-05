import {WeekdayKey} from '../types/workout';

/**
 * All date handling here is done on *local* calendar parts, never on UTC
 * timestamps. `new Date('2026-09-27')` is parsed as UTC midnight by the JS
 * engine, which in UTC+8 (Asia/Manila) is 08:00 local — and in UTC-5 is the
 * *previous* day. That bug is the reason every string key in this app is built
 * by hand from `getFullYear()` / `getMonth()` / `getDate()`.
 */

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const WEEKDAYS_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** `Date` → local `YYYY-MM-DD`. */
export function toDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** `YYYY-MM-DD` → local midnight `Date`. */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    return false;
  }
  const d = fromDateKey(key);
  return toDateKey(d) === key;
}

export function addDays(key: string, days: number): string {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function addMonths(monthKey: string, months: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + months, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function diffDays(a: string, b: string): number {
  const ms = fromDateKey(a).getTime() - fromDateKey(b).getTime();
  return Math.round(ms / 86_400_000);
}

export function weekdayOf(key: string): WeekdayKey {
  return fromDateKey(key).getDay() as WeekdayKey;
}

export function monthOf(key: string): string {
  return key.slice(0, 7);
}

export function isToday(key: string): boolean {
  return key === todayKey();
}

export function isFuture(key: string): boolean {
  return diffDays(key, todayKey()) > 0;
}

export function isPast(key: string): boolean {
  return diffDays(key, todayKey()) < 0;
}

/** `September 27` */
export function formatDayMonth(key: string): string {
  const d = fromDateKey(key);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** `September 27, 2026` */
export function formatLongDate(key: string): string {
  const d = fromDateKey(key);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** `Sunday, September 27` */
export function formatDayAndDate(key: string): string {
  const d = fromDateKey(key);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** `September 2026` */
export function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** `Sep 27` */
export function formatShortDate(key: string): string {
  const d = fromDateKey(key);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function greetingFor(date: Date = new Date(), name?: string): string {
  const h = date.getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const trimmed = (name ?? '').trim();
  return trimmed ? `${part}, ${trimmed}` : part;
}

/**
 * The six-week grid a Material calendar renders, always starting on Sunday.
 * Returns `YYYY-MM-DD` keys including the leading/trailing days of the
 * neighbouring months so the grid is always 6 × 7.
 */
/**
 * A 4-week (4 × 7 = 28 days) compact grid for home screens.
 * Starts from Sunday 1 week prior to the current week (or start of target month)
 * so today is always clearly visible within the 4-week window.
 */
export function fourWeekGrid(selectedOrTodayKey: string): string[] {
  const ref = fromDateKey(selectedOrTodayKey);
  // Start on Sunday 1 week (7 days) before the reference date's Sunday
  const currentSunday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - ref.getDay());
  const start = new Date(currentSunday.getFullYear(), currentSunday.getMonth(), currentSunday.getDate() - 7);
  const cells: string[] = [];
  for (let i = 0; i < 28; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push(toDateKey(d));
  }
  return cells;
}

export function monthGrid(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - first.getDay());
  const cells: string[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push(toDateKey(d));
  }
  return cells;
}

/** ISO week start (Monday) used by the Stats screen. */
export function startOfIsoWeek(key: string): string {
  const d = fromDateKey(key);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return toDateKey(d);
}

export function startOfMonth(key: string): string {
  return `${key.slice(0, 7)}-01`;
}

export function endOfMonth(key: string): string {
  const d = fromDateKey(key);
  return toDateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function startOfYear(key: string): string {
  return `${key.slice(0, 4)}-01-01`;
}

/** `42:18` or `1:04:12` when the hour component is non-zero. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${pad2(m)}:${pad2(sec)}`;
  }
  return `${m}:${pad2(sec)}`;
}

/** Always `HH:MM:SS`, used by the live workout clock. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(
    s % 60,
  )}`;
}

/** Compact display for rest timers: `01:42` under an hour, `1:02:05` above. */
export function formatRestTime(totalSeconds: number): string {
  return formatDuration(totalSeconds);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}
