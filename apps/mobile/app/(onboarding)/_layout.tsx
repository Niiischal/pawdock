import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* add-pet is always the entry point — disable swipe-back to prevent
          navigating back into the auth flow, which crashes expo-router. */}
      <Stack.Screen name="add-pet" options={{ gestureEnabled: false }} />
      <Stack.Screen name="routines" />
    </Stack>
  );
}
