import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError } from '@/components/screens';
import { Button, Card, EmptyState, Icon, Skeleton, Typography } from '@/components/ui';
import type { IconKey } from '@/constants/icons';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export default function CitizenProfileScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { isAnonymous, signOut } = useAuth();
  const profile = useProfile();

  // Anonymous: no profile tab content — invite to register (sitemap: Perfil [registrado]).
  if (isAnonymous) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={styles.center}>
          <EmptyState
            icon="profile"
            title="Creá tu cuenta"
            message="Registrate para validar alertas, seguirlas y ver tu reputación."
            actionLabel="Crear cuenta"
            onAction={() => router.push('/(auth)/register')}
          />
          <View style={{ paddingHorizontal: spacing.xl, marginTop: spacing.sm }}>
            <Button title="Ya tengo cuenta" variant="tertiary" onPress={() => router.push('/(auth)/login')} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (profile.status === 'pending') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width={88} height={88} radius={44} />
          <Skeleton width="50%" height={20} />
          <Skeleton width="80%" height={14} />
          <Skeleton width="100%" height={80} />
        </View>
      </SafeAreaView>
    );
  }

  if (profile.status === 'error') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <ScreenError error={profile.error} onRetry={() => profile.refetch()} />
      </SafeAreaView>
    );
  }

  const user = profile.data;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        {/* Header: avatar + name + zone */}
        <View style={styles.header}>
          <View style={[styles.avatar, { backgroundColor: colors.primary100 }]}>
            <Typography variant="h1" colorValue={colors.primary500}>
              {user.displayName.charAt(0).toUpperCase()}
            </Typography>
          </View>
          <View style={{ flex: 1 }}>
            <Typography variant="h2">{user.displayName}</Typography>
            <Typography variant="body" color="secondary">
              {user.zone ?? 'Sin zona definida'}
            </Typography>
          </View>
          <Button variant="icon" icon="edit" onPress={() => router.push('/profile/edit')} accessibilityLabel="Editar perfil" />
        </View>

        {/* Reputation card */}
        <Card>
          <View style={styles.repRow}>
            <Icon name="reputation" size={24} color={colors.warning} />
            <View style={{ flex: 1 }}>
              <Typography variant="h3">{user.reputationPoints} puntos</Typography>
              <Typography variant="caption" color="secondary">
                Reputación de vecino
              </Typography>
            </View>
          </View>
        </Card>

        {/* Settings list */}
        <View style={{ gap: 2 }}>
          <SettingRow icon="time" label="Mis reportes" onPress={() => router.push('/profile/history')} />
          <SettingRow icon="settings" label="Configuración y radio de avisos" onPress={() => router.push('/profile/edit')} />
          <SettingRow
            icon="notifications"
            label={`Radio de notificaciones: ${(user.notificationRadiusMeters / 1000).toFixed(1)} km`}
            onPress={() => router.push('/profile/edit')}
          />
        </View>

        <Button title="Cerrar sesión" variant="secondary" iconLeft="logout" onPress={() => signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ icon, label, onPress }: { icon: IconKey; label: string; onPress: () => void }) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.settingRow,
        { backgroundColor: colors.surface, borderColor: colors.border, padding: spacing.md, opacity: pressed ? 0.95 : 1 },
      ]}
    >
      <Icon name={icon} size={20} color={colors.primary500} />
      <Typography variant="bodyMed" style={{ flex: 1 }}>
        {label}
      </Typography>
      <Icon name="forward" size={20} color={colors.textDisabled} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  repRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
