import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Button } from '../../src/ui';

// Shown after sign-up when email confirmation is required.
// AuthGate will automatically route to onboarding once the user taps
// the confirmation link and a live session arrives.
export default function CheckEmailScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={[styles.iconWrap, { backgroundColor: colors.brandSoft, borderRadius: radius.full }]}>
          <Mail size={32} color={colors.brand} strokeWidth={1.75} />
        </View>

        <Text variant="display" style={{ marginBottom: spacing[2], textAlign: 'center' }}>
          Check your email
        </Text>
        <Text variant="body" color="inkMuted" style={{ textAlign: 'center', marginBottom: spacing[8] }}>
          We sent you a confirmation link. Open it to continue setting up your household.
        </Text>

        <Button
          label="Open email app"
          variant="primary"
          fullWidth
          onPress={() => {
            // On iOS this opens the Mail app chooser; on Android opens mail intent
            // We use Linking here rather than importing expo-linking to keep it simple
            const { Linking } = require('react-native');
            Linking.openURL('message://').catch(() =>
              Linking.openURL('mailto:').catch(() => {}),
            );
          }}
        />
        <Button
          label="Back to sign in"
          variant="secondary"
          fullWidth
          style={{ marginTop: spacing[3] }}
          onPress={() => router.replace('/(auth)/sign-in')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
});
