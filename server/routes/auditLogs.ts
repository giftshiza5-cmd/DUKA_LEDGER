import { Router, Response } from 'express';
import { query } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, requireRole } from '../middleware/auth.js';

export const auditLogsRouter = Router();

// GET /api/audit-logs
auditLogsRouter.get('/', authenticateToken, requireShop, requireRole(['SHOP_OWNER', 'ADMIN']), (req: AuthRequest, res: Response) => {
  const { action, search } = req.query;

  let sql = 'SELECT * FROM audit_logs WHERE shop_id = ?';
  const params: any[] = [req.user!.shop_id];

  if (action && action !== 'ALL') {
    sql += ' AND action = ?';
    params.push(action);
  }

  if (search) {
    sql += ' AND (user_name LIKE ? OR details LIKE ? OR entity LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  sql += ' ORDER BY created_at DESC LIMIT 100';

  const logs = query<any>(sql, params);
  return res.json({ success: true, logs });
});
