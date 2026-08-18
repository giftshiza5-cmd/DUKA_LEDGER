import { Router, Response } from 'express';
import { query, queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';

export const debtsRouter = Router();

// Auto-update overdue debts status
export function syncOverdueDebts(shopId: number) {
  try {
    execute(
      `UPDATE debts 
      SET status = 'OVERDUE', updated_at = datetime('now')
      WHERE shop_id = ? 
        AND status IN ('UNPAID', 'PARTIALLY_PAID')
        AND date(due_date) < date('now')
        AND balance > 0`,
      [shopId]
    );
  } catch (e) {
    console.error('Error syncing overdue debts:', e);
  }
}

// Generate unique debt reference: DL-2026-000124
export function generateDebtReference(shopId: number): string {
  const currentYear = new Date().getFullYear();
  const maxRow = queryOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM debts WHERE shop_id = ?',
    [shopId]
  );
  const nextNum = (maxRow?.count || 0) + 101;
  return `DL-${currentYear}-${String(nextNum).padStart(6, '0')}`;
}

// GET /api/debts - List debts with filtering & search
debtsRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { status, customer_id, search, start_date, end_date } = req.query;

  // Sync overdue status first
  syncOverdueDebts(req.user!.shop_id!);

  let sql = `
    SELECT 
      d.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      c.customer_code,
      c.credit_limit,
      u.full_name as created_by_name,
      CAST((julianday('now') - julianday(d.due_date)) as INTEGER) as days_overdue
    FROM debts d
    JOIN customers c ON d.customer_id = c.id
    LEFT JOIN users u ON d.created_by = u.id
    WHERE d.shop_id = ?
  `;

  const params: any[] = [req.user!.shop_id];

  if (customer_id) {
    sql += ' AND d.customer_id = ?';
    params.push(customer_id);
  }

  if (status && status !== 'ALL') {
    sql += ' AND d.status = ?';
    params.push(status);
  }

  if (search) {
    sql += ' AND (d.reference_number LIKE ? OR d.description LIKE ? OR c.full_name LIKE ? OR c.phone LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  if (start_date) {
    sql += ' AND date(d.created_at) >= date(?)';
    params.push(start_date);
  }

  if (end_date) {
    sql += ' AND date(d.created_at) <= date(?)';
    params.push(end_date);
  }

  sql += ' ORDER BY d.created_at DESC';

  const debts = query<any>(sql, params);

  return res.json({
    success: true,
    debts: debts.map(d => ({
      ...d,
      amount: Number(d.amount),
      amount_paid: Number(d.amount_paid),
      balance: Number(d.balance),
      credit_limit: Number(d.credit_limit),
      days_overdue: Math.max(0, Number(d.days_overdue || 0))
    }))
  });
});

// GET /api/debts/:id - Single debt with associated payment receipts
debtsRouter.get('/:id', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const debtId = parseInt(req.params.id, 10);
  if (isNaN(debtId)) {
    return res.status(400).json({ success: false, message: 'Invalid debt ID.' });
  }

  const debt = queryOne<any>(
    `SELECT 
      d.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      c.customer_code,
      c.email as customer_email,
      c.address as customer_address,
      c.credit_limit,
      u.full_name as created_by_name,
      CAST((julianday('now') - julianday(d.due_date)) as INTEGER) as days_overdue
    FROM debts d
    JOIN customers c ON d.customer_id = c.id
    LEFT JOIN users u ON d.created_by = u.id
    WHERE d.id = ? AND d.shop_id = ?`,
    [debtId, req.user!.shop_id]
  );

  if (!debt) {
    return res.status(404).json({ success: false, message: 'Debt record not found.' });
  }

  // Get payments for this debt
  const payments = query<any>(
    `SELECT p.*, u.full_name as received_by_name
    FROM payments p
    LEFT JOIN users u ON p.received_by = u.id
    WHERE p.debt_id = ? AND p.shop_id = ?
    ORDER BY p.created_at DESC`,
    [debtId, req.user!.shop_id]
  );

  return res.json({
    success: true,
    debt: {
      ...debt,
      amount: Number(debt.amount),
      amount_paid: Number(debt.amount_paid),
      balance: Number(debt.balance),
      credit_limit: Number(debt.credit_limit),
      days_overdue: Math.max(0, Number(debt.days_overdue || 0))
    },
    payments
  });
});

// POST /api/debts - Record new debt
debtsRouter.post('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { customer_id, description, amount, due_date, notes, override_limit } = req.body;

  if (!customer_id || !description || !amount || !due_date) {
    return res.status(400).json({
      success: false,
      message: 'Customer, description, amount, and due date are required.'
    });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Debt amount must be greater than zero.' });
  }

  // Check customer existence and status
  const customer = queryOne<any>(
    `SELECT c.*,
      COALESCE(SUM(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN d.balance ELSE 0 END), 0) as current_balance
    FROM customers c
    LEFT JOIN debts d ON c.id = d.customer_id
    WHERE c.id = ? AND c.shop_id = ?
    GROUP BY c.id`,
    [customer_id, req.user!.shop_id]
  );

  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found in your shop.' });
  }

  if (customer.status === 'BLOCKED') {
    return res.status(400).json({
      success: false,
      message: `Cannot issue credit to ${customer.full_name}. Customer account is currently BLOCKED.`
    });
  }

  if (customer.status === 'INACTIVE') {
    return res.status(400).json({
      success: false,
      message: `Customer ${customer.full_name} is marked as INACTIVE. Please activate the account first.`
    });
  }

  const currentBalance = Number(customer.current_balance);
  const creditLimit = Number(customer.credit_limit);
  const newTotalBalance = currentBalance + parsedAmount;

  // Credit Limit Check
  if (creditLimit > 0 && newTotalBalance > creditLimit && !override_limit) {
    return res.status(400).json({
      success: false,
      isLimitExceeded: true,
      currentBalance,
      creditLimit,
      exceededBy: newTotalBalance - creditLimit,
      message: `Credit limit exceeded! Customer's current balance is KES ${currentBalance.toLocaleString()} and credit limit is KES ${creditLimit.toLocaleString()}. Adding KES ${parsedAmount.toLocaleString()} will exceed the limit by KES ${(newTotalBalance - creditLimit).toLocaleString()}. Confirm with override to proceed.`
    });
  }

  const referenceNumber = generateDebtReference(req.user!.shop_id!);

  try {
    const result = transaction(() => {
      // 1. Insert Debt
      const debtRes = execute(
        `INSERT INTO debts (
          customer_id, shop_id, reference_number, description, amount, amount_paid, 
          balance, due_date, status, notes, created_by
        ) VALUES (?, ?, ?, ?, ?, 0.0, ?, ?, 'UNPAID', ?, ?)`,
        [
          customer_id,
          req.user!.shop_id,
          referenceNumber,
          description.trim(),
          parsedAmount,
          parsedAmount, // initial balance = amount
          due_date,
          notes?.trim() || '',
          req.user!.id
        ]
      );
      const debtId = debtRes.lastInsertRowid;

      // 2. Add Notification
      execute(
        `INSERT INTO notifications (shop_id, user_id, title, message, type, metadata)
        VALUES (?, ?, ?, ?, 'DEBT_CREATED', ?)`,
        [
          req.user!.shop_id,
          req.user!.id,
          `New Debt: ${customer.full_name}`,
          `Recorded credit purchase of KES ${parsedAmount.toLocaleString()} (${description}) for ${customer.full_name}. Ref: ${referenceNumber}`,
          JSON.stringify({ customerId: customer_id, debtId, amount: parsedAmount, referenceNumber })
        ]
      );

      // 3. Log Audit
      logAudit(
        req.user!.shop_id,
        req.user!.id,
        req.user!.full_name,
        'CREATE_DEBT',
        'DEBT',
        debtId,
        `Recorded credit DL-${referenceNumber} for ${customer.full_name}: KES ${parsedAmount.toLocaleString()} (${description})`
      );

      return { debtId, referenceNumber };
    });

    const newDebt = queryOne('SELECT * FROM debts WHERE id = ?', [result.debtId]);

    return res.status(201).json({
      success: true,
      message: `Credit purchase of KES ${parsedAmount.toLocaleString()} recorded successfully for ${customer.full_name}.`,
      debt: newDebt
    });
  } catch (err: any) {
    console.error('Error creating debt:', err);
    return res.status(500).json({ success: false, message: 'Failed to record debt transaction.' });
  }
});

// POST /api/debts/:id/cancel - Cancel a debt
debtsRouter.post('/:id/cancel', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const debtId = parseInt(req.params.id, 10);
  const { reason } = req.body;

  const debt = queryOne<any>(
    `SELECT d.*, c.full_name as customer_name 
    FROM debts d 
    JOIN customers c ON d.customer_id = c.id 
    WHERE d.id = ? AND d.shop_id = ?`,
    [debtId, req.user!.shop_id]
  );

  if (!debt) {
    return res.status(404).json({ success: false, message: 'Debt not found.' });
  }

  if (debt.status === 'CANCELLED') {
    return res.status(400).json({ success: false, message: 'Debt is already cancelled.' });
  }

  if (Number(debt.amount_paid) > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel debt with existing payments (KES ${Number(debt.amount_paid).toLocaleString()} paid). Please refund or adjust payments first.`
    });
  }

  transaction(() => {
    execute(
      `UPDATE debts SET status = 'CANCELLED', notes = notes || ?, updated_at = datetime('now') WHERE id = ? AND shop_id = ?`,
      [` [CANCELLED: ${reason || 'By shop owner'}]`, debtId, req.user!.shop_id]
    );

    logAudit(
      req.user!.shop_id,
      req.user!.id,
      req.user!.full_name,
      'CANCEL_DEBT',
      'DEBT',
      debtId,
      `Cancelled debt ${debt.reference_number} for ${debt.customer_name}. Reason: ${reason || 'N/A'}`
    );
  });

  return res.json({ success: true, message: `Debt ${debt.reference_number} has been cancelled.` });
});
