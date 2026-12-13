'use client';

import React, { useCallback, useId, useRef } from 'react';
import { useDialogA11y } from '@car-service-center/ui';
import { useBackdropClose } from '@/hooks/useBackdropClose';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export default function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const backdropProps = useBackdropClose(onClose);
  const handleClose = useCallback(() => onClose(), [onClose]);

  useDialogA11y({ isOpen, dialogRef, onClose: handleClose });

  if (!isOpen) return null;

  const sizeClasses = {
    'sm': 'max-w-sm',
    'md': 'max-w-md',
    'lg': 'max-w-2xl',
    'xl': 'max-w-4xl',
    '2xl': 'max-w-6xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs sa-modal-backdrop"
      {...backdropProps}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`sa-modal-panel bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full ${sizeClasses[size]} overflow-hidden flex flex-col max-h-[90vh] outline-none`}
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200/80 bg-slate-50/60 flex items-center justify-between">
          <h2 id={titleId} className="text-base font-extrabold text-slate-900 tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0866ff] transition-all cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
