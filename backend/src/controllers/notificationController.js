import Notification from '../models/Notification.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse.js';
import { getPagination, buildPaginationMeta } from '../utils/paginate.js';
import { createNotification } from '../services/notificationService.js';

export const listMine = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 15 });
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.isRead = false;
  if (req.query.type) filter.type = req.query.type;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  return sendPaginated(res, items, { ...buildPaginationMeta({ page, limit, total }), unread });
});

export const unreadCount = asyncHandler(async (req, res) => {
  const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
  return sendSuccess(res, { unread });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notification) throw ApiError.notFound('Notification not found.');
  return sendSuccess(res, notification, 'Marked as read.');
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
  return sendSuccess(res, null, 'All notifications marked as read.');
});

export const removeOne = asyncHandler(async (req, res) => {
  const result = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!result) throw ApiError.notFound('Notification not found.');
  return sendSuccess(res, null, 'Notification removed.');
});

export const clearAll = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ user: req.user._id });
  return sendSuccess(res, null, 'All notifications cleared.');
});

export const broadcast = asyncHandler(async (req, res) => {
  const { title, message, type = 'system', priority = 'medium', role, userIds = [] } = req.body;
  if (!title || !message) throw ApiError.badRequest('Title and message are required.');

  let targets = userIds;
  if (role) {
    const users = await User.find({ role, isActive: true }).select('_id');
    targets = users.map((u) => u._id);
  }
  if (!targets.length) throw ApiError.badRequest('Provide at least one target (role or userIds).');

  const created = await Promise.all(
    targets.map((user) => createNotification({ user, role: role || 'customer', title, message, type, priority }))
  );
  return sendCreated(res, { count: created.length }, `Notification sent to ${created.length} user(s).`);
});

export default { listMine, unreadCount, markRead, markAllRead, removeOne, clearAll, broadcast };
