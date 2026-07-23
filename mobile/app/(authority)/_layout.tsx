import { Stack } from 'expo-router';

// Stack de autoridad: el grupo de pestañas más la pantalla de detalle operativo.
// El detalle va en la ruta literal `authority/alert/[id]` para que el deep link no
// choque con la ruta `/alert/[id]` del ciudadano.
export default function AuthorityLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="authority/alert/[id]" />
      <Stack.Screen name="authority/categories" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
