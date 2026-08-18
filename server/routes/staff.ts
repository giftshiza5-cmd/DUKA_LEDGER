import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query, queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, requireRole, logAudit } from '../middleware/auth.js';
import { isValidKenyanPhone, formatKenyanPhone } from './auth.js';

export const staffRouter = Router();

// GET /api/staff - List shop staff members
staffRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const staff = query<any>(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.last_login, u.created_at,
      (SELECT COUNT(*) FROM debts WHERE created_by = u.id AND shop_id = ?) as debts_recorded_count,
      (SELECT COUNT(*) FROM payments WHERE received_by = u.id AND shop_id = ?) as payments_recorded_count
    FROM users u
    WHERE u.shop_id = ? AND u.role IN ('SHOP_STAFF', 'SHOP_OWNER')
    ORDER BY u.role DESC, u.created_at ASC`,
    [req.user!.shop_id, req.user!.shop_id, req.user!.shop_id]
  );

  return res.json({ success: true, staff });
});

// POST /api/staff - Invite/Add new staff member
staffRouter.post('/', authenticateToken, requireShop, requireRole(['SHOP_OWNER', 'ADMIN']), (req: AuthRequest, res: Response) => {
  const { full_name, email, phone, password } = req.body;

  if (!full_name || !email || !phone || !password) {
    return res.status(400).json({ success: false, message: 'Full name, email, phone, and initial password are required.' });
  }

  if (!isValidKenyanPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Invalid Kenyan phone number format.' });
  }

  const existing = queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  if (existing) {
    return res.status(400).json({ success: false, message: 'A user with this email address already exists.' });
  }

  const formattedPhone = formatKenyanPhone(phone);
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  try {
    const result = transaction(() => {
      const res = execute(
        `INSERT INTO users (full_name, email, phone, password_hash, role, shop_id, status)
        VALUES (?, ?, ?, ?, 'SHOP_STAFF', ?, 'ACTIVE')`,
        [full_name.trim(), email.toLowerCase().trim(), formattedPhone, passwordHash, req.user!.shop_id]
      );
      const staffUserId = res.lastInsertRowid;

      execute(
        `INSERT INTO staff_invites (shop_id, user_id, full_name, email, phone, role, permissions, status)
        VALUES (?, ?, ?, ?, ?, 'SHOP_STAFF', 'RECORD_DEBTS,RECORD_PAYMENTS,VIEW_CUSTOMERS', 'ACTIVE')`,
        [req.user!.shop_id, staffUserId, full_name.trim(), email.toLowerCase().trim(), formattedPhone]
      );

      logAudit(
        req.user!.shop_id,
        req.user!.id,
        req.user!.full_name,
        'ADD_STAFF',
        'STAFF',
        staffUserId,
        `Added new shop staff member: ${full_name} (${email})`
      );

      return staffUserId;
    });

    return res.status(201).json({
      success: true,
      message: `Staff member ${full_name} added successfully.`
    });
  } catch (err) {
    console.error('Error adding staff:', err);
    return res.status(500).json({ success: false, message: 'Failed to add staff member.' });
  }
});

// PUT /api/staff/:id/toggle-status - Deactivate or reactivate staff
staffRouter.put('/:id/toggle-status', authenticateToken, requireShop, requireRole(['SHOP_OWNER', 'ADMIN']), (req: AuthRequest, res: Response) => {
  const targetId = parseInt(req.params.id, 10);

  if (targetId === req.user!.id) {
    return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
  }

  const target = queryOne<any>('SELECT id, full_name, role, status FROM users WHERE id = ? AND shop_id = ?', [targetId, req.user!.shop_id]);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Staff member not found.' });
  }

  const newStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  execute('UPDATE users SET status = ?, updated_at = datetime("now") WHERE id = ?', [newStatus, targetId]);

  logAudit(
    req.user!.shop_id,
    req.user!.id,
    req.user!.full_name,
    'TOGGLE_STAFF_STATUS',
    'STAFF',
    targetId,
    `Changed staff ${target.full_name} status to ${newStatus}`
  );

  return res.json({ success: true, message: `Staff status updated to ${newStatus}.`, newStatus });
});
