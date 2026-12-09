'use client';

import React, { useEffect, useState } from 'react';
import Modal from '@/components/shared/Modal';

interface MaintenanceConfirmModalProps {
  mode: 'activate' | 'deactivate' | null;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function MaintenanceConfirmModal({
  mode,
  isLoading = false,
  onConfirm,
  onCancel,
}: MaintenanceConfirmModalProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setAcknowledged(false));
  }, [mode]);

  if (!mode) return null;

  const isActivate = mode === 'activate';

  return (
    <Modal
      isOpen={Boolean(mode)}
      onClose={onCancel}
      title={
        isActivate
          ? 'Xác nhận bật Chế độ Bảo trì Website?'
          : 'Xác nhận đưa Website hoạt động trở lại?'
      }
      size="md"
    >
      <div className="space-y-4">
        <div
          className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
            isActivate
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {isActivate ? (
            <>
              <p className="font-extrabold">Tác động ngay khi kích hoạt:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Khách truy cập cổng khách hàng sẽ nhìn thấy trang thông báo bảo trì.</li>
                <li>Admin và nhân viên xưởng vẫn truy cập phân hệ nội bộ bình thường.</li>
                <li>
                  Nếu đang có khách quét mã thanh toán VietQR/SePay, Webhook đối soát vẫn được ghi
                  nhận ngầm, nhưng phiên trình duyệt của khách sẽ chuyển sang màn hình bảo trì.
                </li>
              </ul>
            </>
          ) : (
            <>
              <p className="font-extrabold">Tác động khi mở lại Website:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Khách hàng có thể truy cập đặt lịch, duyệt báo giá và thanh toán ngay lập tức.</li>
                <li>Vui lòng rà soát các giao dịch thanh toán đang chờ đối soát nếu có.</li>
              </ul>
            </>
          )}
        </div>

        {isActivate && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-semibold text-slate-700">
              Tôi đã kiểm tra và xác nhận muốn chuyển cổng khách hàng sang Chế độ Bảo trì.
            </span>
          </label>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isLoading || (isActivate && !acknowledged)}
            onClick={onConfirm}
            className={`h-9 px-4 rounded-xl text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isActivate
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isLoading
              ? 'Đang xử lý...'
              : isActivate
                ? 'Xác nhận bật bảo trì ngay'
                : 'Mở lại Website cho khách hàng'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
