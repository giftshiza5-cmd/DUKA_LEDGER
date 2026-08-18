import React, { useState, useEffect } from 'react';
import { X, BookOpen, AlertCircle, Calendar, DollarSign, ShieldAlert, Check } from 'lucide-react';
import { Customer } from '../types';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

interface AddDebtModalProps {
  isOpen: boolean;
  customers: Customer[];
  preselectedCustomerId?: number;
  onClose: () => void;
  onSuccess: (debt: any) => void;
}

export const AddDebtModal: React.FC<AddDebtModalProps> = ({
  isOpen,
  customers,
  preselectedCustomerId,
  onClose,
  onSuccess
}) => {
  const [customerId, setCustomerId] = useState<string>(preselectedCustomerId ? String(preselectedCustomerId) : '');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14); // 14 days default credit term
    return d.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  const [overrideLimit, setOverrideLimit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitWarning, setLimitWarning] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedCustomerId) {
      setCustomerId(String(preselectedCustomerId));
    }
  }, [preselectedCustomerId, isOpen]);

  const selectedCustomer = customers.find(c => String(c.id) === customerId);

  // Check credit limit dynamically as amount or customer changes
  useEffect(() => {
    setLimitWarning(null);
    if (selectedCustomer && amount) {
      const parsedAmount = parseFloat(amount) || 0;
      const totalAfter = selectedCustomer.current_balance + parsedAmount;
      if (selectedCustomer.credit_limit > 0 && totalAfter > selectedCustomer.credit_limit) {
        setLimitWarning(
          `Adding ${formatKES(parsedAmount)} will exceed ${selectedCustomer.full_name}'s credit limit of ${formatKES(selectedCustomer.credit_limit)} by ${formatKES(totalAfter - selectedCustomer.credit_limit)}.`
        );
      }
    }
  }, [customerId, amount, selectedCustomer]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!description.trim()) {
      setError('Please describe the goods/services purchased on credit.');
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid credit amount greater than 0.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createDebt({
        customer_id: parseInt(customerId, 10),
        description: description.trim(),
        amount: numAmount,
        due_date: dueDate,
        notes: notes.trim(),
        override_limit: overrideLimit
      });

      if (res.success) {
        onSuccess(res.debt);
        onClose();
        // Reset form
        setDescription('');
        setAmount('');
        setNotes('');
        setOverrideLimit(false);
      }
    } catch (err: any) {
      if (err.data?.isLimitExceeded) {
        setError(err.data.message);
        setLimitWarning(err.data.message);
      } else {
        setError(err.message || 'Failed to record debt transaction.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#8B3A2B] text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Record New Credit (Debt)</h3>
              <p className="text-xs text-[#8C857D]">Record items purchased on shop credit</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8C857D] hover:text-[#1A1A1A] dark:hover:text-[#F5F3EF] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Customer Selection */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Customer *
            </label>
            <select
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
            >
              <option value="">-- Select Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id} disabled={c.status === 'BLOCKED'}>
                  {c.full_name} ({c.phone}) — Owes: {formatKES(c.current_balance)} {c.status === 'BLOCKED' ? ' [BLOCKED]' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Customer Snapshot */}
          {selectedCustomer && (
            <div className="p-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] text-xs grid grid-cols-2 gap-2">
              <div>
                <span className="text-[#8C857D]">Current Balance:</span>
                <p className="font-semibold text-[#8B3A2B] font-mono-code">{formatKES(selectedCustomer.current_balance)}</p>
              </div>
              <div>
                <span className="text-[#8C857D]">Credit Limit:</span>
                <p className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] font-mono-code">{formatKES(selectedCustomer.credit_limit)}</p>
              </div>
            </div>
          )}

          {/* Description of Purchase */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Items / Goods Purchased *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 10kg maize flour + 2L cooking oil + 2kg sugar"
              className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Amount (KES) *
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="number"
                  required
                  min="1"
                  step="10"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="2350"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Due Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>
          </div>

          {/* Credit Limit Exceeded Warning & Override */}
          {limitWarning && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-800 dark:text-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <p>{limitWarning}</p>
              </div>
              <label className="flex items-center gap-2 font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={overrideLimit}
                  onChange={(e) => setOverrideLimit(e.target.checked)}
                  className="accent-[#8B3A2B]"
                />
                <span>I approve credit limit override for this customer</span>
              </label>
            </div>
          )}

          {/* Optional Notes */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Optional Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Promised to pay end of week"
              className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#E5E0D8] dark:border-[#33312E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#5A5550] dark:text-[#C5BFB8] hover:text-[#1A1A1A] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold bg-[#8B3A2B] hover:bg-[#732F22] text-white shadow-xs transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              {loading ? 'Recording...' : 'Record Credit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
