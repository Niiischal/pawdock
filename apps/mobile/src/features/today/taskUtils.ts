import { localDateInTz, nowInTz } from '../../lib/timeFormat';
import type { TodayTask } from './useTodayTasks';

export type TaskStatusResult = 'done' | 'overdue' | 'due-soon' | 'due';

// ─── Internal helpers ─────────────────────────────────────────────────────────

/** "HH:MM:SS" → total minutes since midnight */
function hmsMinutes(hms: string): number {
  const [h = 0, m = 0] = hms.split(':').map(Number);
  return h * 60 + m;
}

// ─── taskStatus ───────────────────────────────────────────────────────────────

/**
 * Determine the display status of a task.
 *
 * Day-one suppression is handled server-side in today_tasks SQL — the server
 * never returns slots before the routine's creation wall-clock time on its
 * creation date, so the client doesn't need to handle that case.
 *
 * Rules (in order):
 * 1. done/skipped                       → 'done'
 * 2. no scheduled_time                  → 'due'
 * 3. scheduled_time < now               → 'overdue'
 * 4. scheduled_time within 60 minutes   → 'due-soon'
 * 5. otherwise                          → 'due'
 *
 * @param task          needs status, scheduled_time
 * @param timezone      household IANA timezone (e.g. "Asia/Kathmandu")
 * @param nowOverride   { hours, minutes } in household tz — inject for tests
 */
export function taskStatus(
  task: Pick<TodayTask, 'status' | 'scheduled_time'>,
  timezone: string = 'UTC',
  nowOverride?: { hours: number; minutes: number },
): TaskStatusResult {
  if (task.status === 'done' || task.status === 'skipped') return 'done';
  if (!task.scheduled_time) return 'due';

  const { hours: nowH, minutes: nowM } = nowOverride ?? nowInTz(timezone);
  const nowMinutes   = nowH * 60 + nowM;
  const schedMinutes = hmsMinutes(task.scheduled_time);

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
