import React, { useState, useEffect } from 'react';
import { Search, X, User, BookOpen, Receipt as ReceiptIcon, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { formatKES, formatDate } from '../utils/formatters';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectReceipt?: (receiptNumber: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose, onSelectReceipt }) => {
  const [term, setTerm] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [debts, setDebts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!term.trim() || term.length < 2) {
      setCustomers([]);
      setDebts([]);
      setPayments([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [cRes, dRes, pRes] = await Promise.all([
          api.getCustomers({ search: term }),
          api.getDebts({ search: term }),
          api.getPayments({ search: term })
        ]);

        if (cRes.success) setCustomers(cRes.customers.slice(0, 4));
        if (dRes.success) setDebts(dRes.debts.slice(0, 4));
        if (pRes.success) setPayments(pRes.payments.slice(0, 4));
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [term]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[80vh]"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <Search className="w-5 h-5 text-[#8C857D] mr-3 shrink-0" />
          <input
            type="text"
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search customers, debts, receipts, or phone numbers..."
            className="w-full bg-transparent text-xs text-[#1A1A1A] dark:text-[#F5F3EF] placeholder-[#8C857D] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8C857D] hover:text-[#1A1A1A] dark:hover:text-[#F5F3EF] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Container */}
        <div className="p-4 overflow-y-auto space-y-4">
          {loading && (
            <div className="py-6 text-center text-xs text-[#8C857D]">Searching ledger records...</div>
          )}

          {!loading && term.length >= 2 && customers.length === 0 && debts.length === 0 && payments.length === 0 && (
            <div className="py-8 text-center text-xs text-[#8C857D]">
              No records found matching "<span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">{term}</span>".
            </div>
          )}

          {/* Customers Section */}
          {customers.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C857D] mb-2 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Customers ({customers.length})</span>
              </div>
              <div className="space-y-1.5">
                {customers.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      navigate(`/customers/${c.id}`);
                      onClose();
                    }}
                    className="p-2.5 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] hover:border-[#24201D] dark:hover:border-[#F5F3EF] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <span className="font-semibold text-xs text-[#1A1A1A] dark:text-[#F5F3EF]">{c.full_name}</span>
                      <p className="text-[11px] text-[#8C857D] font-mono">{c.customer_code} • {c.phone}</p>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <div>
                        <span className="text-[10px] text-[#8C857D]">Balance</span>
                        <p className="text-xs font-semibold text-[#8B3A2B] font-mono">{formatKES(c.current_balance)}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#8C857D]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Debts Section */}
          {debts.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C857D] mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Debts & Credit Records ({debts.length})</span>
              </div>
              <div className="space-y-1.5">
                {debts.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => {
                      navigate(`/debts`);
                      onClose();
                    }}
                    className="p-2.5 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] hover:border-[#24201D] dark:hover:border-[#F5F3EF] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#8B3A2B]">{d.reference_number}</span>
                        <span className="text-xs text-[#1A1A1A] dark:text-[#F5F3EF]">• {d.customer_name}</span>
                      </div>
                      <p className="text-[11px] text-[#8C857D] truncate max-w-sm">{d.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] font-mono">{formatKES(d.amount)}</p>
                      <span className="text-[10px] text-[#8C857D]">Bal: {formatKES(d.balance)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payments Section */}
          {payments.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C857D] mb-2 flex items-center gap-1.5">
                <ReceiptIcon className="w-3.5 h-3.5" />
                <span>Payment Receipts ({payments.length})</span>
              </div>
              <div className="space-y-1.5">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (onSelectReceipt) {
                        onSelectReceipt(p.receipt_number);
                      } else {
                        navigate('/payments');
                      }
                      onClose();
                    }}
                    className="p-2.5 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] hover:border-[#24201D] dark:hover:border-[#F5F3EF] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#235336]">{p.receipt_number}</span>
                        <span className="text-xs text-[#1A1A1A] dark:text-[#F5F3EF]">• {p.customer_name}</span>
                      </div>
                      <p className="text-[11px] text-[#8C857D]">{p.payment_method} {p.transaction_reference ? `(${p.transaction_reference})` : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#235336] font-mono">{formatKES(p.amount)}</p>
                      <span className="text-[10px] text-[#8C857D]">{formatDate(p.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {term.length < 2 && (
            <div className="py-8 text-center text-xs text-[#8C857D]">
              Type at least 2 characters to search across all shop records...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
