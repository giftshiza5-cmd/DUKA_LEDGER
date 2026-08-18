import React, { useState, useEffect } from 'react';
import {
  Search,
  UserPlus,
  Phone,
  CreditCard,
  Plus,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  FileText,
  DollarSign
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '../types';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

interface CustomersPageProps {
  onOpenAddCustomer: () => void;
  onOpenAddDebtForCustomer: (customerId: number) => void;
  onOpenPaymentForCustomer: (customerId: number) => void;
}

export const CustomersPage: React.FC<CustomersPageProps> = ({
  onOpenAddCustomer,
  onOpenAddDebtForCustomer,
  onOpenPaymentForCustomer
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.getCustomers({
        search: searchTerm,
        status: statusFilter !== 'ALL' ? statusFilter : undefined
      });
      if (res.success) {
        setCustomers(res.customers || []);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadCustomers();
  };

  const getRiskBadge = (risk?: Customer['risk']) => {
    if (!risk) return null;
    if (risk.level === 'HIGH_RISK') {
      return (
        <span
          title={risk.reason}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800 cursor-help"
        >
          <ShieldAlert className="w-3 h-3" />
          <span>High Risk</span>
        </span>
      );
    }
    if (risk.level === 'WATCH') {
      return (
        <span
          title={risk.reason}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-help"
        >
          <AlertTriangle className="w-3 h-3" />
          <span>Watchlist</span>
        </span>
      );
    }
    return (
      <span
        title={risk.reason}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-help"
      >
        <ShieldCheck className="w-3 h-3" />
        <span>Good Credit</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Customer Accounts
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
            Manage credit limits, outstanding balances, and customer ledger histories
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddCustomer}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Customer</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, phone, or code..."
            className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
          />
        </form>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'ACTIVE', 'INACTIVE', 'BLOCKED'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#24201D] text-[#F7F5F2]'
                  : 'bg-[#FAF8F5] dark:bg-[#141413] text-[#8C857D] hover:text-[#1A1A1A] hover:bg-[#EAE6DF]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Customers List Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-[#8C857D]">
          Loading customer ledgers...
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-12 text-center">
          <div className="w-12 h-12 bg-[#FAF8F5] text-[#24201D] mx-auto flex items-center justify-center mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-lg font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">No Customers Found</h3>
          <p className="text-xs text-[#8C857D] mt-1 max-w-sm mx-auto">
            {searchTerm ? `No customer matched "${searchTerm}".` : 'Get started by registering your first customer!'}
          </p>
          <button
            type="button"
            onClick={onOpenAddCustomer}
            className="mt-4 px-4 py-2 text-xs font-semibold bg-[#24201D] hover:bg-black text-[#F7F5F2] cursor-pointer"
          >
            Add Customer
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => {
            const usagePercent = Math.min(100, Math.round((c.current_balance / (c.credit_limit || 10000)) * 100));
            return (
              <div
                key={c.id}
                className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-xs flex flex-col justify-between hover:border-[#24201D] dark:hover:border-[#F5F3EF] transition-all"
              >
                <div>
                  {/* Top Bar: Name, Code & Risk Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3
                        onClick={() => navigate(`/customers/${c.id}`)}
                        className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF] hover:text-[#8B3A2B] cursor-pointer transition-colors"
                      >
                        {c.full_name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#8C857D] mt-0.5">
                        <span className="font-mono font-bold text-[#8B3A2B]">{c.customer_code}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {c.phone}
                        </span>
                      </div>
                    </div>
                    {getRiskBadge(c.risk)}
                  </div>

                  {/* Balance & Limit Stats */}
                  <div className="mt-4 p-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] space-y-2">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs text-[#8C857D]">Outstanding Debt:</span>
                      <span className="font-mono font-bold text-sm text-[#8B3A2B]">
                        {formatKES(c.current_balance)}
                      </span>
                    </div>

                    {/* Limit progress */}
                    <div className="space-y-1">
                      <div className="w-full bg-[#E5E0D8] dark:bg-[#33312E] h-1.5 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            usagePercent > 90 ? 'bg-[#8B3A2B]' : usagePercent > 60 ? 'bg-amber-600' : 'bg-[#24201D]'
                          }`}
                          style={{ width: `${usagePercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-[#8C857D]">
                        <span>Limit: {formatKES(c.credit_limit)}</span>
                        <span>{usagePercent}% utilized</span>
                      </div>
                    </div>
                  </div>

                  {/* Summary metrics: active debts / total paid */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="p-2 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E]">
                      <span className="text-[10px] text-[#8C857D] block">Active Debts</span>
                      <span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] font-mono">
                        {c.active_debts_count || 0}
                      </span>
                    </div>
                    <div className="p-2 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E]">
                      <span className="text-[10px] text-[#8C857D] block">Lifetime Paid</span>
                      <span className="font-semibold text-[#235336] dark:text-emerald-400 font-mono">
                        {formatKES(c.total_paid || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="mt-4 pt-3 border-t border-[#E5E0D8] dark:border-[#33312E] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/customers/${c.id}`)}
                    className="text-xs font-semibold text-[#24201D] dark:text-[#F5F3EF] hover:text-[#8B3A2B] flex items-center gap-1 cursor-pointer"
                  >
                    <span>Full Ledger</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    {c.current_balance > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenPaymentForCustomer(c.id)}
                        className="px-2.5 py-1.5 bg-[#235336] hover:bg-[#1A4029] text-white text-xs font-semibold cursor-pointer"
                      >
                        Payment
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenAddDebtForCustomer(c.id)}
                      className="px-2.5 py-1.5 bg-[#8B3A2B] hover:bg-[#6D2E22] text-white text-xs font-semibold cursor-pointer"
                    >
                      + Credit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
