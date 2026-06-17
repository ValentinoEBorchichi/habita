import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError, ScreenHeader } from '@/components/screens';
import { Button, Input, Skeleton, Typography, useToast } from '@/components/ui';
import { useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile';
import type { UserMe } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

export default function ProfileEditScreen() {
  const { colors, spacing } = useTheme();
  const profile = useProfile();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScreenHeader title="Editar perfil" />

      {profile.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width={96} height={96} radius={48} />
          <Skeleton width="100%" height={56} />
          <Skeleton width="100%" height={56} />
        </View>
      ) : profile.status === 'error' ? (
        <ScreenError error={profile.error} onRetry={() => profile.refetch()} />
      ) : (
        // Mounting the form only once data exists lets useState seed straight
        // from the profile — no setState-in-effect hydration needed.
        <EditForm initial={profile.data} />
      )}
    </SafeAreaView>
  );
}

function EditForm({ initial }: { initial: UserMe }) {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const update = useUpdateProfile();

  const [displayName, setDisplayName] = useState(initial.displayName);
  const [zone, setZone] = useState(initial.zone ?? '');

  const onSave = () => {
    update.mutate(
      { displayName, zone: zone || null },
      {
        onSuccess: () => {
          toast.show({ tone: 'success', message: 'Perfil actualizado.' });
          router.back();
        },
        onError: () => toast.show({ tone: 'danger', message: 'No se pudieron guardar los cambios.' }),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
      {/* Avatar + cambiar foto (subida real = Fase 6) */}
      <View style={styles.avatarBlock}>
        <View style={[styles.avatar, { backgroundColor: colors.primary100 }]}>
          <Typography variant="h1" colorValue={colors.primary500}>
            {displayName.charAt(0).toUpperCase() || '?'}
          </Typography>
        </View>
        <Pressable
          onPress={() => toast.show({ tone: 'info', message: 'Cambiar foto llega en la próxima fase.' })}
          accessibilityRole="button"
        >
          <Typography variant="bodyMed" colorValue={colors.primary500}>
            Cambiar foto
          </Typography>
        </Pressable>
      </View>

      <Input label="Nombre" value={displayName} onChangeText={setDisplayName} placeholder="Tu nombre" />
      <Input label="Zona / barrio" value={zone} onChangeText={setZone} placeholder="Ej. Barrio Belgrano" />

      <Button title="Guardar cambios" onPress={onSave} loading={update.isPending} fullWidth />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  avatarBlock: { alignItems: 'center', gap: 8 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
});
