import { Router } from 'express';
import * as notif from '../controllers/notificationController.js';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.get('/', notif.listMine);
router.get('/unread-count', notif.unreadCount);
router.put('/read-all', notif.markAllRead);
router.post('/broadcast', authorize(ROLES.ADMIN), notif.broadcast);
router.put('/:id/read', notif.markRead);
router.delete('/:id', notif.removeOne);
router.delete('/', notif.clearAll);

export default router;
