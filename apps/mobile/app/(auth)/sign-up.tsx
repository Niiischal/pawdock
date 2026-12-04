import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTheme } from '../../src/theme';
import { Text, Input, Button } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';
import { SignUpSchema, type SignUpForm } from '@pawdock/shared';

function mapAuthError(msg: string): string {
  if (msg.includes('already registered') || msg.includes('User already exists')) {
    return 'An account with this email already exists. Try signing in.';
  }
  if (msg.includes('password')) return 'Use at least 8 characters for your password.';
  return msg;
}

export default function SignUpScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<SignUpForm>({
    resolver: zodResolver(SignUpSchema),
    mode: 'onBlur',
  });

  async function onSubmit(data: SignUpForm) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { full_name: data.name.trim() } },
    });

    if (authError) {
      setError('root', { message: mapAuthError(authError.message) });
      return;
    }

    if (authData.session) {
      // Email confirmation is off — session is live. AuthGate will route to
      // onboarding automatically via onAuthStateChange. Nothing to do here.
      return;
    }

    // No session yet — email confirmation is required.
    router.replace('/(auth)/check-email');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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

        {errors.root && (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
            <Text variant="caption" color="danger">{errors.root.message}</Text>
          </View>
        )}

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Your name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              style={{ marginBottom: spacing[3] }}
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              style={{ marginBottom: spacing[3] }}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => handleSubmit(onSubmit)()}
              style={{ marginBottom: spacing[6] }}
            />
          )}
        />

        <Button
          label="Create account"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          onPress={() => handleSubmit(onSubmit)()}
        />

        <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} style={styles.switchLink}>
          <Text variant="caption" color="inkMuted">
            Already have an account?{' '}
            <Text variant="caption" color="brand">Sign in</Text>
          </Text>
        </TouchableOpacity>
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
