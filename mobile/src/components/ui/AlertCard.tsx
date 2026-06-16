import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { AlertStatusKey, SeverityLevel } from '@/constants/badges';
import { resolveCategoryIconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { Card } from './Card';
import { Icon } from './Icon';
import { SeverityBadge } from './SeverityBadge';
import { Skeleton } from './Skeleton';
import { StatusBadge } from './StatusBadge';
import { Typography } from './Typography';

export type AlertCardState = 'normal' | 'reciente' | 'propia' | 'resuelta' | 'skeleton';

export interface AlertCardProps {
  mode: 'citizen' | 'authority';
  category: string;
  categoryIconKey?: string;
  level: SeverityLevel;
  status: AlertStatusKey;
  timeAgo: string;
  distance?: string;
  address?: string;
  confirmations?: number;
  photoUrl?: string;
  state?: AlertCardState;
  onPress?: () => void;
}

/**
 * Primary list/preview representation of a fauna alert (Foundations §8).
 * Variants: citizen / authority · severity level · with/without photo.
 * States: normal · reciente (recent pulse accent) · propia · resuelta · skeleton.
 */
export function AlertCard({
  mode,
  category,
  categoryIconKey,
  level,
  status,
  timeAgo,
  distance,
  address,
  confirmations,
  photoUrl,
  state = 'normal',
  onPress,
}: AlertCardProps) {
  const { colors, radius, spacing } = useTheme();

  if (state === 'skeleton') {
    return (
      <Card>
        <View style={styles.row}>
          <Skeleton width={64} height={64} radius={radius.md} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="55%" height={14} />
            <Skeleton width="80%" height={12} />
            <Skeleton width="40%" height={12} />
          </View>
        </View>
      </Card>
    );
  }

  const isResolved = state === 'resuelta';
  const categoryIcon = resolveCategoryIconKey(categoryIconKey);

  return (
    <Card
      onPress={onPress}
      style={[
        state === 'reciente' && { borderColor: colors.primary500, borderWidth: 1.5 },
        isResolved && { opacity: 0.7 },
      ]}
    >
      <View style={styles.row}>
        {/* Media: photo when present, otherwise the category glyph tile. */}
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            style={[styles.photo, { borderRadius: radius.md }]}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View
            style={[
              styles.iconTile,
              { backgroundColor: colors.surfaceVar, borderRadius: radius.md },
            ]}
          >
            <Icon name={categoryIcon} size={28} color={colors.primary500} />
          </View>
        )}

        <View style={styles.body}>
          {/* Header: category + recency / own marker */}
          <View style={styles.headerRow}>
            <Typography variant="h3" numberOfLines={1} style={styles.title}>
              {category}
            </Typography>
            {state === 'reciente' ? (
              <View style={[styles.pulseDot, { backgroundColor: colors.primary500 }]} />
            ) : null}
            {state === 'propia' ? (
              <View style={[styles.ownTag, { backgroundColor: colors.secondary100 }]}>
                <Typography variant="label" colorValue={colors.secondary}>
                  Tuya
                </Typography>
              </View>
            ) : null}
          </View>

          {/* Badges: severity + status (color + ícono + texto) */}
          <View style={styles.badges}>
            <SeverityBadge level={level} size="sm" />
            <StatusBadge status={status} size="sm" />
          </View>

          {address ? (
            <Typography variant="caption" color="secondary" numberOfLines={1}>
              {address}
            </Typography>
          ) : null}

          {/* Meta row: time · distance/confirmations */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Icon name="time" size={12} color={colors.textSecondary} />
              <Typography variant="caption" color="secondary">
                {timeAgo}
              </Typography>
            </View>

            {mode === 'citizen' && distance ? (
              <View style={styles.metaItem}>
                <Icon name="location" size={12} color={colors.textSecondary} />
                <Typography variant="caption" color="secondary">
                  {distance}
                </Typography>
              </View>
            ) : null}

            {typeof confirmations === 'number' ? (
              <View style={styles.metaItem}>
                <Icon name="confirm" size={12} color={colors.success} />
                <Typography variant="caption" color="secondary">
                  {confirmations}
                </Typography>
              </View>
            ) : null}
          </View>
        </View>

        {onPress ? (
          <View style={{ justifyContent: 'center', marginLeft: spacing.xs }}>
            <Icon name="forward" size={20} color={colors.textDisabled} />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  photo: { width: 64, height: 64 },
  iconTile: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 6 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1 },
  pulseDot: { width: 8, height: 8, borderRadius: 4 },
  ownTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 2 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
