import { View, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text, Button, PawdockLogo } from '../../src/ui';

export default function WelcomeScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Logo */}
      <View style={styles.logoRow}>
        <PawdockLogo height={32} />
        <Text variant="heading" style={{ marginLeft: spacing[2] }}>Pawdock</Text>
      </View>

      {/* Preview cards — flex: 1 so they fill space between logo and headline */}
      <View style={styles.previewGrid}>
        <View style={[styles.previewCard, { backgroundColor: colors.brandSoft, borderRadius: radius.lg }]}>
          <Text variant="label">Breakfast</Text>
          <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
            Fed by Sam, 7:42am
          </Text>
        </View>
        <View style={[styles.previewCard, { backgroundColor: colors.accentSoft, borderRadius: radius.lg }]}>
          <Text variant="label">Gotcha day</Text>
          <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
            Luna, 3 years
          </Text>
        </View>
        <View style={[styles.previewCardWide, { backgroundColor: colors.surfaceMuted, borderRadius: radius.lg }]}>
          <Text variant="caption" style={{ fontWeight: '600' }}>
            Rabies vaccine · due in 12 days
          </Text>
          <Text variant="caption" color="inkMuted" style={{ marginTop: 4 }}>
            Read from your vaccination card photo
          </Text>
        </View>
      </View>

      {/* Headline */}
      <View>
        <Text variant="display">
          Everything about your pet, shared by everyone who cares for them.
        </Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: spacing[3] }}>
          Daily routines, health records and reminders in one calm place. Snap a vet document and Pawdock files it for you.
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          label="Get started"
          variant="primary"
          fullWidth
          onPress={() => router.push('/(auth)/sign-up')}
        />
        <Button
          label="I already have an account"
          variant="secondary"
          fullWidth
          style={{ marginTop: spacing[3] }}
          onPress={() => router.push('/(auth)/sign-in')}
        />
        <Text
          variant="caption"
          color="inkMuted"
          style={{ marginTop: spacing[4], textAlign: 'center' }}
        >
          Joining someone&apos;s household? Open their invite link instead.
        </Text>
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 40,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    flex: 1,
    alignContent: 'center',
    marginVertical: 24,
  },
  previewCard: {
    flex: 1,
    minWidth: 140,
    padding: 16,
    minHeight: 90,
    justifyContent: 'flex-end',
  },
  previewCardWide: {
    width: '100%',
    padding: 16,
    minHeight: 70,
    justifyContent: 'center',
  },
  actions: {
    paddingTop: 32,
  },
});
