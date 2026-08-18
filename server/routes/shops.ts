import { Router, Response } from 'express';
import { queryOne, execute } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';

export const shopsRouter = Router();

// GET /api/shops/current
shopsRouter.get('/current', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shop = queryOne<any>(
    `SELECT s.*, u.full_name as owner_name, u.email as owner_email, u.phone as owner_phone,
      (SELECT COUNT(*) FROM customers WHERE shop_id = s.id) as total_customers,
      (SELECT COUNT(*) FROM debts WHERE shop_id = s.id AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')) as active_debts_count,
      (SELECT COALESCE(SUM(balance), 0) FROM debts WHERE shop_id = s.id AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')) as total_outstanding
    FROM shops s
    JOIN users u ON s.owner_id = u.id
    WHERE s.id = ?`,
    [req.user!.shop_id]
  );

  if (!shop) {
    return res.status(404).json({ success: false, message: 'Shop not found.' });
  }

  return res.json({ success: true, shop });
});

// PUT /api/shops/current
shopsRouter.put('/current', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { shop_name, business_type, phone, email, location, address, currency, notes } = req.body;

  if (!shop_name || !phone || !location) {
    return res.status(400).json({ success: false, message: 'Shop name, phone, and location are required.' });
  }

  // Only shop owner or admin can edit shop info
  if (req.user!.role !== 'SHOP_OWNER' && req.user!.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Only the shop owner can edit shop information.' });
  }

  execute(
    `UPDATE shops SET 
      shop_name = ?, business_type = ?, phone = ?, email = ?, 
      location = ?, address = ?, currency = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?`,
    [
      shop_name.trim(),
      business_type?.trim() || 'General Retail Shop',
      phone.trim(),
      email?.trim() || '',
      location.trim(),
      address?.trim() || '',
      currency?.trim() || 'KES',
      notes?.trim() || '',
      req.user!.shop_id
    ]
  );

  logAudit(req.user!.shop_id, req.user!.id, req.user!.full_name, 'UPDATE_SHOP', 'SHOP', req.user!.shop_id, `Updated shop settings for ${shop_name}`);

  const updatedShop = queryOne('SELECT * FROM shops WHERE id = ?', [req.user!.shop_id]);
  return res.json({ success: true, message: 'Shop information updated successfully.', shop: updatedShop });
});
