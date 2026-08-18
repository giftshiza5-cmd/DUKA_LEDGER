import { Router, Response } from 'express';
import { query, queryOne } from '../db.js';
import { AuthRequest, authenticateToken, requireShop } from '../middleware/auth.js';
import { syncOverdueDebts } from './debts.js';
import { generateShopAIInsights } from '../gemini.js';

export const dashboardRouter = Router();

// GET /api/dashboard/summary
dashboardRouter.get('/summary', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  // Sync overdue status first
  syncOverdueDebts(shopId);

  // 1. Total Outstanding Amount (unpaid + partially_paid + overdue)
  const outstandingRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(balance), 0) as total 
    FROM debts 
    WHERE shop_id = ? AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')`,
    [shopId]
  );

  // 2. Collected Today
  const collectedTodayRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
    FROM payments 
    WHERE shop_id = ? AND date(created_at) = date('now')`,
    [shopId]
  );

  // 3. Collected This Week
  const collectedThisWeekRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
    FROM payments 
    WHERE shop_id = ? AND date(created_at) >= date('now', '-7 days')`,
    [shopId]
  );

  // 4. Collected This Month
  const collectedThisMonthRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
    FROM payments 
    WHERE shop_id = ? AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')`,
    [shopId]
  );

  // 5. Credit Given Today
  const creditTodayRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED' AND date(created_at) = date('now')`,
    [shopId]
  );

  // 6. Credit Given This Month
  const creditThisMonthRes = queryOne<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total 
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')`,
    [shopId]
  );

  // 7. Total Overdue
  const overdueRes = queryOne<{ total: number; count: number }>(
    `SELECT COALESCE(SUM(balance), 0) as total, COUNT(*) as count 
    FROM debts 
    WHERE shop_id = ? AND (status = 'OVERDUE' OR (status IN ('UNPAID', 'PARTIALLY_PAID') AND date(due_date) < date('now')))`,
    [shopId]
  );

  // 8. Customer Counts & Debt Stats
  const statsRes = queryOne<{
    total_customers: number;
    active_debts_count: number;
    paid_debts_count: number;
    partial_debts_count: number;
  }>(
    `SELECT 
      (SELECT COUNT(*) FROM customers WHERE shop_id = ?) as total_customers,
      (SELECT COUNT(*) FROM debts WHERE shop_id = ? AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')) as active_debts_count,
      (SELECT COUNT(*) FROM debts WHERE shop_id = ? AND status = 'PAID') as paid_debts_count,
      (SELECT COUNT(*) FROM debts WHERE shop_id = ? AND status = 'PARTIALLY_PAID') as partial_debts_count`,
    [shopId, shopId, shopId, shopId]
  );

  return res.json({
    success: true,
    summary: {
      total_outstanding: Number(outstandingRes?.total || 0),
      collected_today: Number(collectedTodayRes?.total || 0),
      collected_this_week: Number(collectedThisWeekRes?.total || 0),
      collected_this_month: Number(collectedThisMonthRes?.total || 0),
      credit_given_today: Number(creditTodayRes?.total || 0),
      credit_given_this_month: Number(creditThisMonthRes?.total || 0),
      total_overdue: Number(overdueRes?.total || 0),
      overdue_count: Number(overdueRes?.count || 0),
      total_customers: Number(statsRes?.total_customers || 0),
      active_debts_count: Number(statsRes?.active_debts_count || 0),
      paid_debts_count: Number(statsRes?.paid_debts_count || 0),
      partial_debts_count: Number(statsRes?.partial_debts_count || 0)
    }
  });
});

// GET /api/dashboard/charts - Real calculated data for charts
dashboardRouter.get('/charts', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;
  const timeframe = (req.query.timeframe as string) || '7d';

  let daysBack = 7;
  if (timeframe === '30d') daysBack = 30;
  if (timeframe === '3m') daysBack = 90;
  if (timeframe === '12m') daysBack = 365;

  // 1. Credit vs Collections Timeline
  const trendDays = query<any>(
    `WITH RECURSIVE dates(date) AS (
      VALUES(date('now', '-' || ? || ' days'))
      UNION ALL
      SELECT date(date, '+1 day')
      FROM dates
      WHERE date < date('now')
    )
    SELECT 
      dates.date,
      strftime('%d %b', dates.date) as label,
      COALESCE((
        SELECT SUM(amount) FROM debts 
        WHERE shop_id = ? AND status != 'CANCELLED' AND date(created_at) = dates.date
      ), 0) as credit_issued,
      COALESCE((
        SELECT SUM(amount) FROM payments 
        WHERE shop_id = ? AND date(created_at) = dates.date
      ), 0) as payments_collected
    FROM dates
    ORDER BY dates.date ASC`,
    [daysBack - 1, shopId, shopId]
  );

  // 2. Outstanding Debt Status Breakdown
  const statusCounts = query<any>(
    `SELECT 
      status,
      COUNT(*) as count,
      COALESCE(SUM(balance), 0) as total_balance,
      COALESCE(SUM(amount), 0) as total_amount
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED'
    GROUP BY status`,
    [shopId]
  );

  // 3. Payment Methods Breakdown
  const paymentMethods = query<any>(
    `SELECT 
      payment_method,
      COUNT(*) as count,
      COALESCE(SUM(amount), 0) as total_amount
    FROM payments 
    WHERE shop_id = ?
    GROUP BY payment_method`,
    [shopId]
  );

  // 4. Top Debtors (Top 5 customers with largest balance)
  const topDebtors = query<any>(
    `SELECT 
      c.id,
      c.full_name,
      c.phone,
      c.customer_code,
      COALESCE(SUM(d.balance), 0) as current_balance,
      COUNT(d.id) as active_debts_count
    FROM customers c
    JOIN debts d ON c.id = d.customer_id
    WHERE c.shop_id = ? AND d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')
    GROUP BY c.id
    HAVING current_balance > 0
    ORDER BY current_balance DESC
    LIMIT 5`,
    [shopId]
  );

  return res.json({
    success: true,
    charts: {
      timeline: trendDays.map(d => ({
        date: d.date,
        label: d.label,
        credit_issued: Number(d.credit_issued),
        payments_collected: Number(d.payments_collected)
      })),
      status_breakdown: statusCounts.map(s => ({
        status: s.status,
        count: Number(s.count),
        total_balance: Number(s.total_balance),
        total_amount: Number(s.total_amount)
      })),
      payment_methods: paymentMethods.map(p => ({
        method: p.payment_method,
        count: Number(p.count),
        total_amount: Number(p.total_amount)
      })),
      top_debtors: topDebtors.map(t => ({
        id: t.id,
        full_name: t.full_name,
        phone: t.phone,
        customer_code: t.customer_code,
        current_balance: Number(t.current_balance),
        active_debts_count: Number(t.active_debts_count)
      }))
    }
  });
});

// GET /api/dashboard/activity - Recent activity stream
dashboardRouter.get('/activity', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  // Combine recent debts, payments, and overdue alerts into unified feed
  const activities = query<any>(
    `SELECT * FROM (
      SELECT 
        'DEBT_ISSUED' as activity_type,
        d.id as entity_id,
        d.reference_number as reference,
        c.full_name as customer_name,
        c.id as customer_id,
        d.amount,
        d.description as details,
        d.created_at,
        u.full_name as actor_name
      FROM debts d
      JOIN customers c ON d.customer_id = c.id
      LEFT JOIN users u ON d.created_by = u.id
      WHERE d.shop_id = ? AND d.status != 'CANCELLED'

      UNION ALL

      SELECT 
        'PAYMENT_RECEIVED' as activity_type,
        p.id as entity_id,
        p.receipt_number as reference,
        c.full_name as customer_name,
        c.id as customer_id,
        p.amount,
        'Paid via ' || p.payment_method || (CASE WHEN p.transaction_reference != '' THEN ' (' || p.transaction_reference || ')' ELSE '' END) as details,
        p.created_at,
        u.full_name as actor_name
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN users u ON p.received_by = u.id
      WHERE p.shop_id = ?
    )
    ORDER BY created_at DESC
    LIMIT 15`,
    [shopId, shopId]
  );

  return res.json({
    success: true,
    activities: activities.map(a => ({
      ...a,
      amount: Number(a.amount)
    }))
  });
});

// GET /api/dashboard/insights - Real computed business insights
dashboardRouter.get('/insights', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  // 1. Total Outstanding & Total Borrowed
  const totals = queryOne<any>(
    `SELECT 
      COALESCE(SUM(amount), 0) as total_credit,
      COALESCE(SUM(amount_paid), 0) as total_collected,
      COALESCE(SUM(balance), 0) as total_outstanding
    FROM debts 
    WHERE shop_id = ? AND status != 'CANCELLED'`,
    [shopId]
  );

  // 2. Collection Rate this month
  const monthData = queryOne<any>(
    `SELECT 
      COALESCE((
        SELECT SUM(amount) FROM payments 
        WHERE shop_id = ? AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
      ), 0) as month_collected,
      COALESCE((
        SELECT SUM(amount) FROM debts 
        WHERE shop_id = ? AND status != 'CANCELLED' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
      ), 0) as month_credit`,
    [shopId, shopId]
  );

  // 3. Top 3 debtors concentration
  const top3 = query<any>(
    `SELECT COALESCE(SUM(balance), 0) as bal 
    FROM debts 
    WHERE shop_id = ? AND status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')
    GROUP BY customer_id
    ORDER BY bal DESC
    LIMIT 3`,
    [shopId]
  );

  const totalOutstanding = Number(totals?.total_outstanding || 0);
  const top3Sum = top3.reduce((acc, curr) => acc + Number(curr.bal), 0);
  const concentrationRate = totalOutstanding > 0 ? Math.round((top3Sum / totalOutstanding) * 100) : 0;

  const monthCredit = Number(monthData?.month_credit || 0);
  const monthCollected = Number(monthData?.month_collected || 0);
  const collectionRate = monthCredit > 0 ? Math.round((monthCollected / monthCredit) * 100) : (monthCollected > 0 ? 100 : 0);

  // 4. Overdue share
  const overdueData = queryOne<any>(
    `SELECT COALESCE(SUM(balance), 0) as overdue_sum, COUNT(*) as overdue_count
    FROM debts 
    WHERE shop_id = ? AND (status = 'OVERDUE' OR (status IN ('UNPAID', 'PARTIALLY_PAID') AND date(due_date) < date('now')))`,
    [shopId]
  );

  const overdueSum = Number(overdueData?.overdue_sum || 0);
  const overduePct = totalOutstanding > 0 ? Math.round((overdueSum / totalOutstanding) * 100) : 0;

  const insights = [
    {
      title: 'Current Outstanding Portfolio',
      value: `KES ${totalOutstanding.toLocaleString()}`,
      description: `Your registered customers currently owe KES ${totalOutstanding.toLocaleString()} in active credit balances.`,
      type: 'neutral'
    },
    {
      title: 'Monthly Collection Efficiency',
      value: `${collectionRate}%`,
      description: `You have collected KES ${monthCollected.toLocaleString()} this month against KES ${monthCredit.toLocaleString()} in new credit issued.`,
      type: collectionRate >= 75 ? 'positive' : 'warning'
    },
    {
      title: 'Credit Concentration Risk',
      value: `${concentrationRate}%`,
      description: `${top3.length} customers account for ${concentrationRate}% of your total outstanding credit.`,
      type: concentrationRate > 50 ? 'warning' : 'positive'
    },
    {
      title: 'Overdue Exposure',
      value: `${overduePct}%`,
      description: `KES ${overdueSum.toLocaleString()} (${overdueData?.overdue_count || 0} debts) is currently past its agreed due date.`,
      type: overduePct > 20 ? 'negative' : 'positive'
    }
  ];

  return res.json({
    success: true,
    insights,
    metrics: {
      totalOutstanding,
      collectionRate,
      concentrationRate,
      overduePct,
      overdueSum
    }
  });
});

// GET /api/dashboard/ai-analysis - Real-time AI financial intelligence from live ledger
dashboardRouter.get('/ai-analysis', authenticateToken, requireShop, async (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;

  try {
    const shop = queryOne<any>(`SELECT name FROM shops WHERE id = ?`, [shopId]);
    const totals = queryOne<any>(
      `SELECT 
        COALESCE(SUM(amount), 0) as total_credit,
        COALESCE(SUM(amount_paid), 0) as total_collected,
        COALESCE(SUM(balance), 0) as total_outstanding
      FROM debts 
      WHERE shop_id = ? AND status != 'CANCELLED'`,
      [shopId]
    );

    const overdueData = queryOne<any>(
      `SELECT COALESCE(SUM(balance), 0) as overdue_sum, COUNT(*) as overdue_count
      FROM debts 
      WHERE shop_id = ? AND (status = 'OVERDUE' OR (status IN ('UNPAID', 'PARTIALLY_PAID') AND date(due_date) < date('now')))`,
      [shopId]
    );

    const custCount = queryOne<any>(`SELECT COUNT(*) as count FROM customers WHERE shop_id = ?`, [shopId]);

    const topDebtors = query<any>(
      `SELECT c.full_name as customer, c.phone, COALESCE(SUM(d.balance), 0) as balance
      FROM customers c
      JOIN debts d ON c.id = d.customer_id
      WHERE c.shop_id = ? AND d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')
      GROUP BY c.id
      ORDER BY balance DESC
      LIMIT 5`,
      [shopId]
    );

    const recentDebts = query<any>(
      `SELECT c.full_name as customer, d.amount, d.description,
        MAX(0, CAST(julianday('now') - julianday(d.due_date) AS INTEGER)) as daysOverdue
      FROM debts d
      JOIN customers c ON d.customer_id = c.id
      WHERE d.shop_id = ? AND d.status IN ('UNPAID', 'PARTIALLY_PAID', 'OVERDUE')
      ORDER BY d.created_at DESC
      LIMIT 5`,
      [shopId]
    );

    const totalOut = Number(totals?.total_outstanding || 0);
    const totalCredit = Number(totals?.total_credit || 0);
    const totalCollected = Number(totals?.total_collected || 0);
    const collectionRate = totalCredit > 0 ? Math.round((totalCollected / totalCredit) * 100) : 100;

    const aiResult = await generateShopAIInsights({
      shopName: shop?.name || 'My Duka',
      totalOutstanding: totalOut,
      totalOverdue: Number(overdueData?.overdue_sum || 0),
      overdueCount: Number(overdueData?.overdue_count || 0),
      collectionRate,
      totalCustomers: Number(custCount?.count || 0),
      recentDebts: recentDebts.map(d => ({
        customer: d.customer,
        amount: Number(d.amount),
        daysOverdue: Number(d.daysOverdue),
        description: d.description || 'Credit purchase'
      })),
      topDebtors: topDebtors.map(t => ({
        customer: t.customer,
        balance: Number(t.balance),
        phone: t.phone
      }))
    });

    return res.json({
      success: true,
      analysis: aiResult
    });
  } catch (err: any) {
    console.error('AI Analysis error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate AI analysis.' });
  }
});
