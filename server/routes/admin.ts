import { Router, Response } from 'express';
import { query, queryOne, execute } from '../db.js';
import { AuthRequest, authenticateToken, requireRole, logAudit } from '../middleware/auth.js';

export const adminRouter = Router();

// GET /api/admin/overview - Platform-wide statistics
adminRouter.get('/overview', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  const stats = queryOne<any>(`
    SELECT 
      (SELECT COUNT(*) FROM shops) as total_shops,
      (SELECT COUNT(*) FROM users) as total_users,
      (SELECT COUNT(*) FROM customers) as total_customers,
      (SELECT COUNT(*) FROM debts WHERE status != 'CANCELLED') as total_debts_count,
      (SELECT COALESCE(SUM(amount), 0) FROM debts WHERE status != 'CANCELLED') as total_credit_issued,
      (SELECT COALESCE(SUM(amount), 0) FROM payments) as total_payments_collected,
      (SELECT COALESCE(SUM(balance), 0) FROM debts WHERE status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')) as total_platform_outstanding,
      (SELECT COALESCE(SUM(balance), 0) FROM debts WHERE status = 'OVERDUE' OR (status IN ('UNPAID', 'PARTIALLY_PAID') AND date(due_date) < date('now'))) as total_platform_overdue
  `);

  const shops = query<any>(`
    SELECT 
      s.*,
      u.full_name as owner_name,
      u.email as owner_email,
      (SELECT COUNT(*) FROM customers WHERE shop_id = s.id) as customer_count,
      (SELECT COUNT(*) FROM debts WHERE shop_id = s.id AND status != 'CANCELLED') as debt_count,
      (SELECT COALESCE(SUM(balance), 0) FROM debts WHERE shop_id = s.id AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')) as outstanding_balance,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE shop_id = s.id) as total_collected
    FROM shops s
    JOIN users u ON s.owner_id = u.id
    ORDER BY s.created_at DESC
  `);

  const users = query<any>(`
    SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.shop_id, u.last_login, u.created_at, s.shop_name
    FROM users u
    LEFT JOIN shops s ON u.shop_id = s.id
    ORDER BY u.created_at DESC
  `);

  return res.json({
    success: true,
    stats: {
      total_shops: Number(stats?.total_shops || 0),
      total_users: Number(stats?.total_users || 0),
      total_customers: Number(stats?.total_customers || 0),
      total_debts_count: Number(stats?.total_debts_count || 0),
      total_credit_issued: Number(stats?.total_credit_issued || 0),
      total_payments_collected: Number(stats?.total_payments_collected || 0),
      total_platform_outstanding: Number(stats?.total_platform_outstanding || 0),
      total_platform_overdue: Number(stats?.total_platform_overdue || 0)
    },
    shops: shops.map(s => ({
      ...s,
      outstanding_balance: Number(s.outstanding_balance),
      total_collected: Number(s.total_collected)
    })),
    users
  });
});

// POST /api/admin/users/:id/toggle-status - Suspend or reactivate user
adminRouter.post('/users/:id/toggle-status', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  const targetId = parseInt(req.params.id, 10);
  const user = queryOne<any>('SELECT id, full_name, status, role FROM users WHERE id = ?', [targetId]);

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  if (user.role === 'ADMIN' && user.id === req.user!.id) {
    return res.status(400).json({ success: false, message: 'Admins cannot suspend their own account.' });
  }

  const newStatus = user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
  execute('UPDATE users SET status = ?, updated_at = datetime("now") WHERE id = ?', [newStatus, targetId]);

  logAudit(null, req.user!.id, req.user!.full_name, 'ADMIN_TOGGLE_USER', 'USER', targetId, `Admin changed user ${user.full_name} status to ${newStatus}`);

  return res.json({ success: true, message: `User status changed to ${newStatus}.`, newStatus });
});
