import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  CreditCard,
  DollarSign,
  AlertTriangle,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Receipt as ReceiptIcon,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { api } from '../services/api';
import { formatKES, formatRelativeTime } from '../utils/formatters';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface DashboardPageProps {
  onOpenRecordPayment: () => void;
  onOpenAddDebt: () => void;
  onOpenAddCustomer: () => void;
  onViewReceipt: (receiptNumber: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenRecordPayment,
  onOpenAddDebt,
  onViewReceipt
}) => {
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [sumRes, chartRes, actRes, insRes] = await Promise.all([
          api.getDashboardSummary(),
          api.getDashboardCharts(timeframe),
          api.getDashboardActivity(10),
          api.getBusinessInsights()
        ]);

        if (sumRes.success) setSummary(sumRes.summary);
        if (chartRes.success) setCharts(chartRes);
        if (actRes.success) setActivity(actRes.activity || []);
        if (insRes.success) setInsights(insRes.insights || []);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [timeframe]);

  const COLORS = ['#24201D', '#8B3A2B', '#235336', '#B8860B', '#2B4C7E'];

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Greeting & Quick Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#33312E]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Shop Ledger Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-1">
            Real-time tracking of shop credit, recoveries, and customer accounts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenRecordPayment}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#235336] hover:bg-[#1A4029] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
          <button
            onClick={onOpenAddDebt}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#8B3A2B] hover:bg-[#732F22] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Give Credit</span>
          </button>
        </div>
      </div>

      {/* Top 4 Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Outstanding Debt"
          value={formatKES(summary?.total_outstanding || 0)}
          subtitle={`${summary?.active_debts_count || 0} active debts across shop`}
          icon={DollarSign}
          badge="Shop Balance"
          badgeColor="brown"
          onClick={() => navigate('/debts')}
        />

        <StatCard
          title="Money Recovered Today"
          value={formatKES(summary?.collected_today || 0)}
          subtitle={`Month to date: ${formatKES(summary?.collected_this_month || 0)}`}
          icon={TrendingUp}
          badge="Cash Inflow"
          badgeColor="emerald"
          onClick={() => navigate('/payments')}
        />

        <StatCard
          title="Credit Issued Today"
          value={formatKES(summary?.credit_given_today || 0)}
          subtitle={`Month to date: ${formatKES(summary?.credit_given_this_month || 0)}`}
          icon={TrendingDown}
          badge="Credit Given"
          badgeColor="blue"
          onClick={() => navigate('/debts')}
        />

        <StatCard
          title="Overdue Debts"
          value={formatKES(summary?.total_overdue || 0)}
          subtitle={`${summary?.overdue_count || 0} customers overdue`}
          icon={AlertTriangle}
          badge={summary?.overdue_count ? `${summary.overdue_count} Overdue` : 'Clear'}
          badgeColor={summary?.overdue_count ? 'red' : 'emerald'}
          onClick={() => navigate('/overdue')}
        />
      </div>

      {/* Business Insights Callout Banner */}
      {insights.length > 0 && (
        <div className="p-5 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-[#24201D] text-[#F7F5F2] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#8B3A2B] dark:text-[#E89E90]">
                Smart Business Insight
              </span>
              <p className="text-sm font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                {insights[0]?.title}
              </p>
              <p className="text-xs text-[#5A5550] dark:text-[#C5BFB8] mt-0.5 max-w-2xl">
                {insights[0]?.description}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(insights[0]?.actionLink || '/insights')}
            className="px-3.5 py-2 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] text-xs font-semibold text-[#24201D] dark:text-[#F5F3EF] hover:bg-[#FAF8F5] dark:hover:bg-[#252422] shrink-0 flex items-center gap-1.5"
          >
            <span>{insights[0]?.actionLabel || 'View Analysis'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Trend: Credit Given vs Money Collected */}
        <div className="lg:col-span-2 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                Credit Given vs. Collections Recovered
              </h3>
              <p className="text-xs text-[#8C857D]">
                Cash flow balance over time
              </p>
            </div>

            {/* Timeframe selector */}
            <div className="flex bg-[#F7F5F2] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] p-0.5">
              {[
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: '3m', label: '3M' },
                { id: '12m', label: '1Y' },
              ].map((tf) => (
                <button
                  key={tf.id}
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-2.5 py-1 text-xs font-semibold transition-all ${
                    timeframe === tf.id
                      ? 'bg-[#24201D] text-[#F7F5F2] shadow-xs'
                      : 'text-[#8C857D] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            {charts?.timeSeries && charts.timeSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.timeSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCredit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B3A2B" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8B3A2B" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCollected" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#235336" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#235336" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" opacity={0.6} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#8C857D"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#8C857D"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `K ${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E0D8',
                      borderRadius: '0px',
                      fontSize: '12px',
                      color: '#1A1A1A'
                    }}
                    formatter={(val: any) => [formatKES(val), '']}
                  />
                  <Area
                    type="monotone"
                    dataKey="creditGiven"
                    name="Credit Given"
                    stroke="#8B3A2B"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCredit)"
                  />
                  <Area
                    type="monotone"
                    dataKey="moneyCollected"
                    name="Recovered"
                    stroke="#235336"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCollected)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#8C857D]">
                {loading ? 'Loading trend data...' : 'No transaction data in this timeframe'}
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-center gap-6 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#8B3A2B]" />
              <span className="text-[#5A5550] dark:text-[#C5BFB8]">Credit Issued</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-[#235336]" />
              <span className="text-[#5A5550] dark:text-[#C5BFB8]">Recoveries / Payments</span>
            </div>
          </div>
        </div>

        {/* Debt Status Distribution Breakdown */}
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
              Debt Status Portfolio
            </h3>
            <p className="text-xs text-[#8C857D]">
              Current health of credit ledger
            </p>
          </div>

          <div className="h-52 w-full flex items-center justify-center my-2">
            {charts?.statusDistribution && charts.statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.statusDistribution}
                    dataKey="amount"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {charts.statusDistribution.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E0D8',
                      borderRadius: '0px',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => [formatKES(val), 'Amount']}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-[#8C857D]">No debts data</div>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            {charts?.statusDistribution?.map((item: any, idx: number) => (
              <div key={item.status} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-[#5A5550] dark:text-[#C5BFB8]">{item.status.replace('_', ' ')}</span>
                </div>
                <span className="font-mono-code font-medium text-[#1A1A1A] dark:text-[#F5F3EF]">{formatKES(item.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Top Debtors & Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Debtors Horizontal Ranking */}
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                Top Customer Balances
              </h3>
              <p className="text-xs text-[#8C857D]">
                Highest outstanding credit exposure
              </p>
            </div>
            <button
              onClick={() => navigate('/customers')}
              className="text-xs text-[#8B3A2B] hover:underline font-semibold"
            >
              View All
            </button>
          </div>

          <div className="space-y-3">
            {charts?.topDebtors && charts.topDebtors.length > 0 ? (
              charts.topDebtors.map((debtor: any, i: number) => (
                <div
                  key={debtor.id}
                  onClick={() => navigate(`/customers/${debtor.id}`)}
                  className="p-3 bg-[#FAF8F5] dark:bg-[#252422] border border-[#E5E0D8] dark:border-[#33312E] hover:border-[#24201D] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2 font-medium text-[#1A1A1A] dark:text-[#F5F3EF]">
                      <span className="w-5 h-5 bg-[#24201D] text-[#F7F5F2] flex items-center justify-center font-bold text-[10px]">
                        {i + 1}
                      </span>
                      <span>{debtor.full_name}</span>
                    </div>
                    <span className="font-mono-code font-bold text-[#8B3A2B]">
                      {formatKES(debtor.current_balance)}
                    </span>
                  </div>

                  {/* Progress bar of credit limit usage */}
                  <div className="w-full bg-[#E5E0D8] dark:bg-[#33312E] h-1 overflow-hidden">
                    <div
                      className="bg-[#8B3A2B] h-full"
                      style={{
                        width: `${Math.min(100, (debtor.current_balance / (debtor.credit_limit || 10000)) * 100)}%`
                      }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] text-[#8C857D]">
                    <span>Limit: {formatKES(debtor.credit_limit)}</span>
                    <span>{debtor.phone}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[#8C857D]">
                No customer balances recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Live Recent Activity Stream */}
        <div className="lg:col-span-2 bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                Recent Ledger Activity
              </h3>
              <p className="text-xs text-[#8C857D]">
                Live audit stream of debts issued and payments collected
              </p>
            </div>
            <button
              onClick={() => navigate('/audit-logs')}
              className="text-xs text-[#8B3A2B] hover:underline font-semibold"
            >
              Audit Trail
            </button>
          </div>

          <div className="divide-y divide-[#E5E0D8]/60 dark:divide-[#33312E]/60 max-h-[380px] overflow-y-auto">
            {activity.length > 0 ? (
              activity.map((item, index) => {
                const isPayment = item.activity_type === 'PAYMENT_RECEIVED';
                return (
                  <div
                    key={`${item.activity_type}-${item.entity_id}-${index}`}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2.5 ${
                          isPayment
                            ? 'bg-[#235336]/10 text-[#235336]'
                            : 'bg-[#8B3A2B]/10 text-[#8B3A2B]'
                        }`}
                      >
                        {isPayment ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1A1A1A] dark:text-[#F5F3EF]">
                            {item.customer_name}
                          </span>
                          <span className="font-mono-code text-[10px] text-[#8C857D]">
                            {item.reference}
                          </span>
                        </div>
                        <p className="text-[#5A5550] dark:text-[#C5BFB8] truncate max-w-xs sm:max-w-md">
                          {item.details}
                        </p>
                        <span className="text-[10px] text-[#8C857D]">
                          {formatRelativeTime(item.created_at)} • by {item.actor_name}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono-code font-bold ${
                          isPayment ? 'text-[#235336] dark:text-[#88D4A0]' : 'text-[#8B3A2B] dark:text-[#E89E90]'
                        }`}
                      >
                        {isPayment ? '+' : '-'} {formatKES(item.amount)}
                      </p>
                      {isPayment && (
                        <button
                          onClick={() => onViewReceipt(item.reference)}
                          className="mt-1 text-[10px] text-[#24201D] dark:text-[#F5F3EF] underline flex items-center gap-0.5 justify-end"
                        >
                          <ReceiptIcon className="w-3 h-3" />
                          <span>Receipt</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-xs text-[#8C857D]">
                No transactions recorded yet. Use the buttons above to record your first credit or payment!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
