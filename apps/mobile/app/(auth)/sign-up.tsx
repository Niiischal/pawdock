import { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text, Input, Button } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';

export default function SignUpScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignUp() {
    setError(null);
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    setLoading(true);

    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name.trim() },
      },
    });

    if (authError) {
      setLoading(false);
      setError(authError.message);
      return;
    }

    // create_household is called after sign-up. The handle_new_user trigger
    // creates the profile; we then create the household via RPC.
    const { error: hhError } = await supabase.rpc('create_household', {
      p_name: `${name.trim()}'s home`,
    });

    setLoading(false);
    if (hhError) {
      setError(hhError.message);
      return;
    }

    // AuthGate redirects to onboarding; navigate explicitly to add-pet
    router.replace('/(onboarding)/add-pet');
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

      <Text variant="display" style={{ marginBottom: spacing[2] }}>Get started</Text>
      <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
        Create your free account.
      </Text>

      {error && (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
          <Text variant="caption" color="danger">{error}</Text>
        </View>
      )}

      <Input
        label="Your name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="name"
        style={{ marginBottom: spacing[3] }}
      />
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
        autoComplete="new-password"
        style={{ marginBottom: spacing[6] }}
      />

      <Button
        label="Create account"
        variant="primary"
        fullWidth
        loading={loading}
        onPress={handleSignUp}
      />

      <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} style={styles.switchLink}>
        <Text variant="caption" color="inkMuted">
          Already have an account?{' '}
          <Text variant="caption" color="brand">Sign in</Text>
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
