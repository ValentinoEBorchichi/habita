import { Stack } from 'expo-router';

/**
 * Citizen stack: the bottom-tabs group plus the detail/profile screens that
 * push over the tabs (AlertDetail is shared from map · alerts · history — §4.2).
 */
export default function CitizenLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="alert/[id]" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="profile/settings" />
      <Stack.Screen name="profile/history" />
    </Stack>
  );
}
