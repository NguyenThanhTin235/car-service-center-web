'use client';

import React from 'react';
import { formatVND, formatNumber } from '@/lib/utils/formatters';

export type KPICardVariant = 'navy' | 'royal' | 'slate' | 'midnight';

const VARIANT_THEMES: Record<
  KPICardVariant,
  {
    isDark: boolean;
    container: string;
    label: string;
    value: string;
    unit: string;
    icon: string;
    subtitle: string;
    divider: string;
    track: string;
    bar: string;
    splitText: string;
    badgeHealthy: string;
    badgeWarning: string;
  }
> = {
  navy: {
    isDark: true,
    container: 'bg-[#0c2340] text-white shadow-md border-[#0c2340]',
    label: 'text-zinc-300',
    value: 'text-white',
    unit: 'text-zinc-300',
    icon: 'text-zinc-200',
    subtitle: 'text-zinc-300/90',
    divider: 'border-white/10',
    track: 'bg-white/20',
    bar: 'bg-white',
    splitText: 'text-zinc-200',
    badgeHealthy: 'bg-white/15 text-white',
    badgeWarning: 'bg-amber-400/20 text-amber-200',
  },
  royal: {
    isDark: true,
    container: 'bg-[#0050cd] text-white shadow-md shadow-[#0050cd]/20 border-[#0043ad]',
    label: 'text-blue-100',
    value: 'text-white',
    unit: 'text-blue-100',
    icon: 'text-blue-200',
    subtitle: 'text-blue-100/90',
    divider: 'border-white/15',
    track: 'bg-[#091D3E]/50',
    bar: 'bg-white',
    splitText: 'text-blue-100',
    badgeHealthy: 'bg-white/15 text-white',
    badgeWarning: 'bg-amber-300/25 text-amber-100',
  },
  slate: {
    isDark: false,
    container: 'bg-[#e4e7ec] text-zinc-900 shadow-xs border-slate-300/80',
    label: 'text-slate-700',
    value: 'text-zinc-900',
    unit: 'text-slate-600',
    icon: 'text-slate-600',
    subtitle: 'text-slate-600',
    divider: 'border-black/10',
    track: 'bg-slate-300',
    bar: 'bg-[#0050cd]',
    splitText: 'text-slate-700',
    badgeHealthy: 'bg-emerald-100 text-emerald-800',
    badgeWarning: 'bg-amber-100 text-amber-900',
  },
  midnight: {
    isDark: true,
    container: 'bg-[#111827] text-white shadow-md border-slate-800',
    label: 'text-slate-300',
    value: 'text-white',
    unit: 'text-slate-300',
    icon: 'text-slate-300',
    subtitle: 'text-slate-300/90',
    divider: 'border-white/10',
    track: 'bg-white/20',
    bar: 'bg-white',
    splitText: 'text-slate-300',
    badgeHealthy: 'bg-white/15 text-white',
    badgeWarning: 'bg-amber-400/20 text-amber-200',
  },
};

export interface KPICardProps {
  label: string;
  value: string | number;
  prevValue?: number;
  format?: 'currency' | 'number' | 'percent';
  icon?: string;
  unit?: string;
  subtitle?: string;
  badgeText?: string;
  badgeIcon?: string;
  badgePositive?: boolean;
  trendInverted?: boolean;
  isLoading?: boolean;
  variant?: KPICardVariant;
  sparklineCallout?: string;
  splitPercentage?: number;
  splitLeftLabel?: string;
  splitRightLabel?: string;
  waveLabels?: string[];
  sparklinePoints?: number[];
  heatmapHighlightCol?: number;
  slaPercentage?: number;
}

export const KPICard: React.FC<KPICardProps> = React.memo(({
  label,
  value,
  prevValue,
  format = 'number',
  icon = 'tune',
  unit,
  subtitle,
  badgeText,
  badgeIcon,
  badgePositive = true,
  trendInverted = false,
  isLoading = false,
  variant = 'navy',
  splitPercentage,
  splitLeftLabel,
  splitRightLabel,
  slaPercentage,
}) => {
  if (isLoading) {
    return (
      <div
        data-testid="kpi-card"
        className="h-full rounded-2xl p-5 min-h-[128px] bg-white border border-slate-200/80 animate-pulse flex flex-col justify-between"
      >
        <div className="flex justify-between items-center">
          <div className="h-3.5 w-28 bg-slate-200 rounded" />
          <div className="w-7 h-7 rounded-lg bg-slate-100" />
        </div>
        <div className="h-8 w-32 bg-slate-200 rounded mt-3" />
        <div className="h-3 w-44 bg-slate-100 rounded mt-2" />
      </div>
    );
  }

  const numVal = typeof value === 'number' ? value : Number(value);
  const hasDelta = typeof prevValue === 'number' && !isNaN(numVal) && prevValue > 0;
  const delta = hasDelta ? ((numVal - prevValue) / prevValue) * 100 : null;

  const formattedValue =
    typeof value === 'number'
      ? format === 'currency'
        ? formatVND(value, true)
        : formatNumber(value)
      : value;

  // Semantic evaluation: when trendInverted is true (e.g. Overdue SLA violations), >0 violations is a warning/alert, never green
  const isViolationMetric = trendInverted && !isNaN(numVal) && numVal > 0;
  const isPositiveChange = delta !== null ? delta >= 0 : badgePositive;
  const isHealthy = isViolationMetric
    ? false
    : trendInverted && delta !== null
    ? delta <= 0
    : isPositiveChange;

  const resolvedDeltaText =
    badgeText ||
    (delta !== null
      ? `${delta > 0 ? '+' : ''}${delta.toFixed(1)}% so với kỳ trước`
      : isViolationMetric
      ? 'Cần xử lý sớm'
      : null);

  const resolvedBadgeIcon =
    badgeIcon ||
    (isViolationMetric
      ? 'warning'
      : delta !== null
      ? delta >= 0
        ? 'north_east'
        : 'south_east'
      : undefined);

  const hasExplicitSplit =
    typeof splitPercentage === 'number' && Boolean(splitLeftLabel || splitRightLabel);
  const hasExplicitSla = typeof slaPercentage === 'number';
  const theme = VARIANT_THEMES[variant] || VARIANT_THEMES.navy;
  const splitLeft = Math.max(6, Math.min(94, Math.round(splitPercentage ?? 50)));
  const splitRight = 100 - splitLeft;

  return (
    <div
      data-testid="kpi-card"
      className={`h-full rounded-2xl p-5 border flex flex-col justify-between min-h-[132px] transition-colors duration-150 ${
        theme.container
      } ${isViolationMetric ? 'ring-2 ring-amber-400/80' : ''}`}
    >
      <div>
        <div className={`flex items-center justify-between gap-2 text-[13px] font-medium ${theme.label}`}>
          <span>{label}</span>
          <span
            className={`material-symbols-outlined text-[18px] shrink-0 ${
              isViolationMetric ? 'text-amber-400' : theme.icon
            }`}
            aria-hidden="true"
          >
            {icon}
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
          <span className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${theme.value}`}>
            {formattedValue}
          </span>
          {unit && <span className={`text-xs font-medium ${theme.unit}`}>{unit}</span>}
          {resolvedDeltaText && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold font-mono tabular-nums ${
                isHealthy ? theme.badgeHealthy : theme.badgeWarning
              }`}
            >
              {resolvedBadgeIcon && (
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  {resolvedBadgeIcon}
                </span>
              )}
              {resolvedDeltaText}
            </span>
          )}
        </div>

        {subtitle && (
          <p className={`text-xs mt-1.5 line-clamp-1 ${theme.subtitle}`}>{subtitle}</p>
        )}
      </div>

      {hasExplicitSplit && (
        <div className={`mt-3.5 pt-3 border-t ${theme.divider}`}>
          <div className={`h-2 rounded-full overflow-hidden flex ${theme.track}`}>
            <div
              style={{ width: `${splitLeft}%` }}
              className={`h-full rounded-full transition-[width] duration-300 ${theme.bar}`}
            />
          </div>
          <div className={`flex items-center justify-between text-xs mt-1.5 font-mono tabular-nums ${theme.splitText}`}>
            <span>{splitLeftLabel || `${splitLeft}%`}</span>
            <span>{splitRightLabel || `${splitRight}%`}</span>
          </div>
        </div>
      )}

      {!hasExplicitSplit && hasExplicitSla && (
        <div className={`mt-3.5 pt-3 border-t ${theme.divider}`}>
          <div className={`flex justify-between text-xs font-mono tabular-nums mb-1.5 ${theme.splitText}`}>
            <span>Tỷ lệ đáp ứng SLA</span>
            <span className={`font-semibold ${theme.value}`}>
              {Math.max(0, Math.min(100, Math.round(slaPercentage)))}%
            </span>
          </div>
          <div className={`h-1.5 w-full rounded-full overflow-hidden ${theme.track}`}>
            <div
              style={{ width: `${Math.max(0, Math.min(100, Math.round(slaPercentage)))}%` }}
              className={`h-full rounded-full transition-[width] duration-300 ${theme.bar}`}
            />
          </div>
        </div>
      )}
    </div>
  );
});

KPICard.displayName = 'KPICard';

export default KPICard;
