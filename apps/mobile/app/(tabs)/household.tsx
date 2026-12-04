import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, RotateCcw } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, ListRow } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';
import { useOnboardingStore } from '../../src/features/onboarding/onboardingStore';

export default function HouseholdScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const resetOnboarding = useOnboardingStore((s) => s.reset);

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
    // AuthGate's onAuthStateChange will fire and redirect to /(auth)/welcome
  }

  function handleResetOnboarding() {
    Alert.alert(
      'Reset onboarding',
      'This clears the local onboarding state and returns you to Add Pet. Use this to retest the flow.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetOnboarding();
            router.replace('/(onboarding)/add-pet');
          },
        },
      ],
    );
  }

  const cardStyle = [styles.card, { backgroundColor: colors.surfaceRaised, borderRadius: radius.lg, borderColor: colors.border }];
  const divider = <View style={[styles.divider, { backgroundColor: colors.border }]} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceMuted }} edges={['top']}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
      <Text variant="title" style={styles.heading}>Household</Text>

      {/* Settings card */}
      <View style={cardStyle}>
        <ListRow title="Notifications" right={<Text variant="caption" color="inkMuted">Quiet 10pm–7am</Text>} />
        {divider}
        <ListRow title="Units and time zone" right={<Text variant="caption" color="inkMuted">kg · Kathmandu</Text>} />
        {divider}
        <ListRow title="Export all data" />
        {divider}
        <ListRow
          title="Sign out"
          left={<LogOut size={18} color={colors.danger} strokeWidth={1.75} />}
          onPress={() =>
            Alert.alert('Sign out', 'You will need to sign in again to access your household.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', style: 'destructive', onPress: handleSignOut },
            ])
          }
          titleColor="danger"
        />
        {divider}
        <ListRow
          title="Leave or delete account"
          titleColor="danger"
        />
      </View>

      {/* Dev-only section */}
      {__DEV__ && (
        <View style={[cardStyle, { marginTop: spacing[6] }]}>
          <ListRow
            title="Reset onboarding"
            subtitle="Dev only — clears onboarding state and goes to Add Pet"
            left={<RotateCcw size={18} color={colors.warning} strokeWidth={1.75} />}
            onPress={handleResetOnboarding}
          />
        </View>
      )}
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
  },
  heading: {
    marginBottom: 16,
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
});
