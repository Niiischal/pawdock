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
import { taskStatus } from '../../src/features/today/taskUtils';

function formatDay(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function formatTime(hms: string | null | undefined): string {
  if (!hms) return '';
  const [h, m] = hms.split(':').map(Number);
  const ampm = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')}${ampm}`;
}


interface TaskRowProps {
  task: TodayTask;
  onComplete: (task: TodayTask) => void;
  completing: boolean;
}

function TaskRow({ task, onComplete, completing }: TaskRowProps) {
  const { colors, spacing, radius } = useTheme();
  const state = taskStatus(task);
  const isDone = state === 'done';

  const rowBg =
    state === 'overdue'
      ? colors.dangerSoft
      : colors.surfaceRaised;
  const borderColor =
    state === 'overdue' ? colors.danger : colors.border;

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
      <Avatar
        name={task.pet_name ?? '?'}
        size={36}
      />
      <View style={{ flex: 1, marginLeft: spacing[3] }}>
        <Text
          variant="body"
          style={isDone ? { textDecorationLine: 'line-through' } : undefined}
        >
          {task.title}
        </Text>
        {isDone && task.logged_by_name ? (
          <Text variant="caption" color="inkMuted">
            {task.pet_name} · {task.logged_by_name === 'me' ? 'Fed by you' : `Fed by ${task.logged_by_name}`}
            {task.logged_at
              ? `, ${new Date(task.logged_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
              : ''}
          </Text>
        ) : state === 'overdue' ? (
          <Text variant="caption" color="danger">
            {task.pet_name} · Overdue since yesterday
          </Text>
        ) : (
          <Text variant="caption" color={state === 'due' ? 'warning' : 'inkMuted'}>
            {task.pet_name}
            {task.scheduled_time ? ` · Due ${formatTime(task.scheduled_time)}` : ''}
          </Text>
        )}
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
  const { data: tasks = [], isLoading, refetch } = useTodayTasks(household?.id);
  const { mutate: logTask, isPending: completing } = useLogCareTask(household?.id);
  const [selectedPet, setSelectedPet] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Unique pets for filter chips
  const pets = Array.from(
    new Map(tasks.map((t) => [t.pet_id, t.pet_name])).entries(),
  ).map(([id, name]) => ({ id: id!, name: name! }));

  const filtered = selectedPet
    ? tasks.filter((t) => t.pet_id === selectedPet)
    : tasks;

  const doneCount = filtered.filter((t) => t.status === 'done' || t.status === 'skipped').length;
  const total = filtered.length;
  const progress = total > 0 ? doneCount / total : 0;

  const headline =
    pets.length === 0
      ? "What your pets need"
      : pets.length === 1
      ? `What ${pets[0].name} needs`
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
              <Text variant="caption" color={selectedPet === null ? 'onBrand' : 'ink'}
                style={selectedPet === null ? { color: colors.surface } : undefined}>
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
                    backgroundColor: selectedPet === p.id ? colors.surface : colors.surface,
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
          ) : filtered.length === 0 ? (
            <Text variant="body" color="inkMuted" style={{ textAlign: 'center', marginTop: 32 }}>
              No tasks for today.
            </Text>
          ) : (
            filtered.map((task, i) => (
              <TaskRow
                key={task.routine_id ?? `task-${i}`}
                task={task}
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
