import { View, ScrollView, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, RotateCcw } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Text, Avatar, ListRow } from '../../src/ui';
import { supabase } from '../../src/lib/supabase';
import { useOnboardingStore } from '../../src/features/onboarding/onboardingStore';
import { useHousehold, useCurrentUserId } from '../../src/features/today/useTodayTasks';
import {
  useHouseholdMembers,
  usePendingInvites,
  useHouseholdPetCount,
  useCreateInvite,
  useRevokeInvite,
  useChangeMemberRole,
  useRemoveMember,
  useLeaveHousehold,
  shareInviteLink,
  type MemberRole,
} from '../../src/features/household/useHouseholdData';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function roleLabel(role: MemberRole) {
  if (role === 'owner') return 'Owner';
  if (role === 'admin') return 'Admin';
  return 'Member';
}

function daysAgo(isoString: string) {
  const diff = Date.now() - new Date(isoString).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function HouseholdScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const resetOnboarding = useOnboardingStore((s) => s.reset);

  const { data: household } = useHousehold();
  const { data: currentUserId } = useCurrentUserId();
  const householdId = household?.id;

  const { data: members = [], isLoading: membersLoading } = useHouseholdMembers(householdId);
  const { data: pendingInvites = [] } = usePendingInvites(householdId);
  const { data: petCount = 0 } = useHouseholdPetCount(householdId);

  const createInvite = useCreateInvite(householdId);
  const revokeInvite = useRevokeInvite(householdId);
  const changeMemberRole = useChangeMemberRole(householdId);
  const removeMember = useRemoveMember(householdId);
  const leaveHousehold = useLeaveHousehold(householdId);

  const myMember = members.find((m) => m.user_id === currentUserId);
  const myRole = myMember?.role;
  const canManageMembers = myRole === 'owner' || myRole === 'admin';

  // ─── Actions ───────────────────────────────────────────────────────────────

  async function handleInviteSomeone() {
    try {
      const token = await createInvite.mutateAsync({ role: 'member' });
      await shareInviteLink(token);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not create invite.';
      Alert.alert('Invite failed', friendlyError(msg));
    }
  }

  function handleResendInvite(inviteId: string) {
    // Revoke the old invite and create a fresh one to resend.
    Alert.alert('Resend invite', 'This creates a new invite link and revokes the old one.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resend',
        onPress: async () => {
          try {
            await revokeInvite.mutateAsync(inviteId);
            const token = await createInvite.mutateAsync({ role: 'member' });
            await shareInviteLink(token);
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Could not resend invite.';
            Alert.alert('Resend failed', friendlyError(msg));
          }
        },
      },
    ]);
  }

  function handleMemberPress(userId: string, name: string | null, role: MemberRole) {
    if (!canManageMembers || userId === currentUserId) return;
    if (role === 'owner') return; // cannot touch the owner

    const displayName = name ?? 'this person';
    const actions: { text: string; onPress: () => void; style?: 'destructive' | 'cancel' }[] = [];

    if (myRole === 'owner') {
      if (role === 'member') {
        actions.push({
          text: 'Make admin',
          onPress: () => changeMemberRole.mutate({ targetUserId: userId, newRole: 'admin' }),
        });
      }
      if (role === 'admin') {
        actions.push({
          text: 'Make member',
          onPress: () => changeMemberRole.mutate({ targetUserId: userId, newRole: 'member' }),
        });
      }
    }

    if (myRole === 'owner' || (myRole === 'admin' && role === 'member')) {
      actions.push({
        text: `Remove ${displayName}`,
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            `Remove ${displayName}?`,
            'Their care logs will stay. They can be re-invited later.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: () => removeMember.mutate(userId),
              },
            ],
          ),
      });
    }

    if (actions.length === 0) return;

    Alert.alert(name ?? 'Member', undefined, [
      ...actions,
      { text: 'Cancel', style: 'cancel', onPress: () => {} },
    ]);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
  }

  async function handleLeaveHousehold() {
    if (myRole === 'owner') {
      Alert.alert(
        'You are the owner',
        'Transfer ownership to someone else before leaving.',
        [{ text: 'OK' }],
      );
      return;
    }
    Alert.alert(
      'Leave household?',
      'You can be re-invited later. Your care logs will stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveHousehold.mutateAsync();
              router.replace('/(tabs)/today');
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'Could not leave household.';
              Alert.alert('Error', friendlyError(msg));
            }
          },
        },
      ],
    );
  }

  function handleResetOnboarding() {
    Alert.alert(
      'Reset onboarding',
      'This clears the local onboarding state and returns you to Add Pet.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetOnboarding();
            router.replace('/(onboarding)/add-pet');
          },
        },
      ],
    );
  }

  // ─── Styles ────────────────────────────────────────────────────────────────

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surfaceRaised,
      borderRadius: radius.lg,
      borderColor: colors.border,
    },
  ];
  const divider = <View style={[styles.divider, { backgroundColor: colors.border }]} />;

  const memberCount = members.length;
  const subtitle = `${memberCount} ${memberCount === 1 ? 'person' : 'people'} · ${petCount} ${petCount === 1 ? 'pet' : 'pets'}`;

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceMuted }} edges={['top']}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
        <Text variant="title" style={styles.heading}>
          {household?.name ?? 'Household'}
        </Text>
        <Text variant="caption" color="inkMuted" style={{ marginBottom: spacing[4] }}>
          {subtitle}
        </Text>

        {/* Members + pending invites */}
        <View style={cardStyle}>
          {membersLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            members.map((member, idx) => (
              <View key={member.user_id}>
                {idx > 0 && divider}
                <TouchableOpacity
                  style={styles.memberRow}
                  activeOpacity={canManageMembers && member.user_id !== currentUserId && member.role !== 'owner' ? 0.6 : 1}
                  onPress={() =>
                    handleMemberPress(member.user_id, member.full_name, member.role)
                  }
                  accessible
                  accessibilityLabel={`${member.full_name ?? 'Member'}, ${roleLabel(member.role)}`}
                  accessibilityRole="button"
                >
                  <Avatar name={member.full_name ?? '?'} size={36} />
                  <Text variant="body" style={{ flex: 1 }}>
                    {member.full_name ?? 'Unknown'}
                    {member.user_id === currentUserId ? ' (you)' : ''}
                  </Text>
                  <Text variant="caption" color="inkMuted">
                    {roleLabel(member.role)}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Pending invites */}
          {pendingInvites.map((invite, idx) => (
            <View key={invite.id}>
              {(members.length > 0 || idx > 0) && divider}
              <View style={styles.memberRow}>
                {/* Dashed circle avatar */}
                <View
                  style={[
                    styles.pendingAvatar,
                    { borderColor: colors.border },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="body">
                    {invite.invited_email ?? 'Link invite'}
                  </Text>
                  <Text variant="caption" color="inkMuted">
                    Invite pending · sent {daysAgo(invite.created_at)}
                  </Text>
                </View>
                {canManageMembers && (
                  <TouchableOpacity
                    onPress={() => handleResendInvite(invite.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Resend invite"
                    accessibilityRole="button"
                  >
                    <Text variant="label" color="brand">
                      Resend
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Invite buttons */}
        {canManageMembers && (
          <View style={[styles.inviteRow, { marginTop: spacing[3] }]}>
            <TouchableOpacity
              style={[
                styles.inviteBtn,
                styles.inviteBtnPrimary,
                { backgroundColor: colors.brand, borderRadius: radius.md },
              ]}
              onPress={handleInviteSomeone}
              disabled={createInvite.isPending}
              accessibilityLabel="Invite someone"
              accessibilityRole="button"
            >
              {createInvite.isPending ? (
                <ActivityIndicator color={colors.onBrand} />
              ) : (
                <Text variant="label" color="onBrand">
                  Invite someone
                </Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.inviteBtn,
                styles.inviteBtnSecondary,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceRaised,
                },
              ]}
              onPress={() =>
                Alert.alert('Coming soon', 'Sitter access is available on Pawdock Plus.')
              }
              accessibilityLabel="Add a sitter"
              accessibilityRole="button"
            >
              <Text variant="label">Add a sitter</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Settings card */}
        <View style={[cardStyle, { marginTop: spacing[4] }]}>
          <ListRow
            title="Notifications"
            right={<Text variant="caption" color="inkMuted">Quiet 10pm–7am</Text>}
          />
          {divider}
          <ListRow
            title="Units and time zone"
            right={
              <Text variant="caption" color="inkMuted">
                kg · {household?.timezone ?? 'UTC'}
              </Text>
            }
          />
          {divider}
          <ListRow title="Export all data" />
          {divider}
          <ListRow
            title="Sign out"
            left={<LogOut size={18} color={colors.danger} strokeWidth={1.75} />}
            onPress={() =>
              Alert.alert(
                'Sign out',
                'You will need to sign in again to access your household.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign out', style: 'destructive', onPress: handleSignOut },
                ],
              )
            }
            titleColor="danger"
          />
          {divider}
          <ListRow
            title="Leave or delete account"
            titleColor="danger"
            onPress={handleLeaveHousehold}
          />
        </View>

        {/* Dev-only section */}
        {__DEV__ && (
          <View style={[cardStyle, { marginTop: spacing[6] }]}>
            <ListRow
              title="Reset onboarding"
              subtitle="Dev only — clears onboarding state and goes to Add Pet"
              left={<RotateCcw size={18} color={colors.warning} strokeWidth={1.75} />}
              onPress={handleResetOnboarding}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function friendlyError(msg: string): string {
  if (msg.includes('sole_owner')) return 'Transfer ownership before leaving.';
  if (msg.includes('free_plan_limit')) return 'Upgrade to Plus to invite more members.';
  if (msg.includes('permission denied')) return 'You don\u2019t have permission to do that.';
  return msg;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 40,
  },
  heading: {
    marginBottom: 4,
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    minHeight: 56,
  },
  pendingAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  loadingRow: {
    padding: 24,
    alignItems: 'center',
  },
  inviteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  inviteBtn: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteBtnPrimary: {},
  inviteBtnSecondary: {
    borderWidth: 1,
  },
});
