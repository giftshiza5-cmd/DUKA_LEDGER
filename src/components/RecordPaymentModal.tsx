import React, { useState, useEffect } from 'react';
import { X, CreditCard, DollarSign, CheckCircle2, AlertCircle, Smartphone, Banknote, Building2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Customer, Debt, PaymentMethod } from '../types';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

interface RecordPaymentModalProps {
  isOpen: boolean;
  customers: Customer[];
  preselectedDebt?: Debt;
  preselectedCustomerId?: number;
  onClose: () => void;
  onSuccess: (receiptNumber: string, isFullyPaid: boolean) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  customers,
  preselectedDebt,
  preselectedCustomerId,
  onClose,
  onSuccess
}) => {
  const [customerId, setCustomerId] = useState<string>('');
  const [customerDebts, setCustomerDebts] = useState<Debt[]>([]);
  const [debtId, setDebtId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MPESA');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingDebts, setLoadingDebts] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize customer & debt from props
  useEffect(() => {
    if (preselectedDebt) {
      setCustomerId(String(preselectedDebt.customer_id));
      setDebtId(String(preselectedDebt.id));
      setAmount(String(preselectedDebt.balance));
    } else if (preselectedCustomerId) {
      setCustomerId(String(preselectedCustomerId));
    }
  }, [preselectedDebt, preselectedCustomerId, isOpen]);

  // Load customer debts when customer changes
  useEffect(() => {
    if (!customerId) {
      setCustomerDebts([]);
      setDebtId('');
      return;
    }

    async function fetchDebts() {
      setLoadingDebts(true);
      try {
        const res = await api.getDebts({
          customer_id: parseInt(customerId, 10),
          status: 'ALL'
        });
        if (res.success) {
          // Filter to active/unpaid debts
          const active = res.debts.filter((d: Debt) => d.status !== 'PAID' && d.status !== 'CANCELLED' && d.balance > 0);
          setCustomerDebts(active);
          if (active.length > 0 && !debtId) {
            setDebtId(String(active[0].id));
            setAmount(String(active[0].balance));
          }
        }
      } catch (err) {
        console.error('Failed to load customer debts:', err);
      } finally {
        setLoadingDebts(false);
      }
    }

    fetchDebts();
  }, [customerId]);

  const selectedDebt = customerDebts.find(d => String(d.id) === debtId) || preselectedDebt;
  const currentBalance = selectedDebt ? selectedDebt.balance : 0;
  const parsedPayment = parseFloat(amount) || 0;
  const remainingBalance = Math.max(0, currentBalance - parsedPayment);
  const willBeFullyPaid = parsedPayment >= currentBalance && currentBalance > 0;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!debtId || !selectedDebt) {
      setError('Please select a valid debt to pay.');
      return;
    }

    if (parsedPayment <= 0) {
      setError('Payment amount must be greater than 0.');
      return;
    }

    if (parsedPayment > currentBalance) {
      setError(`Payment amount cannot exceed the debt balance of ${formatKES(currentBalance)}.`);
      return;
    }

    setLoading(true);
    try {
      const res = await api.recordPayment({
        debt_id: parseInt(debtId, 10),
        amount: parsedPayment,
        payment_method: paymentMethod,
        transaction_reference: transactionRef.trim(),
        notes: notes.trim()
      });

      if (res.success) {
        if (res.isFullyPaid) {
          // Trigger celebratory confetti for cleared debt!
          try {
            confetti({
              particleCount: 80,
              spread: 60,
              origin: { y: 0.6 }
            });
          } catch (e) {}
        }

        onSuccess(res.receiptNumber, res.isFullyPaid);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Payment failed. Please check amounts and try again.');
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
            <div className="p-2 bg-[#235336] text-white">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Record Payment</h3>
              <p className="text-xs text-[#8C857D]">Settle debt & generate customer receipt</p>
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

          {/* Customer selection if not preselected */}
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
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.phone}) — Total Balance: {formatKES(c.current_balance)}
                </option>
              ))}
            </select>
          </div>

          {/* Debt selection */}
          {customerId && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Select Debt to Pay *
              </label>
              {loadingDebts ? (
                <p className="text-xs text-[#8C857D]">Loading active debts...</p>
              ) : customerDebts.length === 0 ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                  This customer has no active unpaid debts!
                </div>
              ) : (
                <select
                  required
                  value={debtId}
                  onChange={(e) => {
                    setDebtId(e.target.value);
                    const d = customerDebts.find(item => String(item.id) === e.target.value);
                    if (d) setAmount(String(d.balance));
                  }}
                  className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                >
                  {customerDebts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.reference_number}: {d.description} — Bal: {formatKES(d.balance)} (Due: {d.due_date})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Payment Method Tabs */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Payment Method *
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'MPESA', label: 'M-Pesa', icon: Smartphone },
                { id: 'CASH', label: 'Cash', icon: Banknote },
                { id: 'BANK', label: 'Bank', icon: Building2 },
                { id: 'CARD', label: 'Card', icon: CreditCard },
              ].map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id as PaymentMethod)}
                    className={`flex flex-col items-center justify-center p-2.5 border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#24201D] text-[#F7F5F2] border-[#24201D]'
                        : 'bg-white dark:bg-[#141413] text-[#5A5550] dark:text-[#C5BFB8] border-[#E5E0D8] dark:border-[#33312E] hover:bg-[#FAF8F5] dark:hover:bg-[#252422]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Amount & Live Calculator */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8]">
                Amount Paid (KES) *
              </label>
              {currentBalance > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAmount(String(currentBalance))}
                    className="text-[11px] px-2 py-0.5 border border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#24201D] dark:text-[#F5F3EF] font-semibold hover:bg-[#EAE6DF] cursor-pointer"
                  >
                    Full ({formatKES(currentBalance)})
                  </button>
                  {currentBalance > 1000 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(Math.round(currentBalance / 2)))}
                      className="text-[11px] px-2 py-0.5 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#5A5550] dark:text-[#C5BFB8] font-medium hover:bg-[#FAF8F5] cursor-pointer"
                    >
                      50%
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <DollarSign className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
              <input
                type="number"
                required
                min="1"
                step="10"
                max={currentBalance || undefined}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount received"
                className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
              />
            </div>
          </div>

          {/* Live Balance Summary Calculation Box */}
          {selectedDebt && (
            <div className="p-3.5 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] space-y-2">
              <div className="flex justify-between text-xs text-[#8C857D]">
                <span>Outstanding Debt:</span>
                <span className="font-mono font-medium text-[#1A1A1A] dark:text-[#F5F3EF]">{formatKES(currentBalance)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#8C857D]">
                <span>Payment Amount:</span>
                <span className="font-mono font-medium text-[#235336] dark:text-emerald-400">- {formatKES(parsedPayment)}</span>
              </div>
              <div className="pt-2 border-t border-[#E5E0D8] dark:border-[#33312E] flex justify-between items-center text-xs font-bold">
                <span className="text-[#5A5550] dark:text-[#C5BFB8]">Remaining Balance:</span>
                <span className={`font-mono ${remainingBalance === 0 ? 'text-[#235336] dark:text-emerald-400 font-bold' : 'text-[#8B3A2B]'}`}>
                  {formatKES(remainingBalance)}
                </span>
              </div>
              {willBeFullyPaid && (
                <div className="pt-1 flex items-center gap-1.5 text-xs text-[#235336] dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Debt will be marked as FULLY PAID!</span>
                </div>
              )}
            </div>
          )}

          {/* Transaction Reference (M-Pesa code etc.) */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Reference / M-Pesa Code
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value.toUpperCase())}
              placeholder={paymentMethod === 'MPESA' ? 'e.g. QHK78291X4' : 'Optional reference number'}
              className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono uppercase focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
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
              disabled={loading || !debtId || parsedPayment <= 0}
              className="px-5 py-2 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              {loading ? 'Processing...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
