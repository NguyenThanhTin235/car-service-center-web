'use client';

import React from 'react';

interface ColorTokenFieldProps {
  label: string;
  value: string;
  defaultValue: string;
  onChange: (hex: string) => void;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return [0, 0, 0];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const lum = (rgb: number[]) => {
    const [r, g, b] = rgb.map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(parse(hex1));
  const l2 = lum(parse(hex2));
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((brighter + 0.05) / (darker + 0.05)).toFixed(1));
}

export default function ColorTokenField({
  label,
  value,
  defaultValue,
  onChange,
}: ColorTokenFieldProps) {
  const isValidHex = /^#[0-9A-Fa-f]{6}$/.test(value);
  const isChanged = value.toUpperCase() !== defaultValue.toUpperCase();

  return (
    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">{label}</span>
        {isChanged && (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className="text-[11px] font-semibold text-[#0050cd] hover:underline cursor-pointer"
          >
            Mặc định
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`Chọn màu ${label}`}
          value={isValidHex ? value : defaultValue}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-9 h-9 rounded-lg border border-slate-200 bg-white p-0.5 cursor-pointer shrink-0"
        />
        <input
          type="text"
          aria-label={`Mã HEX ${label}`}
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="#0050CD"
          className={`flex-1 h-9 px-2.5 rounded-lg border text-xs font-mono tabular-nums bg-white outline-none ${
            isValidHex
              ? 'border-slate-200 focus:border-blue-600'
              : 'border-rose-400 text-rose-700 focus:border-rose-500'
          }`}
        />
      </div>
    </div>
  );
}
