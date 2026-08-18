import { Router, Response } from 'express';
import { query, execute } from '../db.js';
import { AuthRequest, authenticateToken, requireShop } from '../middleware/auth.js';

export const notificationsRouter = Router();

// GET /api/notifications
notificationsRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const notifications = query<any>(
    'SELECT * FROM notifications WHERE shop_id = ? ORDER BY created_at DESC LIMIT 50',
    [req.user!.shop_id]
  );

  const unreadCount = notifications.filter(n => n.is_read === 0).length;

  return res.json({
    success: true,
    unreadCount,
    notifications: notifications.map(n => ({
      ...n,
      is_read: Boolean(n.is_read),
      metadata: n.metadata ? JSON.parse(n.metadata) : null
    }))
  });
});

// PUT /api/notifications/:id/read - Mark one as read
notificationsRouter.put('/:id/read', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const notifId = parseInt(req.params.id, 10);
  execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND shop_id = ?', [notifId, req.user!.shop_id]);
  return res.json({ success: true, message: 'Notification marked as read.' });
});

// POST /api/notifications/read-all - Mark all as read
notificationsRouter.post('/read-all', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  execute('UPDATE notifications SET is_read = 1 WHERE shop_id = ?', [req.user!.shop_id]);
  return res.json({ success: true, message: 'All notifications marked as read.' });
});
