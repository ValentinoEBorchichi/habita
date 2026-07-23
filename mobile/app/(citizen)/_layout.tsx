import { Stack } from 'expo-router';

// Stack del ciudadano: el grupo de pestañas más las pantallas de detalle/perfil
// que se apilan por encima.
export default function CitizenLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="alert/[id]" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="profile/settings" />
      <Stack.Screen name="profile/history" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
