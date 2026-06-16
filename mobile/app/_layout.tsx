import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/ui';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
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

// Routes to (citizen) or (authority) by role once the profile is loaded.
function RootNavigator() {
  const { isLoading, role } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !role) return;

    const current = segments[0];
    const onAuth = current === '(auth)';
    // Dev-only design-system preview; never auto-redirect away from it.
    const onKitchenSink = current === 'kitchen-sink';
    if (onKitchenSink) return;

    // Guests may navigate into the auth screens to sign in or register.
    if (role === 'anonymous' && onAuth) return;

    const targetGroup = role === 'authority' ? '(authority)' : '(citizen)';
    if (current !== targetGroup) {
      router.replace(role === 'authority' ? '/(authority)' : '/(citizen)');
    }
  }, [isLoading, role, segments, router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
