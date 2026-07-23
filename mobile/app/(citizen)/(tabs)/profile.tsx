import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError } from '@/components/screens';
import { Banner, Button, Card, EmptyState, Icon, Skeleton, Typography } from '@/components/ui';
import type { IconKey } from '@/constants/icons';
import { useAuth } from '@/features/auth/AuthProvider';
import { usePushRegistration } from '@/features/notifications/PushRegistrationProvider';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { getReputation } from '@/features/profile/reputation';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export default function CitizenProfileScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { isAnonymous, signOut } = useAuth();
  const profile = useProfile();
  const push = usePushRegistration();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Anónimo: sin contenido de perfil; se invita a registrarse.
  if (isAnonymous) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={styles.center}>
          <EmptyState
            icon="profile"
            title="Creá tu cuenta"
            message="Registrate para validar reportes, seguirlos y ver tu reputación."
            actionLabel="Crear cuenta"
            onAction={() => router.push('/(auth)/register')}
          />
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
        {push.status === 'denied' && !bannerDismissed ? (
          <Banner
            tone="info"
            icon="notifications"
            title="Notificaciones desactivadas"
            message="No te vamos a avisar cuando cambie el estado de tus reportes."
            onClose={() => setBannerDismissed(true)}
          />
        ) : null}

        {/* Encabezado: avatar + nombre + zona */}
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

        {/* Reputación: nivel + progreso al siguiente */}
        <ReputationCard points={user.reputationPoints} />

        {/* Lista de accesos: Mis reportes + Configuración */}
        <View style={{ gap: 2 }}>
          <SettingRow icon="time" label="Mis reportes" onPress={() => router.push('/profile/history')} />
          <SettingRow icon="notifications" label="Notificaciones" onPress={() => router.push('/notifications')} />
          <SettingRow icon="settings" label="Configuración" onPress={() => router.push('/profile/settings')} />
        </View>

        <Button title="Cerrar sesión" variant="secondary" iconLeft="logout" onPress={() => signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}

function ReputationCard({ points }: { points: number }) {
  const { colors, radius, spacing } = useTheme();
  const rep = getReputation(points);

  return (
    <Card>
      <View style={styles.repHeader}>
        <Typography variant="h3">Reputación</Typography>
        <View style={[styles.levelBadge, { backgroundColor: colors.success + '1F', borderColor: colors.success + '4D' }]}>
          <Icon name="reputation" size={12} color={colors.success} />
          <Typography variant="label" colorValue={colors.success}>
            {rep.level.name}
          </Typography>
        </View>
      </View>

      <View style={[styles.repHeader, { marginTop: spacing.xs }]}>
        <Typography variant="caption" color="secondary">
          {rep.points} puntos
        </Typography>
        <Typography variant="caption" color="secondary">
          {rep.next ? `Próximo: ${rep.next.name} (${rep.next.min})` : 'Nivel máximo'}
        </Typography>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceVar, borderRadius: radius.full, marginTop: spacing.sm }]}>
        <View
          style={{
            width: `${Math.round(rep.progress * 100)}%`,
            height: '100%',
            backgroundColor: colors.primary500,
            borderRadius: radius.full,
          }}
        />
      </View>
    </Card>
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
  repHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  track: { height: 8, overflow: 'hidden' },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
