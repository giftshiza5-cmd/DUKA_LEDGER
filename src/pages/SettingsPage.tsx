import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  User,
  Lock,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Check,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export const SettingsPage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [shopName, setShopName] = useState(user?.shop_name || '');
  const [businessType, setBusinessType] = useState(user?.business_type || 'Retail Duka & General Merchant');
  const [shopPhone, setShopPhone] = useState(user?.phone || '');
  const [shopLocation, setShopLocation] = useState(user?.location || 'Nairobi, Kenya');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [shopLoading, setShopLoading] = useState(false);
  const [shopSuccess, setShopSuccess] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passSuccess, setPassSuccess] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  const handleUpdateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setShopLoading(true);
    setShopSuccess(false);
    try {
      const res = await api.updateShop({
        shop_name: shopName,
        business_type: businessType,
        phone: shopPhone,
        location: shopLocation
      });
      if (res.success) {
        updateUser({ shop_name: shopName, business_type: businessType, location: shopLocation });
        setShopSuccess(true);
        setTimeout(() => setShopSuccess(false), 3000);
      }
    } catch (e) {
      alert('Failed to update shop details');
    } finally {
      setShopLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(false);

    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setPassError('Password must be at least 6 characters');
      return;
    }

    setPassLoading(true);
    try {
      const res = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword
      });
      if (res.success) {
        setPassSuccess(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPassSuccess(false), 3000);
      }
    } catch (err: any) {
      setPassError(err.message || 'Failed to update password');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#29231F] dark:text-[#F5EBDD]">
          Shop & Account Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#7A6B63] dark:text-[#A8988F]">
          Manage shop identity, receipt header details, and security credentials
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shop Profile Settings */}
        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E8DEC8] dark:border-[#3D2C24]">
            <Building className="w-5 h-5 text-[#5A3825] dark:text-[#E2D2C0]" />
            <h2 className="font-serif text-base font-bold text-[#29231F] dark:text-[#F5EBDD]">
              Shop Profile & Receipt Info
            </h2>
          </div>

          <form onSubmit={handleUpdateShop} className="mt-4 space-y-4 text-xs">
            {shopSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Shop profile updated successfully!</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                Shop / Business Name
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                Business Type
              </label>
              <input
                type="text"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                placeholder="Retail Duka & General Merchant"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                  Shop Contact Phone
                </label>
                <input
                  type="text"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                  Location / City
                </label>
                <input
                  type="text"
                  value={shopLocation}
                  onChange={(e) => setShopLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={shopLoading}
                className="px-5 py-2.5 rounded-xl bg-[#5A3825] hover:bg-[#382218] text-[#F5EBDD] font-semibold shadow-xs"
              >
                {shopLoading ? 'Saving...' : 'Save Shop Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* Security & Password */}
        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E8DEC8] dark:border-[#3D2C24]">
            <Lock className="w-5 h-5 text-[#5A3825] dark:text-[#E2D2C0]" />
            <h2 className="font-serif text-base font-bold text-[#29231F] dark:text-[#F5EBDD]">
              Security & Credentials
            </h2>
          </div>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-4 text-xs">
            {passError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-800 border border-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{passError}</span>
              </div>
            )}
            {passSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Password changed successfully!</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#5C4D44] dark:text-[#C5B7AE] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={passLoading}
                className="px-5 py-2.5 rounded-xl bg-[#5A3825] hover:bg-[#382218] text-[#F5EBDD] font-semibold shadow-xs"
              >
                {passLoading ? 'Updating...' : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
