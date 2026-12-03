import { taskStatus } from '../features/today/taskUtils';

function makeTask(status: string | null, scheduled_time: string | null) {
  return { status, scheduled_time } as Parameters<typeof taskStatus>[0];
}

describe('taskStatus', () => {
  const now = new Date('2026-12-03T10:00:00');

  it('returns "done" for status=done', () => {
    expect(taskStatus(makeTask('done', '08:00:00'), now)).toBe('done');
  });

  it('returns "done" for status=skipped', () => {
    expect(taskStatus(makeTask('skipped', '08:00:00'), now)).toBe('done');
  });

  it('returns "due" when no scheduled_time and not done', () => {
    expect(taskStatus(makeTask(null, null), now)).toBe('due');
  });

  it('returns "overdue" when scheduled time is before now', () => {
    // 08:00 is before 10:00
    expect(taskStatus(makeTask(null, '08:00:00'), now)).toBe('overdue');
  });

  it('returns "due" when scheduled time is after now', () => {
    // 18:00 is after 10:00
    expect(taskStatus(makeTask(null, '18:00:00'), now)).toBe('due');
  });

  it('returns "overdue" for exact same minute (now > scheduled is false at ==, so "due")', () => {
    // 10:00:00 == now → not strictly greater, so "due"
    expect(taskStatus(makeTask(null, '10:00:00'), now)).toBe('due');
  });
});
