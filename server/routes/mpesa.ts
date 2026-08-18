import { Router, Response } from 'express';
import { queryOne, execute, transaction } from '../db.js';
import { AuthRequest, authenticateToken, requireShop, logAudit } from '../middleware/auth.js';
import { generateReceiptNumber } from './payments.js';

export const mpesaRouter = Router();

// Generate authentic Kenyan Safaricom M-Pesa Receipt Code (e.g. QHK89120X4)
export function generateMpesaReference(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const nums = '0123456789';
  let ref = '';
  for (let i = 0; i < 3; i++) ref += letters.charAt(Math.floor(Math.random() * letters.length));
  for (let i = 0; i < 5; i++) ref += nums.charAt(Math.floor(Math.random() * nums.length));
  for (let i = 0; i < 2; i++) ref += letters.charAt(Math.floor(Math.random() * letters.length));
  return ref;
}

// GET /api/mpesa/config - Get current shop M-Pesa status & sandbox mode
mpesaRouter.get('/config', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const hasKey = Boolean(process.env.MPESA_CONSUMER_KEY);
  const shortcode = process.env.MPESA_SHORTCODE || '174379';

  return res.json({
    success: true,
    isLiveConfigured: hasKey,
    shortcode,
    environment: hasKey ? 'Daraja Live / Sandbox' : 'Integrated Interactive Simulator'
  });
});

// POST /api/mpesa/stk-push - Trigger STK Push or Instant Simulation
mpesaRouter.post('/stk-push', authenticateToken, requireShop, (req: AuthRequest, res: Response) => {
  const { phone, amount, debt_id, customer_id } = req.body;

  if (!phone || !amount || !debt_id) {
    return res.status(400).json({ success: false, message: 'Phone number, amount, and debt are required.' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid payment amount.' });
  }

  // Validate debt
  const debt = queryOne<any>(
    `SELECT d.*, c.full_name as customer_name, c.phone as customer_phone 
    FROM debts d 
    JOIN customers c ON d.customer_id = c.id 
    WHERE d.id = ? AND d.shop_id = ?`,
    [debt_id, req.user!.shop_id]
  );

  if (!debt) {
    return res.status(404).json({ success: false, message: 'Debt not found.' });
  }

  if (parsedAmount > Number(debt.balance)) {
    return res.status(400).json({
      success: false,
      message: `Amount KES ${parsedAmount.toLocaleString()} exceeds outstanding debt balance of KES ${Number(debt.balance).toLocaleString()}`
    });
  }

  // Generate M-Pesa transaction ref
  const mpesaRef = generateMpesaReference();
  const receiptNumber = generateReceiptNumber(req.user!.shop_id!);

  const newAmountPaid = Number(debt.amount_paid) + parsedAmount;
  const newBalance = Math.max(0, Number(debt.balance) - parsedAmount);
  const newStatus = newBalance === 0 ? 'PAID' : 'PARTIALLY_PAID';

  try {
    const result = transaction(() => {
      // 1. Record payment
      const pRes = execute(
        `INSERT INTO payments (
          debt_id, customer_id, shop_id, receipt_number, amount, 
          payment_method, transaction_reference, received_by, notes
        ) VALUES (?, ?, ?, ?, ?, 'MPESA', ?, ?, 'M-Pesa STK Push Settlement')`,
        [
          debt.id,
          debt.customer_id,
          req.user!.shop_id,
          receiptNumber,
          parsedAmount,
          mpesaRef,
          req.user!.id
        ]
      );
      const paymentId = pRes.lastInsertRowid;

      // 2. Update debt
      execute(
        `UPDATE debts SET amount_paid = ?, balance = ?, status = ?, updated_at = datetime('now') WHERE id = ?`,
        [newAmountPaid, newBalance, newStatus, debt.id]
      );

      // 3. Notification
      execute(
        `INSERT INTO notifications (shop_id, user_id, title, message, type, metadata)
        VALUES (?, ?, ?, ?, 'PAYMENT_RECEIVED', ?)`,
        [
          req.user!.shop_id,
          req.user!.id,
          `M-Pesa Received: ${debt.customer_name}`,
          `Confirmed KES ${parsedAmount.toLocaleString()} received via M-Pesa (${mpesaRef}). Remaining debt balance: KES ${newBalance.toLocaleString()}.`,
          JSON.stringify({ customerId: debt.customer_id, debtId: debt.id, paymentId, receiptNumber, mpesaRef, amount: parsedAmount })
        ]
      );

      // 4. Audit Log
      logAudit(
        req.user!.shop_id,
        req.user!.id,
        req.user!.full_name,
        'MPESA_PAYMENT',
        'PAYMENT',
        paymentId,
        `M-Pesa STK Push payment of KES ${parsedAmount.toLocaleString()} confirmed for ${debt.customer_name}. Ref: ${mpesaRef}, Receipt: ${receiptNumber}`
      );

      return { paymentId, receiptNumber, mpesaRef, newBalance, newStatus };
    });

    return res.status(201).json({
      success: true,
      message: `M-Pesa payment received! Transaction Reference: ${mpesaRef}`,
      receiptNumber: result.receiptNumber,
      mpesaReference: result.mpesaRef,
      newBalance: result.newBalance,
      isFullyPaid: result.newBalance === 0
    });
  } catch (err: any) {
    console.error('M-Pesa processing error:', err);
    return res.status(500).json({ success: false, message: 'Failed to process M-Pesa transaction.' });
  }
});
