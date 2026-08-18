import express from 'express';
import path from 'path';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

import { initDatabase, seedDatabase } from './server/db.js';
import { authRouter } from './server/routes/auth.js';
import { shopsRouter } from './server/routes/shops.js';
import { customersRouter } from './server/routes/customers.js';
import { debtsRouter } from './server/routes/debts.js';
import { paymentsRouter } from './server/routes/payments.js';
import { dashboardRouter } from './server/routes/dashboard.js';
import { overdueRouter } from './server/routes/overdue.js';
import { reportsRouter } from './server/routes/reports.js';
import { notificationsRouter } from './server/routes/notifications.js';
import { staffRouter } from './server/routes/staff.js';
import { auditLogsRouter } from './server/routes/auditLogs.js';
import { adminRouter } from './server/routes/admin.js';
import { mpesaRouter } from './server/routes/mpesa.js';
import { authenticateToken, requireShop } from './server/middleware/auth.js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize SQLite database
  await initDatabase();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      app: 'Duka Ledger',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    });
  });

  // Re-seed demo database endpoint (handy for testing)
  app.post('/api/system/reseed', authenticateToken, (req: any, res) => {
    try {
      seedDatabase();
      res.json({ success: true, message: 'Database reset and re-seeded with fresh Kenyan retail demo data.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: 'Failed to reseed database: ' + err.message });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/shops', shopsRouter);
  app.use('/api/customers', customersRouter);
  app.use('/api/debts', debtsRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/overdue', overdueRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/staff', staffRouter);
  app.use('/api/audit-logs', auditLogsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/mpesa', mpesaRouter);

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=========================================`);
    console.log(` DUKA LEDGER Server is running on port ${PORT}`);
    console.log(` "Every Debt. Every Payment. Every Ledger."`);
    console.log(`=========================================`);
  });
}

startServer().catch(err => {
  console.error('Fatal Server Startup Error:', err);
  process.exit(1);
});
