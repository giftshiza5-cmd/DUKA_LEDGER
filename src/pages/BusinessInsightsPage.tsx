import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Zap,
  PieChart as PieIcon,
  ArrowRight,
  Sparkles,
  DollarSign,
  Users,
  RefreshCw,
  Target,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { formatKES } from '../utils/formatters';

export const BusinessInsightsPage: React.FC = () => {
  const [insights, setInsights] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const [insRes, sumRes, aiRes] = await Promise.all([
        api.getDashboardInsights(),
        api.getDashboardSummary(),
        api.getDashboardAIAnalysis()
      ]);
      if (insRes.success) setInsights(insRes.insights || []);
      if (sumRes.success) setSummary(sumRes.summary || {});
      if (aiRes.success) setAiAnalysis(aiRes.analysis || null);
    } catch (err) {
      console.error('Failed to load insights:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAI = async () => {
    setAiLoading(true);
    try {
      const res = await api.getDashboardAIAnalysis();
      if (res.success) {
        setAiAnalysis(res.analysis);
      }
    } catch (err) {
      console.error('Failed to refresh AI analysis:', err);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Calculate Health Score (100 - overdue penalty)
  const totalDebt = summary?.total_outstanding || 1;
  const overdueDebt = summary?.total_overdue || 0;
  const overdueRatio = overdueDebt / totalDebt;
  const healthScore = Math.max(20, Math.min(98, Math.round(100 - (overdueRatio * 60))));

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
            Shop Financial Intelligence & Insights
          </h1>
          <p className="text-xs sm:text-sm text-[#8C857D] mt-0.5">
            Automated credit risk assessment, cash flow forecasting, and debt recovery advice
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshAI}
          disabled={aiLoading}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#24201D] hover:bg-black text-[#F7F5F2] text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
          <span>{aiLoading ? 'Analyzing Ledger...' : 'Run Gemini AI Analysis'}</span>
        </button>
      </div>

      {/* Financial Health Score Banner */}
      <div className="bg-[#24201D] text-[#F7F5F2] p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#E5E0D8]">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Ledger Health Score</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-1 text-[#F7F5F2]">
            {healthScore >= 80 ? 'Strong & Recoverable' : healthScore >= 60 ? 'Moderate Risk Exposure' : 'Action Required'}
          </h2>
          <p className="text-xs sm:text-sm text-[#C5BFB8] mt-2 max-w-xl leading-relaxed">
            Your shop currently has {formatKES(summary?.total_outstanding || 0)} in active credit. {overdueDebt > 0 ? `${formatKES(overdueDebt)} is overdue across ${summary?.overdue_count} customer accounts.` : 'Zero debts are overdue!'}
          </p>
        </div>

        <div className="flex items-center gap-6 bg-[#141413] border border-[#33312E] p-4 sm:p-6 shrink-0">
          <div className="text-center">
            <span className="text-4xl sm:text-5xl font-serif font-bold text-[#F7F5F2] font-mono">{healthScore}</span>
            <span className="text-xs block text-[#8C857D]">/ 100</span>
          </div>
          <div className="text-xs text-[#C5BFB8] space-y-1">
            <div>• Overdue Exposure: <strong className="font-mono">{Math.round(overdueRatio * 100)}%</strong></div>
            <div>• Active Debtors: <strong className="font-mono">{summary?.active_debts_count || 0}</strong></div>
            <div>• Collections Today: <strong className="font-mono">{formatKES(summary?.collected_today || 0)}</strong></div>
          </div>
        </div>
      </div>

      {/* Gemini AI Live Strategic Advice */}
      {aiAnalysis && (
        <div className="bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E0D8] dark:border-[#33312E]">
            <div className="p-1.5 bg-[#8B3A2B] text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                Gemini AI Credit Recovery Strategy
              </h3>
              <p className="text-xs text-[#8C857D]">Real-time analysis synthesized from live shop transactions</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#1A1A1A] dark:text-[#F5F3EF] leading-relaxed font-serif italic bg-[#FAF8F5] dark:bg-[#141413] p-4 border-l-2 border-[#8B3A2B]">
            "{aiAnalysis.executiveSummary}"
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {aiAnalysis.recommendedActions?.map((act: any, idx: number) => (
              <div key={idx} className="p-4 bg-[#FAF8F5] dark:bg-[#141413] border border-[#E5E0D8] dark:border-[#33312E] space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold px-2 py-0.5 ${
                    act.priority === 'HIGH' ? 'bg-[#8B3A2B] text-white' : act.priority === 'MEDIUM' ? 'bg-amber-600 text-white' : 'bg-[#24201D] text-white'
                  }`}>
                    {act.priority} PRIORITY
                  </span>
                </div>
                <h4 className="font-serif text-xs font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">{act.title}</h4>
                <p className="text-xs text-[#5A5550] dark:text-[#C5BFB8] leading-relaxed">{act.action}</p>
              </div>
            ))}
          </div>

          {aiAnalysis.cashFlowForecast && (
            <div className="pt-2 text-xs text-[#5A5550] dark:text-[#C5BFB8] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#235336] shrink-0" />
              <span><strong>7-Day Cash Flow Forecast:</strong> {aiAnalysis.cashFlowForecast}</span>
            </div>
          )}
        </div>
      )}

      {/* Actionable Intelligence Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((item, index) => {
          const isWarning = item.type === 'warning';
          const isAlert = item.type === 'negative';
          return (
            <div
              key={index}
              className={`p-6 border bg-white dark:bg-[#1E1D1B] shadow-xs flex flex-col justify-between ${
                isAlert
                  ? 'border-[#8B3A2B]'
                  : isWarning
                  ? 'border-amber-600'
                  : 'border-[#E5E0D8] dark:border-[#33312E]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-serif text-sm font-bold text-[#1A1A1A] dark:text-[#F5F3EF]">
                    {item.title}
                  </span>
                  <span className="font-mono text-base font-bold text-[#8B3A2B]">
                    {item.value}
                  </span>
                </div>

                <p className="text-xs text-[#5A5550] dark:text-[#C5BFB8] mt-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E5E0D8] dark:border-[#33312E] flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#8C857D]">Duka Ledger Analytics</span>
                <button
                  type="button"
                  onClick={() => navigate('/overdue')}
                  className="text-xs font-bold text-[#24201D] dark:text-[#F5F3EF] hover:text-[#8B3A2B] flex items-center gap-1 cursor-pointer"
                >
                  <span>Review Debts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
