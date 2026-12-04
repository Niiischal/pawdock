import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Share } from 'react-native';
import { supabase } from '../../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

export type MemberRole = 'owner' | 'admin' | 'member';

export interface HouseholdMember {
  user_id: string;
  full_name: string | null;
  role: MemberRole;
  joined_at: string;
}

export interface PendingInvite {
  id: string;
  invited_email: string | null;
  role: string;
  invited_by_name: string | null;
  created_at: string;
  expires_at: string;
  status: string;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Fetch members for the given household. */
export function useHouseholdMembers(householdId: string | undefined) {
  return useQuery({
    queryKey: ['household_members', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const { data, error } = await supabase
        .from('household_members')
        .select('user_id, role, joined_at, profiles(full_name)')
        .eq('household_id', householdId)
        .order('joined_at', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        user_id: row.user_id,
        full_name: (row.profiles as { full_name: string | null } | null)?.full_name ?? null,
        role: row.role as MemberRole,
        joined_at: row.joined_at,
      }));
    },
    enabled: !!householdId,
  });
}

/** Fetch pending invites for the given household (via the safe view). */
export function usePendingInvites(householdId: string | undefined) {
  return useQuery({
    queryKey: ['pending_invites', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const { data, error } = await supabase
        .from('household_invites_view')
        .select('id, invited_email, role, invited_by_name, created_at, expires_at, status')
        .eq('household_id', householdId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as PendingInvite[];
    },
    enabled: !!householdId,
  });
}

/** Fetch pet count for the given household. */
export function useHouseholdPetCount(householdId: string | undefined) {
  return useQuery({
    queryKey: ['household_pet_count', householdId],
    queryFn: async () => {
      if (!householdId) return 0;
      const { count, error } = await supabase
        .from('pets')
        .select('id', { count: 'exact', head: true })
        .eq('household_id', householdId)
        .eq('status', 'active');
      if (error) throw error;
      return count ?? 0;
    },
    enabled: !!householdId,
  });
}

/** Create an invite and return the raw token. */
export function useCreateInvite(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ role = 'member', email }: { role?: string; email?: string }) => {
      if (!householdId) throw new Error('No household');
      const { data, error } = await supabase.rpc('create_invite', {
        p_household_id: householdId,
        p_role: role,
        ...(email ? { p_email: email } : {}),
      });
      if (error) throw error;
      return data as string; // raw token
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending_invites', householdId] });
    },
  });
}

/** Revoke a pending invite by ID. */
export function useRevokeInvite(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) => {
      const { error } = await supabase.rpc('revoke_invite', { p_invite_id: inviteId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending_invites', householdId] });
    },
  });
}

/** Change a member's role. */
export function useChangeMemberRole(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ targetUserId, newRole }: { targetUserId: string; newRole: string }) => {
      if (!householdId) throw new Error('No household');
      const { error } = await supabase.rpc('change_member_role', {
        p_household_id: householdId,
        p_target_user: targetUserId,
        p_new_role: newRole,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household_members', householdId] });
    },
  });
}

/** Remove a member from the household. */
export function useRemoveMember(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (targetUserId: string) => {
      if (!householdId) throw new Error('No household');
      const { error } = await supabase.rpc('remove_member', {
        p_household_id: householdId,
        p_target_user: targetUserId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household_members', householdId] });
    },
  });
}

/** Leave the household. */
export function useLeaveHousehold(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!householdId) throw new Error('No household');
      const { error } = await supabase.rpc('leave_household', {
        p_household_id: householdId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household'] });
      queryClient.invalidateQueries({ queryKey: ['household_members', householdId] });
    },
  });
}

/** Transfer ownership to another member. */
export function useTransferOwnership(householdId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newOwnerId: string) => {
      if (!householdId) throw new Error('No household');
      const { error } = await supabase.rpc('transfer_ownership', {
        p_household_id: householdId,
        p_new_owner: newOwnerId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household_members', householdId] });
    },
  });
}

/** Share an invite link via the native share sheet. */
export async function shareInviteLink(token: string) {
  const link = `pawdock://invite/${token}`;
  try {
    await Share.share({ message: `Join my household on Pawdock: ${link}` });
  } catch {
    // User cancelled or sharing not available
  }
}
