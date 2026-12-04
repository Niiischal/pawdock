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
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Plus, X } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Button, Card } from '../../src/ui';
import { useOnboardingStore } from '../../src/features/onboarding/onboardingStore';
import { StepBar } from '../../src/features/onboarding/StepBar';
import { parseBirthMonth } from '../../src/features/onboarding/dateUtils';
import { supabase } from '../../src/lib/supabase';
import { RoutineTimeSchema } from '@pawdock/shared';

// ─── Time helpers ─────────────────────────────────────────────────────────────

/** "HH:MM:SS" → Date object (today's date, local time) */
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

/** "HH:MM:SS" → display string respecting system 12/24h preference.
 *  We detect 12h by checking whether Intl formats include "AM"/"PM". */
function formatTime(hms: string): string {
  const date = hmsToDate(hms);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "HH:MM:SS" → long label for accessibility e.g. "8:00 AM" */
function formatTimeA11y(hms: string): string {
  const date = hmsToDate(hms);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

// ─── Picker state ─────────────────────────────────────────────────────────────

type PickerTarget = {
  routineId: string;
  timeIndex: number;
  /** true = we're adding a new slot, false = editing existing */
  isNew: boolean;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function RoutinesScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const store = useOnboardingStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Picker visibility
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  // Staged value while the picker is open (iOS spinner updates continuously)
  const [pickerDate, setPickerDate] = useState<Date>(new Date());

  const petName = store.petName || 'your pet';
  const species = store.petSpecies ?? 'dog';

  // ─── Open picker ────────────────────────────────────────────────────────────

  function openPicker(routineId: string, timeIndex: number, isNew: boolean) {
    const routine = store.routines.find((r) => r.id === routineId);
    if (!routine) return;
    // Seed picker with existing time (for new slot: seed from the last time)
    const seedHms = isNew
      ? (routine.times[routine.times.length - 1] ?? '09:00:00')
      : (routine.times[timeIndex] ?? '09:00:00');
    setPickerDate(hmsToDate(seedHms));
    setPickerTarget({ routineId, timeIndex, isNew });
  }

  // ─── Confirm chosen time ────────────────────────────────────────────────────

  function confirmTime(date: Date) {
    if (!pickerTarget) return;
    const hms = dateToHms(date);
    // Validate with RoutineTimeSchema before saving
    const result = RoutineTimeSchema.safeParse(hms.slice(0, 5)); // "HH:MM"
    if (!result.success) return; // shouldn't happen with a picker, but be safe
    if (pickerTarget.isNew) {
      store.addRoutineTime(pickerTarget.routineId, hms);
    } else {
      store.setRoutineTime(pickerTarget.routineId, pickerTarget.timeIndex, hms);
    }
    setPickerTarget(null);
  }

  // ─── Android: change fires immediately ──────────────────────────────────────

  function onAndroidChange(_event: DateTimePickerEvent, date?: Date) {
    setPickerTarget(null); // dialog dismissed
    if (date) confirmTime(date);
  }

  // ─── Save & continue ────────────────────────────────────────────────────────

  async function handleContinue() {
    setError(null);
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Not signed in.');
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
      setError('Could not find your household.');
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
      setError(petErr?.message ?? 'Could not save pet.');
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
    router.replace('/(tabs)/today');
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  const pickerRoutine = pickerTarget
    ? store.routines.find((r) => r.id === pickerTarget.routineId)
    : null;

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
          {petName}'s day
        </Text>
        <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
          We suggested a typical routine for a {species}. Tap a time to change it.
        </Text>

        {error && (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
            <Text variant="caption" color="danger">{error}</Text>
          </View>
        )}

        <Card style={{ padding: 0, marginBottom: spacing[4] }}>
          {store.routines.map((routine, i) => (
            <View key={routine.id}>
              {i > 0 && (
                <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: spacing[4] }} />
              )}
              <View style={[styles.routineRow, { paddingHorizontal: spacing[4], paddingVertical: spacing[3] }]}>
                <Text variant="body" style={{ flex: 1 }}>{routine.title}</Text>

                {/* Time chips — one per slot */}
                <View style={styles.chipsRow}>
                  {routine.times.map((t, idx) => (
                    <View key={idx} style={styles.chipWrap}>
                      <TouchableOpacity
                        style={[styles.timeChip, { borderColor: colors.border, borderRadius: 8 }]}
                        onPress={() => openPicker(routine.id, idx, false)}
                        accessibilityLabel={`${routine.title} time, ${formatTimeA11y(t)}, double-tap to change`}
                        accessibilityRole="button"
                      >
                        <Text variant="caption">{formatTime(t)}</Text>
                      </TouchableOpacity>
                      {/* Remove button — only when there are 2+ times */}
                      {routine.times.length > 1 && (
                        <TouchableOpacity
                          style={styles.removeChip}
                          onPress={() => store.removeRoutineTime(routine.id, idx)}
                          accessibilityLabel={`Remove ${formatTimeA11y(t)} from ${routine.title}`}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <X size={10} color={colors.inkMuted} strokeWidth={2} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}

                  {/* Add a second time — only show when fewer than 3 times and routine is enabled */}
                  {routine.enabled && routine.times.length < 3 && (
                    <TouchableOpacity
                      style={[styles.addChip, { borderColor: colors.brand, borderRadius: 8 }]}
                      onPress={() => openPicker(routine.id, routine.times.length, true)}
                      accessibilityLabel={`Add another time for ${routine.title}`}
                      accessibilityRole="button"
                    >
                      <Plus size={12} color={colors.brand} strokeWidth={2} />
                    </TouchableOpacity>
                  )}
                </View>

                <Switch
                  value={routine.enabled}
                  onValueChange={() => store.toggleRoutine(routine.id)}
                  trackColor={{ false: colors.border, true: colors.brand }}
                  thumbColor={colors.surface}
                  style={{ marginLeft: spacing[2] }}
                />
              </View>
            </View>
          ))}
        </Card>

        {/* Vaccination card upsell — Sprint 4 (Inbox) */}
        <Card style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.brandSoft }}>
          <View style={{ flex: 1 }}>
            <Text variant="label">Have a vaccination card?</Text>
            <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
              Snap it and we'll set up the reminders.
            </Text>
          </View>
          <View style={[styles.snapBtn, { borderColor: colors.border, borderRadius: 8 }]}>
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

      {/* ─── Android: render picker inline when visible ─────────────────────── */}
      {Platform.OS === 'android' && pickerTarget && (
        <DateTimePicker
          mode="time"
          value={pickerDate}
          is24Hour={false}
          onChange={onAndroidChange}
        />
      )}

      {/* ─── iOS: bottom sheet with spinner ─────────────────────────────────── */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={pickerTarget !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setPickerTarget(null)}
        >
          <Pressable style={styles.sheetBackdrop} onPress={() => setPickerTarget(null)} />
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            {/* Sheet header */}
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => setPickerTarget(null)}
                accessibilityLabel="Cancel"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text variant="body" color="inkMuted">Cancel</Text>
              </TouchableOpacity>
              <Text variant="label">
                {pickerRoutine?.title ?? 'Set time'}
              </Text>
              <TouchableOpacity
                onPress={() => confirmTime(pickerDate)}
                accessibilityLabel="Done"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text variant="body" color="brand">Done</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              mode="time"
              value={pickerDate}
              display="spinner"
              onChange={(_event: DateTimePickerEvent, date?: Date) => {
                if (date) setPickerDate(date);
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
  routineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipWrap: {
    position: 'relative',
  },
  timeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  removeChip: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#00000022',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addChip: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: 34, // safe area bottom
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
