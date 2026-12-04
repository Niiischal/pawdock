import { useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, useTheme } from '../src/theme';
import { useSession } from '../src/features/auth/useSession';
import { supabase } from '../src/lib/supabase';
import { consumePendingInviteToken } from './invite/[token]';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
});

function AuthGate() {
  const { session, loading } = useSession();
  const segments = useSegments();
  const router = useRouter();
  // Track which session ID we have already provisioned a household for.
  const provisionedRef = useRef<string | null>(null);
  // Guard: don't navigate until the root navigator has mounted at least once.
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
  }, []);

  useEffect(() => {
    if (loading || !mountedRef.current) return;

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';
    const inTabs = segments[0] === '(tabs)';

    if (!session) {
      if (!inAuth) router.replace('/(auth)/welcome');
      return;
    }

    const sessionId = session.user.id;
    if (provisionedRef.current === sessionId) {
      // Already provisioned — only redirect away from auth, never interrupt
      // onboarding or tabs.
      if (inAuth) router.replace('/(tabs)/today');
      return;
    }

    const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.rpc as any)('ensure_household', { p_timezone: deviceTimezone }).then(async ({ error }: { error: { message: string } | null }) => {
      if (error) {
        console.warn('ensure_household error:', error.message);
      }
      provisionedRef.current = sessionId;

      // Check for a pending invite token saved before sign-in.
      const pendingToken = await consumePendingInviteToken();
      if (pendingToken) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        router.replace(`/invite/${pendingToken}` as any);
        return;
      }

      // Only decide the initial route — never interrupt if already in tabs/onboarding.
      if (inTabs || inOnboarding) return;

      supabase
        .from('household_members')
        .select('household_id')
        .eq('user_id', sessionId)
        .order('joined_at', { ascending: true })
        .limit(1)
        .single()
        .then(({ data: membership }) => {
          if (!membership) {
            router.replace('/(tabs)/today');
            return;
          }
          supabase
            .from('pets')
            .select('id', { count: 'exact', head: true })
            .eq('household_id', membership.household_id)
            .eq('status', 'active')
            .then(({ count }) => {
              router.replace(count === 0 ? '/(onboarding)/add-pet' : '/(tabs)/today');
            });
        });
    });
  // segments intentionally omitted: we only re-evaluate when session/loading changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, loading]);

  return null;
}

function RootLayoutContent() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AuthGate />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RootLayoutContent />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
