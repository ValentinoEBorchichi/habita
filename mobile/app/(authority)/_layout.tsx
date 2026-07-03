import { Stack } from 'expo-router';

/**
 * Authority stack: the 4-tab group plus the operational detail screen.
 * The detail lives at the literal path `authority/alert/[id]` so the deep link
 * `habita://authority/alert/{id}` resolves without colliding with the citizen
 * `/alert/[id]` route (route groups are transparent in the URL).
 */
export default function AuthorityLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="authority/alert/[id]" />
      <Stack.Screen name="authority/categories" />
    </Stack>
  );
}
