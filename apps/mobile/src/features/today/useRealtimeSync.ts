import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';

/**
 * Subscribe to real-time Postgres changes for care_logs, pets, care_routines
 * and household_members, and invalidate the relevant TanStack Query caches.
 *
 * Notes:
 *   • DELETE events do NOT carry a filtered old_record.household_id — Postgres
 *     does not include old columns in the WAL stream unless REPLICA IDENTITY FULL
 *     is set. We invalidate on any DELETE; RLS on the subsequent refetch ensures
 *     no data leaks.
 *   • The channel is re-subscribed when the app returns to the foreground so that
 *     websocket reconnects after a background period are handled cleanly.
 *
 * @param householdId  The active household to filter INSERT/UPDATE events on.
 *                     Pass undefined/null until the household is known.
 */
export function useRealtimeSync(householdId: string | null | undefined) {
  const queryClient = useQueryClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!householdId) return;

    function subscribe() {
      // Remove any existing channel first.
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }

      const ch = supabase
        .channel(`household:${householdId}`)
        // ── care_logs ────────────────────────────────────────────────────────
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'care_logs',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'care_logs',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'care_logs' },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        // ── pets ─────────────────────────────────────────────────────────────
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'pets',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['pets'] }),
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'pets',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['pets'] }),
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'pets' },
          () => {
            queryClient.invalidateQueries({ queryKey: ['pets'] });
            queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] });
          },
        )
        // ── care_routines ─────────────────────────────────────────────────────
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'care_routines',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'care_routines',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'care_routines' },
          () => queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] }),
        )
        // ── household_members ─────────────────────────────────────────────────
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'household_members',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['household'] }),
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'household_members',
            filter: `household_id=eq.${householdId}`,
          },
          () => queryClient.invalidateQueries({ queryKey: ['household'] }),
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'household_members' },
          () => queryClient.invalidateQueries({ queryKey: ['household'] }),
        )
        .subscribe();

      channelRef.current = ch;
    }

    subscribe();

    // Re-subscribe when the app comes back to the foreground so the websocket
    // reconnects cleanly after being backgrounded.
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        subscribe();
      }
    });

    return () => {
      sub.remove();
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [householdId, queryClient]);
}
