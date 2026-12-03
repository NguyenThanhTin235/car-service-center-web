'use client';

import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { uploadSystemAsset } from '@/lib/api/system-config.api';

interface LogoUploaderCardProps {
  label: string;
  helperText?: string;
  value: string | null;
  onChange: (nextUrl: string | null) => void;
  aspect?: 'square' | 'wide';
  emptyTitle?: string;
}

export default function LogoUploaderCard({
  label,
  helperText = 'PNG, JPG, WEBP hoặc SVG (tối đa 2MB)',
  value,
  onChange,
  aspect = 'square',
  emptyTitle = 'Chưa cấu hình hình ảnh',
}: LogoUploaderCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Dung lượng ảnh vượt quá 2MB. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    setUploading(true);
    try {
      const url = await uploadSystemAsset(file);
      onChange(url);
      toast.success(`Đã tải lên ${label.toLowerCase()}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải ảnh lên.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-700">{label}</span>
        {!value && (
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
            Chưa cấu hình
          </span>
        )}
      </div>

      <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-4">
        <div
          className={`${
            aspect === 'wide' ? 'w-32 h-16' : 'w-20 h-20'
          } rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center overflow-hidden shrink-0`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} className="w-full h-full object-contain p-1.5" />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 px-2 text-center">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
              <span className="text-[10px] font-medium leading-tight mt-1">{emptyTitle}</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-[150px] space-y-2 text-left">
          <p className="text-[11px] text-slate-500">{helperText}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-blue-400 hover:text-[#0050cd] text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {uploading ? (
                <svg
                  className="w-3.5 h-3.5 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              ) : value ? (
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m17 2 4 4-4 4" />
                  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                  <path d="m7 22-4-4 4-4" />
                  <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                </svg>
              ) : (
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              )}
              <span>{uploading ? 'Đang tải...' : value ? 'Thay thế ảnh' : 'Tải ảnh lên'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="h-8 px-3 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  delete
                </span>
                <span>Xóa</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
