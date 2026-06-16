import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError, ScreenHeader } from '@/components/screens';
import { Button, FilterChip, Input, Skeleton, Typography, useToast } from '@/components/ui';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile';
import type { UserMe } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const RADIUS_PRESETS = [1000, 2000, 3000, 5000];

export default function ProfileEditScreen() {
  const { colors, spacing } = useTheme();
  const profile = useProfile();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScreenHeader title="Editar perfil" />

      {profile.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width="100%" height={56} />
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
  const { spacing } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const categories = useCategories();
  const update = useUpdateProfile();

  const [displayName, setDisplayName] = useState(initial.displayName);
  const [zone, setZone] = useState(initial.zone ?? '');
  const [radius, setRadius] = useState(initial.notificationRadiusMeters);
  const [faunaPrefs, setFaunaPrefs] = useState<number[]>([]);

  const onSave = () => {
    update.mutate(
      { displayName, zone: zone || null, notificationRadiusMeters: radius },
      {
        onSuccess: () => {
          toast.show({ tone: 'success', message: 'Perfil actualizado.' });
          router.back();
        },
        onError: () => toast.show({ tone: 'danger', message: 'No se pudieron guardar los cambios.' }),
      },
    );
  };

  const toggleFauna = (id: number) =>
    setFaunaPrefs((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
      <Input label="Nombre" value={displayName} onChangeText={setDisplayName} placeholder="Tu nombre" />
      <Input label="Zona de residencia" value={zone} onChangeText={setZone} placeholder="Ej. Villa Ángela" />

      <View style={{ gap: spacing.sm }}>
        <Typography variant="label" color="secondary">
          Radio de notificaciones
        </Typography>
        <View style={styles.chips}>
          {RADIUS_PRESETS.map((r) => (
            <FilterChip
              key={r}
              label={`${(r / 1000).toFixed(r % 1000 === 0 ? 0 : 1)} km`}
              selected={radius === r}
              onPress={() => setRadius(r)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Typography variant="label" color="secondary">
          Fauna a notificar
        </Typography>
        <View style={styles.chips}>
          {(categories.data ?? []).map((c) => (
            <FilterChip
              key={c.id}
              label={c.name}
              selected={faunaPrefs.includes(c.id)}
              onPress={() => toggleFauna(c.id)}
            />
          ))}
        </View>
      </View>

      <Button title="Guardar cambios" onPress={onSave} loading={update.isPending} fullWidth />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
