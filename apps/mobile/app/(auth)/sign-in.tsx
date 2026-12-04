import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTheme } from '../../src/theme';
import { Text, Input, Button } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';
import { SignInSchema, type SignInForm } from '@pawdock/shared';

function mapAuthError(msg: string): string {
  if (msg.includes('Invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Email or password is incorrect. Please try again.';
  }
  if (msg.includes('Email not confirmed')) {
    return 'Please confirm your email address first. Check your inbox.';
  }
  return msg;
}

export default function SignInScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<SignInForm>({
    resolver: zodResolver(SignInSchema),
    mode: 'onBlur',
  });

  async function onSubmit(data: SignInForm) {
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (authError) {
      setError('root', { message: mapAuthError(authError.message) });
      return;
    }
    // AuthGate handles routing once session is live.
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

        <Text variant="display" style={{ marginBottom: spacing[2] }}>Sign in</Text>
        <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
          Welcome back.
        </Text>

        {errors.root && (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
            <Text variant="caption" color="danger">{errors.root.message}</Text>
          </View>
        )}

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
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={() => handleSubmit(onSubmit)()}
              style={{ marginBottom: spacing[6] }}
            />
          )}
        />

        <Button
          label="Sign in"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          onPress={() => handleSubmit(onSubmit)()}
        />

        <TouchableOpacity onPress={() => router.push('/(auth)/sign-up')} style={styles.switchLink}>
          <Text variant="caption" color="inkMuted">
            Don&apos;t have an account?{' '}
            <Text variant="caption" color="brand">Get started</Text>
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
