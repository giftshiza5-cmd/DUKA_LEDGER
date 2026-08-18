import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { MobileNav } from './components/MobileNav';

// Modals
import { AddCustomerModal } from './components/AddCustomerModal';
import { AddDebtModal } from './components/AddDebtModal';
import { RecordPaymentModal } from './components/RecordPaymentModal';
import { DigitalReceiptModal } from './components/DigitalReceiptModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { SendReminderModal } from './components/SendReminderModal';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { CustomerDetailPage } from './pages/CustomerDetailPage';
import { DebtsPage } from './pages/DebtsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { OverduePage } from './pages/OverduePage';
import { ReportsPage } from './pages/ReportsPage';
import { BusinessInsightsPage } from './pages/BusinessInsightsPage';
import { MpesaCenterPage } from './pages/MpesaCenterPage';
import { StaffManagementPage } from './pages/StaffManagementPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { SettingsPage } from './pages/SettingsPage';

import { Customer, Debt } from './types';
import { api } from './services/api';
import { BookMarked, Shield, UserCheck, ArrowRight, Lock, Mail, Store } from 'lucide-react';

const AuthScreen: React.FC = () => {
  const { login, quickDemoLogin } = useAuth();
  const [email, setEmail] = useState('mama.njeri@gmail.com');
  const [password, setPassword] = useState('Owner@2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email, password });
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F2] dark:bg-[#141413] flex flex-col justify-center items-center p-4 selection:bg-[#E5E0D8]">
      <div className="w-full max-w-md bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-8 shadow-sm">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-[#24201D] text-[#F7F5F2] flex items-center justify-center mx-auto mb-3 shadow-xs">
            <BookMarked className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-[#1A1A1A] dark:text-[#F5F3EF]">
            DUKA LEDGER
          </h1>
          <p className="text-xs uppercase tracking-widest text-[#8C857D] mt-1">
            Digital Shop Credit & Debt Management
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50">
            {error}
          </div>
        )}

        {/* Demo Fast Switch Buttons */}
        <div className="mb-6 pb-6 border-b border-[#E5E0D8] dark:border-[#33312E]">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#8C857D] mb-2.5">
            Quick Demo Sign-In
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickDemoLogin('OWNER')}
              className="px-2.5 py-2 text-xs font-semibold bg-[#24201D] text-white hover:bg-[#3D3732] transition-colors flex flex-col items-center gap-1"
            >
              <Store className="w-4 h-4" />
              <span>Shop Owner</span>
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('STAFF')}
              className="px-2.5 py-2 text-xs font-semibold bg-[#F7F5F2] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] border border-[#E5E0D8] dark:border-[#33312E] hover:bg-[#EAE6DF] transition-colors flex flex-col items-center gap-1"
            >
              <UserCheck className="w-4 h-4" />
              <span>Staff Role</span>
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('ADMIN')}
              className="px-2.5 py-2 text-xs font-semibold bg-[#8B3A2B] text-white hover:bg-[#732F22] transition-colors flex flex-col items-center gap-1"
            >
              <Shield className="w-4 h-4" />
              <span>Platform Admin</span>
            </button>
          </div>
        </div>

        {/* Standard Email/Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5A5550] dark:text-[#C5BFB8] mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#1A1A1A] dark:text-[#F5F3EF] focus:outline-hidden focus:border-[#24201D]"
                placeholder="owner@duka.co.ke"
              />
              <Mail className="w-4 h-4 absolute right-3 top-2.5 text-[#8C857D]" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A5550] dark:text-[#C5BFB8] mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#1A1A1A] dark:text-[#F5F3EF] focus:outline-hidden focus:border-[#24201D]"
              />
              <Lock className="w-4 h-4 absolute right-3 top-2.5 text-[#8C857D]" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-xs font-bold uppercase tracking-wider bg-[#24201D] hover:bg-[#3D3732] text-[#F7F5F2] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In to Ledger'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#E5E0D8] dark:border-[#33312E] text-center">
          <p className="text-[11px] text-[#8C857D]">
            Demo credentials are pre-filled. Click any Quick Demo button above for instant access.
          </p>
        </div>
      </div>
    </div>
  );
};

const MainLayout: React.FC = () => {
  const { user, loading } = useAuth();

  // Modal control states
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isAddDebtOpen, setIsAddDebtOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeReceiptNumber, setActiveReceiptNumber] = useState<string | null>(null);
  const [activeReminderDebt, setActiveReminderDebt] = useState<Debt | null>(null);

  // Preselection helpers
  const [preselectedCustomerId, setPreselectedCustomerId] = useState<number | undefined>(undefined);
  const [preselectedDebt, setPreselectedDebt] = useState<Debt | undefined>(undefined);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);

  // Load customer directory for quick picker modals
  const fetchCustomers = async () => {
    try {
      const res = await api.getCustomers();
      if (res.success) {
        setAllCustomers(res.customers || []);
      }
    } catch (e) {
      console.error('Could not preload customers:', e);
    }
  };

  React.useEffect(() => {
    if (user) {
      fetchCustomers();
    }
  }, [user, isAddCustomerOpen, isAddDebtOpen, isRecordPaymentOpen]);

  // Keyboard shortcut ⌘K for search
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5F2] dark:bg-[#141413] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#24201D] dark:border-[#F5F3EF] border-t-transparent animate-spin rounded-full" />
          <span className="font-serif text-sm text-[#5A5550] dark:text-[#C5BFB8]">Loading Duka Ledger...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const handleOpenAddCustomer = () => {
    setIsAddCustomerOpen(true);
  };

  const handleOpenAddDebt = (customerId?: number) => {
    setPreselectedCustomerId(customerId);
    setIsAddDebtOpen(true);
  };

  const handleOpenRecordPayment = (debt?: Debt, customerId?: number) => {
    setPreselectedDebt(debt);
    setPreselectedCustomerId(customerId);
    setIsRecordPaymentOpen(true);
  };

  const handleViewReceipt = (receiptNumber: string) => {
    setActiveReceiptNumber(receiptNumber);
  };

  const handleSendReminder = (debt: Debt) => {
    setActiveReminderDebt(debt);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F2] dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] flex selection:bg-[#E5E0D8] selection:text-[#1A1A1A]">
      {/* Desktop Sticky Sidebar */}
      <Sidebar
        onOpenAddCustomer={handleOpenAddCustomer}
        onOpenAddDebt={() => handleOpenAddDebt()}
        onOpenRecordPayment={() => handleOpenRecordPayment()}
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen pb-16 lg:pb-0">
        <Navbar
          onOpenSearch={() => setIsSearchOpen(true)}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          onOpenRecordPayment={() => handleOpenRecordPayment()}
          onOpenAddDebt={() => handleOpenAddDebt()}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  onOpenRecordPayment={() => handleOpenRecordPayment()}
                  onOpenAddDebt={() => handleOpenAddDebt()}
                  onOpenAddCustomer={handleOpenAddCustomer}
                  onViewReceipt={handleViewReceipt}
                />
              }
            />
            <Route
              path="/customers"
              element={
                <CustomersPage
                  onOpenAddCustomer={handleOpenAddCustomer}
                  onOpenAddDebtForCustomer={(cid) => handleOpenAddDebt(cid)}
                  onOpenPaymentForCustomer={(cid) => handleOpenRecordPayment(undefined, cid)}
                />
              }
            />
            <Route
              path="/customers/:id"
              element={
                <CustomerDetailPage
                  onOpenAddDebt={(cid) => handleOpenAddDebt(cid)}
                  onOpenRecordPayment={(debt, cid) => handleOpenRecordPayment(debt, cid)}
                  onViewReceipt={handleViewReceipt}
                  onSendReminder={handleSendReminder}
                />
              }
            />
            <Route
              path="/debts"
              element={
                <DebtsPage
                  onOpenAddDebt={() => handleOpenAddDebt()}
                  onOpenRecordPayment={(debt) => handleOpenRecordPayment(debt)}
                  onSendReminder={handleSendReminder}
                />
              }
            />
            <Route
              path="/payments"
              element={
                <PaymentsPage
                  onOpenRecordPayment={() => handleOpenRecordPayment()}
                  onViewReceipt={handleViewReceipt}
                />
              }
            />
            <Route
              path="/overdue"
              element={
                <OverduePage
                  onOpenRecordPayment={(debt) => handleOpenRecordPayment(debt)}
                  onSendReminder={handleSendReminder}
                />
              }
            />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/insights" element={<BusinessInsightsPage />} />
            <Route path="/mpesa" element={<MpesaCenterPage onViewReceipt={handleViewReceipt} />} />
            <Route path="/staff" element={<StaffManagementPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile Drawer & Bottom Tab Bar */}
      <MobileNav
        isSidebarOpen={isMobileSidebarOpen}
        onCloseSidebar={() => setIsMobileSidebarOpen(false)}
        onOpenRecordPayment={() => handleOpenRecordPayment()}
        onOpenAddDebt={() => handleOpenAddDebt()}
        onOpenAddCustomer={handleOpenAddCustomer}
      />

      {/* Modals */}
      <AddCustomerModal
        isOpen={isAddCustomerOpen}
        onClose={() => setIsAddCustomerOpen(false)}
        onSuccess={() => {
          setIsAddCustomerOpen(false);
          fetchCustomers();
        }}
      />

      <AddDebtModal
        isOpen={isAddDebtOpen}
        customers={allCustomers}
        preselectedCustomerId={preselectedCustomerId}
        onClose={() => {
          setIsAddDebtOpen(false);
          setPreselectedCustomerId(undefined);
        }}
        onSuccess={() => {
          setIsAddDebtOpen(false);
          setPreselectedCustomerId(undefined);
          fetchCustomers();
        }}
      />

      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        customers={allCustomers}
        preselectedDebt={preselectedDebt}
        preselectedCustomerId={preselectedCustomerId}
        onClose={() => {
          setIsRecordPaymentOpen(false);
          setPreselectedDebt(undefined);
          setPreselectedCustomerId(undefined);
        }}
        onSuccess={(receiptNum) => {
          setIsRecordPaymentOpen(false);
          setPreselectedDebt(undefined);
          setPreselectedCustomerId(undefined);
          fetchCustomers();
          if (receiptNum) {
            setActiveReceiptNumber(receiptNum);
          }
        }}
      />

      <DigitalReceiptModal
        isOpen={!!activeReceiptNumber}
        receiptNumber={activeReceiptNumber}
        onClose={() => setActiveReceiptNumber(null)}
      />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectReceipt={handleViewReceipt}
      />

      <SendReminderModal
        isOpen={!!activeReminderDebt}
        debt={activeReminderDebt}
        onClose={() => setActiveReminderDebt(null)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <MainLayout />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
