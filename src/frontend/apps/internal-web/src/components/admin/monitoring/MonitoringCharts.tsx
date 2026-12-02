'use client';

import React, { useState } from 'react';

export interface LineChartPoint {
  timestamp: string;
  value: number;
}

interface MonitoringLineChartProps {
  title: string;
  unit?: string;
  currentValue: number | null;
  min?: number | null;
  max?: number | null;
  avg?: number | null;
  threshold?: number | null;
  datapoints: LineChartPoint[];
  color?: string;
}

export function MonitoringLineChart({
  title,
  unit = '',
  currentValue,
  min,
  max,
  avg,
  threshold,
  datapoints,
  color = '#0050cd',
}: MonitoringLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 460;
  const height = 150;
  const padL = 38;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const vals = datapoints.map((d) => d.value);
  const rawMax = Math.max(threshold || 0, ...vals, 10);
  const yMax = Math.ceil(rawMax * 1.15);

  const coords = datapoints.map((pt, idx) => {
    const x =
      datapoints.length > 1
        ? padL + (idx / (datapoints.length - 1)) * plotW
        : padL + plotW / 2;
    const y = padT + plotH - (Math.min(yMax, Math.max(0, pt.value)) / yMax) * plotH;
    return { x, y, pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const thresholdY =
    threshold !== null && threshold !== undefined && threshold <= yMax
      ? padT + plotH - (threshold / yMax) * plotH
      : null;

  const hasStats = min != null || avg != null || max != null;

  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {threshold != null && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
              Ngưỡng:{' '}
              <span className="font-mono tabular-nums font-semibold">
                {threshold}{unit}
              </span>
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 whitespace-nowrap">
            {currentValue !== null && currentValue !== undefined
              ? `${currentValue}${unit}`
              : 'Chưa có dữ liệu'}
          </div>
          {hasStats && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
              {min != null && (
                <span className="whitespace-nowrap">
                  Thấp nhất:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-700">
                    {min}{unit}
                  </span>
                </span>
              )}
              {avg != null && (
                <span className="whitespace-nowrap">
                  Trung bình:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-700">
                    {avg}{unit}
                  </span>
                </span>
              )}
              {max != null && (
                <span className="whitespace-nowrap">
                  Cao nhất:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-700">
                    {max}{unit}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {datapoints.length === 0 ? (
        <div className="h-[130px] rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
          Chưa có chuỗi dữ liệu trong khoảng thời gian này
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padT + plotH - ratio * plotH;
              const labelVal = Math.round(yMax * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[9px] font-mono"
                  >
                    {labelVal}
                  </text>
                </g>
              );
            })}

            {/* Threshold line */}
            {thresholdY !== null && (
              <line
                x1={padL}
                x2={width - padR}
                y1={thresholdY}
                y2={thresholdY}
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            )}

            {/* Data line */}
            {coords.length > 1 && (
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            )}

            {/* Hover points */}
            {coords.map((c, idx) => (
              <circle
                key={idx}
                cx={c.x}
                cy={c.y}
                r={hoverIdx === idx ? 4 : 2}
                fill={hoverIdx === idx ? '#0c2340' : color}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            ))}

            {/* X labels (first & last) */}
            {coords.length > 0 && (
              <>
                <text
                  x={padL}
                  y={height - 4}
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {new Date(coords[0].pt.timestamp).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </text>
                <text
                  x={width - padR}
                  y={height - 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {new Date(coords[coords.length - 1].pt.timestamp).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </text>
              </>
            )}
          </svg>

          {hoverIdx !== null && coords[hoverIdx] && (
            <div className="absolute top-1 right-2 px-2 py-1 rounded-md bg-slate-900 text-white text-[10px] font-mono tabular-nums pointer-events-none shadow">
              {new Date(coords[hoverIdx].pt.timestamp).toLocaleTimeString('vi-VN')}:{' '}
              {coords[hoverIdx].pt.value}
              {unit}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ThresholdBar({
  label,
  value,
  max,
  unit = '%',
  warnAt = 75,
  dangerAt = 85,
}: {
  label: string;
  value: number | null;
  max: number;
  unit?: string;
  warnAt?: number;
  dangerAt?: number;
}) {
  const pct = value !== null && max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const barColor =
    pct >= dangerAt ? 'bg-rose-600' : pct >= warnAt ? 'bg-amber-500' : 'bg-[#0050cd]';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-700 font-medium">{label}</span>
        <span className="font-mono tabular-nums font-bold text-slate-900">
          {value !== null ? `${value}${unit}` : '—'}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
