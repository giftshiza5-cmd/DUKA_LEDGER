import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeColor?: 'emerald' | 'amber' | 'red' | 'brown' | 'blue';
  trend?: {
    direction: 'up' | 'down' | 'neutral';
    label: string;
  };
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeColor = 'brown',
  trend,
  onClick,
  className = ''
}) => {
  const badgeClasses = {
    emerald: 'bg-[#235336]/10 text-[#235336] border-[#235336]/20 dark:bg-[#235336]/30 dark:text-[#88D4A0] dark:border-[#235336]/50',
    amber: 'bg-[#B8860B]/10 text-[#8F6700] border-[#B8860B]/20 dark:bg-[#B8860B]/30 dark:text-[#F0CE75] dark:border-[#B8860B]/50',
    red: 'bg-[#8B3A2B]/10 text-[#8B3A2B] border-[#8B3A2B]/20 dark:bg-[#8B3A2B]/30 dark:text-[#E89E90] dark:border-[#8B3A2B]/50',
    brown: 'bg-[#24201D]/10 text-[#24201D] border-[#24201D]/20 dark:bg-[#FAF8F5]/10 dark:text-[#F5F3EF] dark:border-[#33312E]',
    blue: 'bg-[#2B4C7E]/10 text-[#2B4C7E] border-[#2B4C7E]/20 dark:bg-[#2B4C7E]/30 dark:text-[#94B8EB] dark:border-[#2B4C7E]/50',
  }[badgeColor];

  return (
    <div
      onClick={onClick}
      className={`relative bg-white dark:bg-[#1E1D1B] border border-[#E5E0D8] dark:border-[#33312E] p-5 shadow-2xs transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:border-[#24201D] dark:hover:border-[#FAF8F5] hover:shadow-xs' : ''
      } ${className}`}
    >
      {/* Subtle top ledger rule */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#24201D]/20 dark:bg-[#F5F3EF]/20" />

      <div className="flex items-start justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C857D]">
            {title}
          </span>
          <div className="mt-1 text-2xl sm:text-3xl font-serif font-bold text-[#1A1A1A] dark:text-[#F5F3EF] tracking-tight">
            {value}
          </div>
        </div>
        <div className="p-2.5 bg-[#FAF8F5] dark:bg-[#252422] text-[#24201D] dark:text-[#F5F3EF] border border-[#E5E0D8] dark:border-[#33312E]">
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        {subtitle && (
          <span className="text-[#5A5550] dark:text-[#A6A099]">{subtitle}</span>
        )}
        {badge && (
          <span className={`px-2 py-0.5 border text-[10px] font-bold uppercase tracking-wider ${badgeClasses}`}>
            {badge}
          </span>
        )}
        {trend && (
          <span className="text-[#8C857D] font-medium">
            {trend.label}
          </span>
        )}
      </div>
    </div>
  );
};
