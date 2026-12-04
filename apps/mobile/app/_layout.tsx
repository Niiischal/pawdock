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
  // Track which session ID we have already provisioned a household for,
  // so we only call ensure_household once per session (not on every re-render).
  const provisionedRef = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';
    const inTabs = segments[0] === '(tabs)';

    if (!session) {
      if (!inAuth) router.replace('/(auth)/welcome');
      return;
    }

    // Authenticated. Ensure the user has a household before routing.
    const sessionId = session.user.id;
    if (provisionedRef.current === sessionId) {
      // Already provisioned this session — just enforce routing.
      if (inAuth) router.replace('/(tabs)/today');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.rpc as any)('ensure_household').then(({ error }: { error: { message: string } | null }) => {
      if (error) {
        // Log but don't block the user — worst case they land on Today with no data.
        console.warn('ensure_household error:', error.message);
      }
      provisionedRef.current = sessionId;

      // New user: no pets yet → go to onboarding. Returning user: go to tabs.
      // We detect "new user" by checking whether the household has any pets.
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
              if (!inTabs && !inOnboarding) {
                router.replace(count === 0 ? '/(onboarding)/add-pet' : '/(tabs)/today');
              } else if (inAuth) {
                router.replace('/(tabs)/today');
              }
            });
        });
    });
  }, [session, loading, segments]);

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
