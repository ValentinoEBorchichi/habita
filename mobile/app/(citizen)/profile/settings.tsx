import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError, ScreenHeader } from '@/components/screens';
import { Button, Card, Icon, Skeleton, Slider, Typography, useToast } from '@/components/ui';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile';
import type { UserMe } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const MIN_RADIUS = 100;
const MAX_RADIUS = 5000;

function formatRadius(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 1)} km`;
}

/** Configuración (mockup G4 · F13): radio de avisos + tipos de fauna + privacidad. */
export default function SettingsScreen() {
  const { colors, spacing } = useTheme();
  const profile = useProfile();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScreenHeader title="Configuración" />
      {profile.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width="100%" height={96} />
          <Skeleton width="100%" height={140} />
        </View>
      ) : profile.status === 'error' ? (
        <ScreenError error={profile.error} onRetry={() => profile.refetch()} />
      ) : (
        <SettingsForm initial={profile.data} />
      )}
    </SafeAreaView>
  );
}

function SettingsForm({ initial }: { initial: UserMe }) {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const categories = useCategories();
  const update = useUpdateProfile();

  const [radius, setRadius] = useState(initial.notificationRadiusMeters);
  const [faunaPrefs, setFaunaPrefs] = useState<Record<number, boolean>>({});

  const toggleFauna = (id: number) => setFaunaPrefs((p) => ({ ...p, [id]: !(p[id] ?? true) }));

  const onSave = () => {
    update.mutate(
      { notificationRadiusMeters: radius },
      {
        onSuccess: () => {
          toast.show({ tone: 'success', message: 'Configuración guardada.' });
          router.back();
        },
        onError: () => toast.show({ tone: 'danger', message: 'No se pudo guardar la configuración.' }),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
      {/* Notificaciones · radio de avisos (slider 100 m – 5 km) */}
      <View style={{ gap: spacing.sm }}>
        <Typography variant="label" color="secondary">
          Notificaciones
        </Typography>
        <Card>
          <View style={styles.rowBetween}>
            <Typography variant="h3">Radio de avisos</Typography>
            <Typography variant="bodyMed" colorValue={colors.primary500}>
              {formatRadius(radius)}
            </Typography>
          </View>
          <View style={{ marginTop: spacing.sm }}>
            <Slider min={MIN_RADIUS} max={MAX_RADIUS} step={100} value={radius} onChange={setRadius} />
          </View>
          <View style={styles.rowBetween}>
            <Typography variant="caption" color="secondary">
              100 m
            </Typography>
            <Typography variant="caption" color="secondary">
              5 km
            </Typography>
          </View>
        </Card>
      </View>

      {/* Tipos de animal a notificar */}
      <View style={{ gap: spacing.sm }}>
        <Typography variant="label" color="secondary">
          Tipos de animal a notificar
        </Typography>
        <Card>
          <View style={{ gap: spacing.sm }}>
            {(categories.data ?? []).map((c) => {
              const on = faunaPrefs[c.id] ?? true;
              return (
                <View key={c.id} style={styles.rowBetween}>
                  <Typography variant="bodyMed">{c.name}</Typography>
                  <Switch
                    value={on}
                    onValueChange={() => toggleFauna(c.id)}
                    trackColor={{ true: colors.primary500, false: colors.surfaceVar }}
                    thumbColor={colors.surface}
                  />
                </View>
              );
            })}
          </View>
        </Card>
      </View>

      {/* Privacidad */}
      <Pressable
        onPress={() => toast.show({ tone: 'info', message: 'Ajustes de privacidad: próximamente.' })}
        accessibilityRole="button"
      >
        <Card>
          <View style={styles.rowBetween}>
            <Typography variant="bodyMed">Privacidad</Typography>
            <Icon name="forward" size={20} color={colors.textDisabled} />
          </View>
        </Card>
      </Pressable>

      <Button title="Guardar cambios" onPress={onSave} loading={update.isPending} fullWidth />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
