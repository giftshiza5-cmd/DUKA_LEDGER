import React, { useState, useEffect } from 'react';
import {
  Search,
  CreditCard,
  Plus,
  Receipt,
  Printer,
  Calendar,
  Smartphone,
  Banknote,
  Building2
} from 'lucide-react';
import { Payment } from '../types';
import { api } from '../services/api';
import { formatKES, formatDateTime } from '../utils/formatters';

interface PaymentsPageProps {
  onOpenRecordPayment: () => void;
  onViewReceipt: (receiptNumber: string) => void;
}

export const PaymentsPage: React.FC<PaymentsPageProps> = ({
  onOpenRecordPayment,
  onViewReceipt
}) => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.getPayments({
        search: searchTerm,
        payment_method: methodFilter !== 'ALL' ? methodFilter : undefined
      });
      if (res.success) {
        setPayments(res.payments || []);
      }
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [methodFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadPayments();
  };

  const totalCollected = payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Payment Receipts & Collections
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
            Auditable record of all debt recoveries, M-Pesa receipts, and cash collections
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRecordPayment}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#235336] hover:bg-[#1A4029] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <CreditCard className="w-4 h-4" />
          <span>Record New Payment</span>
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
            placeholder="Search receipt #, customer, M-Pesa code..."
            className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
          />
        </form>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'MPESA', 'CASH', 'BANK', 'CARD'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                methodFilter === m
                  ? 'bg-[#24201D] text-[#F7F5F2]'
                  : 'bg-[#FAF8F5] dark:bg-[#141413] text-[#8C857D] hover:text-[#1A1A1A] hover:bg-[#EAE6DF]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Summary highlight */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] text-xs">
        <span className="text-[#5A5550] dark:text-[#C5BFB8]">
          Showing <strong>{payments.length}</strong> payment transactions in this view
        </span>
        <span className="font-serif font-bold text-sm text-[#1A1A1A] dark:text-[#F5F3EF]">
          Total Filtered: <span className="font-mono text-[#235336] dark:text-emerald-400">{formatKES(totalCollected)}</span>
        </span>
      </div>

      {/* Payments Table */}
      <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-[#8C857D]">
            Loading payment ledger...
          </div>
        ) : payments.length === 0 ? (
          <div className="py-16 text-center">
            <Receipt className="w-10 h-10 text-[#8C857D] mx-auto mb-2 opacity-40" />
            <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">No Payments Found</h3>
            <p className="text-xs text-[#8C857D] mt-1">No payment transactions match your query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#8C857D] uppercase font-semibold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Debt Ref</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Tx Ref / Code</th>
                  <th className="py-3 px-4">Amount Paid</th>
                  <th className="py-3 px-4">Received By</th>
                  <th className="py-3 px-4 text-right">Digital Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#141413]/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#235336] dark:text-emerald-400">
                      {p.receipt_number}
                    </td>
                    <td className="py-3.5 px-4 text-[#5A5550] dark:text-[#C5BFB8]">
                      {formatDateTime(p.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] block">{p.customer_name}</span>
                      <span className="text-[10px] text-[#8C857D]">{p.customer_phone}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#8C857D]">
                      {p.debt_reference || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-[#FAF8F5] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] border border-[#E5E0D8] dark:border-[#33312E]">
                        {p.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono uppercase text-[#8B3A2B] font-semibold">
                      {p.transaction_reference || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#235336] dark:text-emerald-400">
                      {formatKES(p.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-[#5A5550] dark:text-[#C5BFB8]">
                      {p.received_by_name || 'Staff'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(p.receipt_number)}
                        className="px-2.5 py-1 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>View Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
