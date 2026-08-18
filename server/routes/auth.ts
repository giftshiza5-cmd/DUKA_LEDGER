import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, JWT_SECRET, logAudit } from '../middleware/auth.js';

export const authRouter = Router();

// Kenyan phone validation helper
export function isValidKenyanPhone(phone: string): boolean {
  const clean = phone.replace(/[\s-]/g, '');
  return /^(?:\+254|254|0)(?:7|1)[0-9]{8}$/.test(clean);
}

export function formatKenyanPhone(phone: string): string {
  let clean = phone.replace(/[\s-]/g, '');
  if (clean.startsWith('0')) {
    clean = '+254' + clean.substring(1);
  } else if (clean.startsWith('254')) {
    clean = '+' + clean;
  }
  return clean;
}

// POST /api/auth/register
authRouter.post('/register', (req, res: Response) => {
  const { full_name, email, phone, password, shop_name, business_type, location, address } = req.body;

  if (!full_name || !email || !phone || !password || !shop_name) {
    return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
  }

  // Password validation: 8+ chars, 1 number, 1 uppercase, 1 special char
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&^#~_-])[A-Za-z\d@$!%*?&^#~_-]{8,}$/;
  if (!passwordRegex.test(password)) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one number, and one special character.'
    });
  }

  // Email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  // Phone validation
  if (!isValidKenyanPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid Kenyan phone number (e.g. 0712345678 or +254712345678).' });
  }

  const existingUser = queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'An account with this email address already exists.' });
  }

  try {
    const formattedPhone = formatKenyanPhone(phone);
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const result = transaction(() => {
      // 1. Create user
      const userRes = execute(
        'INSERT INTO users (full_name, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)',
        [full_name.trim(), email.toLowerCase().trim(), formattedPhone, passwordHash, 'SHOP_OWNER', 'ACTIVE']
      );
      const userId = userRes.lastInsertRowid;

      // 2. Create shop
      const shopRes = execute(
        'INSERT INTO shops (owner_id, shop_name, business_type, phone, email, location, address, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, shop_name.trim(), business_type || 'General Retail Shop', formattedPhone, email.toLowerCase().trim(), location || 'Nairobi', address || '', 'KES']
      );
      const shopId = shopRes.lastInsertRowid;

      // 3. Link user to shop
      execute('UPDATE users SET shop_id = ? WHERE id = ?', [shopId, userId]);

      // 4. Initial audit log
      logAudit(shopId, userId, full_name, 'REGISTER', 'USER', userId, `Registered new shop account: ${shop_name}`);

      return { userId, shopId };
    });

    const user = queryOne(
      'SELECT u.id, u.full_name, u.email, u.phone, u.role, u.shop_id, s.shop_name, s.currency, s.business_type FROM users u LEFT JOIN shops s ON u.shop_id = s.id WHERE u.id = ?',
      [result.userId]
    );

    const token = jwt.sign({ userId: result.userId, role: 'SHOP_OWNER', shopId: result.shopId }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to Duka Ledger.',
      token,
      user
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed. Please try again later.' });
  }
});

// POST /api/auth/login
authRouter.post('/login', (req, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
  }

  const user = queryOne<any>(
    'SELECT u.*, s.shop_name, s.currency, s.business_type FROM users u LEFT JOIN shops s ON u.shop_id = s.id WHERE LOWER(u.email) = ?',
    [email.toLowerCase().trim()]
  );

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (user.status === 'BLOCKED' || user.status === 'INACTIVE') {
    return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact Duka Ledger support.' });
  }

  const passwordMatch = bcrypt.compareSync(password, user.password_hash);
  if (!passwordMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  // Update last login
  execute('UPDATE users SET last_login = datetime("now") WHERE id = ?', [user.id]);
  logAudit(user.shop_id, user.id, user.full_name, 'LOGIN', 'USER', user.id, 'User logged into Duka Ledger');

  const token = jwt.sign(
    { userId: user.id, role: user.role, shopId: user.shop_id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  const { password_hash, ...safeUser } = user;

  return res.json({
    success: true,
    message: 'Welcome back!',
    token,
    user: safeUser
  });
});

// GET /api/auth/me
authRouter.get('/me', authenticateToken, (req: AuthRequest, res: Response) => {
  const user = queryOne<any>(
    'SELECT u.id, u.full_name, u.email, u.phone, u.role, u.profile_image, u.shop_id, u.last_login, s.shop_name, s.business_type, s.location, s.currency, s.phone as shop_phone, s.email as shop_email, s.logo as shop_logo FROM users u LEFT JOIN shops s ON u.shop_id = s.id WHERE u.id = ?',
    [req.user!.id]
  );

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  return res.json({ success: true, user });
});

// PUT /api/auth/profile
authRouter.put('/profile', authenticateToken, (req: AuthRequest, res: Response) => {
  const { full_name, phone } = req.body;

  if (!full_name || !phone) {
    return res.status(400).json({ success: false, message: 'Name and phone are required.' });
  }

  if (!isValidKenyanPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Invalid Kenyan phone format.' });
  }

  const formattedPhone = formatKenyanPhone(phone);

  execute('UPDATE users SET full_name = ?, phone = ?, updated_at = datetime("now") WHERE id = ?', [
    full_name.trim(),
    formattedPhone,
    req.user!.id
  ]);

  logAudit(req.user!.shop_id, req.user!.id, full_name, 'UPDATE_PROFILE', 'USER', req.user!.id, 'Updated profile details');

  return res.json({ success: true, message: 'Profile updated successfully.' });
});

// PUT /api/auth/change-password
authRouter.put('/change-password', authenticateToken, (req: AuthRequest, res: Response) => {
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
  }

  const user = queryOne<any>('SELECT password_hash FROM users WHERE id = ?', [req.user!.id]);
  if (!user || !bcrypt.compareSync(current_password, user.password_hash)) {
    return res.status(400).json({ success: false, message: 'Incorrect current password.' });
  }

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&^#~_-])[A-Za-z\d@$!%*?&^#~_-]{8,}$/;
  if (!passwordRegex.test(new_password)) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 8 characters long with uppercase, numbers, and special characters.'
    });
  }

  const salt = bcrypt.genSaltSync(10);
  const newHash = bcrypt.hashSync(new_password, salt);

  execute('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?', [newHash, req.user!.id]);
  logAudit(req.user!.shop_id, req.user!.id, req.user!.full_name, 'CHANGE_PASSWORD', 'USER', req.user!.id, 'Changed account password');

  return res.json({ success: true, message: 'Password changed successfully.' });
});

// POST /api/auth/forgot-password (demo/mock flow with instant reset token)
authRouter.post('/forgot-password', (req, res: Response) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }

  const user = queryOne<any>('SELECT id, full_name, email FROM users WHERE LOWER(email) = ?', [email.toLowerCase().trim()]);
  if (!user) {
    // Return friendly message even if email not found to avoid account enumeration
    return res.json({
      success: true,
      message: 'If an account exists with this email, password reset instructions have been dispatched.'
    });
  }

  return res.json({
    success: true,
    message: `Password reset link generated for ${user.email}. In demo mode, use standard reset or Demo Quick Login on the login screen.`,
    demoResetToken: 'DEMO-RESET-TOKEN-2026'
  });
});
