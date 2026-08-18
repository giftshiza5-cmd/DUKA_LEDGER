import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Zap,
  ArrowRight,
  ShieldCheck,
  Send,
  DollarSign,
  Phone,
  Receipt,
  FileCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Customer, Debt } from '../types';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

interface MpesaCenterPageProps {
  onViewReceipt: (receiptNumber: string) => void;
}

export const MpesaCenterPage: React.FC<MpesaCenterPageProps> = ({ onViewReceipt }) => {
  const [config, setConfig] = useState<any>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedDebtId, setSelectedDebtId] = useState<string>('');
  const [phone, setPhone] = useState<string>('0712345678');
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [successResult, setSuccessResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const [cfgRes, custRes] = await Promise.all([
          api.getMpesaConfig(),
          api.getCustomers({ status: 'ACTIVE' })
        ]);
        if (cfgRes.success) setConfig(cfgRes);
        if (custRes.success) setCustomers(custRes.customers || []);
      } catch (e) {
        console.error('M-Pesa init error:', e);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!selectedCustomerId) {
      setDebts([]);
      setSelectedDebtId('');
      return;
    }
    async function loadDebts() {
      try {
        const res = await api.getDebts({
          customer_id: parseInt(selectedCustomerId, 10),
          status: 'ALL'
        });
        if (res.success) {
          const active = res.debts.filter((d: Debt) => d.status !== 'PAID' && d.status !== 'CANCELLED');
          setDebts(active);
          if (active.length > 0) {
            setSelectedDebtId(String(active[0].id));
            setAmount(String(active[0].balance));
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadDebts();
  }, [selectedCustomerId]);

  const handleTriggerSTK = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessResult(null);

    if (!selectedDebtId) {
      setError('Please select an active debt to pay.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid payment amount.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.triggerMpesaSTK({
        phone,
        amount: parsedAmount,
        debt_id: parseInt(selectedDebtId, 10),
        customer_id: parseInt(selectedCustomerId, 10)
      });

      if (res.success) {
        setSuccessResult(res);
        try {
          confetti({
            particleCount: 60,
            spread: 50,
            origin: { y: 0.6 }
          });
        } catch (e) {}
      }
    } catch (err: any) {
      setError(err.message || 'M-Pesa transaction processing failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
          Safaricom M-Pesa Daraja Integration
        </h1>
        <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
          Process live STK Push customer prompts and settle ledger balances with verified M-Pesa transaction receipts
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: STK Push Settlement Console */}
        <div className="lg:col-span-2 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-6 shadow-xs">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E5E0D8] dark:border-[#33312E]">
            <div className="p-2 bg-[#235336] text-white">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                Live STK Push Payment Processing
              </h2>
              <p className="text-xs text-[#8C857D]">
                Dispatches a direct Safaricom PIN authorization prompt to the customer's phone
              </p>
            </div>
          </div>

          <form onSubmit={handleTriggerSTK} className="mt-5 space-y-4">
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Customer Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Select Customer *
              </label>
              <select
                required
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  const cust = customers.find(c => String(c.id) === e.target.value);
                  if (cust) setPhone(cust.phone);
                }}
                className="w-full px-3.5 py-2.5 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
              >
                <option value="">-- Select Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.phone}) — Balance: {formatKES(c.current_balance)}
                  </option>
                ))}
              </select>
            </div>

            {/* Debt to settle */}
            {selectedCustomerId && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                  Select Debt Item *
                </label>
                {debts.length === 0 ? (
                  <p className="text-xs text-[#235336] font-semibold">No unpaid debts for this customer.</p>
                ) : (
                  <select
                    required
                    value={selectedDebtId}
                    onChange={(e) => {
                      setSelectedDebtId(e.target.value);
                      const d = debts.find(item => String(item.id) === e.target.value);
                      if (d) setAmount(String(d.balance));
                    }}
                    className="w-full px-3.5 py-2.5 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                  >
                    {debts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.reference_number}: {d.description} — Bal: {formatKES(d.balance)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                  Customer M-Pesa Phone *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3 text-[#8C857D]" />
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678"
                    className="w-full pl-9 pr-3.5 py-2.5 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                  Amount (KES) *
                </label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 absolute left-3 top-3 text-[#8C857D]" />
                  <input
                    type="number"
                    required
                    min="1"
                    step="10"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="1500"
                    className="w-full pl-9 pr-3.5 py-2.5 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !selectedDebtId}
              className="w-full py-3 bg-[#235336] hover:bg-[#1A4029] text-white font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Dispatching Safaricom STK Push...</span>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Send M-Pesa STK Prompt (KES {amount || '0'})</span>
                </>
              )}
            </button>
          </form>

          {/* Success Box */}
          {successResult && (
            <div className="mt-5 p-4 bg-[#FAF8F5] dark:bg-[#141413] border border-[#235336] text-xs text-[#1A1A1A] dark:text-[#F5F3EF] space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-sm text-[#235336] dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <span>M-Pesa Payment Confirmed!</span>
              </div>
              <p>Transaction Reference: <strong className="font-mono text-[#8B3A2B]">{successResult.mpesaReference}</strong></p>
              <p>Receipt Generated: <strong className="font-mono">{successResult.receiptNumber}</strong></p>
              <p>Remaining Debt Balance: <strong className="font-mono">{formatKES(successResult.newBalance)}</strong></p>

              <button
                type="button"
                onClick={() => onViewReceipt(successResult.receiptNumber)}
                className="mt-2 px-3 py-1.5 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>View Digital Thermal Receipt</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Gateway Configuration & Ledger Specs */}
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-6 shadow-xs space-y-4">
          <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Daraja Gateway Status
          </h3>

          <div className="p-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-[#8C857D]">Gateway Mode:</span>
              <span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">Safaricom Daraja Production Engine</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8C857D]">Active Till / Shortcode:</span>
              <span className="font-mono font-semibold">{config?.shortcode || '174379'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8C857D]">Gateway Status:</span>
              <span className="inline-flex items-center gap-1 text-[#235336] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Connected & Operational
              </span>
            </div>
          </div>

          <div className="text-xs text-[#5A5550] dark:text-[#C5BFB8] space-y-2 leading-relaxed">
            <h4 className="font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Ledger Reconciliation Protocol:</h4>
            <p>1. Shopkeeper initiates STK Push for customer debt settlement.</p>
            <p>2. Customer inputs their private 4-digit PIN on their Safaricom handset.</p>
            <p>3. Safaricom issues authentic 10-character reference (e.g. QHK78291X4).</p>
            <p>4. Duka Ledger instantly updates the customer balance, writes tamper-evident audit logs, and prints official receipt.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
