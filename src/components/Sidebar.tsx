import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CreditCard,
  AlertTriangle,
  BarChart3,
  TrendingUp,
  Smartphone,
  UserCheck,
  ShieldAlert,
  Settings,
  ShieldCheck,
  Plus,
  BookMarked
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  onOpenAddCustomer: () => void;
  onOpenAddDebt: () => void;
  onOpenRecordPayment: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onOpenAddCustomer,
  onOpenAddDebt,
  onOpenRecordPayment
}) => {
  const { user } = useAuth();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/debts', label: 'Debts Ledger', icon: BookOpen },
    { to: '/payments', label: 'Payments & Receipts', icon: CreditCard },
    { to: '/overdue', label: 'Overdue Debts', icon: AlertTriangle, badge: 'Alerts' },
    { to: '/reports', label: 'Reports & Exports', icon: BarChart3 },
    { to: '/insights', label: 'Business Insights', icon: TrendingUp },
    { to: '/mpesa', label: 'M-Pesa Integration', icon: Smartphone },
    { to: '/staff', label: 'Staff Management', icon: UserCheck },
    { to: '/audit-logs', label: 'Audit Trail', icon: ShieldAlert },
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Platform Admin', icon: ShieldCheck }] : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r border-[#E5E0D8] dark:border-[#33312E] bg-[#F7F5F2] dark:bg-[#141413] h-screen sticky top-0 overflow-y-auto select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-[#E5E0D8] dark:border-[#33312E] flex items-center gap-3">
        <div className="w-10 h-10 bg-[#24201D] flex items-center justify-center text-[#F7F5F2] shadow-xs shrink-0">
          <BookMarked className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-serif text-lg font-bold text-[#1A1A1A] dark:text-[#F5F3EF] tracking-tight leading-none">
            DUKA LEDGER
          </h1>
          <p className="text-[10px] uppercase font-bold tracking-widest text-[#8B3A2B] dark:text-[#C57B6B] mt-1 truncate">
            {user?.shop_name || 'Shop Ledger System'}
          </p>
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div className="p-4 border-b border-[#E5E0D8] dark:border-[#33312E] space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C857D]">
          Quick Entry
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          <button
            onClick={onOpenRecordPayment}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs transition-colors"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </div>
            <Plus className="w-3.5 h-3.5" />
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={onOpenAddDebt}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-[#8B3A2B] hover:bg-[#732F22] text-white shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Debt</span>
            </button>

            <button
              onClick={onOpenAddCustomer}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] dark:hover:bg-[#252422] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Customer</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#24201D] text-[#F7F5F2] dark:bg-[#FAF8F5] dark:text-[#1A1A1A] font-semibold'
                    : 'text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#EAE6DF] dark:hover:bg-[#252422] hover:text-[#1A1A1A] dark:hover:text-[#F5F3EF]'
                }`
              }
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.2 rounded-xs text-[9px] font-bold uppercase tracking-wider bg-[#8B3A2B]/15 text-[#8B3A2B] dark:bg-[#8B3A2B]/40 dark:text-[#E89E90]">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Shop Identity */}
      <div className="p-4 border-t border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1A1918]">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#8C857D]">Currency</span>
          <span className="font-mono-code font-bold text-[#24201D] dark:text-[#F5F3EF]">KES (Kenyan Shilling)</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px]">
          <span className="text-[#8C857D]">Role</span>
          <span className="font-semibold text-[#8B3A2B] dark:text-[#C57B6B]">{user?.role?.replace('_', ' ')}</span>
        </div>
      </div>
    </aside>
  );
};
