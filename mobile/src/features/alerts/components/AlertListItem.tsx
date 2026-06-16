import { AlertCard } from '@/components/ui';
import type { AlertListItemDto } from '@/types/api';

import { formatDistance, timeAgo, toCardState, toSeverity, toStatusKey } from '../mappers';

export interface AlertListItemProps {
  alert: AlertListItemDto;
  mode: 'citizen' | 'authority';
  onPress?: () => void;
}

/** Maps an Alert DTO onto the design-system AlertCard (Fase 3). */
export function AlertListItem({ alert, mode, onPress }: AlertListItemProps) {
  return (
    <AlertCard
      mode={mode}
      category={alert.categoryName}
      categoryIconKey={alert.categoryIconKey}
      level={toSeverity(alert.dangerLevel)}
      status={toStatusKey(alert.status)}
      timeAgo={timeAgo(alert.createdAt)}
      distance={formatDistance(alert.distanceMeters)}
      address={alert.address}
      confirmations={alert.confirmationsCount}
      photoUrl={alert.photoUrl ?? undefined}
      state={toCardState(alert)}
      onPress={onPress}
    />
  );
}
