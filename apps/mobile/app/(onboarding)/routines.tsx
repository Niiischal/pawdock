import { useState } from 'react';
import {
  View,
  ScrollView,
  Switch,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Plus, X } from 'lucide-react-native';
import { formatHMS } from '../../src/lib/timeFormat';
import { useTheme } from '../../src/theme';
import { Text, Button, Card } from '../../src/ui';
import { useOnboardingStore } from '../../src/features/onboarding/onboardingStore';
import { StepBar } from '../../src/features/onboarding/StepBar';
import { parseBirthMonth } from '../../src/features/onboarding/dateUtils';
import { supabase } from '../../src/lib/supabase';
import { RoutineTimeSchema } from '@pawdock/shared';

// ─── Time helpers ─────────────────────────────────────────────────────────────

/** "HH:MM:SS" → Date (today, local) — used to seed the picker */
function hmsToDate(hms: string): Date {
  const [h = 0, m = 0] = hms.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

/** Date → "HH:MM:SS" */
function dateToHms(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}:00`;
}

/** "HH:MM:SS" → total minutes since midnight */
function hmsToMinutes(hms: string): number {
  const [h = 0, m = 0] = hms.split(':').map(Number);
  return h * 60 + m;
}

/** Validate a proposed set of times for a routine.
 *  Returns an error string, or null if valid. */
function validateTimes(times: string[]): string | null {
  if (times.length <= 1) return null;
  // Sort by minutes, check adjacent gaps
  const minutes = [...times.map(hmsToMinutes)].sort((a, b) => a - b);
  for (let i = 1; i < minutes.length; i++) {
    const gap = (minutes[i] ?? 0) - (minutes[i - 1] ?? 0);
    if (gap === 0) return 'You already have a time at that slot';
    if (gap < 30) return 'Times need to be at least 30 minutes apart';
  }
  return null;
}

// ─── Picker state ─────────────────────────────────────────────────────────────

type PickerTarget = {
  routineId: string;
  timeIndex: number; // -1 = adding new
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function RoutinesScreen() {
  const { colors, spacing, radius, shadow } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const store = useOnboardingStore();
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Picker
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [pickerDate, setPickerDate] = useState<Date>(new Date());
  const [pickerError, setPickerError] = useState<string | null>(null);

  const petName = store.petName || 'your pet';
  const species = store.petSpecies ?? 'dog';

  const isPickerOpen = pickerTarget !== null;
  const pickerRoutine = pickerTarget
    ? store.routines.find((r) => r.id === pickerTarget.routineId) ?? null
    : null;
  const isAddingNew = pickerTarget?.timeIndex === -1;

  // ─── Open picker ────────────────────────────────────────────────────────────

  function openPicker(routineId: string, timeIndex: number) {
    const routine = store.routines.find((r) => r.id === routineId);
    if (!routine) return;
    // Seed: for a new slot use the last existing time; for edit use that slot's time
    const seedHms =
      timeIndex === -1
        ? (routine.times[routine.times.length - 1] ?? '09:00:00')
        : (routine.times[timeIndex] ?? '09:00:00');
    setPickerDate(hmsToDate(seedHms));
    setPickerError(null);
    setPickerTarget({ routineId, timeIndex });
  }

  function closePicker() {
    setPickerTarget(null);
    setPickerError(null);
  }

  // ─── Confirm / remove ───────────────────────────────────────────────────────

  function confirmTime(date: Date) {
    if (!pickerTarget || !pickerRoutine) return;

    const hms = dateToHms(date);
    // RoutineTimeSchema validates "HH:MM" format
    const schemaResult = RoutineTimeSchema.safeParse(hms.slice(0, 5));
    if (!schemaResult.success) return; // picker always produces valid format

    // Build the candidate times array for validation
    let candidateTimes: string[];
    if (isAddingNew) {
      candidateTimes = [...pickerRoutine.times, hms];
    } else {
      candidateTimes = pickerRoutine.times.map((t, i) =>
        i === pickerTarget.timeIndex ? hms : t,
      );
    }

    const err = validateTimes(candidateTimes);
    if (err) {
      setPickerError(err);
      return;
    }

    // Apply change and sort in one write
    const sorted = [...candidateTimes].sort();
    store.setRoutines(
      store.routines.map((r) =>
        r.id === pickerTarget.routineId ? { ...r, times: sorted } : r,
      ),
    );

    closePicker();
  }

  // ─── Android: change fires immediately, dialog self-dismisses ───────────────

  function onAndroidChange(_event: DateTimePickerEvent, date?: Date) {
    setPickerTarget(null);
    if (date) confirmTime(date);
  }

  // ─── Save & continue ────────────────────────────────────────────────────────

  async function handleContinue() {
    setSubmitError(null);
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSubmitError('Not signed in.');
      setLoading(false);
      return;
    }

    const { data: memberships, error: memberErr } = await supabase
      .from('household_members')
      .select('household_id')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: true })
      .limit(1)
      .single();

    if (memberErr || !memberships) {
      setSubmitError('Could not find your household.');
      setLoading(false);
      return;
    }

    const householdId = memberships.household_id;

    let dateOfBirth: string | null = null;
    if (store.petBirthMonth) {
      const parsed = parseBirthMonth(store.petBirthMonth);
      if (parsed) dateOfBirth = parsed;
    }

    const { data: pet, error: petErr } = await supabase
      .from('pets')
      .insert({
        household_id: householdId,
        name: store.petName.trim(),
        species,
        breed: store.petBreed.trim() || null,
        date_of_birth: dateOfBirth,
        birthday_is_approximate: store.petBirthdayIsApproximate || !!dateOfBirth,
        created_by: user.id,
      })
      .select()
      .single();

    if (petErr || !pet) {
      setSubmitError(petErr?.message ?? 'Could not save pet.');
      setLoading(false);
      return;
    }

    const enabledRoutines = store.routines.filter((r) => r.enabled);
    if (enabledRoutines.length > 0) {
      const { error: routineErr } = await supabase.from('care_routines').insert(
        enabledRoutines.map((r) => ({
          household_id: householdId,
          pet_id: pet.id,
          title: r.title,
          kind: r.kind,
          times: r.times,
          is_active: true,
          created_by: user.id,
        })),
      );
      if (routineErr) {
        console.warn('Routines insert error:', routineErr.message);
      }
    }

    store.reset();
    setLoading(false);
    // Invalidate so the Today screen and Pets list reflect the new pet immediately.
    void queryClient.invalidateQueries({ queryKey: ['pets'] });
    void queryClient.invalidateQueries({ queryKey: ['today_tasks'] });
    router.replace('/(tabs)/today');
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text variant="body" color="brand">←</Text>
          </TouchableOpacity>
          <StepBar total={3} current={2} style={{ flex: 1, marginLeft: spacing[4] }} />
        </View>

        <Text variant="display" style={{ marginBottom: spacing[2] }}>
          {petName}&apos;s day
        </Text>
        <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
          We suggested a typical routine for a {species}. Tap a time to change it.
        </Text>

        {submitError && (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: radius.md }]}>
            <Text variant="caption" color="danger">{submitError}</Text>
          </View>
        )}

        <Card style={{ padding: 0, marginBottom: spacing[4] }}>
          {store.routines.map((routine, i) => (
            <View key={routine.id}>
              {i > 0 && (
                <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: spacing[4] }} />
              )}
              <View style={[styles.routineBlock, { paddingHorizontal: spacing[4] }]}>
                {/* Line 1: name + switch */}
                <View style={styles.routineLine1}>
                  <Text variant="body" style={{ flex: 1 }}>{routine.title}</Text>
                  <Switch
                    value={routine.enabled}
                    onValueChange={() => store.toggleRoutine(routine.id)}
                    trackColor={{ false: colors.border, true: colors.brand }}
                    thumbColor={colors.surface}
                  />
                </View>

                {/* Line 2: chips — only when enabled */}
                {routine.enabled && (
                  <View style={styles.chipsRow}>
                    {routine.times.map((t, idx) => (
                      <View key={idx} style={styles.chipWrap}>
                        <TouchableOpacity
                          style={[styles.timeChip, { borderColor: colors.border, borderRadius: radius.sm }]}
                          onPress={() => openPicker(routine.id, idx)}
                          accessibilityLabel={`${routine.title} time, ${formatHMS(t)}, double-tap to change`}
                          accessibilityRole="button"
                        >
                          <Text variant="caption">{formatHMS(t)}</Text>
                        </TouchableOpacity>
                        {routine.times.length > 1 && (
                          <TouchableOpacity
                            style={[styles.removeChip, { backgroundColor: colors.inkMuted }]}
                            onPress={() => store.removeRoutineTime(routine.id, idx)}
                            accessibilityLabel={`Remove ${formatHMS(t)} from ${routine.title}`}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <X size={9} color={colors.surface} strokeWidth={2.5} />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}

                    {/* "+" chip — only when < 3 times */}
                    {routine.times.length < 3 && (
                      <TouchableOpacity
                        style={[styles.addChip, { borderColor: colors.brand, borderRadius: radius.sm }]}
                        onPress={() => openPicker(routine.id, -1)}
                        accessibilityLabel={`Add another time for ${routine.title}`}
                        accessibilityRole="button"
                      >
                        <Plus size={14} color={colors.brand} strokeWidth={2} />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>
          ))}
        </Card>

        {/* Vaccination card upsell — Sprint 4 (Inbox) */}
        <Card style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.brandSoft }}>
          <View style={{ flex: 1 }}>
            <Text variant="label">Have a vaccination card?</Text>
            <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
              Snap it and we&apos;ll set up the reminders.
            </Text>
          </View>
          <View style={[styles.snapBtn, { borderColor: colors.border, borderRadius: radius.sm }]}>
            <Text variant="caption" color="brand">Snap</Text>
          </View>
        </Card>

        <View style={styles.footer}>
          <Button
            label="Continue"
            variant="primary"
            fullWidth
            loading={loading}
            onPress={handleContinue}
          />
        </View>
      </ScrollView>

      {/* ─── Android: render picker inline ──────────────────────────────────── */}
      {Platform.OS === 'android' && isPickerOpen && (
        <DateTimePicker
          mode="time"
          value={pickerDate}
          onChange={onAndroidChange}
        />
      )}

      {/* ─── iOS: bottom sheet ──────────────────────────────────────────────── */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={isPickerOpen}
          transparent
          animationType="slide"
          onRequestClose={closePicker}
        >
          <Pressable style={styles.sheetBackdrop} onPress={closePicker} />
          <View style={[styles.sheet, shadow.sheet, { backgroundColor: colors.surface }]}>
            {/* Header */}
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                onPress={closePicker}
                accessibilityLabel="Cancel"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text variant="body" color="inkMuted">Cancel</Text>
              </TouchableOpacity>
              <Text variant="label">{pickerRoutine?.title ?? 'Set time'}</Text>
              <TouchableOpacity
                onPress={() => confirmTime(pickerDate)}
                accessibilityLabel="Done"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text variant="body" color="brand">Done</Text>
              </TouchableOpacity>
            </View>

            {/* Validation error */}
            {pickerError && (
              <View style={[styles.pickerError, { backgroundColor: colors.dangerSoft }]}>
                <Text variant="caption" color="danger">{pickerError}</Text>
              </View>
            )}

            <DateTimePicker
              mode="time"
              value={pickerDate}
              display="spinner"
              onChange={(_event: DateTimePickerEvent, date?: Date) => {
                if (date) {
                  setPickerDate(date);
                  setPickerError(null); // clear error as user adjusts
                }
              }}
              style={{ height: 200 }}
            />

          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  errorBox: {
    padding: 12,
    marginBottom: 16,
  },
  // Two-line routine block
  routineBlock: {
    paddingVertical: 14,
  },
  routineLine1: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chipWrap: {
    position: 'relative',
  },
  timeChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  removeChip: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  snapBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'white',
    marginLeft: 12,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 32,
  },
  // iOS bottom sheet
  sheetBackdrop: {
    flex: 1,
    backgroundColor: '#00000040',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerError: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
  },
});
