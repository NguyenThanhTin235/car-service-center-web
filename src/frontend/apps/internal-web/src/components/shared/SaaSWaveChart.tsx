'use client';

import React, { useState } from 'react';

export interface WaveSeriesItem {
  label: string;
  value: string | number;
  color: string;
  peakRatio?: number;
}

export interface SaaSWaveChartProps {
  title: string;
  primaryMetric: string;
  deltaText: string;
  deltaPositive?: boolean;
  comparisonText?: string;
  xLabels?: string[];
  yLabels?: string[];
  series: WaveSeriesItem[];
  darkTheme?: boolean;
  testId?: string;
  periodOptions?: string[];
  defaultPeriod?: string;
  onPeriodChange?: (period: string) => void;
}

const SaaSWaveChart = React.memo(function SaaSWaveChart({
  title,
  primaryMetric,
  deltaText,
  deltaPositive = true,
  comparisonText = 'so với kỳ trước',
  xLabels,
  yLabels,
  series,
  darkTheme = false,
  testId = 'saas-wave-chart',
  periodOptions = [],
  defaultPeriod,
  onPeriodChange,
}: SaaSWaveChartProps) {
  const [activePeriod, setActivePeriod] = useState(defaultPeriod || periodOptions[0] || '');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const numericValues = series.map((s) => {
    if (typeof s.value === 'number') return Math.max(0, s.value);
    const parsed = Number(String(s.value).replace(/[^0-9.-]/g, ''));
    return isNaN(parsed) ? 0 : Math.max(0, parsed);
  });
  const maxVal = Math.max(0, ...numericValues);
  const axisTop = maxVal > 0 ? Math.max(4, Math.ceil(maxVal / 4) * 4) : 4;

  const resolvedYLabels =
    yLabels && yLabels.length === 5
      ? yLabels
      : [
          String(axisTop),
          String(Math.round(axisTop * 0.75)),
          String(Math.round(axisTop * 0.5)),
          String(Math.round(axisTop * 0.25)),
          '0',
        ];

  const getSeriesRatio = (item: WaveSeriesItem, idx: number): number => {
    const num = numericValues[idx] ?? 0;
    if (maxVal > 0) {
      return num > 0 ? Math.max(0.08, Math.min(1, num / axisTop)) : 0;
    }
    if (typeof item.peakRatio === 'number') {
      return Math.max(0, Math.min(1, item.peakRatio));
    }
    return 0;
  };

  const barCount = Math.max(1, series.length);
  const plotLeft = 54;
  const plotRight = 462;
  const plotBottom = 148;
  const plotTop = 26;
  const plotHeight = plotBottom - plotTop;
  const slotWidth = (plotRight - plotLeft) / barCount;
  const barWidth = Math.min(44, Math.max(20, slotWidth * 0.46));

  return (
    <div
      data-testid={testId}
      className={`rounded-2xl p-5 sm:p-6 border flex flex-col justify-between overflow-hidden relative transition-colors duration-150 ${
        darkTheme
          ? 'bg-[#091D3E] border-slate-800 text-white'
          : 'bg-white border-slate-200/85 text-slate-900'
      }`}
    >
      {/* Header Row: Metric + Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <span
            className={`text-[13px] font-medium ${
              darkTheme ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {title}
          </span>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold tracking-tight">
              {primaryMetric}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs font-mono tabular-nums">
            <span
              className={`inline-flex items-center gap-0.5 font-semibold px-2 py-0.5 rounded-md ${
                deltaPositive
                  ? darkTheme
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-50 text-emerald-700'
                  : darkTheme
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {deltaText}
            </span>
            <span className={darkTheme ? 'text-slate-300' : 'text-slate-500'}>
              {comparisonText}
            </span>
          </div>
        </div>

        {periodOptions.length > 0 && (
          <div
            className={`inline-flex items-center gap-4 border-b self-start ${
              darkTheme ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            {periodOptions.map((opt) => {
              const active = activePeriod === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setActivePeriod(opt);
                    onPeriodChange?.(opt);
                  }}
                  className={`pb-2 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                    active
                      ? darkTheme
                        ? 'border-blue-400 text-white font-semibold'
                        : 'border-[#0050CD] text-[#0050CD] font-semibold'
                      : darkTheme
                      ? 'border-transparent text-slate-300 hover:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Honest Proportional Column Chart (replaces synthetic mirrored sine waves) */}
      <div className="mt-4">
        <svg
          viewBox="0 0 485 180"
          className="w-full h-44 sm:h-48 overflow-visible select-none"
          role="img"
          aria-label={title}
        >
          {/* Horizontal Reference Grid & Y-Axis */}
          {[0, 1, 2, 3, 4].map((idx) => {
            const yPos = plotTop + (plotHeight / 4) * idx;
            return (
              <g key={`grid-${idx}`}>
                <line
                  x1="44"
                  y1={yPos}
                  x2="468"
                  y2={yPos}
                  stroke={darkTheme ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.22)'}
                  strokeDasharray={idx === 4 ? undefined : '3 3'}
                  strokeWidth="1"
                />
                <text
                  x="36"
                  y={yPos + 3.5}
                  textAnchor="end"
                  className="font-mono text-[11px]"
                  fill={darkTheme ? '#94a3b8' : '#64748b'}
                >
                  {resolvedYLabels[idx] ?? ''}
                </text>
              </g>
            );
          })}

          {/* Discrete Proportional Bars */}
          {series.map((item, idx) => {
            const ratio = getSeriesRatio(item, idx);
            const barH = ratio > 0 ? Math.max(8, ratio * plotHeight) : 3;
            const cx = plotLeft + slotWidth * idx + slotWidth / 2;
            const bx = cx - barWidth / 2;
            const by = plotBottom - barH;
            const isActive = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
            const fill =
              idx === 0
                ? '#0050CD'
                : darkTheme
                ? '#475569'
                : '#334155';
            const xAxisLabel = xLabels?.[idx] ?? item.label;

            return (
              <g
                key={item.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={bx}
                  y={by}
                  width={barWidth}
                  height={barH}
                  rx="5"
                  fill={isActive ? '#0050CD' : fill}
                  opacity={isDimmed ? 0.45 : 1}
                />
                <text
                  x={cx}
                  y={by - 7}
                  textAnchor="middle"
                  className="font-mono text-[11px] font-semibold"
                  fill={darkTheme ? '#f8fafc' : '#0f172a'}
                >
                  {item.value}
                </text>
                <text
                  x={cx}
                  y={plotBottom + 18}
                  textAnchor="middle"
                  className="text-[11px] font-medium"
                  fill={darkTheme ? '#cbd5e1' : '#475569'}
                >
                  {xAxisLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Interactive Legend */}
      <div
        className={`mt-2 pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
          darkTheme ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {series.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                hoveredIdx === idx
                  ? darkTheme
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-900'
                  : darkTheme
                  ? 'text-slate-300 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: idx === 0 ? '#0050CD' : item.color }}
              />
              <span className="font-medium">{item.label}</span>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  darkTheme ? 'text-white' : 'text-slate-900'
                }`}
              >
                {item.value}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
});

export default SaaSWaveChart;
