import type { Notification, NotificationType } from '../types';

const getTypeWeight = (type: NotificationType): number => {
  switch (type) {
    case 'Placement':
      return 3;
    case 'Result':
      return 2;
    case 'Event':
      return 1;
    default:
      return 0;
  }
};

export const getPriorityNotifications = (notifications: Notification[], limit: number = 10): Notification[] => {
  const sorted = [...notifications].sort((a, b) => {
    const weightA = getTypeWeight(a.type);
    const weightB = getTypeWeight(b.type);

    if (weightA !== weightB) {
      return weightB - weightA;
    }

    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  return sorted.slice(0, limit);
};
