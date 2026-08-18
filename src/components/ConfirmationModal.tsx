import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = false,
  isLoading = false,
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <div className="flex items-center gap-3">
            <div className={`p-2 ${isDestructive ? 'bg-[#8B3A2B] text-white' : 'bg-[#24201D] text-white'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8C857D] hover:text-[#1A1A1A] dark:hover:text-[#F5F3EF] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-xs text-[#5A5550] dark:text-[#C5BFB8] leading-relaxed">
            {message}
          </p>
          <div className="mt-4 p-3 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] text-[11px] text-[#8C857D]">
            Note: Duka Ledger maintains a tamper-evident audit log for all shop records.
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-3 border-t border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-semibold text-[#5A5550] dark:text-[#C5BFB8] hover:text-[#1A1A1A] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 cursor-pointer ${
              isDestructive
                ? 'bg-[#8B3A2B] hover:bg-[#6D2E22] text-white'
                : 'bg-[#24201D] hover:bg-black text-[#F7F5F2]'
            } disabled:opacity-50`}
          >
            {isLoading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
