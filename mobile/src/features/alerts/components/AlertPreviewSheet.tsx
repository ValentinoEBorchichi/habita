import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { BottomSheet, Button, Icon, SeverityBadge, StatusBadge, Typography } from '@/components/ui';
import { resolveCategoryIconKey } from '@/constants/icons';
import type { AlertListItemDto } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

import { formatDistance, timeAgo, toSeverity, toStatusKey } from '../mappers';

export interface AlertPreviewSheetProps {
  /** The tapped marker's alert, or null to keep the sheet closed. */
  alert: AlertListItemDto | null;
  onClose: () => void;
  /** "Ver más" → full detail screen. */
  onSeeMore: () => void;
}

/**
 * Marker preview (mockup C8): a compact bottom sheet with photo · tipo · nivel ·
 * tiempo and a "Ver más" action that opens the full AlertDetail.
 */
export function AlertPreviewSheet({ alert, onClose, onSeeMore }: AlertPreviewSheetProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <BottomSheet visible={!!alert} onClose={onClose} heightRatio={0.42}>
      {alert ? (
        <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
          <View style={styles.row}>
            {alert.photoUrl ? (
              <Image source={{ uri: alert.photoUrl }} style={[styles.photo, { borderRadius: radius.md }]} contentFit="cover" />
            ) : (
              <View style={[styles.photo, styles.tile, { backgroundColor: colors.surfaceVar, borderRadius: radius.md }]}>
                <Icon name={resolveCategoryIconKey(alert.categoryIconKey)} size={28} color={colors.primary500} />
              </View>
            )}
            <View style={{ flex: 1, gap: 6 }}>
              <Typography variant="h3">{alert.categoryName}</Typography>
              <View style={styles.badges}>
                <SeverityBadge level={toSeverity(alert.dangerLevel)} size="sm" />
                <StatusBadge status={toStatusKey(alert.status)} size="sm" />
              </View>
              <View style={styles.meta}>
                <Icon name="time" size={12} color={colors.textSecondary} />
                <Typography variant="caption" color="secondary">
                  {timeAgo(alert.createdAt)}
                  {alert.distanceMeters != null ? ` · a ${formatDistance(alert.distanceMeters)}` : ''}
                </Typography>
              </View>
            </View>
          </View>

          <Typography variant="caption" color="secondary" numberOfLines={1}>
            {alert.address}
          </Typography>

          <Button title="Ver más" iconRight="forward" onPress={onSeeMore} fullWidth />
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  photo: { width: 84, height: 84 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
