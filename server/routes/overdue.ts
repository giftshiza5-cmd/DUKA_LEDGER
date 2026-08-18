import { Router, Response } from 'express';
import { query, queryOne } from '../db.js';
import { AuthRequest, authenticateToken, requireShop } from '../middleware/auth.js';
import { syncOverdueDebts } from './debts.js';

export const overdueRouter = Router();

// GET /api/overdue - List overdue debts categorized by severity
overdueRouter.get('/', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const shopId = req.user!.shop_id!;
  syncOverdueDebts(shopId);

  const debts = query<any>(
    `SELECT 
      d.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      c.customer_code,
      c.credit_limit,
      s.shop_name,
      CAST((julianday('now') - julianday(d.due_date)) as INTEGER) as days_overdue
    FROM debts d
    JOIN customers c ON d.customer_id = c.id
    JOIN shops s ON d.shop_id = s.id
    WHERE d.shop_id = ? 
      AND (d.status = 'OVERDUE' OR (d.status IN ('UNPAID', 'PARTIALLY_PAID') AND date(d.due_date) < date('now')))
      AND d.balance > 0
    ORDER BY days_overdue DESC, d.balance DESC`,
    [shopId]
  );

  const categorized = {
    tier1_recent: [] as any[],    // 1 - 7 days overdue
    tier2_moderate: [] as any[],  // 8 - 30 days overdue
    tier3_severe: [] as any[],    // 30+ days overdue
    total_overdue_amount: 0,
    total_overdue_count: debts.length
  };

  debts.forEach(d => {
    const days = Math.max(1, Number(d.days_overdue || 1));
    const debtObj = {
      ...d,
      amount: Number(d.amount),
      amount_paid: Number(d.amount_paid),
      balance: Number(d.balance),
      days_overdue: days,
      severity: days > 30 ? 'CRITICAL' : (days > 7 ? 'MODERATE' : 'MILD')
    };

    categorized.total_overdue_amount += debtObj.balance;

    if (days <= 7) {
      categorized.tier1_recent.push(debtObj);
    } else if (days <= 30) {
      categorized.tier2_moderate.push(debtObj);
    } else {
      categorized.tier3_severe.push(debtObj);
    }
  });

  return res.json({
    success: true,
    data: categorized
  });
});

// POST /api/overdue/reminder - Generate reminder message payload and WhatsApp URL
overdueRouter.post('/reminder', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { debt_id, tone = 'friendly' } = req.body;

  const debt = queryOne<any>(
    `SELECT 
      d.*,
      c.full_name as customer_name,
      c.phone as customer_phone,
      s.shop_name,
      s.phone as shop_phone,
      CAST((julianday('now') - julianday(d.due_date)) as INTEGER) as days_overdue
    FROM debts d
    JOIN customers c ON d.customer_id = c.id
    JOIN shops s ON d.shop_id = s.id
    WHERE d.id = ? AND d.shop_id = ?`,
    [debt_id, req.user!.shop_id]
  );

  if (!debt) {
    return res.status(404).json({ success: false, message: 'Debt not found.' });
  }

  const days = Math.max(1, Number(debt.days_overdue || 1));
  const amount = Number(debt.balance).toLocaleString();
  const shopName = debt.shop_name;
  const custName = debt.customer_name.split(' ')[0] || debt.customer_name;

  let message = '';
  if (tone === 'formal') {
    message = `Habari ${custName}, this is an official credit reminder from ${shopName}. Your outstanding balance of KES ${amount} for Ref ${debt.reference_number} was due on ${debt.due_date} (${days} days overdue). Kindly settle via M-Pesa or visit our shop. Thank you.`;
  } else if (tone === 'urgent') {
    message = `Urgent Notice: Habari ${custName}, your credit balance of KES ${amount} at ${shopName} is now ${days} days overdue. Please make an immediate payment today or reach out to us at ${debt.shop_phone} to arrange settlement. Asante.`;
  } else {
    // Friendly default
    message = `Habari ${custName}, this is a friendly reminder from ${shopName}. Your outstanding ledger balance is KES ${amount} (Ref: ${debt.reference_number}). Kindly make your payment at your earliest convenience. Asante sana!`;
  }

  // Format phone for WhatsApp (remove +, spaces, leading 0 to 254)
  let cleanPhone = debt.customer_phone.replace(/[\s+-]/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '254' + cleanPhone.substring(1);
  }

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  const smsUrl = `sms:${debt.customer_phone}?body=${encodeURIComponent(message)}`;

  return res.json({
    success: true,
    reminder: {
      customer_name: debt.customer_name,
      customer_phone: debt.customer_phone,
      balance: Number(debt.balance),
      days_overdue: days,
      message,
      whatsappUrl,
      smsUrl
    }
  });
});
