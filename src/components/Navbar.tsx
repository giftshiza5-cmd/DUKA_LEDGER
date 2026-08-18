import React, { useState, useEffect } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  User as UserIcon,
  Shield,
  Menu,
  X,
  Check,
  Building,
  RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NotificationItem } from '../types';
import { api } from '../services/api';
import { formatRelativeTime } from '../utils/formatters';
import { ConfirmationModal } from './ConfirmationModal';

interface NavbarProps {
  onOpenSearch: () => void;
  onToggleMobileSidebar: () => void;
  onOpenRecordPayment: () => void;
  onOpenAddDebt: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSearch,
  onToggleMobileSidebar,
  onOpenRecordPayment,
  onOpenAddDebt
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [reseedLoading, setReseedLoading] = useState(false);
  const [confirmReseedOpen, setConfirmReseedOpen] = useState(false);
  const navigate = useNavigate();

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.getNotifications();
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (e) {
      console.error('Failed to load notifications:', e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 45000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error('Failed to mark all read:', e);
    }
  };

  const handleReseed = async () => {
    setReseedLoading(true);
    try {
      await api.reseedDatabase();
      setConfirmReseedOpen(false);
      window.location.reload();
    } catch (e) {
      console.error('Failed to reseed database:', e);
    } finally {
      setReseedLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-[#F7F5F2]/95 dark:bg-[#141413]/95 backdrop-blur-md border-b border-[#E5E0D8] dark:border-[#33312E]">
      {/* Left: Mobile Menu & Search Bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#EAE6DF] dark:hover:bg-[#252422]"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Button */}
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-2.5 px-3 py-2 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] text-xs text-[#8C857D] hover:border-[#24201D] dark:hover:border-[#F5F3EF] shadow-2xs transition-all w-48 sm:w-72"
        >
          <Search className="w-4 h-4 text-[#8C857D] shrink-0" />
          <span className="truncate">Search customers, debts, receipts...</span>
          <kbd className="hidden sm:inline-block ml-auto px-1.5 py-0.5 text-[10px] font-mono bg-[#F7F5F2] dark:bg-[#252422] text-[#24201D] dark:text-[#F5F3EF] border border-[#E5E0D8] dark:border-[#33312E]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Payment Button for desktop header */}
        <button
          onClick={onOpenRecordPayment}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#235336] hover:bg-[#1A4029] text-white shadow-xs transition-colors"
        >
          <span>+ Record Payment</span>
        </button>

        {/* Reseed Demo Data Quick Action */}
        <button
          onClick={() => setConfirmReseedOpen(true)}
          title="Reset Demo Data"
          disabled={reseedLoading}
          className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-[#5A5550] dark:text-[#C5BFB8] hover:text-[#1A1A1A] hover:bg-[#EAE6DF] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reseedLoading ? 'animate-spin' : ''}`} />
          <span>Demo Reset</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title="Toggle Dark / Light Theme"
          className="p-2 text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#EAE6DF] dark:hover:bg-[#252422] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative dropdown-container">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
            className="relative p-2 text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#EAE6DF] dark:hover:bg-[#252422] transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8B3A2B] text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422]">
                <span className="font-serif font-bold text-xs text-[#1A1A1A] dark:text-[#F5F3EF]">
                  Shop Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#8B3A2B] dark:text-[#E89E90] hover:underline font-medium cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8C857D]">No new notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs transition-colors ${
                        !n.is_read ? 'bg-[#FAF8F5] dark:bg-[#252422]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">{n.title}</p>
                        <span className="text-[10px] text-[#8C857D] shrink-0">{formatRelativeTime(n.created_at)}</span>
                      </div>
                      <p className="text-[#5A5550] dark:text-[#C5BFB8] mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative dropdown-container">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1.5 hover:bg-[#EAE6DF] dark:hover:bg-[#252422] transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 bg-[#24201D] text-[#F7F5F2] flex items-center justify-center font-bold text-xs shadow-2xs">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <span className="block text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] truncate max-w-[120px]">
                {user?.full_name}
              </span>
              <span className="block text-[10px] text-[#8B3A2B] dark:text-[#E89E90] font-medium">
                {user?.role?.replace('_', ' ')}
              </span>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xl z-50 overflow-hidden py-1">
              <div className="px-4 py-2.5 border-b border-[#E5E0D8] dark:border-[#33312E]">
                <p className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">{user?.full_name}</p>
                <p className="text-[11px] text-[#8C857D] truncate">{user?.email}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#24201D] dark:text-[#F5F3EF]">
                  <Building className="w-3 h-3" />
                  <span className="truncate">{user?.shop_name || 'Duka Ledger'}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  navigate('/settings');
                  setShowUserMenu(false);
                }}
                className="w-full text-left px-4 py-2 text-xs text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#FAF8F5] dark:hover:bg-[#252422] flex items-center gap-2 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Account & Shop Settings</span>
              </button>

              {user?.role === 'ADMIN' && (
                <button
                  onClick={() => {
                    navigate('/admin');
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-[#5A5550] dark:text-[#C5BFB8] hover:bg-[#FAF8F5] dark:hover:bg-[#252422] flex items-center gap-2 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Platform Administration</span>
                </button>
              )}

              <div className="border-t border-[#E5E0D8] dark:border-[#33312E] mt-1 pt-1">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmReseedOpen}
        title="Reset Demo Data"
        message="Reset all customer accounts, debts, ledger history, and M-Pesa receipts back to the clean Kenyan retail demo dataset?"
        confirmLabel="Reset Ledger Data"
        isDestructive={true}
        isLoading={reseedLoading}
        onConfirm={handleReseed}
        onClose={() => setConfirmReseedOpen(false)}
      />
    </header>
  );
};
