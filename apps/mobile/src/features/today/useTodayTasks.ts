import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { localDateInTz } from '../../lib/timeFormat';
import type { Database } from '../../lib/database.types';

export type TodayTask = Database['public']['CompositeTypes']['today_task'];

async function fetchHousehold(): Promise<{ id: string; name: string; timezone: string } | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('household_members')
    .select('household_id, households(id, name, timezone)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: true })
    .limit(1)
    .single();

  if (!data) return null;
  const hh = data.households as { id: string; name: string; timezone: string } | null;
  return hh ? { id: hh.id, name: hh.name, timezone: hh.timezone ?? 'UTC' } : null;
}

export function useHousehold() {
  return useQuery({
    queryKey: ['household'],
    queryFn: fetchHousehold,
  });
}

export function useCurrentUserId() {
  return useQuery({
    queryKey: ['current_user_id'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user?.id ?? null;
    },
  });
}

export function useTodayTasks(householdId: string | undefined, timezone: string = 'UTC') {
  return useQuery({
    queryKey: ['today_tasks', householdId, timezone],
    queryFn: async () => {
      if (!householdId) return [];
      // Use the household's IANA timezone so UTC+5:45 users get the correct
      // local date even when UTC has rolled over to the next day.
      const today = localDateInTz(timezone);
      const { data, error } = await supabase.rpc('today_tasks', {
        p_household_id: householdId,
        p_date: today,
      });
      if (error) throw error;
      return (data ?? []) as TodayTask[];
    },
    enabled: !!householdId,
  });
}

export function useLogCareTask(householdId: string | undefined, timezone: string = 'UTC') {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      task,
      status = 'done',
    }: {
      task: TodayTask;
      status?: string;
    }) => {
      if (!householdId || !task.pet_id || !task.routine_id || !task.kind) {
        throw new Error('Missing required fields');
      }
      const today = localDateInTz(timezone);
      const { data, error } = await supabase.rpc('log_care_task', {
        p_household_id: householdId,
        p_pet_id: task.pet_id,
        p_routine_id: task.routine_id,
        p_occurrence_date: today,
        p_scheduled_time: task.scheduled_time ?? '00:00:00',
        p_kind: task.kind,
        p_status: status,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['today_tasks', householdId] });
    },
  });
}
