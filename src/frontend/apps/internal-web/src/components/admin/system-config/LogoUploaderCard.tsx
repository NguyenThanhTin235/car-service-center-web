'use client';

import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@car-service-center/ui';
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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải ảnh lên.';
      toast.error(msg);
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
              <Icon name="image" className="text-[20px]" />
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
                <Icon name="progress_activity" className="text-[15px] animate-spin" />
              ) : value ? (
                <Icon name="sync" className="text-[15px]" />
              ) : (
                <Icon name="add_photo_alternate" className="text-[15px]" />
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
