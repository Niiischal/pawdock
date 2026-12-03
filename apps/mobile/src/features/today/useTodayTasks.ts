import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import type { Database } from '../../lib/database.types';

export type TodayTask = Database['public']['CompositeTypes']['today_task'];

async function fetchHousehold(): Promise<{ id: string; name: string } | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('household_members')
    .select('household_id, households(id, name)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: true })
    .limit(1)
    .single();

  if (!data) return null;
  const hh = data.households as { id: string; name: string } | null;
  return hh ? { id: hh.id, name: hh.name } : null;
}

export function useHousehold() {
  return useQuery({
    queryKey: ['household'],
    queryFn: fetchHousehold,
  });
}

export function useTodayTasks(householdId: string | undefined) {
  return useQuery({
    queryKey: ['today_tasks', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const today = new Date().toISOString().slice(0, 10);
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

export function useLogCareTask(householdId: string | undefined) {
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
      const today = new Date().toISOString().slice(0, 10);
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
