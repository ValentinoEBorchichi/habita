import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { queryClient } from '@/lib/queryClient';
import { ThemeProvider } from '@/theme/ThemeProvider';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthProvider>
            <ThemeProvider>
              <StatusBar style="auto" />
              <RootNavigator />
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

    // Guests may navigate into the auth screens to sign in or register.
    if (role === 'anonymous' && onAuth) return;

    const targetGroup = role === 'authority' ? '(authority)' : '(citizen)';
    if (current !== targetGroup) {
      router.replace(role === 'authority' ? '/(authority)' : '/(citizen)');
    }
  }, [isLoading, role, segments, router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
