import Notification from '../models/Notification.js';
import { emitToUser, emitToRole } from '../realtime.js';
import { NOTIFICATION_TYPES } from '../config/constants.js';

const ICONS = {
  [NOTIFICATION_TYPES.ORDER]: 'shopping-bag',
  [NOTIFICATION_TYPES.SALE]: 'tag',
  [NOTIFICATION_TYPES.DISCOUNT]: 'percent',
  [NOTIFICATION_TYPES.RETURN]: 'rotate-ccw',
  [NOTIFICATION_TYPES.REFUND]: 'credit-card',
  [NOTIFICATION_TYPES.REVIEW]: 'star',
  [NOTIFICATION_TYPES.LOYALTY]: 'award',
  [NOTIFICATION_TYPES.INVENTORY]: 'box',
  [NOTIFICATION_TYPES.SYSTEM]: 'bell',
};

export const createNotification = async ({
  user,
  role = 'customer',
  title,
  message,
  type = NOTIFICATION_TYPES.SYSTEM,
  priority = 'medium',
  link = '',
  meta = {},
}) => {
  const notification = await Notification.create({
    user,
    role,
    title,
    message,
    type,
    priority,
    link,
    icon: ICONS[type] || 'bell',
    meta,
  });
  emitToUser(String(user), 'notification:new', notification.toJSON());
  return notification;
};

export const notifyMany = async (userIds, payload) =>
  Promise.all(
    (userIds || []).map((id) => createNotification({ ...payload, user: id }))
  );

/** Realtime-only broadcast to a role (no per-user persistence). */
export const broadcastToRole = (role, event, payload) => emitToRole(role, event, payload);

export default { createNotification, notifyMany, broadcastToRole };
