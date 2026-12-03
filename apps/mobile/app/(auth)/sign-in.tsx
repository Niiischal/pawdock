import { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text, Input, Button } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';

export default function SignInScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authError) {
      setError(authError.message);
    }
    // AuthGate in root layout handles navigation on session change
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.back}
        accessibilityLabel="Go back"
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text variant="body" color="brand">← Back</Text>
      </TouchableOpacity>

      <Text variant="display" style={{ marginBottom: spacing[2] }}>Sign in</Text>
      <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
        Welcome back.
      </Text>

      {error && (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
          <Text variant="caption" color="danger">{error}</Text>
        </View>
      )}

      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        style={{ marginBottom: spacing[3] }}
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        style={{ marginBottom: spacing[6] }}
      />

      <Button
        label="Sign in"
        variant="primary"
        fullWidth
        loading={loading}
        onPress={handleSignIn}
      />

      <TouchableOpacity onPress={() => router.push('/(auth)/sign-up')} style={styles.switchLink}>
        <Text variant="caption" color="inkMuted">
          Don't have an account?{' '}
          <Text variant="caption" color="brand">Get started</Text>
        </Text>
      </TouchableOpacity>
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
  back: {
    marginBottom: 32,
  },
  errorBox: {
    padding: 12,
    marginBottom: 16,
  },
  switchLink: {
    marginTop: 24,
    alignItems: 'center',
  },
});
