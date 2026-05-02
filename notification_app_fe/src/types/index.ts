export type NotificationType = 'Event' | 'Result' | 'Placement';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
}
