'use client';

import React from 'react';
import { formatVND, formatNumber } from '@/lib/utils/formatters';

export type KPICardVariant = 'navy' | 'royal' | 'slate' | 'midnight';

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
        className="rounded-2xl p-5 min-h-[128px] bg-white border border-slate-200/80 animate-pulse flex flex-col justify-between"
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

  // Primary Anchor Card ('royal'): At most 1 per dashboard for focal visual rhythm
  if (variant === 'royal') {
    const splitLeft = Math.max(6, Math.min(94, Math.round(splitPercentage ?? 50)));
    const splitRight = 100 - splitLeft;

    return (
      <div
        data-testid="kpi-card"
        className="bg-[#0050CD] text-white rounded-2xl p-5 border border-[#0043AD] flex flex-col justify-between min-h-[132px] transition-colors duration-150"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-blue-100 text-[13px] font-medium">
            <span>{label}</span>
            <span className="material-symbols-outlined text-[18px] text-blue-200 shrink-0" aria-hidden="true">
              {icon}
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-white">
              {formattedValue}
            </span>
            {unit && <span className="text-xs font-medium text-blue-100">{unit}</span>}
            {resolvedDeltaText && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 text-white text-xs font-medium font-mono tabular-nums">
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
            <p className="text-xs text-blue-100/90 mt-1.5 line-clamp-1">{subtitle}</p>
          )}
        </div>

        {hasExplicitSplit && (
          <div className="mt-3.5 pt-3 border-t border-white/15">
            <div className="h-2 rounded-full bg-[#091D3E]/50 overflow-hidden flex">
              <div
                style={{ width: `${splitLeft}%` }}
                className="h-full bg-white rounded-full transition-[width] duration-300"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-blue-100 mt-1.5 font-mono tabular-nums">
              <span>{splitLeftLabel || `${splitLeft}%`}</span>
              <span>{splitRightLabel || `${splitRight}%`}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Standard Precision Surface Card ('navy' | 'slate' | 'midnight') — Quiet, honest, high-contrast
  return (
    <div
      data-testid="kpi-card"
      className={`bg-white rounded-2xl p-5 border flex flex-col justify-between min-h-[132px] transition-colors duration-150 ${
        isViolationMetric
          ? 'border-amber-300/90'
          : 'border-slate-200/85 hover:border-slate-300'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-slate-600 text-[13px] font-medium">
          <span>{label}</span>
          <span
            className={`material-symbols-outlined text-[18px] shrink-0 ${
              isViolationMetric ? 'text-amber-600' : 'text-slate-400'
            }`}
            aria-hidden="true"
          >
            {icon}
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
          <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900">
            {formattedValue}
          </span>
          {unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
          {resolvedDeltaText && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold font-mono tabular-nums ${
                isHealthy
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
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
          <p className="text-xs text-slate-500 mt-1.5 line-clamp-1">{subtitle}</p>
        )}
      </div>

      {hasExplicitSla && (
        <div className="mt-3.5 pt-3 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-600 font-mono tabular-nums mb-1.5">
            <span>Tỷ lệ đáp ứng SLA</span>
            <span className="font-semibold text-slate-900">
              {Math.max(0, Math.min(100, Math.round(slaPercentage)))}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${Math.max(0, Math.min(100, Math.round(slaPercentage)))}%` }}
              className="h-full bg-[#0050CD] rounded-full transition-[width] duration-300"
            />
          </div>
        </div>
      )}
    </div>
  );
});

KPICard.displayName = 'KPICard';

export default KPICard;
