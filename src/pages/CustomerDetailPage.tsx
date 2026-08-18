import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Plus,
  CreditCard,
  MessageSquare,
  AlertTriangle,
  Receipt,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Edit2,
  Calendar
} from 'lucide-react';
import { Customer, Debt, Payment } from '../types';
import { api } from '../services/api';
import { formatKES, formatDate, formatDateTime } from '../utils/formatters';

interface CustomerDetailPageProps {
  onOpenAddDebt: (customerId: number) => void;
  onOpenRecordPayment: (debt?: Debt, customerId?: number) => void;
  onViewReceipt: (receiptNumber: string) => void;
  onSendReminder: (debt: Debt) => void;
}

export const CustomerDetailPage: React.FC<CustomerDetailPageProps> = ({
  onOpenAddDebt,
  onOpenRecordPayment,
  onViewReceipt,
  onSendReminder
}) => {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'debts' | 'payments'>('debts');
  const navigate = useNavigate();

  const loadCustomerData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.getCustomer(parseInt(id, 10));
      if (res.success) {
        setCustomer(res.customer);
        setDebts(res.debts || []);
        setPayments(res.payments || []);
      }
    } catch (err) {
      console.error('Failed to load customer details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerData();
  }, [id]);

  if (loading || !customer) {
    return (
      <div className="py-20 text-center text-xs text-[#8C857D]">
        Loading customer ledger...
      </div>
    );
  }

  const activeDebts = debts.filter(d => d.status !== 'PAID' && d.status !== 'CANCELLED');

  return (
    <div className="space-y-6 pb-12">
      {/* Back Navigation Bar */}
      <button
        type="button"
        onClick={() => navigate('/customers')}
        className="flex items-center gap-1.5 text-xs font-semibold text-[#8B3A2B] hover:text-[#1A1A1A] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to All Customers</span>
      </button>

      {/* Customer Header Card */}
      <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-[#24201D] text-[#F7F5F2] flex items-center justify-center font-serif text-2xl font-bold shrink-0">
            {customer.full_name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                {customer.full_name}
              </h1>
              <span className="font-mono font-bold text-xs px-2 py-0.5 bg-[#FAF8F5] dark:bg-[#141413] text-[#8B3A2B] border border-[#E5E0D8] dark:border-[#33312E]">
                {customer.customer_code}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#8C857D]">
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                {customer.phone}
              </span>
              {customer.address && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {customer.address}
                </span>
              )}
              {customer.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  {customer.email}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Customer since {formatDate(customer.created_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {customer.current_balance > 0 && (
            <button
              type="button"
              onClick={() => onOpenRecordPayment(undefined, customer.id)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Payment</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAddDebt(customer.id)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#8B3A2B] hover:bg-[#6D2E22] text-white shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Give Credit</span>
          </button>
        </div>
      </div>

      {/* Financial Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-4">
          <span className="text-[10px] uppercase font-bold text-[#8C857D]">Outstanding Balance</span>
          <p className="mt-1 text-2xl font-serif font-bold text-[#8B3A2B] font-mono">
            {formatKES(customer.current_balance)}
          </p>
          <span className="text-[10px] text-[#8C857D]">{activeDebts.length} unpaid items</span>
        </div>

        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-4">
          <span className="text-[10px] uppercase font-bold text-[#8C857D]">Credit Limit</span>
          <p className="mt-1 text-2xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF] font-mono">
            {formatKES(customer.credit_limit)}
          </p>
          <span className="text-[10px] text-[#235336] font-semibold">
            Avail: {formatKES(customer.available_credit)}
          </span>
        </div>

        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-4">
          <span className="text-[10px] uppercase font-bold text-[#8C857D]">Total Repaid Lifetime</span>
          <p className="mt-1 text-2xl font-serif font-bold text-[#235336] dark:text-emerald-400 font-mono">
            {formatKES(customer.total_paid)}
          </p>
          <span className="text-[10px] text-[#8C857D]">{customer.paid_debts_count || 0} debts settled</span>
        </div>

        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-4">
          <span className="text-[10px] uppercase font-bold text-[#8C857D]">Risk Standing</span>
          <div className="mt-1">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-bold ${
                customer.risk?.level === 'HIGH_RISK'
                  ? 'bg-[#8B3A2B] text-white'
                  : customer.risk?.level === 'WATCH'
                  ? 'bg-amber-600 text-white'
                  : 'bg-[#235336] text-white'
              }`}
            >
              {customer.risk?.level === 'HIGH_RISK' ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>{customer.risk?.label || 'Good Standing'}</span>
            </span>
          </div>
          <span className="text-[10px] text-[#8C857D] mt-1 block truncate">
            {customer.risk?.reason || 'Reliable credit repayment'}
          </span>
        </div>
      </div>

      {/* Tabs for Debts vs Payments */}
      <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xs overflow-hidden">
        <div className="flex border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <button
            type="button"
            onClick={() => setActiveTab('debts')}
            className={`px-6 py-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'debts'
                ? 'border-[#24201D] text-[#1A1A1A] dark:text-[#F5F3EF] bg-white dark:bg-[#1E1D1B]'
                : 'border-transparent text-[#8C857D] hover:text-[#1A1A1A]'
            }`}
          >
            Credit Purchases Ledger ({debts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-6 py-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'payments'
                ? 'border-[#24201D] text-[#1A1A1A] dark:text-[#F5F3EF] bg-white dark:bg-[#1E1D1B]'
                : 'border-transparent text-[#8C857D] hover:text-[#1A1A1A]'
            }`}
          >
            Payment Receipts History ({payments.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {activeTab === 'debts' ? (
            debts.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C857D]">
                No credit debts recorded for this customer yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E0D8] dark:border-[#33312E] text-[#8C857D] uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="pb-3">Reference</th>
                      <th className="pb-3">Description</th>
                      <th className="pb-3">Due Date</th>
                      <th className="pb-3">Total Amount</th>
                      <th className="pb-3">Amount Paid</th>
                      <th className="pb-3">Balance</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                    {debts.map((debt) => (
                      <tr key={debt.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#141413]/50 transition-colors">
                        <td className="py-3 font-mono font-bold text-[#8B3A2B]">
                          {debt.reference_number}
                        </td>
                        <td className="py-3 max-w-xs truncate text-[#1A1A1A] dark:text-[#F5F3EF]">
                          {debt.description}
                        </td>
                        <td className="py-3 text-[#5A5550] dark:text-[#C5BFB8]">
                          {formatDate(debt.due_date)}
                          {debt.days_overdue && debt.days_overdue > 0 && debt.status !== 'PAID' ? (
                            <span className="ml-1 text-[10px] text-[#8B3A2B] font-semibold font-mono">
                              ({debt.days_overdue}d late)
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 font-mono font-semibold">{formatKES(debt.amount)}</td>
                        <td className="py-3 font-mono text-[#235336] dark:text-emerald-400">{formatKES(debt.amount_paid)}</td>
                        <td className="py-3 font-mono font-bold text-[#8B3A2B]">{formatKES(debt.balance)}</td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold ${
                              debt.status === 'PAID'
                                ? 'bg-[#235336] text-white'
                                : debt.status === 'OVERDUE'
                                ? 'bg-[#8B3A2B] text-white'
                                : debt.status === 'PARTIALLY_PAID'
                                ? 'bg-blue-800 text-white'
                                : 'bg-amber-600 text-white'
                            }`}
                          >
                            {debt.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {debt.balance > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onOpenRecordPayment(debt, customer.id)}
                                  className="px-2 py-1 bg-[#235336] hover:bg-[#1A4029] text-white font-medium text-[11px] cursor-pointer"
                                >
                                  Pay
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSendReminder(debt)}
                                  className="p-1 text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] cursor-pointer"
                                  title="Send WhatsApp / SMS Reminder"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            payments.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C857D]">
                No payments recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E0D8] dark:border-[#33312E] text-[#8C857D] uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="pb-3">Receipt No</th>
                      <th className="pb-3">Date & Time</th>
                      <th className="pb-3">Debt Ref</th>
                      <th className="pb-3">Method</th>
                      <th className="pb-3">Ref Code</th>
                      <th className="pb-3">Amount Paid</th>
                      <th className="pb-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#141413]/50 transition-colors">
                        <td className="py-3 font-mono font-bold text-[#235336] dark:text-emerald-400">
                          {p.receipt_number}
                        </td>
                        <td className="py-3 text-[#5A5550] dark:text-[#C5BFB8]">
                          {formatDateTime(p.created_at)}
                        </td>
                        <td className="py-3 font-mono text-[#8C857D]">
                          {p.debt_reference || '—'}
                        </td>
                        <td className="py-3 font-semibold">{p.payment_method}</td>
                        <td className="py-3 font-mono uppercase text-[#8B3A2B] font-semibold">
                          {p.transaction_reference || '—'}
                        </td>
                        <td className="py-3 font-mono font-bold text-[#235336] dark:text-emerald-400">
                          {formatKES(p.amount)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(p.receipt_number)}
                            className="px-2 py-1 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
