import { Router, Response } from 'express';
import { query, queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';

export const paymentsRouter = Router();

// Generate unique receipt number: DL-REC-000101
export function generateReceiptNumber(shopId: number): string {
  const maxRow = queryOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM payments WHERE shop_id = ?',
    [shopId]
  );
  const nextNum = (maxRow?.count || 0) + 101;
  return `DL-REC-${String(nextNum).padStart(6, '0')}`;
}

// GET /api/payments - List all payments with filtering
paymentsRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { customer_id, debt_id, payment_method, start_date, end_date, search } = req.query;

  let sql = `
    SELECT 
      p.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      c.customer_code,
      d.reference_number as debt_reference,
      d.description as debt_description,
      d.amount as total_debt_amount,
      d.balance as current_debt_balance,
      d.status as current_debt_status,
      u.full_name as received_by_name
    FROM payments p
    JOIN customers c ON p.customer_id = c.id
    JOIN debts d ON p.debt_id = d.id
    LEFT JOIN users u ON p.received_by = u.id
    WHERE p.shop_id = ?
  `;

  const params: any[] = [req.user!.shop_id];

  if (customer_id) {
    sql += ' AND p.customer_id = ?';
    params.push(customer_id);
  }

  if (debt_id) {
    sql += ' AND p.debt_id = ?';
    params.push(debt_id);
  }

  if (payment_method && payment_method !== 'ALL') {
    sql += ' AND p.payment_method = ?';
    params.push(payment_method);
  }

  if (search) {
    sql += ' AND (p.receipt_number LIKE ? OR p.transaction_reference LIKE ? OR c.full_name LIKE ? OR c.phone LIKE ? OR d.reference_number LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }

  if (start_date) {
    sql += ' AND date(p.created_at) >= date(?)';
    params.push(start_date);
  }

  if (end_date) {
    sql += ' AND date(p.created_at) <= date(?)';
    params.push(end_date);
  }

  sql += ' ORDER BY p.created_at DESC';

  const payments = query<any>(sql, params);

  return res.json({
    success: true,
    payments: payments.map(p => ({
      ...p,
      amount: Number(p.amount),
      total_debt_amount: Number(p.total_debt_amount),
      current_debt_balance: Number(p.current_debt_balance)
    }))
  });
});

// GET /api/payments/receipt/:receiptNumber - Get full digital receipt
paymentsRouter.get('/receipt/:receiptNumber', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { receiptNumber } = req.params;

  const payment = queryOne<any>(
    `SELECT 
      p.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      c.customer_code,
      c.address as customer_address,
      d.reference_number as debt_reference,
      d.description as debt_description,
      d.amount as total_debt_amount,
      d.amount_paid as current_amount_paid,
      d.balance as current_debt_balance,
      d.status as debt_status,
      d.due_date as debt_due_date,
      s.shop_name,
      s.business_type as shop_business_type,
      s.phone as shop_phone,
      s.email as shop_email,
      s.location as shop_location,
      s.address as shop_address,
      s.currency as shop_currency,
      u.full_name as received_by_name
    FROM payments p
    JOIN customers c ON p.customer_id = c.id
    JOIN debts d ON p.debt_id = d.id
    JOIN shops s ON p.shop_id = s.id
    LEFT JOIN users u ON p.received_by = u.id
    WHERE p.receipt_number = ? AND p.shop_id = ?`,
    [receiptNumber, req.user!.shop_id]
  );

  if (!payment) {
    return res.status(404).json({ success: false, message: 'Receipt not found.' });
  }

  // Calculate previous balance at time of this payment
  const amount = Number(payment.amount);
  const remainingBalance = Number(payment.current_debt_balance);
  const previousBalance = remainingBalance + amount;

  const receipt = {
    ...payment,
    amount,
    previous_balance: previousBalance,
    remaining_balance: remainingBalance,
    total_debt_amount: Number(payment.total_debt_amount),
    current_amount_paid: Number(payment.current_amount_paid),
    qr_payload: JSON.stringify({
      app: 'DukaLedger',
      shop: payment.shop_name,
      receipt: payment.receipt_number,
      debtRef: payment.debt_reference,
      customer: payment.customer_name,
      amount: `KES ${amount.toLocaleString()}`,
      remaining: `KES ${remainingBalance.toLocaleString()}`,
      method: payment.payment_method,
      date: payment.created_at
    })
  };

  return res.json({ success: true, receipt });
});

// POST /api/payments - Record a payment with ACID transaction
paymentsRouter.post('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { debt_id, amount, payment_method, transaction_reference, notes } = req.body;

  if (!debt_id || !amount || !payment_method) {
    return res.status(400).json({
      success: false,
      message: 'Debt, payment amount, and payment method are required.'
    });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Payment amount must be greater than zero.' });
  }

  const validMethods = ['CASH', 'MPESA', 'BANK', 'CARD', 'OTHER'];
  if (!validMethods.includes(payment_method)) {
    return res.status(400).json({ success: false, message: 'Invalid payment method selected.' });
  }

  // Find Debt and Customer
  const debt = queryOne<any>(
    `SELECT d.*, c.full_name as customer_name, c.phone as customer_phone, c.id as customer_id
    FROM debts d
    JOIN customers c ON d.customer_id = c.id
    WHERE d.id = ? AND d.shop_id = ?`,
    [debt_id, req.user!.shop_id]
  );

  if (!debt) {
    return res.status(404).json({ success: false, message: 'Debt record not found.' });
  }

  if (debt.status === 'PAID') {
    return res.status(400).json({ success: false, message: 'This debt is already fully paid.' });
  }

  if (debt.status === 'CANCELLED') {
    return res.status(400).json({ success: false, message: 'Cannot record payment for a cancelled debt.' });
  }

  const currentBalance = Number(debt.balance);
  const currentAmountPaid = Number(debt.amount_paid);

  // Prevent payment greater than outstanding balance
  if (parsedAmount > currentBalance) {
    return res.status(400).json({
      success: false,
      message: `Payment amount (KES ${parsedAmount.toLocaleString()}) cannot exceed the outstanding balance of KES ${currentBalance.toLocaleString()}.`
    });
  }

  const newAmountPaid = currentAmountPaid + parsedAmount;
  const newBalance = Math.max(0, currentBalance - parsedAmount);
  const newStatus = newBalance === 0 ? 'PAID' : 'PARTIALLY_PAID';

  const receiptNumber = generateReceiptNumber(req.user!.shop_id!);

  try {
    const paymentResult = transaction(() => {
      // 1. Insert Payment
      const pRes = execute(
        `INSERT INTO payments (
          debt_id, customer_id, shop_id, receipt_number, amount, 
          payment_method, transaction_reference, received_by, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          debt.id,
          debt.customer_id,
          req.user!.shop_id,
          receiptNumber,
          parsedAmount,
          payment_method,
          transaction_reference?.trim() || '',
          req.user!.id,
          notes?.trim() || ''
        ]
      );
      const paymentId = pRes.lastInsertRowid;

      // 2. Update Debt Balance and Status
      execute(
        `UPDATE debts 
        SET amount_paid = ?, balance = ?, status = ?, updated_at = datetime('now')
        WHERE id = ?`,
        [newAmountPaid, newBalance, newStatus, debt.id]
      );

      // 3. Insert Notification
      const notifMsg = newBalance === 0
        ? `Debt CLEARED! ${debt.customer_name} paid KES ${parsedAmount.toLocaleString()} via ${payment_method}. Remaining balance: KES 0.`
        : `Payment received: ${debt.customer_name} paid KES ${parsedAmount.toLocaleString()} via ${payment_method}. Remaining: KES ${newBalance.toLocaleString()}.`;

      execute(
        `INSERT INTO notifications (shop_id, user_id, title, message, type, metadata)
        VALUES (?, ?, ?, ?, 'PAYMENT_RECEIVED', ?)`,
        [
          req.user!.shop_id,
          req.user!.id,
          `Payment: ${debt.customer_name}`,
          notifMsg,
          JSON.stringify({ customerId: debt.customer_id, debtId: debt.id, paymentId, receiptNumber, amount: parsedAmount, balance: newBalance })
        ]
      );

      // 4. Log Audit
      logAudit(
        req.user!.shop_id,
        req.user!.id,
        req.user!.full_name,
        'RECORD_PAYMENT',
        'PAYMENT',
        paymentId,
        `Recorded payment of KES ${parsedAmount.toLocaleString()} (${payment_method}) for ${debt.customer_name} on debt ${debt.reference_number}. New balance: KES ${newBalance.toLocaleString()}`
      );

      return { paymentId, receiptNumber, newBalance, newStatus };
    });

    const isFullyPaid = newBalance === 0;

    return res.status(201).json({
      success: true,
      message: isFullyPaid 
        ? `Debt ${debt.reference_number} fully settled! Receipt: ${receiptNumber}` 
        : `Payment of KES ${parsedAmount.toLocaleString()} recorded. Remaining: KES ${newBalance.toLocaleString()}`,
      receiptNumber,
      isFullyPaid,
      paymentId: paymentResult.paymentId,
      newBalance,
      newStatus
    });
  } catch (err: any) {
    console.error('Error processing payment:', err);
    return res.status(500).json({ success: false, message: 'Payment processing failed. Transaction rolled back.' });
  }
});
