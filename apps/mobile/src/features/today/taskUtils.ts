import { localDateInTz, nowInTz } from '../../lib/timeFormat';
import type { TodayTask } from './useTodayTasks';

export type TaskStatusResult = 'done' | 'overdue' | 'due-soon' | 'due' | 'not_tracked';

// ─── Internal helpers ─────────────────────────────────────────────────────────

/** "HH:MM:SS" → total minutes since midnight */
function hmsMinutes(hms: string): number {
  const [h = 0, m = 0] = hms.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Parse a timestamptz string into { date: "YYYY-MM-DD", totalMinutes: number }
 * in the given IANA timezone.
 *
 * Uses Intl so it works correctly for any offset, including UTC+5:45.
 * Guards against the "24" midnight quirk from some hour12:false implementations.
 */
function parseTimestampInTz(
  ts: string,
  timezone: string,
): { date: string; totalMinutes: number } {
  const d = new Date(ts);

  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(d);
  const y  = dateParts.find((p) => p.type === 'year')?.value  ?? '0000';
  const mo = dateParts.find((p) => p.type === 'month')?.value ?? '01';
  const dy = dateParts.find((p) => p.type === 'day')?.value   ?? '01';
  const date = `${y}-${mo}-${dy}`;

  const timeParts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(d);
  // hour12:false can return "24" for midnight on some engines — normalise to 0
  const rawH = Number(timeParts.find((p) => p.type === 'hour')?.value  ?? '0');
  const rawM = Number(timeParts.find((p) => p.type === 'minute')?.value ?? '0');
  const hours   = rawH === 24 ? 0 : rawH;
  const minutes = rawM;

  return { date, totalMinutes: hours * 60 + minutes };
}

// ─── taskStatus ───────────────────────────────────────────────────────────────

/**
 * Determine the display status of a task.
 *
 * Rules (in order):
 * 1. done/skipped                                          → 'done'
 * 2. no scheduled_time                                     → 'due'
 * 3. Day-one suppression: routine created today AND
 *    scheduled_time < routine created_at wall-clock time   → 'not_tracked' (hidden, not counted)
 * 4. scheduled_time < now                                  → 'overdue'
 * 5. scheduled_time within the next 60 minutes             → 'due-soon'
 * 6. otherwise                                             → 'due'
 *
 * @param task          needs status, scheduled_time, routine_created_at
 * @param timezone      household IANA timezone (e.g. "Asia/Kathmandu")
 * @param nowOverride   { hours, minutes } in household tz — inject for tests
 * @param todayOverride "YYYY-MM-DD" in household tz — inject for tests
 */
export function taskStatus(
  task: Pick<TodayTask, 'status' | 'scheduled_time' | 'routine_created_at'>,
  timezone: string = 'UTC',
  nowOverride?: { hours: number; minutes: number },
  todayOverride?: string,
): TaskStatusResult {
  if (task.status === 'done' || task.status === 'skipped') return 'done';
  if (!task.scheduled_time) return 'due';

  const { hours: nowH, minutes: nowM } = nowOverride ?? nowInTz(timezone);
  const nowMinutes  = nowH * 60 + nowM;
  const schedMinutes = hmsMinutes(task.scheduled_time);

  // ── Day-one suppression ────────────────────────────────────────────────────
  // A routine created today at 10:50 must not show 07:00/08:00 as overdue —
  // those slots didn't exist when the routine was created.
  if (task.routine_created_at) {
    const today = todayOverride ?? localDateInTz(timezone);
    const { date: createdDate, totalMinutes: createdMinutes } =
      parseTimestampInTz(task.routine_created_at, timezone);

    if (createdDate === today && schedMinutes < createdMinutes) {
      return 'not_tracked'; // slot existed before the routine was created today
    }
  }

  // ── Status ────────────────────────────────────────────────────────────────
  if (nowMinutes > schedMinutes)        return 'overdue';
  if (schedMinutes - nowMinutes <= 60)  return 'due-soon';
  return 'due';
}

// ─── overdueLabel ─────────────────────────────────────────────────────────────

/**
 * Build the overdue sub-label:
 *   today     → "Overdue, was due 7:00am"
 *   yesterday → "Overdue, was due 7:00am yesterday"
 *   older     → "Overdue, was due 7:00am Mon 1 Dec"
 *
 * @param formatTimeFn injected so tests don't depend on locale
 * @param todayOverride inject for tests
 */
export function overdueLabel(
  scheduledTime: string | null | undefined,
  occurrenceDate: string | null | undefined,
  timezone: string = 'UTC',
  formatTimeFn: (hms: string | null | undefined) => string,
  todayOverride?: string,
): string {
  const timeStr = scheduledTime ? `was due ${formatTimeFn(scheduledTime)}` : '';
  if (!occurrenceDate) return timeStr ? `Overdue, ${timeStr}` : 'Overdue';

  const today = todayOverride ?? localDateInTz(timezone);

  if (occurrenceDate === today) {
    return timeStr ? `Overdue, ${timeStr}` : 'Overdue';
  }

  const todayDate = new Date(`${today}T00:00:00`);
  const occDate   = new Date(`${occurrenceDate}T00:00:00`);
  const diffDays  = Math.round((todayDate.getTime() - occDate.getTime()) / 86400000);

  if (diffDays === 1) {
    return timeStr ? `Overdue, ${timeStr} yesterday` : 'Overdue since yesterday';
  }

  const dateLabel = occDate.toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short',
  });
  return timeStr ? `Overdue, ${timeStr} ${dateLabel}` : `Overdue since ${dateLabel}`;
}

// ─── kindVerb ────────────────────────────────────────────────────────────────

/**
 * Return the past-tense verb for a care routine kind.
 * Used in done subtitles: "Fed by you", "Walked by Nischal", etc.
 */
export function kindVerb(kind: string | null | undefined): string {
  switch (kind) {
    case 'feeding':   return 'Fed';
    case 'walk':      return 'Walked';
    case 'medication': return 'Given';
    case 'litter':    return 'Cleaned';
    case 'grooming':  return 'Groomed';
    case 'play':      return 'Played';
    default:          return 'Done';
  }
}
