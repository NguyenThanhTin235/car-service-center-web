'use client';

import React from 'react';
import ConfirmModal from '@/components/shared/ConfirmModal';

interface UnsavedChangesBarProps {
  isDirty: boolean;
  saving?: boolean;
  saveLabel?: string;
  onDiscard: () => void;
  onSave?: () => void;
  isSubmitButton?: boolean;
  pendingHref?: string | null;
  onConfirmLeave?: () => void;
  onCancelLeave?: () => void;
}

export default function UnsavedChangesBar({
  isDirty,
  saving = false,
  saveLabel = 'Lưu thay đổi',
  onDiscard,
  onSave,
  isSubmitButton = true,
  pendingHref,
  onConfirmLeave,
  onCancelLeave,
}: UnsavedChangesBarProps) {
  return (
    <>
      {isDirty && (
        <div
          role="region"
          aria-label="Thay đổi chưa lưu"
          className="sticky bottom-4 z-30 mt-6 rounded-2xl border border-amber-300/90 bg-amber-50/95 backdrop-blur-md px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-amber-950">
            <span className="material-symbols-outlined text-[20px] text-amber-700" aria-hidden="true">
              warning
            </span>
            <div>
              <p className="text-xs font-extrabold">Bạn có thay đổi chưa được lưu</p>
              <p className="text-[11px] text-amber-800">
                Vui lòng lưu cấu hình trước khi rời khỏi trang này.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onDiscard}
              className="h-9 px-3.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100/70 text-amber-900 text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
            >
              Hủy thay đổi
            </button>
            <button
              type={isSubmitButton ? 'submit' : 'button'}
              disabled={saving}
              onClick={isSubmitButton ? undefined : onSave}
              className="h-9 px-4 rounded-xl bg-[#0050cd] hover:bg-blue-700 text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {saving ? 'progress_activity' : 'save'}
              </span>
              <span>{saving ? 'Đang lưu...' : saveLabel}</span>
            </button>
          </div>
        </div>
      )}

      {onConfirmLeave && onCancelLeave && (
        <ConfirmModal
          isOpen={Boolean(pendingHref)}
          title="Rời trang khi chưa lưu thay đổi?"
          message="Bạn đang có các chỉnh sửa chưa được lưu. Nếu rời trang ngay bây giờ, mọi thay đổi vừa nhập sẽ bị hủy bỏ."
          confirmText="Rời trang & Bỏ thay đổi"
          cancelText="Ở lại chỉnh sửa"
          isDestructive
          onConfirm={onConfirmLeave}
          onCancel={onCancelLeave}
        />
      )}
    </>
  );
}
