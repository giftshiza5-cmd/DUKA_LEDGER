import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Building,
  Users,
  DollarSign,
  CreditCard,
  Search,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';
import { formatKES, formatDate } from '../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOverview();
      if (res.success) {
        setOverview(res);
      }
    } catch (e) {
      console.error('Failed to load admin overview:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleToggleUser = async (userId: number) => {
    try {
      await api.toggleUserStatus(userId);
      loadAdminData();
    } catch (e: any) {
      alert(e.message || 'Failed to toggle user status');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-[#5A3825] text-[#F5EBDD] shadow-xs">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#29231F] dark:text-[#F5EBDD]">
            Duka Ledger Platform Administration
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6B63] dark:text-[#A8988F]">
            Super-admin oversight across all registered retail shops, users, and aggregate debt volume
          </p>
        </div>
      </div>

      {/* Global Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-5">
          <span className="text-[11px] uppercase font-bold text-[#8A796F]">Total Registered Shops</span>
          <p className="mt-1 text-3xl font-serif font-bold text-[#29231F] dark:text-[#F5EBDD] font-mono-code">
            {overview?.stats?.totalShops || 0}
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-5">
          <span className="text-[11px] uppercase font-bold text-[#8A796F]">Total Users & Staff</span>
          <p className="mt-1 text-3xl font-serif font-bold text-[#29231F] dark:text-[#F5EBDD] font-mono-code">
            {overview?.stats?.totalUsers || 0}
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-5">
          <span className="text-[11px] uppercase font-bold text-[#8A796F]">Platform Outstanding Debt</span>
          <p className="mt-1 text-2xl font-serif font-bold text-[#A95C3A] font-mono-code">
            {formatKES(overview?.stats?.totalPlatformDebt || 0)}
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-5">
          <span className="text-[11px] uppercase font-bold text-[#8A796F]">Total Recoveries Collected</span>
          <p className="mt-1 text-2xl font-serif font-bold text-emerald-700 dark:text-emerald-400 font-mono-code">
            {formatKES(overview?.stats?.totalPlatformPayments || 0)}
          </p>
        </div>
      </div>

      {/* Shops Directory */}
      <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E8DEC8] dark:border-[#3D2C24]">
          <h2 className="font-serif text-base font-bold text-[#29231F] dark:text-[#F5EBDD]">
            Registered Retail Shops
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8DEC8] bg-[#F5EBDD]/40 text-[#8A796F] uppercase font-semibold text-[10px]">
              <tr>
                <th className="py-3 px-4">Shop Name</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Customers</th>
                <th className="py-3 px-4">Outstanding Debt</th>
                <th className="py-3 px-4">Joined Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DEC8]/50">
              {overview?.shops?.map((shop: any) => (
                <tr key={shop.id} className="hover:bg-[#FAF6EE]">
                  <td className="py-3.5 px-4 font-serif font-bold text-sm text-[#29231F] dark:text-[#F5EBDD]">
                    {shop.shop_name}
                  </td>
                  <td className="py-3.5 px-4 font-semibold">{shop.owner_name}</td>
                  <td className="py-3.5 px-4 text-[#6E5E56]">{shop.location}</td>
                  <td className="py-3.5 px-4 font-mono-code">{shop.phone}</td>
                  <td className="py-3.5 px-4 font-mono-code">{shop.total_customers || 0}</td>
                  <td className="py-3.5 px-4 font-mono-code font-bold text-[#A95C3A]">
                    {formatKES(shop.total_outstanding)}
                  </td>
                  <td className="py-3.5 px-4 text-[#8A796F]">{formatDate(shop.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
