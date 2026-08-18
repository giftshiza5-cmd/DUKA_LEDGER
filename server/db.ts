import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_FILE_PATH = path.join(process.cwd(), 'duka_ledger.sqlite');

let db: Database;

export interface QueryResult<T = any> {
  rows: T[];
  changes?: number;
  lastInsertRowid?: number;
}

export async function initDatabase(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE_PATH)) {
    try {
      const fileBuffer = fs.readFileSync(DB_FILE_PATH);
      db = new SQL.Database(fileBuffer);
      console.log('Loaded existing SQLite database from disk.');
    } catch (err) {
      console.error('Error loading SQLite database file, creating fresh:', err);
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
    console.log('Created fresh in-memory SQLite database.');
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;');

  // Create tables schema
  createSchema(db);

  // Auto-seed if empty
  const count = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users');
  if (!count || count.count === 0) {
    console.log('Database is empty. Seeding initial demo data...');
    seedDatabase(db);
  }

  saveDatabase();
  return db;
}

export function saveDatabase(): void {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_FILE_PATH, buffer);
  } catch (err) {
    console.error('Failed to persist database to disk:', err);
  }
}

function createSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('SHOP_OWNER', 'SHOP_STAFF', 'ADMIN')),
      profile_image TEXT,
      shop_id INTEGER,
      status TEXT DEFAULT 'ACTIVE',
      last_login TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      shop_name TEXT NOT NULL,
      business_type TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      location TEXT NOT NULL,
      address TEXT,
      currency TEXT DEFAULT 'KES',
      logo TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      customer_code TEXT NOT NULL,
      profile_image TEXT,
      credit_limit REAL DEFAULT 10000.0,
      notes TEXT,
      status TEXT DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'INACTIVE', 'BLOCKED')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id);
    CREATE INDEX IF NOT EXISTS idx_customers_code ON customers(customer_code);

    CREATE TABLE IF NOT EXISTS debts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      shop_id INTEGER NOT NULL,
      reference_number TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      amount_paid REAL DEFAULT 0.0 CHECK(amount_paid >= 0),
      balance REAL NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED')),
      notes TEXT,
      created_by INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_debts_shop ON debts(shop_id);
    CREATE INDEX IF NOT EXISTS idx_debts_customer ON debts(customer_id);
    CREATE INDEX IF NOT EXISTS idx_debts_ref ON debts(reference_number);

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      debt_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      shop_id INTEGER NOT NULL,
      receipt_number TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL CHECK(amount > 0),
      payment_method TEXT NOT NULL CHECK(payment_method IN ('CASH', 'MPESA', 'BANK', 'CARD', 'OTHER')),
      transaction_reference TEXT,
      received_by INTEGER NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
      FOREIGN KEY (received_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_payments_shop ON payments(shop_id);
    CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
    CREATE INDEX IF NOT EXISTS idx_payments_debt ON payments(debt_id);
    CREATE INDEX IF NOT EXISTS idx_payments_receipt ON payments(receipt_number);

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      user_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('DEBT_OVERDUE', 'PAYMENT_RECEIVED', 'CREDIT_LIMIT_REACHED', 'LARGE_TRANSACTION', 'SYSTEM', 'DEBT_CREATED')),
      is_read INTEGER DEFAULT 0,
      metadata TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER,
      user_id INTEGER,
      user_name TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id INTEGER,
      details TEXT,
      ip_address TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS staff_invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      user_id INTEGER,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      role TEXT DEFAULT 'SHOP_STAFF',
      permissions TEXT,
      status TEXT DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'INACTIVE')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
    );
  `);
}

// Database helper functions with strict type safety and parameter binding
export function query<T = any>(sql: string, params: any[] = []): T[] {
  if (!db) throw new Error('Database not initialized');
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results: T[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject() as unknown as T);
    }
    stmt.free();
    return results;
  } catch (err: any) {
    console.error('SQL Query Error:', err.message, 'SQL:', sql, 'Params:', params);
    throw err;
  }
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const rows = query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function execute(sql: string, params: any[] = []): { changes: number; lastInsertRowid: number } {
  if (!db) throw new Error('Database not initialized');
  try {
    db.run(sql, params);
    saveDatabase();
    
    // Get last insert rowid and changes
    const rowidRes = queryOne<{ id: number }>('SELECT last_insert_rowid() as id');
    const changesRes = queryOne<{ changes: number }>('SELECT changes() as changes');
    
    return {
      lastInsertRowid: rowidRes?.id || 0,
      changes: changesRes?.changes || 0
    };
  } catch (err: any) {
    console.error('SQL Execute Error:', err.message, 'SQL:', sql, 'Params:', params);
    throw err;
  }
}

// ACID Transaction Execution Wrapper
export function transaction<T>(callback: () => T): T {
  if (!db) throw new Error('Database not initialized');
  db.run('BEGIN TRANSACTION;');
  try {
    const result = callback();
    db.run('COMMIT;');
    saveDatabase();
    return result;
  } catch (error) {
    db.run('ROLLBACK;');
    console.error('Transaction rolled back due to error:', error);
    throw error;
  }
}

// Database Seeding with realistic Kenyan retail data
export function seedDatabase(targetDb: Database = db): void {
  const salt = bcrypt.genSaltSync(10);
  const adminPassHash = bcrypt.hashSync('Admin@2026!', salt);
  const ownerPassHash = bcrypt.hashSync('Owner@2026!', salt);
  const staffPassHash = bcrypt.hashSync('Staff@2026!', salt);

  // 1. Insert Users
  targetDb.run(`
    INSERT INTO users (id, full_name, email, phone, password_hash, role, profile_image, shop_id, status)
    VALUES 
      (1, 'System Administrator', 'admin@dukaledger.co.ke', '+254700000000', '${adminPassHash}', 'ADMIN', '', NULL, 'ACTIVE'),
      (2, 'Mama Njeri (Grace Wambui)', 'mama.njeri@gmail.com', '+254712345678', '${ownerPassHash}', 'SHOP_OWNER', '', 1, 'ACTIVE'),
      (3, 'Dennis Mwangi', 'dennis.staff@gmail.com', '+254722998877', '${staffPassHash}', 'SHOP_STAFF', '', 1, 'ACTIVE'),
      (4, 'Joseph Baraka', 'baraka.store@gmail.com', '+254733112233', '${ownerPassHash}', 'SHOP_OWNER', '', 2, 'ACTIVE');
  `);

  // 2. Insert Shops
  targetDb.run(`
    INSERT INTO shops (id, owner_id, shop_name, business_type, phone, email, location, address, currency, notes)
    VALUES 
      (1, 2, 'Mama Njeri Mini Mart & Cereals', 'Grocery / Mini-Market', '+254712345678', 'mama.njeri@gmail.com', 'Nairobi, Kangemi Market', 'Stall No. B-14, Old Kangemi Rd', 'KES', 'Reliable grocery and household goods supplier since 2018'),
      (2, 4, 'Baraka Hardware & Agrovet', 'Hardware & Farm Supplies', '+254733112233', 'baraka.store@gmail.com', 'Nakuru Town', 'Kenyatta Avenue, Plot 42', 'KES', 'General construction and animal feeds distributor');
  `);

  // 3. Update shop_id references for users
  targetDb.run(`UPDATE users SET shop_id = 1 WHERE id IN (2, 3);`);
  targetDb.run(`UPDATE users SET shop_id = 2 WHERE id = 4;`);

  // 4. Insert Customers for Shop 1
  targetDb.run(`
    INSERT INTO customers (id, shop_id, full_name, phone, email, address, customer_code, credit_limit, notes, status, created_at)
    VALUES 
      (1, 1, 'John Kamau', '+254712345678', 'john.kamau@gmail.com', 'Kangemi Waruku, House 12', 'DL-CUS-0001', 15000.0, 'Regular neighborhood customer. Pays promptly on salary day.', 'ACTIVE', '2026-06-10 09:15:00'),
      (2, 1, 'Mary Wanjiku', '+254722334455', 'mary.wanjiku@yahoo.com', 'Loresho Ridge, Gate 4', 'DL-CUS-0002', 25000.0, 'Runs a small local daycare, buys milk and flour weekly.', 'ACTIVE', '2026-06-12 11:30:00'),
      (3, 1, 'Peter Otieno', '+254733445566', 'peter.otieno@gmail.com', 'Mountain View Estate, Block C', 'DL-CUS-0003', 10000.0, 'Electrician. Sometimes delays by a week when waiting for contract payments.', 'ACTIVE', '2026-06-15 14:00:00'),
      (4, 1, 'Grace Njeri', '+254701234567', 'grace.njeri@outlook.com', 'Kangemi Sodom, Plot 8', 'DL-CUS-0004', 20000.0, 'Tailor next door. Always pays via M-Pesa.', 'ACTIVE', '2026-07-01 10:20:00'),
      (5, 1, 'Brian Kiprono', '+254745678901', 'brian.k@gmail.com', 'Uthiru 87, Near Chief''s Camp', 'DL-CUS-0005', 8000.0, 'Bodaboda operator. Daily customer.', 'ACTIVE', '2026-07-05 16:45:00'),
      (6, 1, 'Fatuma Hassan', '+254756789012', 'fatuma.h@gmail.com', 'Westlands, Muthithi Rd', 'DL-CUS-0006', 30000.0, 'Supplies baked snacks to local offices.', 'ACTIVE', '2026-07-10 08:00:00'),
      (7, 1, 'Samuel Mwangi', '+254767890123', 'samuel.m@gmail.com', 'Kangemi Gichagi, Flat 3B', 'DL-CUS-0007', 12000.0, 'Currently struggling with overdue debts, do not extend more credit without approval.', 'BLOCKED', '2026-07-15 13:10:00'),
      (8, 1, 'Agnes Mutua', '+254778901234', 'agnes.mutua@gmail.com', 'Kabete, Vetlab Road', 'DL-CUS-0008', 18000.0, 'School teacher at Kangemi Primary. Pays at end of month.', 'ACTIVE', '2026-08-01 15:30:00');
  `);

  // 5. Insert Debts for Shop 1
  targetDb.run(`
    INSERT INTO debts (id, customer_id, shop_id, reference_number, description, amount, amount_paid, balance, due_date, status, notes, created_by, created_at)
    VALUES 
      -- Customer 1: John Kamau
      (1, 1, 1, 'DL-2026-000101', '10kg Ndovu Maize Flour + 2L Elianto Oil + 2kg Sugar', 3200.0, 3200.0, 0.0, '2026-07-15', 'PAID', 'Settled via M-Pesa', 2, '2026-07-01 10:15:00'),
      (2, 1, 1, 'DL-2026-000102', '5kg Basmati Rice + Bar Soap 4-pack + Royco Cubes', 2150.0, 2150.0, 0.0, '2026-07-30', 'PAID', 'Settled in cash', 3, '2026-07-20 14:20:00'),
      (3, 1, 1, 'DL-2026-000103', '1 Bale Pembe Flour + 5L Salit Oil + Salt 1kg carton', 4850.0, 2000.0, 2850.0, '2026-08-25', 'PARTIALLY_PAID', 'Promised to clear remainder on end month', 2, '2026-08-10 11:00:00'),

      -- Customer 2: Mary Wanjiku
      (4, 2, 1, 'DL-2026-000104', 'Daily milk crate (12 packets) + 10kg Wheat flour', 4200.0, 4200.0, 0.0, '2026-07-28', 'PAID', 'Paid via M-Pesa', 2, '2026-07-22 08:30:00'),
      (5, 2, 1, 'DL-2026-000105', 'Daycare supplies: 2 bales maize flour, 1 carton milk, 5kg sugar', 8500.0, 3500.0, 5000.0, '2026-08-28', 'PARTIALLY_PAID', 'Deposit paid in cash', 2, '2026-08-12 16:10:00'),

      -- Customer 3: Peter Otieno (Overdue)
      (6, 3, 1, 'DL-2026-000106', 'General groceries & detergent supplies for workshop', 5600.0, 1500.0, 4100.0, '2026-08-05', 'OVERDUE', 'Due date passed 13 days ago. Sent reminder via WhatsApp.', 3, '2026-07-25 12:00:00'),

      -- Customer 4: Grace Njeri
      (7, 4, 1, 'DL-2026-000107', 'Cooking gas refill (6kg) + Fresh Fri 3L + Rice 10kg', 6400.0, 0.0, 6400.0, '2026-08-26', 'UNPAID', 'Regular tailor neighbor credit', 2, '2026-08-14 09:40:00'),

      -- Customer 5: Brian Kiprono
      (8, 5, 1, 'DL-2026-000108', 'Breakfast items + household goods + 2kg sausages', 2400.0, 1000.0, 1400.0, '2026-08-20', 'PARTIALLY_PAID', 'Bodaboda daily partial installments', 3, '2026-08-15 18:00:00'),

      -- Customer 6: Fatuma Hassan
      (9, 6, 1, 'DL-2026-000109', 'Baking ingredients: 4 bales wheat flour, margarine 5kg, sugar 25kg', 18500.0, 18500.0, 0.0, '2026-08-08', 'PAID', 'Full M-Pesa clearing', 2, '2026-08-02 11:30:00'),

      -- Customer 7: Samuel Mwangi (Long Overdue)
      (10, 7, 1, 'DL-2026-000110', 'Groceries, electronics accessories & dry goods', 7800.0, 0.0, 7800.0, '2026-07-20', 'OVERDUE', 'Customer phone frequently switched off. 29 days overdue.', 2, '2026-07-05 15:45:00'),

      -- Customer 8: Agnes Mutua
      (11, 8, 1, 'DL-2026-000111', 'Monthly school break family groceries bundle', 7200.0, 0.0, 7200.0, '2026-08-30', 'UNPAID', 'Salary expected at end of August', 2, '2026-08-16 10:00:00');
  `);

  // 6. Insert Payments
  targetDb.run(`
    INSERT INTO payments (id, debt_id, customer_id, shop_id, receipt_number, amount, payment_method, transaction_reference, received_by, notes, created_at)
    VALUES 
      (1, 1, 1, 1, 'DL-REC-000101', 3200.0, 'MPESA', 'QHK78291X4', 2, 'Full clearing for maize flour and oil', '2026-07-14 15:30:00'),
      (2, 2, 1, 1, 'DL-REC-000102', 2150.0, 'CASH', 'CSH-7821', 3, 'Paid in cash at shop counter', '2026-07-29 17:10:00'),
      (3, 3, 1, 1, 'DL-REC-000103', 2000.0, 'MPESA', 'RBL92019M2', 2, 'First installment via M-Pesa Paybill', '2026-08-12 11:45:00'),
      (4, 4, 2, 1, 'DL-REC-000104', 4200.0, 'MPESA', 'SDE44901P8', 2, 'Full payment for milk crate and flour', '2026-07-27 10:15:00'),
      (5, 5, 2, 1, 'DL-REC-000105', 3500.0, 'CASH', 'CSH-8902', 2, 'Initial deposit for daycare groceries', '2026-08-12 16:15:00'),
      (6, 6, 3, 1, 'DL-REC-000106', 1500.0, 'MPESA', 'TLK11938Z7', 3, 'Partial payment received', '2026-08-01 13:00:00'),
      (7, 8, 5, 1, 'DL-REC-000107', 1000.0, 'MPESA', 'UBM88210K1', 3, 'Evening bodaboda earnings installment', '2026-08-16 19:30:00'),
      (8, 9, 6, 1, 'DL-REC-000108', 18500.0, 'MPESA', 'VCN77123L9', 2, 'Cleared bakery flour and sugar purchase', '2026-08-08 09:20:00');
  `);

  // 7. Insert Notifications
  targetDb.run(`
    INSERT INTO notifications (id, shop_id, user_id, title, message, type, is_read, metadata, created_at)
    VALUES 
      (1, 1, 2, 'Debt Overdue: Samuel Mwangi', 'Samuel Mwangi has a debt of KES 7,800 that is 29 days overdue (Due 20 Jul 2026).', 'DEBT_OVERDUE', 0, '{"customerId": 7, "debtId": 10, "amount": 7800}', '2026-08-18 06:00:00'),
      (2, 1, 2, 'Debt Overdue: Peter Otieno', 'Peter Otieno has a remaining balance of KES 4,100 overdue by 13 days.', 'DEBT_OVERDUE', 0, '{"customerId": 3, "debtId": 6, "amount": 4100}', '2026-08-18 07:30:00'),
      (3, 1, 2, 'Payment Received: Brian Kiprono', 'Recorded payment of KES 1,000 via M-Pesa (Ref: UBM88210K1). Remaining balance: KES 1,400.', 'PAYMENT_RECEIVED', 1, '{"customerId": 5, "paymentId": 7, "amount": 1000}', '2026-08-16 19:30:00'),
      (4, 1, 2, 'New Debt Recorded: Agnes Mutua', 'Recorded credit purchase of KES 7,200 for Agnes Mutua. Due on 30 Aug 2026.', 'DEBT_CREATED', 1, '{"customerId": 8, "debtId": 11, "amount": 7200}', '2026-08-16 10:00:00');
  `);

  // 8. Insert Audit Logs
  targetDb.run(`
    INSERT INTO audit_logs (id, shop_id, user_id, user_name, action, entity, entity_id, details, ip_address, created_at)
    VALUES 
      (1, 1, 2, 'Mama Njeri', 'CREATE_DEBT', 'DEBT', 11, 'Created new credit record DL-2026-000111 for Agnes Mutua (KES 7,200)', '192.168.1.10', '2026-08-16 10:00:00'),
      (2, 1, 3, 'Dennis Mwangi', 'RECORD_PAYMENT', 'PAYMENT', 7, 'Received KES 1,000 M-Pesa payment from Brian Kiprono (Receipt DL-REC-000107)', '192.168.1.14', '2026-08-16 19:30:00'),
      (3, 1, 2, 'Mama Njeri', 'UPDATE_CUSTOMER', 'CUSTOMER', 7, 'Set customer status to BLOCKED due to chronic overdue payments', '192.168.1.10', '2026-08-17 11:20:00'),
      (4, 1, 2, 'Mama Njeri', 'SYSTEM_LOGIN', 'USER', 2, 'Successful shopkeeper dashboard authentication', '192.168.1.10', '2026-08-18 08:15:00');
  `);

  // 9. Insert Staff records
  targetDb.run(`
    INSERT INTO staff_invites (id, shop_id, user_id, full_name, email, phone, role, permissions, status)
    VALUES 
      (1, 1, 3, 'Dennis Mwangi', 'dennis.staff@gmail.com', '+254722998877', 'SHOP_STAFF', 'RECORD_DEBT,RECORD_PAYMENT,VIEW_CUSTOMERS', 'ACTIVE');
  `);
}
