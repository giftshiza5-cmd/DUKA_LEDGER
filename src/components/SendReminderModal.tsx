import React, { useState, useEffect } from 'react';
import { X, Send, MessageSquare, Copy, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { Debt } from '../types';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

interface SendReminderModalProps {
  debt: Debt | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SendReminderModal: React.FC<SendReminderModalProps> = ({ debt, isOpen, onClose }) => {
  const [tone, setTone] = useState<'friendly' | 'formal' | 'urgent'>('friendly');
  const [reminderData, setReminderData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!debt || !isOpen) return;

    async function fetchReminder() {
      setLoading(true);
      try {
        const res = await api.generateReminder(debt!.id, tone);
        if (res.success) {
          setReminderData(res.reminder);
        }
      } catch (err) {
        console.error('Error generating reminder:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchReminder();
  }, [debt, tone, isOpen]);

  if (!isOpen || !debt) return null;

  const handleCopy = () => {
    if (!reminderData) return;
    navigator.clipboard.writeText(reminderData.message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Customer Debt Reminder</h3>
              <p className="text-xs text-[#8C857D]">
                Send WhatsApp or SMS reminder to {debt.customer_name}
              </p>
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

        <div className="p-6 space-y-4">
          {/* Customer Debt Info Bar */}
          <div className="p-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] flex items-center justify-between text-xs">
            <div>
              <span className="text-[#8C857D]">Customer:</span>
              <p className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">{debt.customer_name} ({debt.customer_phone})</p>
            </div>
            <div className="text-right">
              <span className="text-[#8C857D]">Outstanding Balance:</span>
              <p className="font-semibold text-[#8B3A2B] font-mono">{formatKES(debt.balance)}</p>
            </div>
          </div>

          {/* Tone Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Select Message Tone
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'friendly', label: 'Friendly', desc: 'Warm & polite Swahili-English reminder' },
                { id: 'formal', label: 'Formal / Notice', desc: 'Clear statement with invoice ref & dates' },
                { id: 'urgent', label: 'Urgent Action', desc: 'Direct notice for chronic overdue' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTone(t.id as any)}
                  className={`p-2.5 border text-left text-xs transition-all cursor-pointer ${
                    tone === t.id
                      ? 'bg-[#24201D] text-[#F7F5F2] border-[#24201D]'
                      : 'bg-white dark:bg-[#141413] text-[#5A5550] dark:text-[#C5BFB8] border-[#E5E0D8] dark:border-[#33312E] hover:bg-[#FAF8F5] dark:hover:bg-[#252422]'
                  }`}
                >
                  <p className="font-semibold">{t.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Message Preview Box */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Message Preview
            </label>
            <div className="p-3.5 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] text-xs text-[#1A1A1A] dark:text-[#F5F3EF] leading-relaxed relative font-sans">
              {loading ? (
                <p className="text-[#8C857D]">Generating reminder message...</p>
              ) : (
                <p className="whitespace-pre-wrap">{reminderData?.message}</p>
              )}
            </div>
          </div>

          {/* Anti-Spam Notice */}
          <div className="flex items-center gap-2 text-[11px] text-[#8C857D]">
            <ShieldCheck className="w-4 h-4 text-[#235336] shrink-0" />
            <span>Requires your manual confirmation before dispatch. No automated spam.</span>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-end gap-2 border-t border-[#E5E0D8] dark:border-[#33312E]">
            <button
              type="button"
              onClick={handleCopy}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#FAF8F5] dark:hover:bg-[#252422] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#235336]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Text'}</span>
            </button>

            {reminderData?.whatsappUrl && (
              <a
                href={reminderData.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-5 py-2 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send via WhatsApp</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
