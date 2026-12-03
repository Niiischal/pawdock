import { View, ScrollView, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text } from '../../src/ui';
import { Button } from '../../src/ui';

export default function WelcomeScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Logo */}
      <View style={styles.logoRow}>
        <Image
          source={require('../../assets/icon.png')}
          style={{ width: 32, height: 32, borderRadius: 8 }}
        />
        <Text variant="heading" style={{ marginLeft: spacing[2] }}>Pawdock</Text>
      </View>

      {/* Preview cards */}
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
      <View style={styles.headline}>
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
          Joining someone's household? Open their invite link instead.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 40,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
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
  headline: {
    marginBottom: 32,
  },
  actions: {
    marginTop: 'auto',
  },
});
