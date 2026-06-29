import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, Share, StyleSheet, View } from 'react-native';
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
  Modal,
  SeverityBadge,
  Skeleton,
  StatusBadge,
  Typography,
  useToast,
} from '@/components/ui';
import { reputationLevelName } from '@/features/profile/reputation';
import { isNetworkError } from '@/lib/network';
import type { AlertStatus } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

import {
  useAlert,
  useDeleteAlert,
  useFollowAlert,
  useSetAlertStatus,
  useValidateAlert,
} from '../hooks/useAlerts';
import { useAlertRealtime } from '../hooks/useAlertRealtime';
import { formatDistance, timeAgo, toSeverity, toStatusKey } from '../mappers';
import type { AlertStatusKey } from '@/constants/badges';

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
 * Covers all §4.4 states: loading · loaded · unavailable · error · offline, and
 * the mockup variants E1 (anon) · E2 (registered) · E3 (ya validada) · I2 (op.).
 */
export function AlertDetailView({ id, variant, mode = 'registered' }: AlertDetailViewProps) {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const query = useAlert(id);
  // Live updates: keeps this detail's cache in sync via SignalR and signals status changes
  // (e.g. an authority changing the status) so the badge can play a brief highlight.
  const { statusPulseKey } = useAlertRealtime(id);

  const validate = useValidateAlert(id);
  const follow = useFollowAlert(id);
  const setStatus = useSetAlertStatus(id);
  const deleteAlert = useDeleteAlert(id);
  const [statusSheet, setStatusSheet] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const title = variant === 'authority' ? 'Detalle operativo' : 'Detalle de alerta';
  const alert = query.data;
  const offline = query.isError && isNetworkError(query.error) && !!alert;

  const shareAlert = () => {
    if (!alert) return;
    const path = variant === 'authority' ? `authority/alert/${alert.id}` : `alert/${alert.id}`;
    void Share.share({
      message: `Alerta de fauna: ${alert.categoryName} en ${alert.address}. Vía Habita habita://${path}`,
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

  // --- E4 · unavailable: marked false (citizen) ----------------------------
  if (variant === 'citizen' && alert.status === 'False') {
    return (
      <Screen title={title}>
        <EmptyState
          icon="reject"
          title="Esta alerta ya no está disponible"
          message="Fue marcada como falsa o resuelta."
          actionLabel="Volver al mapa"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/(citizen)/(tabs)'))}
        />
      </Screen>
    );
  }

  const isClosed = alert.status === 'Resolved' || alert.status === 'False';
  const heroHeight = variant === 'authority' ? 150 : 220;

  const onValidate = (vote: 'Confirm' | 'Reject') => {
    validate.mutate(vote, {
      onSuccess: () => toast.show({ tone: 'success', message: 'Gracias, registramos tu validación.' }),
      onError: () => toast.show({ tone: 'danger', message: 'No se pudo registrar tu validación.' }),
    });
  };

  const onFollow = () => {
    follow.mutate(alert.isFollowing, {
      onSuccess: () =>
        toast.show({ tone: 'success', message: alert.isFollowing ? 'Dejaste de seguir la alerta.' : 'Siguiendo la alerta.' }),
      onError: () => toast.show({ tone: 'danger', message: 'No se pudo actualizar el seguimiento.' }),
    });
  };

  const onConfirmDelete = () => {
    if (deleteAlert.isPending) return;
    deleteAlert.mutate(undefined, {
      onSuccess: () => {
        setConfirmDelete(false);
        toast.show({ tone: 'success', message: 'Eliminamos tu reporte.' });
        if (router.canGoBack()) router.back();
        else router.replace(variant === 'authority' ? '/(authority)/(tabs)' : '/(citizen)/(tabs)');
      },
      onError: () => {
        setConfirmDelete(false);
        toast.show({ tone: 'danger', message: 'No pudimos eliminar el reporte. Probá de nuevo.' });
      },
    });
  };

  return (
    <Screen title={title}>
      <ScrollView contentContainerStyle={[styles.body, { padding: spacing.md, gap: spacing.md }]}>
        {offline ? <OfflineNotice /> : null}

        {alert.photoUrl ? (
          <Image source={{ uri: alert.photoUrl }} style={[styles.photo, { height: heroHeight }]} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.photo, styles.noPhoto, { height: heroHeight, backgroundColor: colors.surfaceVar }]}>
            <Icon name="camera" size={32} color={colors.textDisabled} />
            <Typography variant="caption" color="secondary">
              Sin foto
            </Typography>
          </View>
        )}

        <View style={styles.badges}>
          <SeverityBadge level={toSeverity(alert.priority)} />
          <LiveStatusBadge statusKey={toStatusKey(alert.status)} pulseKey={statusPulseKey} />
        </View>

        <Typography variant="h1">{alert.categoryName}</Typography>

        <Card>
          <View style={styles.metaRow}>
            <Icon name="location" size={18} color={colors.primary500} />
            <View style={{ flex: 1 }}>
              <Typography variant="h3">{alert.address}</Typography>
              <Typography variant="caption" color="secondary">
                {alert.distanceMeters != null ? `a ${formatDistance(alert.distanceMeters)} · ` : ''}
                {timeAgo(alert.createdAt)}
              </Typography>
            </View>
          </View>
        </Card>

        {/* Reporter: level name (F14), not raw points */}
        <View style={styles.repRow}>
          <View style={[styles.avatar, { backgroundColor: colors.surfaceVar }]}>
            <Typography variant="bodyMed">{alert.reporterDisplayName.charAt(0).toUpperCase()}</Typography>
          </View>
          <Typography variant="caption" color="secondary" style={{ flex: 1 }}>
            {variant === 'authority' ? 'Reporter: ' : 'Reportado por Vecino · '}
            <Typography variant="caption" colorValue={colors.success}>
              {reputationLevelName(alert.reporterReputation)}
            </Typography>
          </Typography>
          <Typography variant="caption" color="secondary">
            {alert.confirmationsCount} confirmaciones
          </Typography>
        </View>

        {alert.description ? <Typography variant="body">{alert.description}</Typography> : null}

        {/* --- Actions (pushed to the bottom) --- */}
        <View style={styles.actions}>
          {variant === 'citizen' ? (
            <CitizenActions
              mode={mode}
              isMine={alert.isMine}
              hasValidated={alert.hasValidated}
              isClosed={isClosed}
              isFollowing={alert.isFollowing}
              validating={validate.isPending}
              following={follow.isPending}
              onConfirm={() => onValidate('Confirm')}
              onReject={() => onValidate('Reject')}
              onFollow={onFollow}
              onShare={shareAlert}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {isClosed ? (
                <Banner tone="info" title="Alerta cerrada" message="No se pueden cambiar estados de una alerta resuelta o falsa." />
              ) : (
                <>
                  <Button
                    title="+ Agregar nota interna"
                    variant="tertiary"
                    onPress={() => setStatusSheet(true)}
                    accessibilityLabel="Agregar nota interna"
                  />
                  <Button title="Cambiar estado" iconLeft="inProgress" onPress={() => setStatusSheet(true)} fullWidth />
                </>
              )}
            </View>
          )}

          {/* Eliminar reporte: visible solo si el server dice que el caller puede (dueño/guest/autoridad
              + Pending sin validaciones). Confirma con un Modal antes de ejecutar. */}
          {alert.canDelete ? (
            <View style={{ marginTop: spacing.sm }}>
              <Button
                title="Eliminar reporte"
                variant="destructive"
                iconLeft="delete"
                onPress={() => setConfirmDelete(true)}
                loading={deleteAlert.isPending}
                fullWidth
              />
            </View>
          ) : null}
        </View>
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
              onError: () => toast.show({ tone: 'danger', message: 'No se pudo actualizar. Se revirtió localmente.' }),
            },
          )
        }
      />

      <Modal
        visible={confirmDelete}
        title="¿Eliminar este reporte?"
        message="Esta acción no se puede deshacer. El reporte desaparecerá del mapa y de las listas."
        primaryAction={{ label: 'Eliminar', variant: 'destructive', onPress: onConfirmDelete }}
        secondaryAction={{ label: 'Cancelar', onPress: () => setConfirmDelete(false) }}
        onRequestClose={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

/** Citizen action block — E1 (anon) · E2 (registered) · E3 (ya validada). */
function CitizenActions({
  mode,
  isMine,
  hasValidated,
  isClosed,
  isFollowing,
  validating,
  following,
  onConfirm,
  onReject,
  onFollow,
  onShare,
}: {
  mode: CitizenMode;
  isMine: boolean;
  hasValidated: boolean;
  isClosed: boolean;
  isFollowing: boolean;
  validating: boolean;
  following: boolean;
  onConfirm: () => void;
  onReject: () => void;
  onFollow: () => void;
  onShare: () => void;
}) {
  const { colors, radius, spacing } = useTheme();

  const shareButton = (
    <Button title="Compartir" variant="secondary" iconLeft="share" onPress={onShare} fullWidth />
  );

  // E1 · anónimo: solo compartir.
  if (mode === 'anon') {
    return <View style={{ gap: spacing.sm }}>{shareButton}</View>;
  }

  // E3 · ya validada: tarjeta de confirmación + compartir.
  if (hasValidated) {
    return (
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.doneCard, { backgroundColor: colors.primary50, borderColor: colors.primary100, borderRadius: radius.md }]}>
          <Icon name="confirm" size={18} color={colors.primary500} />
          <Typography variant="bodyMed" colorValue={colors.primary700}>
            Ya confirmaste esta alerta
          </Typography>
        </View>
        {shareButton}
      </View>
    );
  }

  // E2 · registrado: prompt + confirmar/falsa + seguir + compartir.
  // Excepción: el propio reporter no puede validar su alerta (integridad de reputación);
  // en su lugar ve un aviso. Seguir/compartir siguen disponibles.
  return (
    <View style={{ gap: spacing.sm }}>
      {isMine ? (
        <View style={[styles.doneCard, { backgroundColor: colors.surfaceVar, borderColor: colors.border, borderRadius: radius.md }]}>
          <Icon name="info" size={18} color={colors.textSecondary} />
          <Typography variant="bodyMed" color="secondary">
            No podés validar tu propio reporte
          </Typography>
        </View>
      ) : !isClosed ? (
        <>
          <Typography variant="bodyMed">¿Seguís viendo al animal en el lugar?</Typography>
          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <Button title="Lo confirmé" iconLeft="confirm" onPress={onConfirm} loading={validating} fullWidth />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Es falsa" variant="destructive" iconLeft="reject" onPress={onReject} fullWidth />
            </View>
          </View>
        </>
      ) : null}
      <Button
        title={isFollowing ? 'Siguiendo' : 'Seguir alerta'}
        variant="secondary"
        iconLeft="follow"
        onPress={onFollow}
        loading={following}
      />
      {shareButton}
    </View>
  );
}

/**
 * StatusBadge that plays a brief scale/opacity pulse whenever `pulseKey` bumps (a live status
 * change arrived via SignalR). Subtle by design — no toast. The first render (pulseKey 0) is silent.
 */
function LiveStatusBadge({ statusKey, pulseKey }: { statusKey: AlertStatusKey; pulseKey: number }) {
  const [scale] = useState(() => new Animated.Value(1));
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.15, duration: 160, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [pulseKey, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <StatusBadge status={statusKey} />
    </Animated.View>
  );
}

// Thin wrapper so every state shares the same header + safe area.
function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title={title} />
      {children}
    </SafeAreaView>
  );
}

interface StatusChoice {
  status: AlertStatus;
  label: string;
  icon: 'inProgress' | 'resolved' | 'reject';
  /** A mandatory note/motive is required before saving (F17). */
  noteRequired?: boolean;
  noteLabel?: string;
}

const STATUS_CHOICES: StatusChoice[] = [
  { status: 'InProgress', label: 'En camino', icon: 'inProgress' },
  { status: 'Resolved', label: 'Resuelto', icon: 'resolved', noteRequired: true, noteLabel: 'Nota interna (obligatoria)' },
  { status: 'False', label: 'Falsa', icon: 'reject', noteRequired: true, noteLabel: 'Motivo (obligatorio)' },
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

  const choice = STATUS_CHOICES.find((c) => c.status === selected) ?? null;
  const noteRequired = !!choice?.noteRequired;
  const noteMissing = noteRequired && note.trim().length === 0;
  const canSubmit = !!selected && !noteMissing;

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Cambiar estado" heightRatio={0.7}>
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

        {/* Note: optional for "En camino", mandatory for "Resuelto" / "Falsa" (F17). */}
        <Input
          type="textarea"
          label={choice?.noteLabel ?? 'Nota interna (opcional)'}
          placeholder={
            selected === 'False' ? 'Motivo por el que es falsa…' : 'Detalle para el equipo…'
          }
          value={note}
          onChangeText={setNote}
          error={noteMissing ? 'Este campo es obligatorio para este estado.' : undefined}
        />

        <Button
          title="Guardar estado"
          onPress={() => selected && onSubmit(selected, note.trim() || undefined)}
          disabled={!canSubmit}
          loading={pending}
          fullWidth
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1 },
  photo: { width: '100%', borderRadius: 16 },
  noPhoto: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  badges: { flexDirection: 'row', gap: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  repRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actions: { marginTop: 'auto', paddingTop: 8 },
  actionRow: { flexDirection: 'row', gap: 12 },
  doneCard: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderWidth: 1 },
});
