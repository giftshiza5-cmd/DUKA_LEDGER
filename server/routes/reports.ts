import { Router, Response } from 'express';
import { query, queryOne } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';

export const reportsRouter = Router();

// GET /api/reports/daily
reportsRouter.get('/daily', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;
  const reportDate = (req.query.date as string) || new Date().toISOString().split('T')[0];

  // 1. Credit issued on this date
  const creditRes = queryOne<{ total: number; count: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count 
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED' AND date(created_at) = date(?)`,
    [shopId, reportDate]
  );

  // 2. Payments collected on this date
  const paymentsRes = queryOne<{ total: number; count: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count 
    FROM payments 
    WHERE shop_id = ? AND date(created_at) = date(?)`,
    [shopId, reportDate]
  );

  // 3. New customers registered on this date
  const newCustomersRes = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count 
    FROM customers 
    WHERE shop_id = ? AND date(created_at) = date(?)`,
    [shopId, reportDate]
  );

  // 4. Current total outstanding balance as of report time
  const currentOutstandingRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(balance), 0) as total 
    FROM debts 
    WHERE shop_id = ? AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')`,
    [shopId]
  );

  // 5. Transactions breakdown for the day
  const transactions = query<any>(
    `SELECT * FROM (
      SELECT 
        'DEBT' as type,
        d.reference_number as ref,
        c.full_name as customer,
        d.description,
        d.amount,
        d.created_at,
        u.full_name as recorded_by
      FROM debts d
      JOIN customers c ON d.customer_id = c.id
      LEFT JOIN users u ON d.created_by = u.id
      WHERE d.shop_id = ? AND status != 'CANCELLED' AND date(d.created_at) = date(?)

      UNION ALL

      SELECT 
        'PAYMENT' as type,
        p.receipt_number as ref,
        c.full_name as customer,
        'Payment via ' || p.payment_method || (CASE WHEN p.transaction_reference != '' THEN ' (' || p.transaction_reference || ')' ELSE '' END) as description,
        p.amount,
        p.created_at,
        u.full_name as recorded_by
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN users u ON p.received_by = u.id
      WHERE p.shop_id = ? AND date(p.created_at) = date(?)
    )
    ORDER BY created_at DESC`,
    [shopId, reportDate, shopId, reportDate]
  );

  return res.json({
    success: true,
    report: {
      date: reportDate,
      credit_issued: Number(creditRes?.total || 0),
      debts_count: Number(creditRes?.count || 0),
      payments_collected: Number(paymentsRes?.total || 0),
      payments_count: Number(paymentsRes?.count || 0),
      new_customers_count: Number(newCustomersRes?.count || 0),
      current_outstanding: Number(currentOutstandingRes?.total || 0),
      total_transactions: Number(creditRes?.count || 0) + Number(paymentsRes?.count || 0),
      transactions: transactions.map(t => ({ ...t, amount: Number(t.amount) }))
    }
  });
});

// GET /api/reports/weekly
reportsRouter.get('/weekly', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  const days = query<any>(
    `WITH RECURSIVE dates(date) AS (
      VALUES(date('now', '-6 days'))
      UNION ALL
      SELECT date(date, '+1 day')
      FROM dates
      WHERE date < date('now')
    )
    SELECT 
      dates.date,
      strftime('%w', dates.date) as day_of_week,
      CASE strftime('%w', dates.date)
        WHEN '0' THEN 'Sunday'
        WHEN '1' THEN 'Monday'
        WHEN '2' THEN 'Tuesday'
        WHEN '3' THEN 'Wednesday'
        WHEN '4' THEN 'Thursday'
        WHEN '5' THEN 'Friday'
        WHEN '6' THEN 'Saturday'
      END as day_name,
      COALESCE((
        SELECT SUM(amount) FROM debts 
        WHERE shop_id = ? AND status != 'CANCELLED' AND date(created_at) = dates.date
      ), 0) as credit_issued,
      COALESCE((
        SELECT COUNT(*) FROM debts 
        WHERE shop_id = ? AND status != 'CANCELLED' AND date(created_at) = dates.date
      ), 0) as debts_count,
      COALESCE((
        SELECT SUM(amount) FROM payments 
        WHERE shop_id = ? AND date(created_at) = dates.date
      ), 0) as payments_collected,
      COALESCE((
        SELECT COUNT(*) FROM payments 
        WHERE shop_id = ? AND date(created_at) = dates.date
      ), 0) as payments_count
    FROM dates
    ORDER BY dates.date ASC`,
    [shopId, shopId, shopId, shopId]
  );

  const totalCredit = days.reduce((acc, d) => acc + Number(d.credit_issued), 0);
  const totalCollected = days.reduce((acc, d) => acc + Number(d.payments_collected), 0);

  return res.json({
    success: true,
    report: {
      days: days.map(d => ({
        ...d,
        credit_issued: Number(d.credit_issued),
        debts_count: Number(d.debts_count),
        payments_collected: Number(d.payments_collected),
        payments_count: Number(d.payments_count)
      })),
      total_credit: totalCredit,
      total_collected: totalCollected,
      net_change: totalCredit - totalCollected
    }
  });
});

// GET /api/reports/monthly
reportsRouter.get('/monthly', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;
  const month = (req.query.month as string) || new Date().toISOString().substring(0, 7); // e.g. 2026-08

  // Total credit issued in month
  const creditRes = queryOne<{ total: number; count: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count 
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED' AND strftime('%Y-%m', created_at) = ?`,
    [shopId, month]
  );

  // Total payments collected in month
  const paymentsRes = queryOne<{ total: number; count: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count 
    FROM payments 
    WHERE shop_id = ? AND strftime('%Y-%m', created_at) = ?`,
    [shopId, month]
  );

  // New customers added in month
  const customersRes = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count 
    FROM customers 
    WHERE shop_id = ? AND strftime('%Y-%m', created_at) = ?`,
    [shopId, month]
  );

  // Breakdown by payment methods for month
  const paymentMethods = query<any>(
    `SELECT payment_method, COUNT(*) as count, COALESCE(SUM(amount), 0) as total 
    FROM payments 
    WHERE shop_id = ? AND strftime('%Y-%m', created_at) = ?
    GROUP BY payment_method`,
    [shopId, month]
  );

  return res.json({
    success: true,
    report: {
      month,
      credit_issued: Number(creditRes?.total || 0),
      debts_count: Number(creditRes?.count || 0),
      payments_collected: Number(paymentsRes?.total || 0),
      payments_count: Number(paymentsRes?.count || 0),
      new_customers: Number(customersRes?.count || 0),
      payment_methods: paymentMethods.map(p => ({
        method: p.payment_method,
        count: Number(p.count),
        total: Number(p.total)
      }))
    }
  });
});

// GET /api/reports/customers - Customer Master Debt Report
reportsRouter.get('/customers', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  const customers = query<any>(
    `SELECT 
      c.id,
      c.customer_code,
      c.full_name,
      c.phone,
      c.credit_limit,
      c.status,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount ELSE 0 END), 0) as total_borrowed,
      COALESCE(SUM(CASE WHEN d.status != 'CANCELLED' THEN d.amount_paid ELSE 0 END), 0) as total_paid,
      COALESCE(SUM(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN d.balance ELSE 0 END), 0) as current_balance,
      COUNT(CASE WHEN d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE') THEN 1 END) as active_debts_count,
      COUNT(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN 1 END) as overdue_debts_count,
      COALESCE(SUM(CASE WHEN d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')) THEN d.balance ELSE 0 END), 0) as overdue_amount,
      MAX(d.created_at) as last_debt_date,
      (SELECT MAX(created_at) FROM payments WHERE customer_id = c.id) as last_payment_date
    FROM customers c
    LEFT JOIN debts d ON c.id = d.customer_id
    WHERE c.shop_id = ?
    GROUP BY c.id
    ORDER BY current_balance DESC, c.full_name ASC`,
    [shopId]
  );

  return res.json({
    success: true,
    customers: customers.map(c => ({
      ...c,
      credit_limit: Number(c.credit_limit),
      total_borrowed: Number(c.total_borrowed),
      total_paid: Number(c.total_paid),
      current_balance: Number(c.current_balance),
      active_debts_count: Number(c.active_debts_count),
      overdue_debts_count: Number(c.overdue_debts_count),
      overdue_amount: Number(c.overdue_amount)
    }))
  });
});
