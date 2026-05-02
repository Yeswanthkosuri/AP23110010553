import type { Notification, NotificationType } from '../types';
import { logError, logInfo, logWarn } from '../utils/logger';

export type NotificationFilter = 'all' | 'event' | 'result' | 'placement';

const BASE_URL = '/evaluation-service';

const getToken = (): string => {
  const token = import.meta.env.VITE_TOKEN;

  if (!token) {
    throw new Error('Missing API token. Add VITE_TOKEN to the frontend .env file and restart the dev server.');
  }

  return token;
};

const normalizeType = (value: unknown): NotificationType => {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();

  if (normalized === 'placement') {
    return 'Placement';
  }

  if (normalized === 'result') {
    return 'Result';
  }

  return 'Event';
};

const normalizeNotification = (item: unknown, index: number): Notification => {
  const record = (item ?? {}) as Record<string, unknown>;
  const type = normalizeType(
    record.type ??
      record.Type ??
      record.notificationType ??
      record.notification_type
  );
  const timestampSource =
    record.timestamp ??
    record.Timestamp ??
    record.createdAt ??
    record.created_at ??
    record.date;
  const message =
    record.message ??
    record.Message ??
    record.description ??
    record.content;

  return {
    id: String(
      record.id ??
        record.ID ??
        record.notificationId ??
        record.notificationID ??
        record._id ??
        `${type}-${index}`
    ),
    type,
    title: String(record.title ?? record.Title ?? record.subject ?? message ?? `${type} Notification`),
    message: String(message ?? ''),
    timestamp:
      typeof timestampSource === 'string' && timestampSource
        ? timestampSource
        : new Date().toISOString(),
  };
};

const parseNotifications = (payload: unknown): Notification[] => {
  const notificationsSource = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { notifications?: unknown[] })?.notifications)
      ? (payload as { notifications: unknown[] }).notifications
      : Array.isArray((payload as { data?: unknown[] })?.data)
        ? (payload as { data: unknown[] }).data
        : [];

  return notificationsSource.map(normalizeNotification);
};

const matchesFilter = (
  notification: Notification,
  notificationType: Exclude<NotificationFilter, 'all'>
): boolean => notification.type.toLowerCase() === notificationType;

const fetchNotificationsFromUrl = async (requestUrl: string): Promise<Notification[]> => {
  const response = await fetch(requestUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${getToken()}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Failed to fetch notifications (${response.status}): ${errorBody || response.statusText}`
    );
  }

  const payload = await response.json();
  return parseNotifications(payload);
};

export const fetchNotifications = async (
  notificationType: NotificationFilter = 'all'
): Promise<Notification[]> => {
  const requestUrl =
    notificationType === 'all'
      ? `${BASE_URL}/notifications`
      : `${BASE_URL}/notifications?notification_type=${encodeURIComponent(notificationType)}`;

  try {
    const notifications = await fetchNotificationsFromUrl(requestUrl);

    await logInfo(
      'api',
      `Fetched notifications successfully${notificationType === 'all' ? '' : ` for filter ${notificationType}`}`
    );

    return notifications;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown notification fetch error';

    if (
      notificationType !== 'all' &&
      message.includes('notification_type') &&
      message.includes('accepted types')
    ) {
      const fallbackNotifications = await fetchNotificationsFromUrl(`${BASE_URL}/notifications`);
      const filteredNotifications = fallbackNotifications.filter((notification) =>
        matchesFilter(notification, notificationType)
      );

      await logWarn(
        'api',
        `Server rejected filter ${notificationType}; used client-side filtering instead`
      );

      return filteredNotifications;
    }

    await logError(
      'api',
      `Notification fetch failed${notificationType === 'all' ? '' : ` for filter ${notificationType}`}`
    );

    throw new Error(
      'Unable to load notifications right now. Check your token, API access, and endpoint response.',
      {
        cause: error,
      }
    );
  }
};
