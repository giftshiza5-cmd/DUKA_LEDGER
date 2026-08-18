import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Printer,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  ChevronRight
} from 'lucide-react';
import { api } from '../services/api';
import { formatKES, formatDate } from '../utils/formatters';

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly' | 'customers'>('daily');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);
    try {
      let res;
      if (reportType === 'daily') {
        res = await api.getDailyReport(selectedDate);
      } else if (reportType === 'weekly') {
        res = await api.getWeeklyReport();
      } else if (reportType === 'monthly') {
        res = await api.getMonthlyReport(selectedMonth);
      } else {
        res = await api.getCustomerDebtReport();
      }
      if (res.success) {
        setReportData(res);
      }
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [reportType, selectedDate, selectedMonth]);

  const handleExportCSV = () => {
    if (!reportData) return;
    let csvContent = 'data:text/csv;charset=utf-8,';

    if (reportType === 'customers' && reportData.customers) {
      csvContent += 'Customer Code,Full Name,Phone,Credit Limit,Current Balance,Total Borrowed,Total Paid,Status\n';
      reportData.customers.forEach((c: any) => {
        csvContent += `"${c.customer_code}","${c.full_name}","${c.phone}",${c.credit_limit},${c.current_balance},${c.total_borrowed},${c.total_paid},"${c.status}"\n`;
      });
    } else if (reportType === 'daily') {
      csvContent += 'Type,Reference,Customer,Amount,Time\n';
      reportData.debtsIssued?.forEach((d: any) => {
        csvContent += `"CREDIT_ISSUED","${d.reference_number}","${d.customer_name}",${d.amount},"${d.created_at}"\n`;
      });
      reportData.paymentsReceived?.forEach((p: any) => {
        csvContent += `"PAYMENT_RECOVERY","${p.receipt_number}","${p.customer_name}",${p.amount},"${p.created_at}"\n`;
      });
    } else if (reportType === 'monthly') {
      csvContent += 'Metric,Value\n';
      csvContent += `Month,"${reportData.month}"\n`;
      csvContent += `Credit Issued,${reportData.metrics?.creditIssued}\n`;
      csvContent += `Collections Recovered,${reportData.metrics?.collections}\n`;
      csvContent += `Net Cash Flow,${reportData.metrics?.netCashFlow}\n`;
      csvContent += `Recovery Rate,${reportData.metrics?.recoveryRate}%\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DukaLedger_Report_${reportType}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Financial Reports & Ledger Statements
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
            Comprehensive accounting audits, collection efficiency rates, and exportable ledger sheets
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E0D8] dark:border-[#33312E] bg-white dark:bg-[#1E1D1B] text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F3EF] hover:bg-[#EAE6DF] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xs">
        {[
          { id: 'daily', label: 'Daily Statement' },
          { id: 'weekly', label: '7-Day Summary' },
          { id: 'monthly', label: 'Monthly Financials' },
          { id: 'customers', label: 'Customer Master Debt Ledger' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReportType(tab.id as any)}
            className={`px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              reportType === tab.id
                ? 'bg-[#24201D] text-[#F7F5F2]'
                : 'text-[#8C857D] hover:text-[#1A1A1A] hover:bg-[#FAF8F5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Parameter picker */}
      <div className="flex items-center gap-3">
        {reportType === 'daily' && (
          <div className="flex items-center gap-2 text-xs bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] px-3.5 py-2">
            <Calendar className="w-4 h-4 text-[#8C857D]" />
            <span className="font-semibold text-[#5A5550] dark:text-[#C5BFB8]">Select Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-mono text-xs focus:outline-none"
            />
          </div>
        )}

        {reportType === 'monthly' && (
          <div className="flex items-center gap-2 text-xs bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] px-3.5 py-2">
            <Calendar className="w-4 h-4 text-[#8C857D]" />
            <span className="font-semibold text-[#5A5550] dark:text-[#C5BFB8]">Select Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent font-mono text-xs focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Report Body */}
      {loading ? (
        <div className="py-20 text-center text-xs text-[#8C857D]">
          Generating financial statement...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Daily Report View */}
          {reportType === 'daily' && reportData && (
            <>
              {/* Daily Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Credit Issued ({selectedDate})</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#8B3A2B] font-mono">
                    {formatKES(reportData.metrics?.creditIssued || 0)}
                  </p>
                  <span className="text-[10px] text-[#8C857D]">{reportData.metrics?.debtsCount || 0} customer sales on credit</span>
                </div>

                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Collections Recovered</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#235336] dark:text-emerald-400 font-mono">
                    {formatKES(reportData.metrics?.collections || 0)}
                  </p>
                  <span className="text-[10px] text-[#8C857D]">{reportData.metrics?.paymentsCount || 0} payments settled</span>
                </div>

                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Net Day Balance</span>
                  <p className={`mt-1 text-2xl font-serif font-bold font-mono ${
                    (reportData.metrics?.netBalance || 0) >= 0 ? 'text-[#235336] dark:text-emerald-400' : 'text-[#8B3A2B]'
                  }`}>
                    {formatKES(reportData.metrics?.netBalance || 0)}
                  </p>
                  <span className="text-[10px] text-[#8C857D]">Collections minus Credit Given</span>
                </div>
              </div>

              {/* Transactions on that day */}
              <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-xs">
                <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF] mb-4">
                  Day Journal Entries ({formatDate(selectedDate)})
                </h3>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-[#8B3A2B] uppercase tracking-wider mb-2">Credit Issued</h4>
                    {reportData.debtsIssued?.length === 0 ? (
                      <p className="text-xs text-[#8C857D]">No credit issued on this day.</p>
                    ) : (
                      <div className="divide-y divide-[#E5E0D8]/60 text-xs">
                        {reportData.debtsIssued?.map((d: any) => (
                          <div key={d.id} className="py-2 flex justify-between">
                            <span>{d.reference_number}: {d.customer_name} — {d.description}</span>
                            <span className="font-mono font-bold text-[#8B3A2B]">{formatKES(d.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E5E0D8] dark:border-[#33312E]">
                    <h4 className="text-xs font-bold text-[#235336] uppercase tracking-wider mb-2">Payments Received</h4>
                    {reportData.paymentsReceived?.length === 0 ? (
                      <p className="text-xs text-[#8C857D]">No payments received on this day.</p>
                    ) : (
                      <div className="divide-y divide-[#E5E0D8]/60 text-xs">
                        {reportData.paymentsReceived?.map((p: any) => (
                          <div key={p.id} className="py-2 flex justify-between">
                            <span>Receipt {p.receipt_number}: {p.customer_name} ({p.payment_method})</span>
                            <span className="font-mono font-bold text-[#235336] dark:text-emerald-400">{formatKES(p.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Monthly Report View */}
          {reportType === 'monthly' && reportData && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Month Credit Given</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#8B3A2B] font-mono">
                    {formatKES(reportData.metrics?.creditIssued || 0)}
                  </p>
                </div>
                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Month Collections</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#235336] dark:text-emerald-400 font-mono">
                    {formatKES(reportData.metrics?.collections || 0)}
                  </p>
                </div>
                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Net Cash Flow</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF] font-mono">
                    {formatKES(reportData.metrics?.netCashFlow || 0)}
                  </p>
                </div>
                <div className="p-4 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E]">
                  <span className="text-[10px] uppercase font-bold text-[#8C857D]">Recovery Efficiency</span>
                  <p className="mt-1 text-2xl font-serif font-bold text-[#235336] dark:text-emerald-400 font-mono">
                    {reportData.metrics?.recoveryRate || 0}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Customer Master Ledger */}
          {reportType === 'customers' && reportData && (
            <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#E5E0D8] dark:border-[#33312E] flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">Customer Debt Balance Register</h3>
                  <p className="text-xs text-[#8C857D]">Total Shop Outstanding: {formatKES(reportData.summary?.totalShopDebt)}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E0D8] dark:border-[#33312E] bg-[#FAF8F5] dark:bg-[#252422] text-[#8C857D] uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Credit Limit</th>
                      <th className="py-3 px-4">Total Borrowed</th>
                      <th className="py-3 px-4">Total Paid</th>
                      <th className="py-3 px-4">Current Balance</th>
                      <th className="py-3 px-4">Overdue Days</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60">
                    {reportData.customers?.map((c: any) => (
                      <tr key={c.id} className="hover:bg-[#FAF8F5] dark:hover:bg-[#141413]/50">
                        <td className="py-3 px-4 font-mono font-bold text-[#8B3A2B]">{c.customer_code}</td>
                        <td className="py-3 px-4 font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">{c.full_name}</td>
                        <td className="py-3 px-4 text-[#8C857D]">{c.phone}</td>
                        <td className="py-3 px-4 font-mono">{formatKES(c.credit_limit)}</td>
                        <td className="py-3 px-4 font-mono">{formatKES(c.total_borrowed)}</td>
                        <td className="py-3 px-4 font-mono text-[#235336] dark:text-emerald-400">{formatKES(c.total_paid)}</td>
                        <td className="py-3 px-4 font-mono font-bold text-[#8B3A2B]">{formatKES(c.current_balance)}</td>
                        <td className="py-3 px-4">
                          {c.max_days_overdue > 0 ? (
                            <span className="text-[#8B3A2B] font-bold font-mono">{c.max_days_overdue}d late</span>
                          ) : (
                            <span className="text-[#8C857D]">On time</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-[#FAF8F5] dark:bg-[#252422] text-[#1A1A1A] dark:text-[#F5F3EF] border border-[#E5E0D8] dark:border-[#33312E]">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
