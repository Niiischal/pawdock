import { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Avatar } from '../../src/ui';
import {
  useHousehold,
  useTodayTasks,
  useLogCareTask,
  type TodayTask,
} from '../../src/features/today/useTodayTasks';
import { taskStatus, overdueLabel, kindVerb } from '../../src/features/today/taskUtils';
import { formatHMS, localDateInTz } from '../../src/lib/timeFormat';

function formatDay(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

/** Stable per-task key: routine_id + scheduled_time covers multiple slots per routine */
function taskKey(task: TodayTask, i: number): string {
  if (task.routine_id && task.scheduled_time) {
    return `${task.routine_id}:${task.scheduled_time}`;
  }
  return `task-${i}`;
}

/** Sort: overdue first, then due-soon, then due, then done — within each group by time */
function sortTasks(tasks: TodayTask[], timezone: string): TodayTask[] {
  const order = (t: TodayTask) => {
    const s = taskStatus(t, timezone);
    if (s === 'overdue') return 0;
    if (s === 'due-soon') return 1;
    if (s === 'due') return 2;
    return 3;
  };
  return [...tasks].sort((a, b) => {
    const oa = order(a), ob = order(b);
    if (oa !== ob) return oa - ob;
    // Within same group: sort by scheduled_time ascending
    return (a.scheduled_time ?? '').localeCompare(b.scheduled_time ?? '');
  });
}

interface TaskRowProps {
  task: TodayTask;
  timezone: string;
  occurrenceDate: string;
  onComplete: (task: TodayTask) => void;
  completing: boolean;
}

function TaskRow({ task, timezone, occurrenceDate, onComplete, completing }: TaskRowProps) {
  const { colors, spacing, radius } = useTheme();
  const state = taskStatus(task, timezone);
  const isDone = state === 'done';

  const rowBg = state === 'overdue' ? colors.dangerSoft : colors.surfaceRaised;
  const borderColor = state === 'overdue' ? colors.danger : colors.border;

  const timeStr = task.scheduled_time ? formatHMS(task.scheduled_time) : '';

  // ── Subtitle ──────────────────────────────────────────────────────────────
  // Format: "Pet name · <context>"
  // done   → "Snow · Walked by Nischal, 7:10am"  (inkMuted)
  // overdue→ "Snow · Overdue, was due 7:00am"     (danger)
  // due-soon → "Snow · 7:00am"                    (warning/amber)
  // due    → "Snow · 6:00pm"                      (inkMuted)
  let subtitleText = '';
  let subtitleColor: 'danger' | 'warning' | 'inkMuted' = 'inkMuted';

  if (isDone) {
    if (task.logged_by_name) {
      const verb = kindVerb(task.kind);
      // First name only; "me" means the current user → "you"
      const who = task.logged_by_name === 'me'
        ? 'you'
        : (task.logged_by_name.split(' ')[0] ?? task.logged_by_name);
      const when = task.logged_at
        ? `, ${new Date(task.logged_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
        : '';
      subtitleText = `${task.pet_name} · ${verb} by ${who}${when}`;
    } else {
      subtitleText = task.pet_name ?? '';
    }
    subtitleColor = 'inkMuted';
  } else if (state === 'overdue') {
    const label = overdueLabel(task.scheduled_time, occurrenceDate, timezone, formatHMS);
    subtitleText = `${task.pet_name} · ${label}`;
    subtitleColor = 'danger';
  } else if (state === 'due-soon') {
    subtitleText = timeStr ? `${task.pet_name} · ${timeStr}` : (task.pet_name ?? '');
    subtitleColor = 'warning';
  } else {
    // due (not soon)
    subtitleText = timeStr ? `${task.pet_name} · ${timeStr}` : (task.pet_name ?? '');
    subtitleColor = 'inkMuted';
  }

  return (
    <View
      style={[
        styles.taskRow,
        {
          backgroundColor: rowBg,
          borderColor,
          borderRadius: radius.md,
          borderWidth: StyleSheet.hairlineWidth,
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[3],
          marginBottom: spacing[2],
        },
      ]}
    >
      <Avatar name={task.pet_name ?? '?'} size={36} />
      <View style={{ flex: 1, marginLeft: spacing[3] }}>
        <Text
          variant="body"
          style={isDone ? { textDecorationLine: 'line-through' } : undefined}
        >
          {task.title}
        </Text>
        {subtitleText ? (
          <Text variant="caption" color={subtitleColor}>
            {subtitleText}
          </Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => !isDone && onComplete(task)}
        disabled={isDone || completing}
        style={[
          styles.completeBtn,
          {
            borderRadius: radius.full,
            borderColor: isDone ? colors.brand : colors.border,
            backgroundColor: isDone ? colors.brand : 'transparent',
          },
        ]}
        accessibilityLabel={isDone ? 'Done' : `Mark ${task.title} as done`}
      >
        {isDone && <Check size={16} color={colors.onBrand} strokeWidth={2.5} />}
      </Pressable>
    </View>
  );
}

export default function TodayScreen() {
  const { colors, spacing } = useTheme();
  const { data: household } = useHousehold();
  const timezone = household?.timezone ?? 'UTC';
  const { data: rawTasks = [], isLoading, refetch } = useTodayTasks(household?.id, timezone);
  const { mutate: logTask, isPending: completing } = useLogCareTask(household?.id, timezone);
  const [selectedPet, setSelectedPet] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // The occurrence_date for all tasks on this screen is today in household tz.
  // We pass it down so overdueLabel can compare correctly.
  const occurrenceDate = localDateInTz(timezone);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Unique pets for filter chips
  const pets = Array.from(
    new Map(rawTasks.map((t) => [t.pet_id, t.pet_name])).entries(),
  ).map(([id, name]) => ({ id: id!, name: name! }));

  const filtered = selectedPet
    ? rawTasks.filter((t) => t.pet_id === selectedPet)
    : rawTasks;

  // Sort: overdue first, then by time
  const tasks = sortTasks(filtered, timezone);

  const doneCount = tasks.filter((t) => t.status === 'done' || t.status === 'skipped').length;
  const total = tasks.length;
  const progress = total > 0 ? doneCount / total : 0;

  const headline =
    pets.length === 0
      ? 'What your pets need'
      : pets.length === 1
      ? `What ${pets[0]!.name} needs`
      : `What ${pets.map((p) => p.name).join(' and ')} need`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceMuted }} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: spacing[4] }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <Text variant="caption" color="inkMuted" style={{ marginTop: spacing[4] }}>
          {formatDay()}
        </Text>
        <Text variant="display" style={{ marginBottom: spacing[4] }}>
          {headline}
        </Text>

        {/* Pet filter chips */}
        {pets.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing[4] }}>
            <TouchableOpacity
              onPress={() => setSelectedPet(null)}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedPet === null ? colors.ink : colors.surface,
                  borderColor: colors.border,
                  borderRadius: 999,
                },
              ]}
            >
              <Text
                variant="caption"
                style={selectedPet === null ? { color: colors.surface } : undefined}
              >
                All pets
              </Text>
            </TouchableOpacity>
            {pets.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setSelectedPet(p.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: selectedPet === p.id ? colors.brand : colors.border,
                    borderRadius: 999,
                    marginLeft: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  },
                ]}
              >
                <Avatar name={p.name} size={20} />
                <Text variant="caption">{p.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Progress */}
        <View style={styles.progressHeader}>
          <Text variant="label">Today</Text>
          <Text variant="caption" color="inkMuted">{doneCount} of {total} done</Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.border, borderRadius: 999 }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.brand, width: `${Math.round(progress * 100)}%`, borderRadius: 999 },
            ]}
          />
        </View>

        {/* Task list */}
        <View style={{ marginTop: spacing[4] }}>
          {isLoading ? (
            <Text variant="body" color="inkMuted" style={{ textAlign: 'center', marginTop: 32 }}>
              Loading…
            </Text>
          ) : tasks.length === 0 ? (
            <Text variant="body" color="inkMuted" style={{ textAlign: 'center', marginTop: 32 }}>
              No tasks for today.
            </Text>
          ) : (
            tasks.map((task, i) => (
              <TaskRow
                key={taskKey(task, i)}
                task={task}
                timezone={timezone}
                occurrenceDate={occurrenceDate}
                completing={completing}
                onComplete={(t) => logTask({ task: t })}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: StyleSheet.hairlineWidth,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTrack: {
    height: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completeBtn: {
    width: 32,
    height: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
