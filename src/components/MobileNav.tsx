import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  CreditCard,
  AlertTriangle,
  Plus,
  X,
  BarChart3,
  Smartphone,
  TrendingUp,
  Settings,
  ShieldAlert,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface MobileNavProps {
  isSidebarOpen: boolean;
  onCloseSidebar: () => void;
  onOpenRecordPayment: () => void;
  onOpenAddDebt: () => void;
  onOpenAddCustomer: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  isSidebarOpen,
  onCloseSidebar,
  onOpenRecordPayment,
  onOpenAddDebt,
  onOpenAddCustomer
}) => {
  const { user } = useAuth();

  const mainTabs = [
    { to: '/', label: 'Home', icon: LayoutDashboard },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/debts', label: 'Debts', icon: BookOpen },
    { to: '/payments', label: 'Payments', icon: CreditCard },
  ];

  const drawerNavItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customers', label: 'Customers & Credit Limits', icon: Users },
    { to: '/debts', label: 'Debts Ledger', icon: BookOpen },
    { to: '/payments', label: 'Payments & Receipts', icon: CreditCard },
    { to: '/overdue', label: 'Overdue Debts & Reminders', icon: AlertTriangle },
    { to: '/reports', label: 'Reports & Exports', icon: BarChart3 },
    { to: '/insights', label: 'Business Insights', icon: TrendingUp },
    { to: '/mpesa', label: 'M-Pesa Integration', icon: Smartphone },
    { to: '/staff', label: 'Staff Management', icon: UserCheck },
    { to: '/audit-logs', label: 'Audit Trail', icon: ShieldAlert },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#1E1D1B]/95 backdrop-blur-md border-t border-[#E5E0D8] dark:border-[#33312E] px-2 py-1.5 flex items-center justify-around">
        {mainTabs.slice(0, 2).map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center py-1 px-3 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#24201D] dark:text-[#F5F3EF] font-bold'
                    : 'text-[#8C857D] hover:text-[#1A1A1A]'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}

        {/* Floating Quick Action Center Trigger */}
        <button
          onClick={onOpenRecordPayment}
          className="w-12 h-12 -mt-5 bg-[#235336] hover:bg-[#1A4029] text-white shadow-md flex items-center justify-center border-2 border-white dark:border-[#1E1D1B]"
          title="Record Payment"
        >
          <CreditCard className="w-5 h-5" />
        </button>

        {mainTabs.slice(2, 4).map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center py-1 px-3 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#24201D] dark:text-[#F5F3EF] font-bold'
                    : 'text-[#8C857D] hover:text-[#1A1A1A]'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Slide-out Mobile Drawer */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseSidebar}
          />
          <div className="relative flex flex-col w-72 bg-[#F7F5F2] dark:bg-[#141413] h-full shadow-2xl z-10 overflow-y-auto">
            {/* Header */}
            <div className="p-4 border-b border-[#E5E0D8] dark:border-[#33312E] flex items-center justify-between">
              <div>
                <h2 className="font-serif font-bold text-base text-[#1A1A1A] dark:text-[#F5F3EF]">DUKA LEDGER</h2>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8B3A2B] truncate">{user?.shop_name}</p>
              </div>
              <button
                onClick={onCloseSidebar}
                className="p-1.5 text-[#5A5550] hover:bg-[#EAE6DF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Action Buttons */}
            <div className="p-3 border-b border-[#E5E0D8] dark:border-[#33312E] grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onCloseSidebar();
                  onOpenRecordPayment();
                }}
                className="p-2 bg-[#235336] text-white text-xs font-semibold flex items-center justify-center gap-1 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Payment</span>
              </button>

              <button
                onClick={() => {
                  onCloseSidebar();
                  onOpenAddDebt();
                }}
                className="p-2 bg-[#8B3A2B] text-white text-xs font-semibold flex items-center justify-center gap-1 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Debt</span>
              </button>
            </div>

            {/* Drawer Links */}
            <div className="flex-1 p-3 space-y-1">
              {drawerNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onCloseSidebar}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 text-xs font-medium ${
                        isActive
                          ? 'bg-[#24201D] text-[#F7F5F2] font-semibold'
                          : 'text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#EAE6DF]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
