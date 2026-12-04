import { taskStatus, overdueLabel, kindVerb } from '../features/today/taskUtils';
import { formatHMS, localDateInTz } from '../lib/timeFormat';

// ─── helpers ──────────────────────────────────────────────────────────────────

function makeTask(
  status: string | null,
  scheduled_time: string | null,
  routine_created_at: string | null = null,
) {
  return { status, scheduled_time, routine_created_at } as Parameters<typeof taskStatus>[0];
}

const TZ    = 'Asia/Kathmandu'; // UTC+5:45
const TODAY = '2026-12-04';     // fixed "today" injected into every call

// ─── taskStatus — basic status rules (clock = 11:14) ─────────────────────────

describe('taskStatus — basic rules at 11:14 KTM, no routine_created_at', () => {
  const now = { hours: 11, minutes: 14 };

  it('"done" for status=done', () =>
    expect(taskStatus(makeTask('done', '08:00:00'), TZ, now, TODAY)).toBe('done'));

  it('"done" for status=skipped', () =>
    expect(taskStatus(makeTask('skipped', '07:02:00'), TZ, now, TODAY)).toBe('done'));

  it('"due" when no scheduled_time', () =>
    expect(taskStatus(makeTask(null, null), TZ, now, TODAY)).toBe('due'));

  it('"overdue" for 07:02 (passed 4+ h ago)', () =>
    expect(taskStatus(makeTask(null, '07:02:00'), TZ, now, TODAY)).toBe('overdue'));

  it('"overdue" for 07:05', () =>
    expect(taskStatus(makeTask(null, '07:05:00'), TZ, now, TODAY)).toBe('overdue'));

  it('"overdue" for 08:00 (passed 3+ h ago)', () =>
    expect(taskStatus(makeTask(null, '08:00:00'), TZ, now, TODAY)).toBe('overdue'));

  it('"overdue" for 11:13 (1 min ago)', () =>
    expect(taskStatus(makeTask(null, '11:13:00'), TZ, now, TODAY)).toBe('overdue'));

  it('"due-soon" for 11:14 (now — 0 min away)', () =>
    expect(taskStatus(makeTask(null, '11:14:00'), TZ, now, TODAY)).toBe('due-soon'));

  it('"due-soon" for 11:30 (16 min away)', () =>
    expect(taskStatus(makeTask(null, '11:30:00'), TZ, now, TODAY)).toBe('due-soon'));

  it('"due-soon" for 12:14 (exactly 60 min away)', () =>
    expect(taskStatus(makeTask(null, '12:14:00'), TZ, now, TODAY)).toBe('due-soon'));

  it('"due" for 12:15 (61 min away)', () =>
    expect(taskStatus(makeTask(null, '12:15:00'), TZ, now, TODAY)).toBe('due'));

  it('"due" for 18:00 (much later)', () =>
    expect(taskStatus(makeTask(null, '18:00:00'), TZ, now, TODAY)).toBe('due'));
});

// ─── taskStatus — day-one suppression ────────────────────────────────────────
//
// Routine created at 10:50 KTM on 2026-12-04:
//   KTM is UTC+5:45, so 10:50 KTM = 05:05 UTC
//   routine_created_at = '2026-12-04T05:05:00Z'
//
// At 11:14 KTM:
//   - 07:00, 07:02, 07:05, 08:00: ALL before 10:50 → not_tracked (hidden)
//   - 10:49: 1 min before creation → not_tracked
//   - 10:50: exactly at creation → not suppressed; 10:50 < 11:14 → 'overdue'
//   - 11:00: after creation; 11:00 < 11:14 → 'overdue'
//   - 18:00: after creation; 18:00 > 11:14 → 'due'

describe('taskStatus — day-one suppression, created 10:50 KTM, clock 11:14', () => {
  // 10:50 KTM = 2026-12-04T05:05:00Z  (10:50 - 5:45 = 05:05 UTC)
  const createdAt = '2026-12-04T05:05:00Z';
  const now = { hours: 11, minutes: 14 };

  it('07:00 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '07:00:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('07:02 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '07:02:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('07:05 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '07:05:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('08:00 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '08:00:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('10:49 → "not_tracked" (1 min before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '10:49:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('10:50 → "overdue" (at creation time, not suppressed; now > 10:50)', () =>
    expect(taskStatus(makeTask(null, '10:50:00', createdAt), TZ, now, TODAY)).toBe('overdue'));

  it('11:00 → "overdue" (after creation, before now)', () =>
    expect(taskStatus(makeTask(null, '11:00:00', createdAt), TZ, now, TODAY)).toBe('overdue'));

  it('12:14 → "due-soon" (after creation, 60 min from now)', () =>
    expect(taskStatus(makeTask(null, '12:14:00', createdAt), TZ, now, TODAY)).toBe('due-soon'));

  it('18:00 → "due" (after creation, later today)', () =>
    expect(taskStatus(makeTask(null, '18:00:00', createdAt), TZ, now, TODAY)).toBe('due'));

  it('routine created yesterday (10:50 KTM Dec 3): 07:00 is "overdue" — no suppression', () => {
    const yesterday = '2026-12-03T05:05:00Z'; // 10:50 KTM on Dec 3
    expect(taskStatus(makeTask(null, '07:00:00', yesterday), TZ, now, TODAY)).toBe('overdue');
  });

  it('routine created 7 days ago: 07:00 is "overdue" — no suppression', () => {
    const lastWeek = '2026-11-27T05:05:00Z'; // 10:50 KTM on Nov 27
    expect(taskStatus(makeTask(null, '07:00:00', lastWeek), TZ, now, TODAY)).toBe('overdue');
  });

  it('routine created 7 days ago: 08:00 is "overdue" — no suppression', () => {
    const lastWeek = '2026-11-27T05:05:00Z';
    expect(taskStatus(makeTask(null, '08:00:00', lastWeek), TZ, now, TODAY)).toBe('overdue');
  });

  it('no routine_created_at: 07:00 is "overdue" normally', () =>
    expect(taskStatus(makeTask(null, '07:00:00', null), TZ, now, TODAY)).toBe('overdue'));

  it('"done" is never affected by suppression', () =>
    expect(taskStatus(makeTask('done', '07:00:00', createdAt), TZ, now, TODAY)).toBe('done'));
});

// ─── taskStatus — day-one suppression, created 11:50 KTM, clock 11:51 ────────
//
// Routine created at 11:50 KTM on 2026-12-04:
//   KTM is UTC+5:45, so 11:50 KTM = 06:05 UTC
//   routine_created_at = '2026-12-04T06:05:00Z'
//
// At 11:51 KTM:
//   - 07:00: before creation time → not_tracked (hidden)
//   - 08:00: before creation time → not_tracked (hidden)
//   - 11:50: exactly at creation; 11:50 < 11:51 → 'overdue'
//   - 18:00: after creation; 18:00 > 11:51 → 'due'
//   - yesterday creation → 07:00 is 'overdue' (no suppression, different day)

describe('taskStatus — day-one suppression, created 11:50 KTM, clock 11:51', () => {
  // 11:50 KTM = 2026-12-04T06:05:00Z  (11:50 - 5:45 = 06:05 UTC)
  const createdAt = '2026-12-04T06:05:00Z';
  const now = { hours: 11, minutes: 51 };

  it('07:00 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '07:00:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('08:00 → "not_tracked" (before creation, hidden)', () =>
    expect(taskStatus(makeTask(null, '08:00:00', createdAt), TZ, now, TODAY)).toBe('not_tracked'));

  it('11:50 → "overdue" (exactly at creation, 1 min ago)', () =>
    expect(taskStatus(makeTask(null, '11:50:00', createdAt), TZ, now, TODAY)).toBe('overdue'));

  it('18:00 → "due" (after creation, later today)', () =>
    expect(taskStatus(makeTask(null, '18:00:00', createdAt), TZ, now, TODAY)).toBe('due'));

  it('routine created yesterday (11:50 KTM Dec 3): 07:00 is "overdue" — no suppression', () => {
    const yesterday = '2026-12-03T06:05:00Z'; // 11:50 KTM on Dec 3
    expect(taskStatus(makeTask(null, '07:00:00', yesterday), TZ, now, TODAY)).toBe('overdue');
  });
});

// ─── overdueLabel ─────────────────────────────────────────────────────────────

describe('overdueLabel', () => {
  const fmt = (hms: string | null | undefined) => (hms ? hms.slice(0, 5) : '');

  it('same-day 07:00 → "Overdue, was due 07:00"', () =>
    expect(overdueLabel('07:00:00', TODAY, TZ, fmt, TODAY)).toBe('Overdue, was due 07:00'));

  it('same-day 08:00 → "Overdue, was due 08:00"', () =>
    expect(overdueLabel('08:00:00', TODAY, TZ, fmt, TODAY)).toBe('Overdue, was due 08:00'));

  it('yesterday → "Overdue, was due 07:00 yesterday"', () =>
    expect(overdueLabel('07:00:00', '2026-12-03', TZ, fmt, TODAY))
      .toBe('Overdue, was due 07:00 yesterday'));

  it('two days ago → includes date but not "yesterday"', () => {
    const r = overdueLabel('07:00:00', '2026-12-02', TZ, fmt, TODAY);
    expect(r).toMatch(/^Overdue, was due 07:00 /);
    expect(r).not.toContain('yesterday');
  });

  it('no scheduled_time, same day → "Overdue"', () =>
    expect(overdueLabel(null, TODAY, TZ, fmt, TODAY)).toBe('Overdue'));

  it('no scheduled_time, yesterday → "Overdue since yesterday"', () =>
    expect(overdueLabel(null, '2026-12-03', TZ, fmt, TODAY)).toBe('Overdue since yesterday'));

  it('no occurrence_date → "Overdue, was due 07:00"', () =>
    expect(overdueLabel('07:00:00', null, TZ, fmt, TODAY)).toBe('Overdue, was due 07:00'));
});

// ─── kindVerb ────────────────────────────────────────────────────────────────

describe('kindVerb', () => {
  it('feeding → "Fed"',      () => expect(kindVerb('feeding')).toBe('Fed'));
  it('walk → "Walked"',      () => expect(kindVerb('walk')).toBe('Walked'));
  it('medication → "Given"', () => expect(kindVerb('medication')).toBe('Given'));
  it('litter → "Cleaned"',   () => expect(kindVerb('litter')).toBe('Cleaned'));
  it('grooming → "Groomed"', () => expect(kindVerb('grooming')).toBe('Groomed'));
  it('play → "Played"',      () => expect(kindVerb('play')).toBe('Played'));
  it('other → "Done"',       () => expect(kindVerb('other')).toBe('Done'));
  it('null → "Done"',        () => expect(kindVerb(null)).toBe('Done'));
  it('unknown → "Done"',     () => expect(kindVerb('unknown')).toBe('Done'));
});

// ─── localDateInTz ────────────────────────────────────────────────────────────

describe('localDateInTz', () => {
  it('returns YYYY-MM-DD format', () =>
    expect(localDateInTz('UTC')).toMatch(/^\d{4}-\d{2}-\d{2}$/));

  it('UTC matches the UTC calendar date', () => {
    const d = new Date();
    const expected = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    expect(localDateInTz('UTC')).toBe(expected);
  });

  it('Asia/Kathmandu (UTC+5:45) >= UTC date', () =>
    expect(localDateInTz('Asia/Kathmandu') >= localDateInTz('UTC')).toBe(true));

  it('America/Los_Angeles (UTC-8) <= UTC date', () =>
    expect(localDateInTz('America/Los_Angeles') <= localDateInTz('UTC')).toBe(true));

  it('invalid timezone returns valid YYYY-MM-DD fallback', () =>
    expect(localDateInTz('Not/ATimezone')).toMatch(/^\d{4}-\d{2}-\d{2}$/));
});

// ─── formatHMS ────────────────────────────────────────────────────────────────

describe('formatHMS', () => {
  it('returns "" for null',      () => expect(formatHMS(null)).toBe(''));
  it('returns "" for undefined', () => expect(formatHMS(undefined)).toBe(''));
  it('non-empty for HH:MM:SS',   () => expect(formatHMS('08:00:00').length).toBeGreaterThan(0));
  it('non-empty for HH:MM',      () => expect(formatHMS('08:00').length).toBeGreaterThan(0));
});
