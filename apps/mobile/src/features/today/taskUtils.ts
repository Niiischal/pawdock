import type { TodayTask } from './useTodayTasks';

export function taskStatus(
  task: Pick<TodayTask, 'status' | 'scheduled_time'>,
  now: Date = new Date(),
): 'done' | 'overdue' | 'due' {
  if (task.status === 'done' || task.status === 'skipped') return 'done';
  if (!task.scheduled_time) return 'due';
  const [h, m] = task.scheduled_time.split(':').map(Number);
  const scheduled = new Date(now);
  scheduled.setHours(h, m, 0, 0);
  return now > scheduled ? 'overdue' : 'due';
}
