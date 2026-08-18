import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  Lock,
  User,
  Calendar,
  Filter,
  CheckCircle
} from 'lucide-react';
import { api } from '../services/api';
import { formatDateTime } from '../utils/formatters';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.getAuditLogs({
        search: searchTerm,
        action: actionFilter !== 'ALL' ? actionFilter : undefined
      });
      if (res.success) {
        setLogs(res.logs || []);
      }
    } catch (e) {
      console.error('Failed to load audit logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [actionFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif text-[#29231F] dark:text-[#F5EBDD]">
          Tamper-Evident Financial Audit Trail
        </h1>
        <p className="text-xs sm:text-sm text-[#7A6B63] dark:text-[#A8988F]">
          Immutable log of every debt issuance, payment collection, customer edit, and staff action
        </p>
      </div>

      {/* Security Assurance Banner */}
      <div className="p-4 rounded-2xl bg-[#F5EBDD]/70 dark:bg-[#2A1D17] border border-[#E8DEC8] dark:border-[#3D2C24] flex items-center gap-3">
        <div className="p-2 rounded-xl bg-[#5A3825] text-[#F5EBDD] shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="text-xs text-[#5C4D44] dark:text-[#C5B7AE]">
          <strong className="text-[#29231F] dark:text-[#F5EBDD]">Permanent Ledger Records:</strong> All shop operations are timestamped with staff identity attribution and ACID transaction integrity to prevent financial tampering.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#8A796F]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search action, actor, or details..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D5C6B3] dark:border-[#4D3325] bg-[#FAF6EE] dark:bg-[#1A1310] text-[#29231F] dark:text-[#F5EBDD] text-xs focus:outline-none focus:ring-2 focus:ring-[#A95C3A]"
          />
        </form>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'CREATE_DEBT', 'RECORD_PAYMENT', 'MPESA_PAYMENT', 'CREATE_CUSTOMER'].map((act) => (
            <button
              key={act}
              onClick={() => setActionFilter(act)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                actionFilter === act
                  ? 'bg-[#5A3825] text-[#F5EBDD] shadow-xs'
                  : 'bg-[#FAF6EE] dark:bg-[#1A1310] text-[#7A6B63] dark:text-[#A8988F] hover:bg-[#F5EBDD]'
              }`}
            >
              {act.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-[#FFFDF9] dark:bg-[#201814] border border-[#E8DEC8] dark:border-[#3D2C24] rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-[#8A796F]">
            Verifying audit hashes...
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-xs text-[#8A796F]">
            No audit records found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8DEC8] dark:border-[#3D2C24] bg-[#F5EBDD]/40 dark:bg-[#2A1D17] text-[#8A796F] uppercase font-semibold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Transaction Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DEC8]/50 dark:divide-[#3D2C24]/50">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF6EE] dark:hover:bg-[#1A1310]/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono-code text-[#6E5E56] dark:text-[#C5B7AE]">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono-code font-bold text-[#A95C3A] text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#5A3825] dark:text-[#E2D2C0]">
                      {log.entity}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#29231F] dark:text-[#F5EBDD] block">{log.user_name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#5C4D44] dark:text-[#C5B7AE] leading-relaxed max-w-lg">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
