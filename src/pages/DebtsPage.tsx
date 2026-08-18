import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Plus,
  CreditCard,
  MessageSquare,
  XCircle,
  Calendar,
  AlertTriangle,
  FileText
} from 'lucide-react';
import { Debt } from '../types';
import { api } from '../services/api';
import { formatKES, formatDate } from '../utils/formatters';
import { ConfirmationModal } from '../components/ConfirmationModal';

interface DebtsPageProps {
  onOpenAddDebt: () => void;
  onOpenRecordPayment: (debt: Debt) => void;
  onSendReminder: (debt: Debt) => void;
}

export const DebtsPage: React.FC<DebtsPageProps> = ({
  onOpenAddDebt,
  onOpenRecordPayment,
  onSendReminder
}) => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [cancelDebtTarget, setCancelDebtTarget] = useState<Debt | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadDebts = async () => {
    setLoading(true);
    try {
      const res = await api.getDebts({
        search: searchTerm,
        status: statusFilter !== 'ALL' ? statusFilter : undefined
      });
      if (res.success) {
        setDebts(res.debts || []);
      }
    } catch (err) {
      console.error('Failed to load debts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDebts();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadDebts();
  };

  const handleConfirmCancel = async () => {
    if (!cancelDebtTarget) return;
    setCancelling(true);
    try {
      await api.cancelDebt(cancelDebtTarget.id, cancelReason);
      setCancelDebtTarget(null);
      setCancelReason('');
      loadDebts();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel debt');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Debts & Credit Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
            Every credit entry, outstanding balance, and real settlement status
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddDebt}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#8B3A2B] hover:bg-[#6D2E22] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record New Credit</span>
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
            placeholder="Search by customer, phone, ref, items..."
            className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
          />
        </form>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED'].map((status) => (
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
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Debts Table */}
      <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-[#8C857D]">
            Loading ledger entries...
          </div>
        ) : debts.length === 0 ? (
          <div className="py-16 text-center">
            <BookOpen className="w-10 h-10 text-[#8C857D] mx-auto mb-2 opacity-40" />
            <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">No Debts Found</h3>
            <p className="text-xs text-[#8C857D] mt-1">No credit records matching selected filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#8C857D] uppercase font-semibold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Ref #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items / Details</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Total Credit</th>
                  <th className="py-3 px-4">Paid</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                {debts.map((debt) => (
                  <tr key={debt.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#141413]/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#8B3A2B]">
                      {debt.reference_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] block">{debt.customer_name}</span>
                      <span className="text-[10px] text-[#8C857D]">{debt.customer_phone}</span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-[#5A5550] dark:text-[#C5BFB8]">
                      {debt.description}
                    </td>
                    <td className="py-3.5 px-4 text-[#5A5550] dark:text-[#C5BFB8]">
                      {formatDate(debt.due_date)}
                      {debt.days_overdue && debt.days_overdue > 0 && debt.status !== 'PAID' && debt.status !== 'CANCELLED' && (
                        <span className="block text-[10px] font-bold text-[#8B3A2B]">
                          {debt.days_overdue} days late
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">{formatKES(debt.amount)}</td>
                    <td className="py-3.5 px-4 font-mono text-[#235336] dark:text-emerald-400">{formatKES(debt.amount_paid)}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#8B3A2B]">{formatKES(debt.balance)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold ${
                          debt.status === 'PAID'
                            ? 'bg-[#235336] text-white'
                            : debt.status === 'OVERDUE'
                            ? 'bg-[#8B3A2B] text-white'
                            : debt.status === 'PARTIALLY_PAID'
                            ? 'bg-blue-800 text-white'
                            : debt.status === 'CANCELLED'
                            ? 'bg-gray-400 text-white'
                            : 'bg-amber-600 text-white'
                        }`}
                      >
                        {debt.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {debt.balance > 0 && debt.status !== 'CANCELLED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenRecordPayment(debt)}
                              className="px-2.5 py-1 bg-[#235336] hover:bg-[#1A4029] text-white font-medium text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Pay</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onSendReminder(debt)}
                              title="Send Reminder"
                              className="p-1.5 border border-[#E5E0D8] dark:border-[#33312E] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setCancelDebtTarget(debt)}
                              title="Cancel / Void Debt"
                              className="p-1.5 text-[#8B3A2B] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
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
        )}
      </div>

      {/* Cancel Debt Modal */}
      {cancelDebtTarget && (
        <ConfirmationModal
          isOpen={true}
          title={`Cancel Debt ${cancelDebtTarget.reference_number}?`}
          message={`Are you sure you want to cancel this credit record of ${formatKES(cancelDebtTarget.amount)} for ${cancelDebtTarget.customer_name}? This will zero out the remaining balance and log a permanent audit record.`}
          confirmLabel="Yes, Cancel Debt"
          isDestructive={true}
          isLoading={cancelling}
          onConfirm={handleConfirmCancel}
          onClose={() => setCancelDebtTarget(null)}
        />
      )}
    </div>
  );
};
