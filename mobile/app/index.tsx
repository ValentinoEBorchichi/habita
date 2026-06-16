import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Banner, Button, Typography } from '@/components/ui';
import { env } from '@/lib/env';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';

// Landing route. The root layout redirects to (citizen) or (authority) by role
// once the session is resolved. If bootstrap finished without a session (backend
// unreachable), we show a retry instead of spinning forever.
export default function IndexScreen() {
  const { colors, spacing } = useTheme();
  const { isLoading, role, signInAsGuest } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const connectionFailed = !isLoading && !role;

  const retry = () => {
    setRetrying(true);
    signInAsGuest().finally(() => setRetrying(false));
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg, padding: spacing.lg }]}>
      <Typography variant="h1" colorValue={colors.primary500}>
        Habita
      </Typography>

      {connectionFailed ? (
        <View style={{ gap: spacing.md, width: '100%', maxWidth: 420 }}>
          <Banner
            tone="danger"
            title="No pudimos conectar con el servidor"
            message={`Verificá que el backend esté corriendo y que la URL sea correcta (${env.apiUrl}).`}
          />
          <Button title="Reintentar" iconLeft="inProgress" onPress={retry} loading={retrying} fullWidth />
        </View>
      ) : (
        <ActivityIndicator color={colors.primary500} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
