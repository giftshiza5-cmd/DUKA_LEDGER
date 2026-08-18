import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  UserPlus,
  Shield,
  Phone,
  Mail,
  Check,
  X,
  Lock
} from 'lucide-react';
import { api } from '../services/api';
import { formatDate } from '../utils/formatters';

export const StaffManagementPage: React.FC = () => {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('SHOP_STAFF');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await api.getStaff();
      if (res.success) {
        setStaff(res.staff || []);
      }
    } catch (e) {
      console.error('Failed to load staff:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.addStaff({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role
      });
      if (res.success) {
        setShowAddModal(false);
        setFullName('');
        setEmail('');
        setPhone('');
        setPassword('');
        loadStaff();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to add staff member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: number) => {
    try {
      await api.toggleStaffStatus(id);
      loadStaff();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle status');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#29231F] dark:text-[#F5EBDD]">
            Staff & Cashier Access Control
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6B63] dark:text-[#A8988F]">
            Manage shop team members, permissions, and cashier audit tracking
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5A3825] hover:bg-[#382218] text-[#F5EBDD] text-xs font-semibold shadow-xs"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="py-16 text-center text-xs text-[#8A796F] col-span-full">
            Loading team members...
          </div>
        ) : staff.map((member) => (
          <div
            key={member.id}
            className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-5 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5A3825] text-[#F5EBDD] flex items-center justify-center font-bold text-sm">
                    {member.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-sm text-[#29231F] dark:text-[#F5EBDD]">
                      {member.full_name}
                    </h3>
                    <span className="text-[10px] text-[#A95C3A] font-semibold uppercase tracking-wider">
                      {member.role.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    member.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {member.status}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-[#6E5E56] dark:text-[#C5B7AE]">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#8A796F]" />
                  <span>{member.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#8A796F]" />
                  <span>{member.phone}</span>
                </div>
                <div className="text-[10px] text-[#8A796F] pt-2">
                  Added on {formatDate(member.created_at)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E8DEC8] dark:border-[#3D2C24] flex items-center justify-between">
              <span className="text-[10px] text-[#8A796F]">
                {member.role === 'SHOP_OWNER' ? 'Owner Account' : 'Staff Permissions'}
              </span>
              {member.role !== 'SHOP_OWNER' && (
                <button
                  onClick={() => handleToggleStatus(member.id)}
                  className="text-xs font-semibold text-[#5A3825] dark:text-[#E2D2C0] hover:underline"
                >
                  {member.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#29231F]/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DEC8] dark:border-[#3D2C24]">
              <h3 className="font-serif text-lg font-bold text-[#29231F] dark:text-[#F5EBDD]">Add Staff / Cashier</h3>
              <button onClick={() => setShowAddModal(false)}><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleAddStaff} className="mt-4 space-y-3 text-xs">
              {error && <div className="p-2.5 rounded-lg bg-red-100 text-red-800">{error}</div>}

              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dennis Kiprono"
                  className="w-full px-3 py-2 rounded-xl border border-[#D5C6B3] bg-transparent text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dennis@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-[#D5C6B3] bg-transparent text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">Kenyan Phone</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0712345678"
                  className="w-full px-3 py-2 rounded-xl border border-[#D5C6B3] bg-transparent text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">Temporary Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-[#D5C6B3] bg-transparent text-sm"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[#E8DEC8]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#D5C6B3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#5A3825] text-[#F5EBDD] font-semibold"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
