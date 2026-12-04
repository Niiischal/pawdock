import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { CheckSquare, PawPrint, Inbox, Home, Plus } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useHousehold } from '../../src/features/today/useTodayTasks';
import { useRealtimeSync } from '../../src/features/today/useRealtimeSync';

function AddButton() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <TouchableOpacity
      onPress={() => {
        // Placeholder: will open add-pet / quick-add sheet in later sprint
        router.push('/(onboarding)/add-pet');
      }}
      style={[styles.addBtn, { backgroundColor: colors.brand }]}
      accessibilityLabel="Add"
    >
      <Plus size={24} color={colors.onBrand} strokeWidth={2} />
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { data: household } = useHousehold();
  useRealtimeSync(household?.id ?? null);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarLabelStyle: { fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <CheckSquare size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="pets"
        options={{
          title: 'Pets',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <PawPrint size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          tabBarButton: () => (
            <View style={styles.addBtnWrap}>
              <AddButton />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <Inbox size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="household"
        options={{
          title: 'Household',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <Home size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addBtnWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
