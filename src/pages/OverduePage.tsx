import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  MessageSquare,
  CreditCard,
  Clock,
  Phone,
  ArrowRight,
  ShieldAlert,
  Send
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Debt } from '../types';
import { api } from '../services/api';
import { formatKES, formatDate } from '../utils/formatters';

interface OverduePageProps {
  onOpenRecordPayment: (debt: Debt) => void;
  onSendReminder: (debt: Debt) => void;
}

export const OverduePage: React.FC<OverduePageProps> = ({
  onOpenRecordPayment,
  onSendReminder
}) => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTier, setActiveTier] = useState<'ALL' | '1-7' | '8-30' | '30+'>('ALL');
  const navigate = useNavigate();

  const loadOverdueDebts = async () => {
    setLoading(true);
    try {
      const res = await api.getOverdueDebts();
      if (res.success) {
        setDebts(res.debts || []);
      }
    } catch (err) {
      console.error('Failed to load overdue debts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverdueDebts();
  }, []);

  const tier1to7 = debts.filter((d) => (d.days_overdue || 0) >= 1 && (d.days_overdue || 0) <= 7);
  const tier8to30 = debts.filter((d) => (d.days_overdue || 0) >= 8 && (d.days_overdue || 0) <= 30);
  const tier30plus = debts.filter((d) => (d.days_overdue || 0) > 30);

  const filteredDebts = activeTier === '1-7' ? tier1to7 : activeTier === '8-30' ? tier8to30 : activeTier === '30+' ? tier30plus : debts;

  const totalOverdueAmount = debts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
          Overdue Debts & Collections Recovery
        </h1>
        <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
          Real aging categorization with 1-click WhatsApp & SMS reminder notices
        </p>
      </div>

      {/* Overdue Aging Summary Banner Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveTier('ALL')}
          className={`p-4 border cursor-pointer transition-all ${
            activeTier === 'ALL'
              ? 'bg-[#24201D] text-[#F7F5F2] border-[#24201D] shadow-xs'
              : 'bg-white dark:bg-[#1E1D1B] border-[#E5E0D8] dark:border-[#33312E]'
          }`}
        >
          <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Total Overdue Portfolio</span>
          <p className="mt-1 text-2xl font-serif font-bold font-mono">{formatKES(totalOverdueAmount)}</p>
          <span className="text-[11px] opacity-80">{debts.length} accounts</span>
        </div>

        <div
          onClick={() => setActiveTier('1-7')}
          className={`p-4 border cursor-pointer transition-all ${
            activeTier === '1-7'
              ? 'bg-[#8B3A2B] text-white border-[#8B3A2B] shadow-xs'
              : 'bg-white dark:bg-[#1E1D1B] border-[#E5E0D8] dark:border-[#33312E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">1 - 7 Days Late</span>
            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-white/20 text-white">Mild</span>
          </div>
          <p className="mt-1 text-xl font-serif font-bold font-mono">
            {formatKES(tier1to7.reduce((s, d) => s + Number(d.balance), 0))}
          </p>
          <span className="text-[11px] opacity-80">{tier1to7.length} customers</span>
        </div>

        <div
          onClick={() => setActiveTier('8-30')}
          className={`p-4 border cursor-pointer transition-all ${
            activeTier === '8-30'
              ? 'bg-amber-700 text-white border-amber-700 shadow-xs'
              : 'bg-white dark:bg-[#1E1D1B] border-[#E5E0D8] dark:border-[#33312E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">8 - 30 Days Late</span>
            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-white/20 text-white">Moderate</span>
          </div>
          <p className="mt-1 text-xl font-serif font-bold font-mono">
            {formatKES(tier8to30.reduce((s, d) => s + Number(d.balance), 0))}
          </p>
          <span className="text-[11px] opacity-80">{tier8to30.length} customers</span>
        </div>

        <div
          onClick={() => setActiveTier('30+')}
          className={`p-4 border cursor-pointer transition-all ${
            activeTier === '30+'
              ? 'bg-[#8B3A2B] text-white border-[#8B3A2B] shadow-xs'
              : 'bg-white dark:bg-[#1E1D1B] border-[#E5E0D8] dark:border-[#33312E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">30+ Days (Critical)</span>
            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-white/20 text-white">High Risk</span>
          </div>
          <p className="mt-1 text-xl font-serif font-bold font-mono">
            {formatKES(tier30plus.reduce((s, d) => s + Number(d.balance), 0))}
          </p>
          <span className="text-[11px] opacity-80">{tier30plus.length} customers</span>
        </div>
      </div>

      {/* List of overdue records */}
      {loading ? (
        <div className="py-16 text-center text-xs text-[#8C857D]">
          Analyzing overdue ledger...
        </div>
      ) : filteredDebts.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-12 text-center">
          <div className="w-12 h-12 bg-[#FAF8F5] text-[#235336] mx-auto flex items-center justify-center mb-3">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-lg font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">No Overdue Debts in this Category!</h3>
          <p className="text-xs text-[#8C857D] mt-1">
            All customer balances in this aging tier are either settled or currently within terms.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDebts.map((debt) => {
            const isCritical = (debt.days_overdue || 0) > 30;
            const isModerate = (debt.days_overdue || 0) > 7 && !isCritical;
            return (
              <div
                key={debt.id}
                className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#24201D] transition-all"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-3 shrink-0 ${
                      isCritical
                        ? 'bg-[#8B3A2B] text-white'
                        : isModerate
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#24201D] text-white'
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3
                        onClick={() => navigate(`/customers/${debt.customer_id}`)}
                        className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF] hover:text-[#8B3A2B] cursor-pointer"
                      >
                        {debt.customer_name}
                      </h3>
                      <span className="font-mono text-xs font-bold text-[#8B3A2B]">
                        {debt.reference_number}
                      </span>
                    </div>

                    <p className="text-xs text-[#5A5550] dark:text-[#C5BFB8] mt-0.5">
                      "{debt.description}"
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#8C857D]">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {debt.customer_phone}
                      </span>
                      <span>•</span>
                      <span>Due: {formatDate(debt.due_date)}</span>
                      <span>•</span>
                      <span
                        className={`font-mono font-bold ${
                          isCritical ? 'text-[#8B3A2B]' : 'text-amber-700'
                        }`}
                      >
                        {debt.days_overdue} days overdue
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-[#E5E0D8] dark:border-[#33312E]">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] uppercase font-bold text-[#8C857D]">Balance Owed</span>
                    <p className="text-lg font-serif font-bold text-[#8B3A2B] font-mono">
                      {formatKES(debt.balance)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSendReminder(debt)}
                      className="px-3.5 py-2 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Send Reminder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenRecordPayment(debt)}
                      className="px-3.5 py-2 bg-[#235336] hover:bg-[#1A4029] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Settle</span>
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
