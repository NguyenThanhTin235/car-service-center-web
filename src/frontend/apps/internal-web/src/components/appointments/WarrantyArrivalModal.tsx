'use client';

import React, { useEffect, useState } from 'react';
import Modal from '@/components/shared/Modal';
import warrantyApi, {
  CompletedWorkOrderOption,
  WarrantyItem,
  getWarrantyCompositeKey,
} from '@/lib/api/warranty.api';
import { Appointment } from '@/store/slices/appointmentSlice';
import { formatDisplayNotes } from '@/lib/utils/notes';

interface WarrantyArrivalModalProps {
  isOpen: boolean;
  appointment: Appointment | null;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    id: number;
    parentWorkOrderId?: number;
    symptoms?: string;
    warrantyItemIds?: string[];
  }) => Promise<void> | void;
}

export default function WarrantyArrivalModal({
  isOpen,
  appointment,
  isLoading = false,
  onClose,
  onConfirm,
}: WarrantyArrivalModalProps) {
  const [historyOrders, setHistoryOrders] = useState<CompletedWorkOrderOption[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [parentWoId, setParentWoId] = useState<string>('');
  const [symptoms, setSymptoms] = useState<string>('');
  const [validItems, setValidItems] = useState<WarrantyItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen || !appointment) return;

    const initialSymptoms =
      appointment.warranty_context?.symptoms ||
      appointment.symptoms_description ||
      formatDisplayNotes(appointment.notes) ||
      '';
    queueMicrotask(() => {
      setSymptoms(initialSymptoms);
      setSelectedKeys(appointment.warranty_context?.warrantyItemKeys || []);
      setLoadingOrders(true);
    });

    const controller = new AbortController();
    Promise.all([
      warrantyApi.getCompletedWorkOrders(appointment.vehicle_id, controller.signal),
      warrantyApi.getVehicleWarrantyEligibility(appointment.vehicle_id, controller.signal),
    ])
      .then(([orders, elig]) => {
        setHistoryOrders(orders || []);
        const valid = (elig?.items || []).filter((i) => i.status === 'VALID');
        setValidItems(valid);

        const ctxParentId = appointment.warranty_context?.parentWorkOrderId;
        const ctxParentNumber = appointment.warranty_context?.parentWoNumber;
        if (ctxParentId) {
          setParentWoId(String(ctxParentId));
        } else if (ctxParentNumber) {
          const matchByNumber = (orders || []).find((o) => o.woNumber === ctxParentNumber);
          setParentWoId(matchByNumber ? String(matchByNumber.id) : orders?.[0]?.id ? String(orders[0].id) : '');
        } else if (orders && orders.length > 0) {
          setParentWoId(String(orders[0].id));
        } else {
          setParentWoId('');
        }

        if (!appointment.warranty_context?.warrantyItemKeys?.length && valid.length > 0) {
          const targetWoId = ctxParentId || orders?.[0]?.id;
          const matchingKeys = valid
            .filter((i) => !targetWoId || i.workOrderId === targetWoId)
            .map((i) => getWarrantyCompositeKey(i));
          setSelectedKeys(matchingKeys);
        }
      })
      .catch((err) => {
        if (err?.name === 'CanceledError' || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        setHistoryOrders([]);
      })
      .finally(() => setLoadingOrders(false));

    return () => controller.abort();
  }, [isOpen, appointment]);

  if (!isOpen || !appointment) return null;

  const itemsForSelectedWo = parentWoId
    ? validItems.filter((item) => String(item.workOrderId) === String(parentWoId))
    : validItems;

  const selectedContextItems = appointment.warranty_context?.selectedItems || [];

  const handleToggleItem = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm({
      id: appointment.id,
      parentWorkOrderId: parentWoId ? Number(parentWoId) : undefined,
      symptoms: symptoms.trim() || undefined,
      warrantyItemIds: selectedKeys.length > 0 ? selectedKeys : undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tiếp nhận xe bảo hành theo lịch hẹn"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-emerald-600 text-[20px] shrink-0 mt-0.5">
              verified_user
            </span>
            <div className="min-w-0 text-xs">
              <p className="font-bold text-emerald-900">
                Lịch hẹn #{appointment.id} • Xe {appointment.vehicle?.license_plate || '—'}
              </p>
              <p className="text-emerald-800 mt-0.5">
                Khách hàng: <strong>{appointment.customer?.full_name || '—'}</strong> ({appointment.customer?.phone || '—'})
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-200/80 text-emerald-900 shrink-0">
            Bảo hành 0đ
          </span>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Xác nhận liên kết Phiếu dịch vụ gốc <span className="text-rose-500">*</span>
          </label>
          {loadingOrders ? (
            <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
          ) : historyOrders.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {appointment.warranty_context?.parentWoNumber
                ? `Phiếu gốc ghi nhận từ lịch hẹn: #${appointment.warranty_context.parentWoNumber}`
                : 'Chưa tìm thấy danh sách phiếu dịch vụ hoàn tất của xe.'}
            </div>
          ) : (
            <select
              value={parentWoId}
              onChange={(e) => setParentWoId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {historyOrders.map((wo) => (
                <option key={wo.id} value={wo.id}>
                  #{wo.woNumber} — Hoàn tất:{' '}
                  {wo.completedDate ? new Date(wo.completedDate).toLocaleDateString('vi-VN') : '—'}
                  {wo.servicesSummary ? ` (${wo.servicesSummary})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Hạng mục bảo hành yêu cầu ({selectedKeys.length || selectedContextItems.length})
          </span>
          {itemsForSelectedWo.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1">
              {itemsForSelectedWo.map((item) => {
                const key = getWarrantyCompositeKey(item);
                const isChecked = selectedKeys.includes(key);
                return (
                  <label
                    key={key}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleItem(key)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {item.type === 'PART' ? 'Phụ tùng' : 'Dịch vụ'} • Còn {item.daysRemaining ?? 0} ngày
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : selectedContextItems.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {selectedContextItems.map((it) => (
                <span
                  key={it.key}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                >
                  {it.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">Không có hạng mục bảo hành cụ thể nào được chọn.</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Hiện tượng sự cố ghi nhận tại quầy
          </label>
          <textarea
            rows={2}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Xác nhận hoặc bổ sung mô tả sự cố khi xe đến xưởng..."
            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={isLoading || loadingOrders}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>{isLoading ? 'Đang lưu...' : 'Lưu tiếp nhận'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
