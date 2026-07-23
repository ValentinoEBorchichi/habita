import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/ui';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { useNotificationResponseHandler } from '@/features/notifications/hooks/useNotificationResponseHandler';
import { PushRegistrationProvider } from '@/features/notifications/PushRegistrationProvider';
import { loadOnboardingSeen } from '@/features/onboarding/storage';
import { queryClient } from '@/lib/queryClient';
import { useAppFonts } from '@/theme/fonts';
import { ThemeProvider } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();

  const onReady = useCallback(async () => {
    if (fontsLoaded || fontError) await SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    void onReady();
  }, [onReady]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthProvider>
            <ThemeProvider>
              <PushRegistrationProvider>
                <ToastProvider>
                  <StatusBar style="auto" />
                  <ErrorBoundary>
                    <RootNavigator />
                  </ErrorBoundary>
                </ToastProvider>
              </PushRegistrationProvider>
            </ThemeProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

// Enruta a onboarding / (citizen) / (authority) una vez cargado el perfil.
function RootNavigator() {
  const { isLoading, role } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [bootChecked, setBootChecked] = useState(false);
  useNotificationResponseHandler();

  // Carga el flag de onboarding una vez antes de decidir la navegación.
  useEffect(() => {
    void loadOnboardingSeen().finally(() => setBootChecked(true));
  }, []);

  useEffect(() => {
    if (isLoading || !bootChecked) return;

    const current = segments[0];
    // Vista de prueba del sistema de diseño; nunca redirigir desde ahí (solo en dev — en
    // release la pantalla se auto-redirige, ver app/kitchen-sink.tsx).
    if (current === 'kitchen-sink' && __DEV__) return;

    // Sin sesión → flujo de entrada. El usuario elige en el onboarding; las pantallas
    // de auth también son accesibles desde ahí.
    if (!role) {
      if (current !== 'onboarding' && current !== '(auth)') router.replace('/onboarding');
      return;
    }

    // Autenticado/invitado: nunca mostrar onboarding. Los invitados pueden abrir (auth).
    if (role === 'anonymous' && current === '(auth)') return;

    const targetGroup = role === 'authority' ? '(authority)' : '(citizen)';
    if (current !== targetGroup) {
      router.replace(role === 'authority' ? '/(authority)/(tabs)' : '/(citizen)/(tabs)');
    }
  }, [isLoading, role, segments, router, bootChecked]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
