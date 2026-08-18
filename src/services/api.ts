const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('duka_ledger_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    const error: any = new Error(data.message || 'An error occurred with your request');
    error.data = data;
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (payload: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request<any>('/auth/me'),
  updateProfile: (data: any) => request<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (data: any) => request<any>('/auth/change-password', { method: 'PUT', body: JSON.stringify(data) }),
  forgotPassword: (email: string) => request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  // Shop
  getShop: () => request<any>('/shops/current'),
  updateShop: (data: any) => request<any>('/shops/current', { method: 'PUT', body: JSON.stringify(data) }),

  // Customers
  getCustomers: (params?: { search?: string; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/customers${query ? `?${query}` : ''}`);
  },
  getCustomer: (id: number) => request<any>(`/customers/${id}`),
  createCustomer: (data: any) => request<any>('/customers', { method: 'POST', body: JSON.stringify(data) }),
  updateCustomer: (id: number, data: any) => request<any>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCustomer: (id: number) => request<any>(`/customers/${id}`, { method: 'DELETE' }),

  // Debts
  getDebts: (params?: { status?: string; customer_id?: number; search?: string; start_date?: string; end_date?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/debts${query ? `?${query}` : ''}`);
  },
  getDebt: (id: number) => request<any>(`/debts/${id}`),
  createDebt: (data: any) => request<any>('/debts', { method: 'POST', body: JSON.stringify(data) }),
  cancelDebt: (id: number, reason?: string) => request<any>(`/debts/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Payments
  getPayments: (params?: { customer_id?: number; debt_id?: number; payment_method?: string; search?: string; start_date?: string; end_date?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/payments${query ? `?${query}` : ''}`);
  },
  getReceipt: (receiptNumber: string) => request<any>(`/payments/receipt/${receiptNumber}`),
  recordPayment: (data: any) => request<any>('/payments', { method: 'POST', body: JSON.stringify(data) }),

  // Dashboard
  getDashboardSummary: () => request<any>('/dashboard/summary'),
  getDashboardCharts: (timeframe?: string) => request<any>(`/dashboard/charts${timeframe ? `?timeframe=${timeframe}` : ''}`),
  getDashboardActivity: (limit?: number) => request<any>(`/dashboard/activity${limit ? `?limit=${limit}` : ''}`),
  getDashboardInsights: () => request<any>('/dashboard/insights'),
  getBusinessInsights: () => request<any>('/dashboard/insights'),
  getDashboardAIAnalysis: () => request<any>('/dashboard/ai-analysis'),

  // Overdue & Reminders
  getOverdueDebts: () => request<any>('/overdue'),
  generateReminder: (debtId: number, tone?: string) => request<any>('/overdue/reminder', { method: 'POST', body: JSON.stringify({ debt_id: debtId, tone }) }),

  // Reports
  getDailyReport: (date?: string) => request<any>(`/reports/daily${date ? `?date=${date}` : ''}`),
  getWeeklyReport: () => request<any>('/reports/weekly'),
  getMonthlyReport: (month?: string) => request<any>(`/reports/monthly${month ? `?month=${month}` : ''}`),
  getCustomerDebtReport: () => request<any>('/reports/customers'),

  // Notifications
  getNotifications: () => request<any>('/notifications'),
  markNotificationRead: (id: number) => request<any>(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request<any>('/notifications/read-all', { method: 'POST' }),

  // Staff
  getStaff: () => request<any>('/staff'),
  addStaff: (data: any) => request<any>('/staff', { method: 'POST', body: JSON.stringify(data) }),
  toggleStaffStatus: (id: number) => request<any>(`/staff/${id}/toggle-status`, { method: 'PUT' }),

  // Audit Logs
  getAuditLogs: (params?: { action?: string; search?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/audit-logs${query ? `?${query}` : ''}`);
  },

  // Admin
  getAdminOverview: () => request<any>('/admin/overview'),
  toggleUserStatus: (userId: number) => request<any>(`/admin/users/${userId}/toggle-status`, { method: 'POST' }),

  // M-Pesa
  getMpesaConfig: () => request<any>('/mpesa/config'),
  triggerMpesaSTK: (data: { phone: string; amount: number; debt_id: number; customer_id?: number }) =>
    request<any>('/mpesa/stk-push', { method: 'POST', body: JSON.stringify(data) }),

  // System
  reseedDatabase: () => request<any>('/system/reseed', { method: 'POST' }),
};
