import { Router, Response } from 'express';
import { query, queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';
import { isValidKenyanPhone, formatKenyanPhone } from './auth.js';

export const customersRouter = Router();

// Helper to compute deterministic Customer Risk Indicator
export function calculateRisk(customer: {
  status: string;
  credit_limit: number;
  current_balance: number;
  total_borrowed: number;
  total_paid: number;
  overdue_debts_count: number;
  overdue_amount: number;
  max_days_overdue: number;
}): { level: 'GOOD' | 'WATCH' | 'HIGH_RISK'; label: string; color: string; reason: string } {
  if (customer.status === 'BLOCKED') {
    return {
      level: 'HIGH_RISK',
      label: 'High Risk',
      color: 'red',
      reason: 'Customer account is currently blocked due to severe payment defaults.'
    };
  }

  if (customer.overdue_debts_count > 0 && customer.max_days_overdue > 14) {
    return {
      level: 'HIGH_RISK',
      label: 'High Risk',
      color: 'red',
      reason: `Customer has overdue debts exceeding 14 days (Overdue amount: KES ${customer.overdue_amount.toLocaleString()}).`
    };
  }

  if (customer.current_balance >= customer.credit_limit && customer.credit_limit > 0) {
    return {
      level: 'HIGH_RISK',
      label: 'High Risk',
      color: 'red',
      reason: `Customer has reached 100% of their credit limit (KES ${customer.credit_limit.toLocaleString()}).`
    };
  }

  if (customer.overdue_debts_count > 0 || (customer.credit_limit > 0 && customer.current_balance >= customer.credit_limit * 0.75)) {
    return {
      level: 'WATCH',
      label: 'Watch',
      color: 'amber',
      reason: customer.overdue_debts_count > 0 
        ? `Has ${customer.overdue_debts_count} overdue debt(s) needing follow-up.` 
        : `Using over 75% of credit limit (KES ${customer.current_balance.toLocaleString()} / ${customer.credit_limit.toLocaleString()}).`
    };
  }

  return {
    level: 'GOOD',
    label: 'Good Standing',
    color: 'emerald',
    reason: customer.total_borrowed > 0 
      ? 'Consistent repayment history with no overdue debts.' 
      : 'New customer with clear standing.'
  };
}

// Generate unique customer code: DL-CUS-0001
export function generateCustomerCode(shopId: number): string {
  const maxRow = queryOne<{ max_id: number }>(
    'SELECT MAX(id) as max_id FROM customers WHERE shop_id = ?',
    [shopId]
  );
  const nextNum = (maxRow?.max_id || 0) + 1;
  return `DL-CUS-${String(nextNum).padStart(4, '0')}`;
}

// GET /api/customers - List all customers with balances and risk scores
customersRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { search, status } = req.query;

  let sql = `
    SELECT 
      c.*,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount ELSE 0 END), 0) as total_borrowed,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount_paid ELSE 0 END), 0) as total_paid,
      COALESCE(SUM(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN d.balance ELSE 0 END), 0) as current_balance,
      COUNT(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN 1 END) as active_debts_count,
      COUNT(CASE WHEN d.status = 'PAID' THEN 1 END) as paid_debts_count,
      COUNT(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN 1 END) as overdue_debts_count,
      COALESCE(SUM(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN d.balance ELSE 0 END), 0) as overdue_amount,
      COALESCE(MAX(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') AND date(d.due_date) < date('now') THEN CAST((julianday('now') - julianday(d.due_date)) as INTEGER) ELSE 0 END), 0) as max_days_overdue,
      MAX(d.created_at) as last_transaction_at
    FROM customers c
    LEFT JOIN debts d ON c.id = d.customer_id
    WHERE c.shop_id = ?
  `;

  const params: any[] = [req.user!.shop_id];

  if (status && status !== 'ALL') {
    sql += ' AND c.status = ?';
    params.push(status);
  }

  if (search) {
    sql += ' AND (c.full_name LIKE ? OR c.phone LIKE ? OR c.customer_code LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  sql += ' GROUP BY c.id ORDER BY current_balance DESC, c.full_name ASC';

  const rows = query<any>(sql, params);

  const enhancedCustomers = rows.map(c => {
    const risk = calculateRisk({
      status: c.status,
      credit_limit: Number(c.credit_limit),
      current_balance: Number(c.current_balance),
      total_borrowed: Number(c.total_borrowed),
      total_paid: Number(c.total_paid),
      overdue_debts_count: Number(c.overdue_debts_count),
      overdue_amount: Number(c.overdue_amount),
      max_days_overdue: Number(c.max_days_overdue)
    });

    const available_credit = Math.max(0, Number(c.credit_limit) - Number(c.current_balance));

    return {
      ...c,
      credit_limit: Number(c.credit_limit),
      total_borrowed: Number(c.total_borrowed),
      total_paid: Number(c.total_paid),
      current_balance: Number(c.current_balance),
      active_debts_count: Number(c.active_debts_count),
      paid_debts_count: Number(c.paid_debts_count),
      overdue_debts_count: Number(c.overdue_debts_count),
      overdue_amount: Number(c.overdue_amount),
      available_credit,
      risk
    };
  });

  return res.json({ success: true, customers: enhancedCustomers });
});

// GET /api/customers/:id - Single customer with detailed financial timeline
customersRouter.get('/:id', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const customerId = parseInt(req.params.id, 10);
  if (isNaN(customerId)) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
  }

  const customer = queryOne<any>(
    `SELECT 
      c.*,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount ELSE 0 END), 0) as total_borrowed,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount_paid ELSE 0 END), 0) as total_paid,
      COALESCE(SUM(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN d.balance ELSE 0 END), 0) as current_balance,
      COUNT(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN 1 END) as active_debts_count,
      COUNT(CASE WHEN d.status = 'PAID' THEN 1 END) as paid_debts_count,
      COUNT(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN 1 END) as overdue_debts_count,
      COALESCE(SUM(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN d.balance ELSE 0 END), 0) as overdue_amount,
      COALESCE(MAX(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') AND date(d.due_date) < date('now') THEN CAST((julianday('now') - julianday(d.due_date)) as INTEGER) ELSE 0 END), 0) as max_days_overdue
    FROM customers c
    LEFT JOIN debts d ON c.id = d.customer_id
    WHERE c.id = ? AND c.shop_id = ?
    GROUP BY c.id`,
    [customerId, req.user!.shop_id]
  );

  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found.' });
  }

  // Get customer debts
  const debts = query<any>(
    `SELECT d.*, u.full_name as recorded_by_name,
      CAST((julianday('now') - julianday(d.due_date)) as INTEGER) as days_overdue
    FROM debts d
    LEFT JOIN users u ON d.created_by = u.id
    WHERE d.customer_id = ? AND d.shop_id = ?
    ORDER BY d.created_at DESC`,
    [customerId, req.user!.shop_id]
  );

  // Get customer payments
  const payments = query<any>(
    `SELECT p.*, d.reference_number as debt_reference, d.description as debt_description, u.full_name as received_by_name
    FROM payments p
    JOIN debts d ON p.debt_id = d.id
    LEFT JOIN users u ON p.received_by = u.id
    WHERE p.customer_id = ? AND p.shop_id = ?
    ORDER BY p.created_at DESC`,
    [customerId, req.user!.shop_id]
  );

  const risk = calculateRisk({
    status: customer.status,
    credit_limit: Number(customer.credit_limit),
    current_balance: Number(customer.current_balance),
    total_borrowed: Number(customer.total_borrowed),
    total_paid: Number(customer.total_paid),
    overdue_debts_count: Number(customer.overdue_debts_count),
    overdue_amount: Number(customer.overdue_amount),
    max_days_overdue: Number(customer.max_days_overdue)
  });

  const available_credit = Math.max(0, Number(customer.credit_limit) - Number(customer.current_balance));

  return res.json({
    success: true,
    customer: {
      ...customer,
      credit_limit: Number(customer.credit_limit),
      total_borrowed: Number(customer.total_borrowed),
      total_paid: Number(customer.total_paid),
      current_balance: Number(customer.current_balance),
      active_debts_count: Number(customer.active_debts_count),
      paid_debts_count: Number(customer.paid_debts_count),
      overdue_debts_count: Number(customer.overdue_debts_count),
      overdue_amount: Number(customer.overdue_amount),
      available_credit,
      risk
    },
    debts,
    payments
  });
});

// POST /api/customers - Add new customer
customersRouter.post('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { full_name, phone, email, address, credit_limit, notes } = req.body;

  if (!full_name || !phone) {
    return res.status(400).json({ success: false, message: 'Customer full name and phone number are required.' });
  }

  if (!isValidKenyanPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid Kenyan phone number (e.g. 0712345678).' });
  }

  const formattedPhone = formatKenyanPhone(phone);

  // Check duplicate phone in same shop
  const existing = queryOne(
    'SELECT id, full_name FROM customers WHERE shop_id = ? AND phone = ?',
    [req.user!.shop_id, formattedPhone]
  );

  if (existing) {
    return res.status(400).json({
      success: false,
      message: `A customer with phone ${phone} already exists in your shop (${existing.full_name}).`
    });
  }

  const parsedLimit = parseFloat(credit_limit) >= 0 ? parseFloat(credit_limit) : 10000.0;
  const customerCode = generateCustomerCode(req.user!.shop_id!);

  try {
    const result = execute(
      `INSERT INTO customers (shop_id, full_name, phone, email, address, customer_code, credit_limit, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [
        req.user!.shop_id,
        full_name.trim(),
        formattedPhone,
        email?.trim() || '',
        address?.trim() || '',
        customerCode,
        parsedLimit,
        notes?.trim() || ''
      ]
    );

    logAudit(
      req.user!.shop_id,
      req.user!.id,
      req.user!.full_name,
      'CREATE_CUSTOMER',
      'CUSTOMER',
      result.lastInsertRowid,
      `Registered new customer: ${full_name} (${customerCode})`
    );

    const newCustomer = queryOne('SELECT * FROM customers WHERE id = ?', [result.lastInsertRowid]);

    return res.status(201).json({
      success: true,
      message: `Customer ${full_name} registered successfully with code ${customerCode}.`,
      customer: newCustomer
    });
  } catch (err: any) {
    console.error('Error creating customer:', err);
    return res.status(500).json({ success: false, message: 'Failed to create customer.' });
  }
});

// PUT /api/customers/:id - Edit customer
customersRouter.put('/:id', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const customerId = parseInt(req.params.id, 10);
  const { full_name, phone, email, address, credit_limit, notes, status } = req.body;

  if (!full_name || !phone) {
    return res.status(400).json({ success: false, message: 'Customer full name and phone number are required.' });
  }

  if (!isValidKenyanPhone(phone)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid Kenyan phone number.' });
  }

  const formattedPhone = formatKenyanPhone(phone);

  // Check phone collision with other customers in this shop
  const duplicate = queryOne(
    'SELECT id, full_name FROM customers WHERE shop_id = ? AND phone = ? AND id != ?',
    [req.user!.shop_id, formattedPhone, customerId]
  );
  if (duplicate) {
    return res.status(400).json({
      success: false,
      message: `Another customer (${duplicate.full_name}) already uses this phone number in your shop.`
    });
  }

  const parsedLimit = parseFloat(credit_limit) >= 0 ? parseFloat(credit_limit) : 10000.0;
  const validStatus = ['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(status) ? status : 'ACTIVE';

  execute(
    `UPDATE customers SET 
      full_name = ?, phone = ?, email = ?, address = ?, 
      credit_limit = ?, notes = ?, status = ?, updated_at = datetime('now')
    WHERE id = ? AND shop_id = ?`,
    [
      full_name.trim(),
      formattedPhone,
      email?.trim() || '',
      address?.trim() || '',
      parsedLimit,
      notes?.trim() || '',
      validStatus,
      customerId,
      req.user!.shop_id
    ]
  );

  logAudit(
    req.user!.shop_id,
    req.user!.id,
    req.user!.full_name,
    'UPDATE_CUSTOMER',
    'CUSTOMER',
    customerId,
    `Updated customer profile: ${full_name}`
  );

  return res.json({ success: true, message: 'Customer profile updated successfully.' });
});

// DELETE /api/customers/:id - Soft-deactivate customer
customersRouter.delete('/:id', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const customerId = parseInt(req.params.id, 10);

  // Check if customer has outstanding balance
  const debtCheck = queryOne<{ outstanding: number }>(
    `SELECT COALESCE(SUM(balance), 0) as outstanding 
    FROM debts 
    WHERE customer_id = ? AND shop_id = ? AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')`,
    [customerId, req.user!.shop_id]
  );

  if (debtCheck && debtCheck.outstanding > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot deactivate customer with outstanding debt of KES ${debtCheck.outstanding.toLocaleString()}. Please clear or cancel all debts first.`
    });
  }

  execute(
    'UPDATE customers SET status = "INACTIVE", updated_at = datetime("now") WHERE id = ? AND shop_id = ?',
    [customerId, req.user!.shop_id]
  );

  logAudit(
    req.user!.shop_id,
    req.user!.id,
    req.user!.full_name,
    'DEACTIVATE_CUSTOMER',
    'CUSTOMER',
    customerId,
    `Deactivated customer ID ${customerId}`
  );

  return res.json({ success: true, message: 'Customer marked as inactive.' });
});
