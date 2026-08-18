import React, { useState } from 'react';
import { X, UserPlus, Phone, Mail, MapPin, DollarSign, FileText } from 'lucide-react';
import { api } from '../services/api';

interface AddCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (customer: any) => void;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimit, setCreditLimit] = useState('10000');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter customer full name.');
      return;
    }

    if (!phone.trim()) {
      setError('Please enter a valid Kenyan phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createCustomer({
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        credit_limit: parseFloat(creditLimit) || 10000,
        notes: notes.trim()
      });

      if (res.success) {
        onSuccess(res.customer);
        onClose();
        // Reset form
        setFullName('');
        setPhone('');
        setEmail('');
        setAddress('');
        setCreditLimit('10000');
        setNotes('');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to add customer. Please verify details.');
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
            <div className="p-2 bg-[#24201D] text-[#F7F5F2]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Register New Customer</h3>
              <p className="text-xs text-[#8C857D]">Assign customer code & credit limits</p>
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
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. John Kamau"
              className="w-full px-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Kenyan Phone *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0712345678"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Credit Limit (KES)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  placeholder="10000"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs font-mono focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
                Location / Residence
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-[#8C857D]" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Kangemi, Plot 14"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#141413] text-[#1A1A1A] dark:text-[#F5F3EF] text-xs focus:outline-none focus:border-[#24201D] dark:focus:border-[#F5F3EF]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A5550] dark:text-[#C5BFB8] mb-1.5">
              Customer Notes & Trust Profile
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Regular customer, pays at month-end..."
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
              className="px-5 py-2 text-xs font-semibold bg-[#24201D] hover:bg-[#3A3530] text-[#F7F5F2] shadow-xs transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              {loading ? 'Saving...' : 'Register Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
