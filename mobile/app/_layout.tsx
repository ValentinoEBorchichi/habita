import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/ui';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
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
              <ToastProvider>
                <StatusBar style="auto" />
                <RootNavigator />
              </ToastProvider>
            </ThemeProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

// Routes to onboarding / (citizen) / (authority) once the profile is loaded.
function RootNavigator() {
  const { isLoading, role } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [bootChecked, setBootChecked] = useState(false);

  // Load the persisted onboarding flag once before gating navigation.
  useEffect(() => {
    void loadOnboardingSeen().finally(() => setBootChecked(true));
  }, []);

  useEffect(() => {
    if (isLoading || !bootChecked) return;

    const current = segments[0];
    // Dev-only design-system preview; never auto-redirect away from it.
    if (current === 'kitchen-sink') return;

    // No session → entry flow. The user decides at onboarding A4 ("Reportar sin
    // cuenta" / "Crear cuenta"); auth screens are reachable from there too.
    if (!role) {
      if (current !== 'onboarding' && current !== '(auth)') router.replace('/onboarding');
      return;
    }

    // Authenticated/guest: never show onboarding. Guests may still open (auth).
    if (role === 'anonymous' && current === '(auth)') return;

    const targetGroup = role === 'authority' ? '(authority)' : '(citizen)';
    if (current !== targetGroup) {
      router.replace(role === 'authority' ? '/(authority)/(tabs)' : '/(citizen)/(tabs)');
    }
  }, [isLoading, role, segments, router, bootChecked]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
