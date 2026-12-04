import { useState } from 'react';
import { View, ScrollView, Switch, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text, Button, Card } from '../../src/ui';
import { useOnboardingStore } from '../../src/features/onboarding/onboardingStore';
import { StepBar } from '../../src/features/onboarding/StepBar';
import { parseBirthMonth } from '../../src/features/onboarding/dateUtils';
import { supabase } from '../../src/lib/supabase';

function formatTime(hms: string): string {
  const [h, m] = hms.split(':').map(Number);
  const ampm = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')}${ampm}`;
}

export default function RoutinesScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const store = useOnboardingStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const petName = store.petName || 'your pet';
  const species = store.petSpecies ?? 'dog';

  async function handleContinue() {
    setError(null);
    setLoading(true);

    // Get current user and their household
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

    // Parse birthday: "Mar 2022" → "2022-03-01"
    let dateOfBirth: string | null = null;
    if (store.petBirthMonth) {
      const parsed = parseBirthMonth(store.petBirthMonth);
      if (parsed) dateOfBirth = parsed;
    }

    // Insert pet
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

    // Insert enabled routines
    const enabledRoutines = store.routines.filter((r) => r.enabled);
    if (enabledRoutines.length > 0) {
      const { error: routineErr } = await supabase.from('care_routines').insert(
        enabledRoutines.map((r) => ({
          household_id: householdId,
          pet_id: pet.id,
          title: r.title,
          kind: r.kind,
          times: [r.time],
          is_active: true,
          created_by: user.id,
        })),
      );
      if (routineErr) {
        // Non-fatal: pet was saved; routines can be added later
        console.warn('Routines insert error:', routineErr.message);
      }
    }

    store.reset();
    setLoading(false);
    router.replace('/(tabs)/today');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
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
              <TouchableOpacity
                style={[styles.timeChip, { borderColor: colors.border, borderRadius: 8 }]}
                accessibilityLabel={`Change time for ${routine.title}`}
              >
                <Text variant="caption">{formatTime(routine.time)}</Text>
              </TouchableOpacity>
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
  timeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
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
});
