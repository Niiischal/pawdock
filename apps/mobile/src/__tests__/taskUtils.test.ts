import { taskStatus, overdueLabel, kindVerb } from '../features/today/taskUtils';
import { formatHMS, localDateInTz } from '../lib/timeFormat';

// ─── helpers ──────────────────────────────────────────────────────────────────

function makeTask(status: string | null, scheduled_time: string | null) {
  return { status, scheduled_time } as Parameters<typeof taskStatus>[0];
}

const TZ    = 'Asia/Kathmandu'; // UTC+5:45
const TODAY = '2026-12-04';     // fixed "today" injected into overdueLabel tests

// ─── taskStatus — basic status rules (clock = 11:14) ─────────────────────────
//
// Day-one suppression is handled server-side in today_tasks SQL; the client
// never receives suppressed slots, so there are no not_tracked tests here.

describe('taskStatus — basic rules at 11:14 KTM', () => {
  const now = { hours: 11, minutes: 14 };

  it('"done" for status=done', () =>
    expect(taskStatus(makeTask('done', '08:00:00'), TZ, now)).toBe('done'));

  it('"done" for status=skipped', () =>
    expect(taskStatus(makeTask('skipped', '07:02:00'), TZ, now)).toBe('done'));

  it('"due" when no scheduled_time', () =>
    expect(taskStatus(makeTask(null, null), TZ, now)).toBe('due'));

  it('"overdue" for 07:02 (passed 4+ h ago)', () =>
    expect(taskStatus(makeTask(null, '07:02:00'), TZ, now)).toBe('overdue'));

  it('"overdue" for 07:05', () =>
    expect(taskStatus(makeTask(null, '07:05:00'), TZ, now)).toBe('overdue'));

  it('"overdue" for 08:00 (passed 3+ h ago)', () =>
    expect(taskStatus(makeTask(null, '08:00:00'), TZ, now)).toBe('overdue'));

  it('"overdue" for 11:13 (1 min ago)', () =>
    expect(taskStatus(makeTask(null, '11:13:00'), TZ, now)).toBe('overdue'));

  it('"due-soon" for 11:14 (now — 0 min away)', () =>
    expect(taskStatus(makeTask(null, '11:14:00'), TZ, now)).toBe('due-soon'));

  it('"due-soon" for 11:30 (16 min away)', () =>
    expect(taskStatus(makeTask(null, '11:30:00'), TZ, now)).toBe('due-soon'));

  it('"due-soon" for 12:14 (exactly 60 min away)', () =>
    expect(taskStatus(makeTask(null, '12:14:00'), TZ, now)).toBe('due-soon'));

  it('"due" for 12:15 (61 min away)', () =>
    expect(taskStatus(makeTask(null, '12:15:00'), TZ, now)).toBe('due'));

  it('"due" for 18:00 (much later)', () =>
    expect(taskStatus(makeTask(null, '18:00:00'), TZ, now)).toBe('due'));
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
