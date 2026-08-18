import React, { useEffect, useState, useRef } from 'react';
import { X, Printer, Download, Share2, Copy, Check, QrCode, FileText } from 'lucide-react';
import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Receipt } from '../types';
import { api } from '../services/api';
import { formatKES, formatDateTime } from '../utils/formatters';

interface DigitalReceiptModalProps {
  receiptNumber: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DigitalReceiptModal: React.FC<DigitalReceiptModalProps> = ({
  receiptNumber,
  isOpen,
  onClose
}) => {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!receiptNumber || !isOpen) return;

    async function loadReceipt() {
      setLoading(true);
      try {
        const res = await api.getReceipt(receiptNumber!);
        if (res.success && res.receipt) {
          setReceipt(res.receipt);
          // Generate QR code
          const qr = await QRCode.toDataURL(res.receipt.qr_payload || res.receipt.receipt_number, {
            margin: 1,
            width: 140,
            color: {
              dark: '#382218',
              light: '#FFFFFF'
            }
          });
          setQrCodeUrl(qr);
        }
      } catch (err) {
        console.error('Error fetching receipt:', err);
      } finally {
        setLoading(false);
      }
    }

    loadReceipt();
  }, [receiptNumber, isOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!receiptRef.current || !receipt) return;
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#FFFDF9'
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 160] // thermal slip aspect
      });
      pdf.addImage(imgData, 'PNG', 0, 0, 80, 160);
      pdf.save(`Receipt_${receipt.receipt_number}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
    }
  };

  const handleShareWhatsApp = () => {
    if (!receipt) return;
    const msg = `*PAYMENT RECEIPT — ${receipt.shop_name}*\nReceipt No: ${receipt.receipt_number}\nCustomer: ${receipt.customer_name}\nAmount Paid: ${formatKES(receipt.amount)}\nRemaining Debt Balance: ${formatKES(receipt.remaining_balance)}\nMethod: ${receipt.payment_method} ${receipt.transaction_reference ? `(${receipt.transaction_reference})` : ''}\nDate: ${formatDateTime(receipt.created_at)}\n\nThank you for doing business with us!`;

    let phone = receipt.customer_phone.replace(/[\s+-]/g, '');
    if (phone.startsWith('0')) phone = '254' + phone.substring(1);

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleCopyText = () => {
    if (!receipt) return;
    const msg = `PAYMENT RECEIPT — ${receipt.shop_name}\nReceipt No: ${receipt.receipt_number}\nCustomer: ${receipt.customer_name}\nAmount Paid: ${formatKES(receipt.amount)}\nRemaining Balance: ${formatKES(receipt.remaining_balance)}\nMethod: ${receipt.payment_method}\nDate: ${formatDateTime(receipt.created_at)}`;
    navigator.clipboard.writeText(msg);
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
        className="relative w-full max-w-md bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#24201D] dark:text-[#F5F3EF]" />
            <span className="font-serif font-bold text-sm text-[#1A1A1A] dark:text-[#F5F3EF]">Digital Payment Receipt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8C857D] hover:text-[#1A1A1A] dark:hover:text-[#F5F3EF] hover:bg-[#EAE6DF] dark:hover:bg-[#33312E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt Container */}
        <div className="p-6 overflow-y-auto flex-1 flex justify-center bg-[#FAF8F5] dark:bg-[#141413]">
          {loading || !receipt ? (
            <div className="py-16 text-center text-xs text-[#8C857D]">Loading receipt...</div>
          ) : (
            <div
              id="printable-receipt"
              ref={receiptRef}
              className="w-full max-w-[340px] bg-white text-[#1A1A1A] p-5 shadow-xs border border-[#E5E0D8] font-sans text-xs relative"
            >
              {/* Receipt Header */}
              <div className="text-center pb-3 border-b border-dashed border-[#8C857D]/40 space-y-1">
                <div className="font-bold text-[10px] uppercase tracking-widest text-[#8B3A2B]">DUKA LEDGER</div>
                <h2 className="text-base font-serif font-bold text-[#1A1A1A]">{receipt.shop_name}</h2>
                <p className="text-[11px] text-[#5A5550]">{receipt.shop_location}</p>
                <p className="text-[11px] text-[#5A5550]">Tel: {receipt.shop_phone}</p>
              </div>

              {/* Receipt Subtitle */}
              <div className="py-2.5 border-b border-dashed border-[#8C857D]/40 space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Receipt No:</span>
                  <span className="font-mono font-bold text-[#1A1A1A]">{receipt.receipt_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Date:</span>
                  <span>{formatDateTime(receipt.created_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Debt Ref:</span>
                  <span className="font-mono">{receipt.debt_reference}</span>
                </div>
              </div>

              {/* Customer details */}
              <div className="py-2.5 border-b border-dashed border-[#8C857D]/40 space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Customer:</span>
                  <span className="font-semibold">{receipt.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Code:</span>
                  <span className="font-mono">{receipt.customer_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Phone:</span>
                  <span>{receipt.customer_phone}</span>
                </div>
              </div>

              {/* Description & Figures */}
              <div className="py-3 border-b border-dashed border-[#8C857D]/40 space-y-2">
                <div className="text-[11px] italic text-[#5A5550]">
                  "{receipt.debt_description}"
                </div>

                <div className="space-y-1 pt-1">
                  <div className="flex justify-between">
                    <span className="text-[#8C857D]">Previous Balance:</span>
                    <span className="font-mono">{formatKES(receipt.previous_balance)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-[#1A1A1A] pt-1">
                    <span>AMOUNT PAID:</span>
                    <span className="font-mono text-[#235336]">{formatKES(receipt.amount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t border-dotted border-[#8C857D]/30">
                    <span>REMAINING BALANCE:</span>
                    <span className={`font-mono ${receipt.remaining_balance === 0 ? 'text-[#235336]' : 'text-[#8B3A2B]'}`}>
                      {formatKES(receipt.remaining_balance)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Method & Staff */}
              <div className="py-2.5 border-b border-dashed border-[#8C857D]/40 text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8C857D]">Payment Method:</span>
                  <span className="font-medium">{receipt.payment_method}</span>
                </div>
                {receipt.transaction_reference && (
                  <div className="flex justify-between">
                    <span className="text-[#8C857D]">Transaction Ref:</span>
                    <span className="font-mono">{receipt.transaction_reference}</span>
                  </div>
                )}
                {receipt.received_by_name && (
                  <div className="flex justify-between">
                    <span className="text-[#8C857D]">Served by:</span>
                    <span>{receipt.received_by_name}</span>
                  </div>
                )}
              </div>

              {/* QR Code Verification */}
              {qrCodeUrl && (
                <div className="pt-3 flex flex-col items-center justify-center text-center">
                  <img src={qrCodeUrl} alt="Receipt QR Code" className="w-20 h-20 border border-[#E5E0D8] p-1" />
                  <span className="text-[10px] text-[#8C857D] mt-1">Scan to verify digital ledger record</span>
                </div>
              )}

              {/* Footer note */}
              <div className="mt-3 pt-2 text-center text-[10px] text-[#8C857D] border-t border-dotted border-[#8C857D]/30">
                Asante sana kwa kufanya biashara nasi!
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-3 border-t border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#235336]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
