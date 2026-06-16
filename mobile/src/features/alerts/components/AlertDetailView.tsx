import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError, ScreenHeader } from '@/components/screens';
import {
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  SeverityBadge,
  Skeleton,
  StatusBadge,
  Typography,
  useToast,
} from '@/components/ui';
import { isNetworkError } from '@/lib/network';
import type { AlertStatus } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

import { useAlert, useFollowAlert, useSetAlertStatus, useValidateAlert } from '../hooks/useAlerts';
import { formatDistance, timeAgo, toSeverity, toStatusKey } from '../mappers';

export type DetailVariant = 'citizen' | 'authority';
export type CitizenMode = 'anon' | 'registered';

export interface AlertDetailViewProps {
  id: string;
  variant: DetailVariant;
  /** Citizen action set: anon = share only, registered = validate/follow/share. */
  mode?: CitizenMode;
}

/**
 * Shared alert detail (§4.2). One component, actions adapted by `variant`/`mode`.
 * Covers all §4.4 states: loading · loaded · unavailable · error · offline.
 */
export function AlertDetailView({ id, variant, mode = 'registered' }: AlertDetailViewProps) {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const query = useAlert(id);

  const validate = useValidateAlert(id);
  const follow = useFollowAlert(id);
  const setStatus = useSetAlertStatus(id);
  const [statusSheet, setStatusSheet] = useState(false);

  const title = variant === 'authority' ? 'Detalle operativo' : 'Detalle de alerta';
  const alert = query.data;
  const offline = query.isError && isNetworkError(query.error) && !!alert;

  const shareAlert = () => {
    if (!alert) return;
    void Share.share({
      message: `Alerta de fauna: ${alert.categoryName} en ${alert.address}. Vía Habita habita://alert/${alert.id}`,
    });
  };

  // --- Loading: skeleton photo + text (§4.4) -------------------------------
  if (query.status === 'pending') {
    return (
      <Screen title={title}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width="100%" height={220} radius={16} />
          <Skeleton width="60%" height={20} />
          <Skeleton width="90%" height={14} />
          <Skeleton width="100%" height={80} />
        </View>
      </Screen>
    );
  }

  // --- Error (no cache): banner + reintentar -------------------------------
  if (query.status === 'error' && !alert) {
    return (
      <Screen title={title}>
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      </Screen>
    );
  }

  if (!alert) {
    return (
      <Screen title={title}>
        <EmptyState icon="alerts" title="Esta alerta ya no está disponible" />
      </Screen>
    );
  }

  // --- Empty/unavailable: deleted or marked false (citizen) ----------------
  const isClosed = alert.status === 'Resolved' || alert.status === 'False';
  if (variant === 'citizen' && alert.status === 'False') {
    return (
      <Screen title={title}>
        <EmptyState
          icon="reject"
          title="Esta alerta ya no está disponible"
          message="Fue marcada como falsa por la comunidad."
        />
      </Screen>
    );
  }

  const onValidate = (vote: 'Confirm' | 'Reject') => {
    if (mode === 'anon') {
      toast.show({ tone: 'info', message: 'Creá una cuenta para validar alertas.' });
      return;
    }
    validate.mutate(vote, {
      onSuccess: () => toast.show({ tone: 'success', message: 'Gracias, registramos tu validación.' }),
      onError: () => toast.show({ tone: 'danger', message: 'No se pudo registrar tu validación.' }),
    });
  };

  const onFollow = () => {
    follow.mutate(undefined, {
      onSuccess: () => toast.show({ tone: 'success', message: alert.isFollowing ? 'Dejaste de seguir la alerta.' : 'Siguiendo la alerta.' }),
      onError: () => toast.show({ tone: 'danger', message: 'No se pudo actualizar el seguimiento.' }),
    });
  };

  return (
    <Screen
      title={title}
      actionIcon={variant === 'citizen' ? 'share' : undefined}
      onAction={variant === 'citizen' ? shareAlert : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        {offline ? <OfflineNotice /> : null}

        {alert.photoUrl ? (
          <Image source={{ uri: alert.photoUrl }} style={styles.photo} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.photo, styles.noPhoto, { backgroundColor: colors.surfaceVar }]}>
            <Icon name="camera" size={32} color={colors.textDisabled} />
            <Typography variant="caption" color="secondary">
              Sin foto
            </Typography>
          </View>
        )}

        <View style={styles.badges}>
          <SeverityBadge level={toSeverity(alert.dangerLevel)} />
          <StatusBadge status={toStatusKey(alert.status)} />
        </View>

        <Typography variant="h1">{alert.categoryName}</Typography>

        <View style={styles.metaRow}>
          <Icon name="location" size={16} color={colors.textSecondary} />
          <Typography variant="body" color="secondary" style={{ flex: 1 }}>
            {alert.address}
          </Typography>
        </View>
        <View style={styles.metaRow}>
          <Icon name="time" size={16} color={colors.textSecondary} />
          <Typography variant="body" color="secondary">
            {timeAgo(alert.createdAt)}
            {alert.distanceMeters != null ? ` · ${formatDistance(alert.distanceMeters)}` : ''}
          </Typography>
        </View>

        {alert.description ? (
          <Typography variant="body">{alert.description}</Typography>
        ) : null}

        {/* Reporter + community validations */}
        <Card>
          <View style={styles.repRow}>
            <Icon name="reputation" size={20} color={colors.warning} />
            <Typography variant="bodyMed" style={{ flex: 1 }}>
              {alert.reporterDisplayName}
            </Typography>
            <Typography variant="caption" color="secondary">
              {alert.reporterReputation} pts
            </Typography>
          </View>
          <View style={[styles.repRow, { marginTop: spacing.sm }]}>
            <Icon name="confirm" size={18} color={colors.success} />
            <Typography variant="caption" color="secondary" style={{ flex: 1 }}>
              {alert.confirmationsCount} confirmaciones · {alert.falseCount} reportes de falsa
            </Typography>
          </View>
        </Card>

        {/* --- Actions by role --- */}
        {variant === 'citizen' ? (
          <View style={{ gap: spacing.sm }}>
            {mode === 'anon' ? (
              <Banner
                tone="info"
                title="Estás como invitado"
                message="Creá una cuenta para confirmar, marcar como falsa o seguir esta alerta."
              />
            ) : null}
            <View style={styles.actionRow}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Confirmar"
                  iconLeft="confirm"
                  onPress={() => onValidate('Confirm')}
                  loading={validate.isPending}
                  disabled={alert.hasValidated || isClosed}
                  fullWidth
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Es falsa"
                  variant="destructive"
                  iconLeft="reject"
                  onPress={() => onValidate('Reject')}
                  disabled={alert.hasValidated || isClosed}
                  fullWidth
                />
              </View>
            </View>
            <Button
              title={alert.isFollowing ? 'Siguiendo' : 'Seguir alerta'}
              variant="secondary"
              iconLeft="follow"
              onPress={onFollow}
              loading={follow.isPending}
              disabled={mode === 'anon'}
            />
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {isClosed ? (
              <Banner tone="info" title="Alerta cerrada" message="No se pueden cambiar estados de una alerta resuelta o falsa." />
            ) : (
              <Button title="Cambiar estado" iconLeft="inProgress" onPress={() => setStatusSheet(true)} />
            )}
          </View>
        )}
      </ScrollView>

      <ChangeStatusSheet
        visible={statusSheet}
        onClose={() => setStatusSheet(false)}
        pending={setStatus.isPending}
        onSubmit={(status, note) =>
          setStatus.mutate(
            { status, internalNote: note },
            {
              onSuccess: () => {
                toast.show({ tone: 'success', message: 'Estado actualizado.' });
                setStatusSheet(false);
              },
              onError: () =>
                toast.show({ tone: 'danger', message: 'No se pudo actualizar. Se revirtió localmente.' }),
            },
          )
        }
      />
    </Screen>
  );
}

// Thin wrapper so every state shares the same header + safe area.
function Screen({
  title,
  actionIcon,
  onAction,
  children,
}: {
  title: string;
  actionIcon?: 'share';
  onAction?: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={title} actionIcon={actionIcon} onAction={onAction} actionLabel="Compartir" />
      {children}
    </SafeAreaView>
  );
}

const STATUS_CHOICES: { status: AlertStatus; label: string; icon: 'inProgress' | 'resolved' | 'reject' }[] = [
  { status: 'InProgress', label: 'En camino', icon: 'inProgress' },
  { status: 'Resolved', label: 'Resuelto', icon: 'resolved' },
  { status: 'False', label: 'Falsa', icon: 'reject' },
];

function ChangeStatusSheet({
  visible,
  onClose,
  onSubmit,
  pending,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (status: AlertStatus, note?: string) => void;
  pending: boolean;
}) {
  const { spacing } = useTheme();
  const [selected, setSelected] = useState<AlertStatus | null>(null);
  const [note, setNote] = useState('');

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Cambiar estado" heightRatio={0.65}>
      <View style={{ gap: spacing.sm, paddingTop: spacing.sm }}>
        {STATUS_CHOICES.map((c) => (
          <Button
            key={c.status}
            title={c.label}
            iconLeft={c.icon}
            variant={selected === c.status ? 'primary' : 'secondary'}
            onPress={() => setSelected(c.status)}
            fullWidth
          />
        ))}
        <Input
          type="textarea"
          placeholder="Nota interna (opcional)"
          value={note}
          onChangeText={setNote}
        />
        <Button
          title="Guardar estado"
          onPress={() => selected && onSubmit(selected, note || undefined)}
          disabled={!selected}
          loading={pending}
          fullWidth
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220, borderRadius: 16 },
  noPhoto: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  badges: { flexDirection: 'row', gap: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  repRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionRow: { flexDirection: 'row', gap: 12 },
});
