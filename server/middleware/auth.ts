import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { queryOne } from '../db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'duka_ledger_jwt_super_secret_key_2026';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: 'SHOP_OWNER' | 'SHOP_STAFF' | 'ADMIN';
  shop_id: number | null;
  status: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = queryOne<AuthUser>(
      'SELECT id, full_name, email, phone, role, shop_id, status FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'User account no longer exists.' });
    }

    if (user.status === 'INACTIVE' || user.status === 'BLOCKED') {
      return res.status(403).json({ success: false, message: 'Your account has been suspended or deactivated.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

export function requireRole(allowedRoles: Array<'SHOP_OWNER' | 'SHOP_STAFF' | 'ADMIN'>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Permission denied. Insufficient role permissions.' });
    }

    next();
  };
}

export function requireShop(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  if (req.user.role === 'ADMIN') {
    return next(); // Platform admins can inspect or need custom query
  }

  if (!req.user.shop_id) {
    return res.status(403).json({ success: false, message: 'No registered shop associated with this user.' });
  }

  next();
}

export function logAudit(shopId: number | null, userId: number | null, userName: string, action: string, entity: string, entityId: number | null, details: string, ip: string = '127.0.0.1') {
  try {
    const { execute } = require('../db.js');
    execute(
      'INSERT INTO audit_logs (shop_id, user_id, user_name, action, entity, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [shopId, userId, userName, action, entity, entityId, details, ip]
    );
  } catch (e) {
    console.error('Failed to log audit action:', e);
  }
}
