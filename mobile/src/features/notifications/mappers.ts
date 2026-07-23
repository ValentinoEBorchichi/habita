import type { NotificationKind } from '@/components/ui';
import { timeAgo } from '@/features/alerts/mappers';
import type { NotificationDto, NotificationTypeDto } from '@/types/api';

const KIND_BY_TYPE: Record<NotificationTypeDto, NotificationKind> = {
  NewReportNearby: 'proximity',
  ReportStatusChanged: 'validation',
  ReportConfirmed: 'validation',
  ReportResolved: 'validation',
  ReputationChanged: 'system',
};

export interface NotificationItemViewModel {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
  reportId: string | null;
}

export function toNotificationItemViewModel(dto: NotificationDto): NotificationItemViewModel {
  return {
    id: dto.id,
    kind: KIND_BY_TYPE[dto.type] ?? 'system',
    title: dto.title,
    body: dto.body,
    timeAgo: timeAgo(dto.createdAt),
    read: dto.read,
    reportId: dto.reportId,
  };
}
