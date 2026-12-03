import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import type { Tables } from '../../lib/database.types';

export type Pet = Tables<'pets'>;
export { petAge } from '../onboarding/dateUtils';

export function usePets(householdId: string | undefined) {
  return useQuery({
    queryKey: ['pets', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const { data, error } = await supabase
        .from('pets')
        .select('*')
        .eq('household_id', householdId)
        .in('status', ['active', 'memorial'])
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as Pet[];
    },
    enabled: !!householdId,
  });
}
