export type UserRole = 'SHOP_OWNER' | 'SHOP_STAFF' | 'ADMIN';
export type CustomerStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
export type DebtStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'MPESA' | 'BANK' | 'CARD' | 'OTHER';
export type NotificationType = 'DEBT_OVERDUE' | 'PAYMENT_RECEIVED' | 'CREDIT_LIMIT_REACHED' | 'LARGE_TRANSACTION' | 'SYSTEM' | 'DEBT_CREATED';

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  profile_image?: string;
  shop_id: number | null;
  shop_name?: string;
  business_type?: string;
  location?: string;
  currency?: string;
  status: string;
  last_login?: string;
  created_at: string;
}

export interface Shop {
  id: number;
  owner_id: number;
  shop_name: string;
  business_type: string;
  phone: string;
  email: string;
  location: string;
  address?: string;
  currency: string;
  logo?: string;
  notes?: string;
  owner_name?: string;
  total_customers?: number;
  active_debts_count?: number;
  total_outstanding?: number;
  created_at: string;
  updated_at: string;
}

export interface RiskIndicator {
  level: 'GOOD' | 'WATCH' | 'HIGH_RISK';
  label: string;
  color: 'emerald' | 'amber' | 'red';
  reason: string;
}

export interface Customer {
  id: number;
  shop_id: number;
  full_name: string;
  phone: string;
  email?: string;
  address?: string;
  customer_code: string;
  profile_image?: string;
  credit_limit: number;
  notes?: string;
  status: CustomerStatus;
  total_borrowed: number;
  total_paid: number;
  current_balance: number;
  active_debts_count: number;
  paid_debts_count: number;
  overdue_debts_count: number;
  overdue_amount: number;
  max_days_overdue?: number;
  available_credit: number;
  last_transaction_at?: string;
  risk?: RiskIndicator;
  created_at: string;
  updated_at: string;
}

export interface Debt {
  id: number;
  customer_id: number;
  shop_id: number;
  reference_number: string;
  description: string;
  amount: number;
  amount_paid: number;
  balance: number;
  due_date: string;
  status: DebtStatus;
  notes?: string;
  created_by: number;
  created_by_name?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_code?: string;
  credit_limit?: number;
  days_overdue?: number;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: number;
  debt_id: number;
  customer_id: number;
  shop_id: number;
  receipt_number: string;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  received_by: number;
  received_by_name?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_code?: string;
  debt_reference?: string;
  debt_description?: string;
  total_debt_amount?: number;
  current_debt_balance?: number;
  notes?: string;
  created_at: string;
}

export interface Receipt {
  id: number;
  receipt_number: string;
  amount: number;
  previous_balance: number;
  remaining_balance: number;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  notes?: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  customer_code: string;
  customer_address?: string;
  debt_reference: string;
  debt_description: string;
  total_debt_amount: number;
  shop_name: string;
  shop_business_type: string;
  shop_phone: string;
  shop_email?: string;
  shop_location: string;
  shop_address?: string;
  shop_currency: string;
  received_by_name?: string;
  qr_payload: string;
}

export interface NotificationItem {
  id: number;
  shop_id: number;
  user_id?: number;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  metadata?: any;
  created_at: string;
}

export interface AuditLogItem {
  id: number;
  shop_id?: number;
  user_id?: number;
  user_name: string;
  action: string;
  entity: string;
  entity_id?: number;
  details: string;
  ip_address?: string;
  created_at: string;
}

export interface DashboardSummary {
  total_outstanding: number;
  collected_today: number;
  collected_this_week: number;
  collected_this_month: number;
  credit_given_today: number;
  credit_given_this_month: number;
  total_overdue: number;
  overdue_count: number;
  total_customers: number;
  active_debts_count: number;
  paid_debts_count: number;
  partial_debts_count: number;
}

export interface ActivityItem {
  activity_type: 'DEBT_ISSUED' | 'PAYMENT_RECEIVED';
  entity_id: number;
  reference: string;
  customer_name: string;
  customer_id: number;
  amount: number;
  details: string;
  created_at: string;
  actor_name: string;
}
