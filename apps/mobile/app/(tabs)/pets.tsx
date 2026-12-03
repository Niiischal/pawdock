import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Card, Avatar } from '../../src/ui';
import { useHousehold } from '../../src/features/today/useTodayTasks';
import { usePets, petAge, type Pet } from '../../src/features/pets/usePets';

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function PetCard({ pet }: { pet: Pet }) {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();

  return (
    <Card style={{ marginBottom: spacing[3] }}>
      <TouchableOpacity
        style={styles.petCardHeader}
        onPress={() => router.push(`/pets/${pet.id}` as never)}
        accessibilityLabel={`Open ${pet.name}'s profile`}
      >
        <Avatar name={pet.name} size={56} />
        <View style={{ flex: 1, marginLeft: spacing[3] }}>
          <Text variant="heading">{pet.name}</Text>
          <Text variant="caption" color="inkMuted">
            {capitalize(pet.species)}
            {pet.breed ? ` · ${pet.breed}` : ''}
            {pet.date_of_birth ? ` · ${petAge(pet.date_of_birth)}` : ''}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.inkMuted} strokeWidth={1.75} />
      </TouchableOpacity>

      <View style={[styles.statsRow, { marginTop: spacing[3], gap: spacing[2] }]}>
        <View style={[styles.statChip, { backgroundColor: colors.surfaceMuted, borderRadius: radius.md }]}>
          <Text variant="caption" color="inkMuted">Today</Text>
          <Text variant="label">Care tracked</Text>
        </View>
      </View>
    </Card>
  );
}

export default function PetsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { data: household } = useHousehold();
  const { data: pets = [], isLoading } = usePets(household?.id);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceMuted }} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: spacing[4] }]}>
        <View style={styles.header}>
          <Text variant="display" style={{ flex: 1 }}>Pets</Text>
          {household?.name && (
            <Text variant="caption" color="inkMuted">{household.name}</Text>
          )}
        </View>

        {isLoading ? (
          <Text variant="body" color="inkMuted" style={{ textAlign: 'center', marginTop: 32 }}>
            Loading…
          </Text>
        ) : (
          <>
            {pets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}

            <TouchableOpacity
              style={[styles.addBtn, { borderColor: colors.border, borderRadius: 12 }]}
              onPress={() => router.push('/(onboarding)/add-pet' as never)}
              accessibilityLabel="Add a pet"
            >
              <Plus size={18} color={colors.ink} strokeWidth={1.75} />
              <Text variant="body" style={{ marginLeft: spacing[2] }}>Add a pet</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  petCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
  },
  statChip: {
    flex: 1,
    padding: 12,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    marginTop: 4,
  },
});
