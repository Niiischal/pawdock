import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme';
import { Text, Avatar } from '../../src/ui';
import { petAge } from '../../src/features/pets/usePets';

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function PetProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const router = useRouter();

  const { data: pet, isLoading } = useQuery({
    queryKey: ['pet', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pets')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
      {/* Nav bar */}
      <View style={[styles.navbar, { paddingHorizontal: spacing[4] }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <ChevronLeft size={24} color={colors.ink} strokeWidth={1.75} />
        </TouchableOpacity>
      </View>

      {isLoading || !pet ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="body" color="inkMuted">Loading…</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: spacing[4] }]}>
          {/* Profile header */}
          <View style={styles.profileHeader}>
            <Avatar name={pet.name} size={80} />
            <View style={{ marginLeft: spacing[4] }}>
              <Text variant="display">{pet.name}</Text>
              <Text variant="body" color="inkMuted">
                {pet.breed ? `${pet.breed} · ` : ''}
                {capitalize(pet.species)}
                {pet.date_of_birth ? ` · ${petAge(pet.date_of_birth)}` : ''}
                {pet.weight_grams
                  ? ` · ${(pet.weight_grams / 1000).toFixed(1)} kg`
                  : ''}
              </Text>
            </View>
          </View>

          {/* Tab bar placeholder */}
          <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
            {['Overview', 'Health', 'Care', 'Memory', 'Expenses'].map((tab, i) => (
              <TouchableOpacity key={tab} style={styles.tabItem}>
                <Text
                  variant="caption"
                  color={i === 0 ? 'brand' : 'inkMuted'}
                  style={i === 0 ? { fontWeight: '600' } : undefined}
                >
                  {tab}
                </Text>
                {i === 0 && (
                  <View style={[styles.tabIndicator, { backgroundColor: colors.brand }]} />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <Text variant="body" color="inkMuted" style={{ marginTop: 32, textAlign: 'center' }}>
            Health records, care history and more coming in Sprint 2.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  navbar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  container: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 24,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 8,
    height: 2,
    borderRadius: 999,
  },
});
