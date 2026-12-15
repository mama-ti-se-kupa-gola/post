export const HOUR = 3600_000;
export const MIN = 60_000;
export const DAY = 24 * HOUR;

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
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
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function monthName(m: number, long = false) {
  return long ? MONTHS_LONG[m] : MONTHS[m];
}

export function dayName(d: number) {
  return DAYS[d];
}

export function formatClock(ts: number, h24: boolean): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = d.getMinutes();
  if (h24) return `${pad(h)}:${pad(m)}`;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(ts: number, n: number): number {
  const d = new Date(ts);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

export function daysBetween(a: number, b: number): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY);
}

export function relativeDay(ts: number, now = Date.now()): string {
  const diff = daysBetween(now, ts);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  const d = new Date(ts);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatDate(ts: number, withYear = false): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
}

/** "12h 23m" style. With `hours`, long durations stay in hours ("100h 12m") instead of days ("4d 4h"). */
export function formatDuration(ms: number, opts: { seconds?: boolean; hours?: boolean } = {}): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  if (opts.hours) {
    const th = Math.floor(total / 3600);
    const tm = Math.floor((total % 3600) / 60);
    if (th > 0) return `${th}h ${tm}m`;
    return opts.seconds ? `${tm}m ${total % 60}s` : `${tm}m`;
  }
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h${opts.seconds ? ` ${m}m` : ''}`;
  if (h > 0) return `${h}h ${m}m`;
  if (opts.seconds) return `${m}m ${s}s`;
  return `${m}m`;
}

/** Compact "1d 11h" / "16h" / "45m". With `hours`, "35h" instead of "1d 11h". */
export function formatShortDuration(ms: number, hours = false): string {
  const totalMin = Math.max(0, Math.floor(ms / MIN));
  if (hours) {
    const th = Math.floor(totalMin / 60);
    const tm = totalMin % 60;
    if (th > 0) return tm > 0 ? `${th}h ${tm}m` : `${th}h`;
    return `${tm}m`;
  }
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

/** HH:MM:SS for a live timer. */
export function formatTimer(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function secondsPart(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)) % 60;
  return `${pad(s)}s`;
}

export function uid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
