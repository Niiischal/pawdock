import { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../../src/theme';
import { Text, Button } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';
import { useSession } from '../../src/features/auth/useSession';

const PENDING_INVITE_KEY = 'pawdock_pending_invite_token';

/** Store a pending invite token for after sign-in. */
export async function savePendingInviteToken(token: string) {
  await SecureStore.setItemAsync(PENDING_INVITE_KEY, token);
}

/** Retrieve and clear the pending invite token. */
export async function consumePendingInviteToken(): Promise<string | null> {
  const token = await SecureStore.getItemAsync(PENDING_INVITE_KEY);
  if (token) await SecureStore.deleteItemAsync(PENDING_INVITE_KEY);
  return token;
}

export default function AcceptInviteScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { session, loading: sessionLoading } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();

  const [state, setState] = useState<'loading' | 'accepting' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (sessionLoading) return;
    if (!token) {
      setErrorMsg('Invalid invite link.');
      setState('error');
      return;
    }

    if (!session) {
      // Not signed in — save token and redirect to auth.
      savePendingInviteToken(token).then(() => {
        router.replace('/(auth)/welcome');
      });
      return;
    }

    // Signed in — accept immediately.
    acceptInvite(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionLoading, session, token]);

  async function acceptInvite(rawToken: string) {
    setState('accepting');
    try {
      const { data, error } = await supabase.rpc('accept_invite', { p_token: rawToken });
      if (error) throw error;

      // Invalidate relevant caches so the new household loads.
      queryClient.invalidateQueries({ queryKey: ['household'] });
      queryClient.invalidateQueries({ queryKey: ['household_members'] });

      const result = data as { household_id: string; household_name: string; role: string } | null;
      if (result) {
        setState('success');
        // Brief pause so the user sees the success state.
        setTimeout(() => {
          router.replace('/(tabs)/today');
        }, 1200);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not accept invite.';
      setErrorMsg(friendlyError(msg));
      setState('error');
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  if (state === 'loading' || state === 'accepting') {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.surface }]}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text variant="body" color="inkMuted" style={{ marginTop: 16 }}>
          {state === 'accepting' ? 'Joining household\u2026' : 'Loading\u2026'}
        </Text>
      </SafeAreaView>
    );
  }

  if (state === 'success') {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.surface }]}>
        <Text variant="heading">Welcome!</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 8, textAlign: 'center' }}>
          You have joined the household.
        </Text>
      </SafeAreaView>
    );
  }

  // Error state
  return (
    <SafeAreaView style={[styles.center, { backgroundColor: colors.surface }]}>
      <Text variant="heading">Invite error</Text>
      <Text
        variant="body"
        color="inkMuted"
        style={{ marginTop: 8, textAlign: 'center', paddingHorizontal: 24 }}
      >
        {errorMsg}
      </Text>
      <View style={{ marginTop: 24 }}>
        <Button
          label="Go home"
          onPress={() => router.replace('/(tabs)/today')}
        />
      </View>
    </SafeAreaView>
  );
}

function friendlyError(msg: string): string {
  if (msg.includes('invite_expired')) return 'This invite has expired. Ask an admin to send a new one.';
  if (msg.includes('invite_revoked')) return 'This invite has been revoked.';
  if (msg.includes('invite_already_used')) return 'This invite has already been accepted.';
  if (msg.includes('invite_email_mismatch')) return 'This invite was sent to a different email address.';
  if (msg.includes('already_member')) return 'You are already a member of this household.';
  if (msg.includes('free_plan_limit')) return 'The household is on the free plan and already has the maximum number of members.';
  if (msg.includes('invalid_token')) return 'This invite link is invalid.';
  return msg;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
