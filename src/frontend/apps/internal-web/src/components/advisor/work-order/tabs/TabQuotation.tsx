'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Quotation,
  QuotationLine,
  getWOQuotations,
  createQuotation,
  updateQuotation,
  sendQuotation,
  approveQuotation,
  rejectQuotation,
  cancelQuotation,
  exportOrPrintQuotationPdf,
} from '@/lib/api/quotation.api';
import { WorkOrder } from '@/lib/api/work-order.api';
import { getPartEffectiveAvailable } from '@/lib/api/inventory.api';
import { formatVND } from '@/lib/utils/formatters';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';

const QuotationHistoryModal = dynamic(() => import('../modals/QuotationHistoryModal'), { ssr: false });
const VehicleReturnModal = dynamic(() => import('../modals/VehicleReturnModal'), { ssr: false });
const QuotationActionModals = dynamic(() => import('../modals/QuotationActionModals'), { ssr: false });

interface TabQuotationProps {
  workOrder: WorkOrder;
  refetchWO: () => void;
  isReadOnly?: boolean;
  setActiveTab?: (tabId: string) => void;
  quotations?: Quotation[];
}

export default function TabQuotation({
  workOrder,
  refetchWO,
  isReadOnly = false,
  setActiveTab,
  quotations: propQuotations,
}: TabQuotationProps) {
  const [quotations, setQuotations] = useState<Quotation[]>(propQuotations || []);
  const [activeQuotationId, setActiveQuotationId] = useState<number | null>(() => {
    if (!propQuotations || propQuotations.length === 0) return null;
    const mainQ = propQuotations.find((q) => q.isLatestSent) || propQuotations[0];
    return mainQ.id;
  });
  const [loading, setLoading] = useState<boolean>(!propQuotations);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  // Modals
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountValue, setDiscountValue] = useState<number>(0);

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const [isConfirmCancelOpen, setIsConfirmCancelOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isVehicleReturnModalOpen, setIsVehicleReturnModalOpen] = useState(false);

  const workOrderId = workOrder?.id;
  const fetchQuotations = useCallback(async (silent = false) => {
    if (!workOrderId) return;
    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const res = await getWOQuotations(workOrderId);
      if (res.success && res.data) {
        setQuotations(res.data);
        if (res.data.length > 0) {
          // Mặc định chọn Báo giá chính (gửi cuối cùng), hoặc báo giá đầu tiên
          const mainQ = res.data.find((q) => q.isLatestSent) || res.data[0];
          setActiveQuotationId((prev) => {
            const exists = res.data.some((q) => q.id === prev);
            return exists ? prev : mainQ.id;
          });
        } else {
          setActiveQuotationId(null);
        }
      }
    } catch (err: unknown) {
      console.error('Lỗi tải báo giá:', err);
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      const msg = e?.response?.data?.message || e?.message || 'Không thể tải danh sách báo giá';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [workOrderId]);

  useEffect(() => {
    if (propQuotations !== undefined) {
      queueMicrotask(() => {
        setQuotations(propQuotations);
        setLoading(false);
        if (propQuotations.length > 0) {
          const mainQ = propQuotations.find((q) => q.isLatestSent) || propQuotations[0];
          setActiveQuotationId((prev) => {
            const exists = propQuotations.some((q) => q.id === prev);
            return exists ? prev : mainQ.id;
          });
        } else {
          setActiveQuotationId(null);
        }
      });
      return;
    }
    void Promise.resolve().then(() => fetchQuotations());
  }, [propQuotations, fetchQuotations]);

  // Báo giá chính (báo giá gửi cuối cùng hoặc báo giá đầu tiên)
  const mainQuotation = useMemo(() => {
    return quotations.find((q) => q.isLatestSent) || quotations[0] || null;
  }, [quotations]);

  const activeQuotation = useMemo(() => {
    return quotations.find((q) => q.id === activeQuotationId) || mainQuotation || null;
  }, [quotations, activeQuotationId, mainQuotation]);

  const parsedReject = useMemo(() => {
    if (!activeQuotation?.rejectReason) return null;
    if (activeQuotation.rejectDetails) return activeQuotation.rejectDetails;
    try {
      const p = JSON.parse(activeQuotation.rejectReason);
      if (p && typeof p === 'object' && p.type) return p;
      return { type: 'REVISE' as const, reason: activeQuotation.rejectReason };
    } catch {
      return { type: 'REVISE' as const, reason: activeQuotation.rejectReason };
    }
  }, [activeQuotation]);

  // Phân nhóm dòng theo Service
  const groupedLines = useMemo(() => {
    if (!activeQuotation?.lines) return {};
    const groups: Record<string, QuotationLine[]> = {};
    for (const line of activeQuotation.lines) {
      const groupName = line.woServiceName || 'Hạng mục chung';
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(line);
    }
    return groups;
  }, [activeQuotation]);

  // Handler: Tạo báo giá từ Kế hoạch (UC-37)
  const handleCreateQuotation = async (type: 'PRIMARY' | 'SUPPLEMENTARY' = 'PRIMARY') => {
    try {
      setActionLoading(true);
      const res = await createQuotation(workOrder.id, {
        quotationType: type,
        parentQuotationId: type === 'SUPPLEMENTARY' && activeQuotation ? activeQuotation.id : undefined,
      });
      if (res.success && res.data) {
        if (res.data.isDuplicate) {
          toast(res.data.duplicateMessage || `Nội dung kế hoạch trùng khớp với báo giá ${res.data.quotationNumber}. Đã mở lại báo giá này.`, {
            icon: 'ℹ️',
            duration: 4500,
          });
        } else {
          toast.success(`Đã tạo ${type === 'PRIMARY' ? 'báo giá chính' : 'báo giá bổ sung'} thành công`);
        }
        setActiveQuotationId(res.data.id);
        refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi tạo báo giá');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi tạo báo giá');
    } finally {
      setActionLoading(false);
    }
  };

  // Handler: Gửi báo giá cho khách (UC-37 / UC-39)
  const handleSendQuotation = async () => {
    if (!activeQuotation) return;
    try {
      setActionLoading(true);
      const res = await sendQuotation(activeQuotation.id);
      if (res.success) {
        toast.success('Đã gửi báo giá đến khách hàng thành công');
        refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi gửi báo giá');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi gửi báo giá');
    } finally {
      setActionLoading(false);
    }
  };

  // Handler: Khách hàng đồng ý (Duyệt) (UC-39)
  const handleApproveQuotation = async () => {
    if (!activeQuotation) return;
    try {
      setActionLoading(true);
      const res = await approveQuotation(activeQuotation.id);
      if (res.success) {
        toast.success('Báo giá đã được phê duyệt thành công! Phụ tùng đã chuyển sang trạng thái Giữ hàng.');
        refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi duyệt báo giá');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi duyệt báo giá');
    } finally {
      setActionLoading(false);
    }
  };

  // Handler: Khách hàng từ chối (UC-39)
  const handleRejectQuotation = async () => {
    if (!activeQuotation) return;
    if (!rejectReason.trim()) {
      toast.error('Vui lòng nhập lý do khách hàng từ chối');
      return;
    }
    try {
      setActionLoading(true);
      const res = await rejectQuotation(activeQuotation.id, rejectReason);
      if (res.success) {
        toast.success('Đã ghi nhận từ chối báo giá. Phiếu công việc chuyển về Lập kế hoạch.');
        setIsRejectModalOpen(false);
        setRejectReason('');
        refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi từ chối báo giá');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi từ chối báo giá');
    } finally {
      setActionLoading(false);
    }
  };

  // Handler: Hủy báo giá nháp (UC-40)
  const handleCancelQuotation = async () => {
    if (!activeQuotation) return;
    try {
      setActionLoading(true);
      const res = await cancelQuotation(activeQuotation.id);
      if (res.success) {
        toast.success('Đã hủy báo giá nháp thành công');
        setIsConfirmCancelOpen(false);
        refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi hủy báo giá');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi hủy báo giá');
    } finally {
      setActionLoading(false);
    }
  };

  // Handler: Cập nhật chiết khấu (UC-39)
  const discountValidationError = (() => {
    if (!activeQuotation) return null;
    if (!Number.isFinite(discountValue) || discountValue < 0) {
      return 'Mức chiết khấu không được nhỏ hơn 0.';
    }
    if (discountType === 'percent' && discountValue > 100) {
      return 'Mức chiết khấu không được vượt quá 100%.';
    }
    if (discountType === 'amount' && discountValue > activeQuotation.subtotal) {
      return `Mức chiết khấu không được vượt quá tổng số tiền ban đầu của báo giá (${formatVND(activeQuotation.subtotal)}).`;
    }
    return null;
  })();

  const handleSaveDiscount = async () => {
    if (!activeQuotation) return;
    if (discountValidationError) {
      toast.error(discountValidationError);
      return;
    }
    try {
      setActionLoading(true);
      const payload =
        discountType === 'percent'
          ? { discountPercent: discountValue }
          : { discountAmount: discountValue };

      const res = await updateQuotation(activeQuotation.id, payload);
      if (res.success) {
        toast.success('Đã cập nhật chiết khấu thành công');
        setIsDiscountModalOpen(false);
        await fetchQuotations(true);
      } else {
        toast.error(res.message || 'Lỗi khi cập nhật chiết khấu');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi cập nhật chiết khấu');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportPdf = async (action: 'print' | 'download' = 'print') => {
    if (!activeQuotation) return;
    try {
      setIsExportingPdf(true);
      toast.loading(action === 'print' ? 'Đang khởi tạo bản in báo giá...' : 'Đang tải file PDF...', { id: 'pdf-toast' });
      await exportOrPrintQuotationPdf(activeQuotation.id, activeQuotation.quotationNumber, action);
      toast.success(action === 'print' ? 'Đã mở xem trước bản in thành công' : 'Đã tải file PDF báo giá thành công', { id: 'pdf-toast' });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi khi xuất file PDF', { id: 'pdf-toast' });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const normalizeVehicleSizeDescription = (text: string) => {
    if (!text) return '';
    return text
      .replace(/Phân khúc xe:\s*SMALL/gi, 'Phân khúc xe: Cỡ nhỏ')
      .replace(/Phân khúc xe:\s*MEDIUM/gi, 'Phân khúc xe: Cỡ vừa')
      .replace(/Phân khúc xe:\s*LARGE/gi, 'Phân khúc xe: Cỡ lớn')
      .replace(/Phân khúc xe:\s*SUV/gi, 'Phân khúc xe: SUV / Crossover')
      .replace(/Phân khúc xe:\s*TRUCK/gi, 'Phân khúc xe: Bán tải');
  };

  const shortageParts = useMemo(() => {
    const list: Array<{
      name: string;
      sku: string;
      available: number;
      onHand: number;
      reserved: number;
      planned: number;
    }> = [];
    for (const svc of workOrder?.services || []) {
      for (const job of svc.jobs || []) {
        for (const part of job.parts || []) {
          const info = getPartEffectiveAvailable(part);
          if (info.isShortage) {
            list.push({
              name: part.item?.part_category?.name || part.item?.sku || 'Phụ tùng',
              sku: part.item?.sku || '',
              available: info.effectiveAvailable,
              onHand: info.onHand,
              reserved: info.reserved,
              planned: Number(part.planned_quantity) || 0,
            });
          }
        }
      }
    }
    return list;
  }, [workOrder?.services]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-[36px] text-primary">progress_activity</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-10 text-center border border-rose-200 rounded-2xl bg-rose-50/70 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
          <span className="material-symbols-outlined text-[26px]">error</span>
        </div>
        <h3 className="text-sm font-bold text-rose-900">Không thể tải danh sách báo giá</h3>
        <p className="text-xs text-rose-700 max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => fetchQuotations(false)}
          className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  const shortageWarningBanner =
    shortageParts.length > 0 ? (
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-[22px] text-amber-600 shrink-0 mt-0.5">warning</span>
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-bold">
              Cảnh báo thiếu hụt tồn kho ({shortageParts.length} phụ tùng chưa đủ tồn khả dụng)
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              {shortageParts
                .map(
                  (p) =>
                    `${p.name}${p.sku ? ` (${p.sku})` : ''}: Khả dụng ${p.available} / Cần ${p.planned}`
                )
                .join('; ')}
              .
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Gợi ý: Liên hệ bộ phận kho để đặt hàng phụ tùng từ nhà cung cấp hoặc chọn linh kiện tương đương thay thế. Bạn vẫn có thể tạo báo giá bình thường.
            </p>
          </div>
        </div>
        {setActiveTab && (
          <button
            type="button"
            onClick={() => setActiveTab('parts')}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-amber-900/40 hover:bg-amber-100 text-amber-900 dark:text-amber-100 text-xs font-bold border border-amber-300 transition-colors shrink-0 self-start sm:self-center cursor-pointer"
          >
            Kiểm tra tab Phụ tùng
          </button>
        )}
      </div>
    ) : null;

  // Trường hợp chưa có bất kỳ Báo giá nào
  if (quotations.length === 0) {
    return (
      <div className="space-y-4">
        {shortageWarningBanner}
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-outline-variant rounded-2xl bg-surface-container-lowest">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
          <span className="material-symbols-outlined text-[32px]">request_quote</span>
        </div>
        <h3 className="text-title-lg font-bold text-on-surface">Chưa có Báo giá cho Phiếu này</h3>
        <p className="text-body-md text-on-surface-variant mt-2 max-w-md">
          Hệ thống sẽ tự động bóc tách chi phí tiền công cố định và phụ tùng xuất kho từ các dịch vụ đã lên kế hoạch để lập Báo giá chính thức.
        </p>

        {!isReadOnly && (
          <button
            onClick={() => handleCreateQuotation('PRIMARY')}
            disabled={actionLoading}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            {actionLoading ? 'Đang khởi tạo...' : 'Tạo Báo giá từ kế hoạch'}
          </button>
        )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar & Version Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Version Switcher Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Nút mở Lịch sử báo giá */}
          <button
            type="button"
            onClick={() => setIsHistoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high hover:bg-surface-container-highest text-primary rounded-lg text-xs font-bold transition-all whitespace-nowrap border border-primary/20 shadow-2xs hover:shadow-xs cursor-pointer shrink-0"
            title="Xem lịch sử toàn bộ các phiên bản báo giá"
          >
            <span className="material-symbols-outlined text-[18px]">history</span>
            <span>Lịch sử ({quotations.length})</span>
          </button>

          {/* Báo giá chính */}
          {mainQuotation && (
            <button
              type="button"
              onClick={() => setActiveQuotationId(mainQuotation.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeQuotation?.id === mainQuotation.id
                  ? 'bg-primary text-white shadow-2xs'
                  : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
              }`}
            >
              <span className="font-mono">{mainQuotation.quotationNumber}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-md font-bold flex items-center gap-0.5 ${
                  activeQuotation?.id === mainQuotation.id
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                }`}
                title="Báo giá gửi cuối cùng cho khách hàng (Báo giá chính)"
              >
                <span className="material-symbols-outlined text-[11px]">star</span>
                <span>Chính</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-md uppercase font-bold ${
                  activeQuotation?.id === mainQuotation.id
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-container-highest text-on-surface'
                }`}
              >
                {mainQuotation.status === 'DRAFT'
                  ? 'Nháp'
                  : mainQuotation.status === 'SENT'
                  ? 'Đã gửi'
                  : mainQuotation.status === 'APPROVED'
                  ? 'Đã duyệt'
                  : 'Từ chối'}
              </span>
            </button>
          )}

          {/* Nếu đang xem một bản cũ từ Modal lịch sử */}
          {activeQuotation && mainQuotation && activeQuotation.id !== mainQuotation.id && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs font-semibold whitespace-nowrap">
              <span className="material-symbols-outlined text-[15px] text-amber-600">history</span>
              <span>Đang xem bản cũ: <b className="font-mono">{activeQuotation.quotationNumber}</b></span>
              <button
                type="button"
                onClick={() => setActiveQuotationId(mainQuotation.id)}
                className="ml-1 text-primary hover:underline font-bold cursor-pointer"
              >
                (Về bản chính)
              </button>
            </div>
          )}

          {/* Nút thêm báo giá bổ sung */}
          {!isReadOnly && activeQuotation?.status === 'APPROVED' && (
            <button
              onClick={() => handleCreateQuotation('SUPPLEMENTARY')}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-dashed border-primary text-primary hover:bg-primary/5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
              title="Tạo báo giá bổ sung cho các hạng mục phát sinh"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Báo giá bổ sung
            </button>
          )}
        </div>

        {/* Right Actions: Print & Download PDF */}
        <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleExportPdf('print')}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-xs sm:text-sm font-semibold border border-outline-variant transition-colors disabled:opacity-50 shadow-2xs"
              title="Mở giao diện in và xem trước báo giá"
            >
              <span className={`material-symbols-outlined text-[17px] text-primary ${isExportingPdf ? 'animate-spin' : ''}`}>
                {isExportingPdf ? 'progress_activity' : 'print'}
              </span>
              <span>In / Xem trước</span>
            </button>

            <button
              onClick={() => handleExportPdf('download')}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-lg text-xs sm:text-sm font-semibold border border-outline-variant transition-colors disabled:opacity-50 shadow-2xs"
              title="Tải file PDF báo giá về máy tính"
            >
              <span className="material-symbols-outlined text-[17px] text-primary">download</span>
              <span>Tải PDF</span>
            </button>
          </div>
        </div>



      {/* Thông báo nếu Báo giá bị từ chối */}
      {activeQuotation?.status === 'REJECTED' && (
        parsedReject?.type === 'CANCEL' ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 rounded-2xl text-rose-950 dark:text-rose-200 shadow-sm animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[24px]">directions_car</span>
              </div>
              <div>
                <div className="font-bold text-sm text-rose-900 dark:text-rose-100 flex items-center gap-2">
                  <span>Khách hàng từ chối làm dịch vụ & Yêu cầu nhận lại xe</span>
                  <span className="text-[11px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-100 border border-rose-300">
                    Hủy dịch vụ
                  </span>
                </div>
                <div className="mt-1 text-xs text-rose-800 dark:text-rose-200">
                  <b>Lý do ghi nhận:</b> <i>&ldquo;{parsedReject.reason || 'Khách hàng không làm dịch vụ, yêu cầu nhận lại xe'}&rdquo;</i>
                </div>
                <div className="mt-1.5 text-xs text-rose-700 dark:text-rose-300">
                  Vui lòng kiểm tra xe, đối chiếu tài sản và thực hiện thủ tục xuất trả xe để hoàn tất hồ sơ.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              {workOrder.customer?.phone && (
                <a
                  href={`tel:${workOrder.customer.phone}`}
                  className="sa-press inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-rose-900/40 hover:bg-rose-100 text-rose-900 dark:text-rose-100 rounded-xl text-xs font-semibold border border-rose-300 transition-colors shadow-2xs"
                  title="Gọi cho khách hàng"
                >
                  <span className="material-symbols-outlined text-[18px]">call</span>
                  <span>Gọi khách: {workOrder.customer.phone}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setIsVehicleReturnModalOpen(true)}
                className="sa-press inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-md cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">key</span>
                <span>Xuất trả xe cho khách</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900 rounded-2xl text-amber-950 dark:text-amber-200 shadow-sm animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <span className="material-symbols-outlined text-[24px]">edit_note</span>
              </div>
              <div>
                <div className="font-bold text-sm text-amber-900 dark:text-amber-100 flex items-center gap-2">
                  <span>Khách hàng yêu cầu điều chỉnh phương án dịch vụ</span>
                  <span className="text-[11px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100 border border-amber-300">
                    Cần báo giá lại
                  </span>
                </div>
                <div className="mt-1 text-xs text-amber-800 dark:text-amber-200">
                  <b>Ý kiến khách hàng:</b> <i>&ldquo;{parsedReject?.reason || activeQuotation.rejectReason || 'Yêu cầu điều chỉnh phương án'}&rdquo;</i>
                </div>
                <div className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">
                  Bạn có thể điều chỉnh các hạng mục dịch vụ/phụ tùng trong kế hoạch và tạo phiên bản báo giá mới để gửi lại khách.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              {setActiveTab && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('job')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-amber-900/40 hover:bg-amber-100 text-amber-900 dark:text-amber-100 rounded-xl text-xs font-semibold border border-amber-300 transition-colors shadow-2xs cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">handyman</span>
                    <span>Điều chỉnh dịch vụ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('parts')}
                    className="sa-press inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-amber-900/40 hover:bg-amber-100 text-amber-900 dark:text-amber-100 rounded-xl text-xs font-semibold border border-amber-300 transition-colors shadow-2xs cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">build_circle</span>
                    <span>Điều chỉnh phụ tùng</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => handleCreateQuotation('PRIMARY')}
                disabled={actionLoading}
                className="sa-press inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors shadow-md disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add_circle</span>
                <span>Tạo báo giá mới</span>
              </button>
            </div>
          </div>
        )
      )}

      {/* Cảnh báo thiếu hụt tồn kho phụ tùng (áp dụng cho cả phiếu thường và bảo hành) */}
      {shortageWarningBanner}

      {/* 2. Bảng bóc tách chi tiết (Itemized Table) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant bg-surface-container-low/40 flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">list_alt</span>
            Bảng chi tiết hạng mục dịch vụ &amp; phụ tùng
          </div>
          <div className="text-xs text-on-surface-variant font-medium">
            Chính sách thuế: <b>Không thu thuế GTGT</b>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 font-bold tracking-wide bg-slate-50">
                <th className="py-3 px-4 w-14 text-center whitespace-nowrap">STT</th>
                <th className="py-3 px-4">Hạng mục / Công việc / Phụ tùng</th>
                <th className="py-3 px-4 w-36 whitespace-nowrap">Phân loại</th>
                <th className="py-3.5 px-4 w-16 text-center whitespace-nowrap">SL</th>
                <th className="py-3 px-4 w-36 text-right whitespace-nowrap hidden md:table-cell">Đơn giá khoán</th>
                <th className="py-3 px-4 w-40 text-right whitespace-nowrap">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {Object.entries(groupedLines).map(([serviceName, lines], groupIdx) => {
                const groupSubtotal = lines.reduce((acc, l) => acc + (Number(l.amount) || 0), 0);

                return (
                  <React.Fragment key={serviceName}>
                    {/* Service Group Header Row - Full 6 Columns Span */}
                    <tr className="bg-[#edf4fe]/80 border-y border-blue-200/80">
                      <td colSpan={6} className="py-3.5 px-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[#0050cd] font-bold text-xs sm:text-sm tracking-normal min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#0050cd] flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-[18px]">build</span>
                            </span>
                            <span className="break-words">Dịch vụ {groupIdx + 1}: {serviceName}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 ml-auto">
                            <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs tabular-nums">
                              {lines.length} hạng mục
                            </span>
                            <span className="text-sm font-bold font-mono tabular-nums text-[#0050cd]">
                              {formatVND(groupSubtotal)}
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Lines under this Service */}
                    {lines.map((line, lineIdx) => {
                      const isLabour = line.lineType === 'LABOUR';
                      const isPart = line.lineType === 'PART' || line.lineType === 'MATERIAL';
                      const isPackage = line.lineType === 'PACKAGE';
                      const showJobSubtext =
                        line.jobName &&
                        line.jobName.trim().toLowerCase() !== line.description.trim().toLowerCase();

                      return (
                        <tr key={line.id} className="hover:bg-surface-container-low/30 transition-colors">
                          <td className="py-3 px-4 text-center text-xs text-on-surface-variant font-mono font-medium">
                            {groupIdx + 1}.{lineIdx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-xs sm:text-sm text-on-surface flex flex-wrap items-center gap-1.5">
                              <span>{normalizeVehicleSizeDescription(line.description)}</span>
                              {!isPackage &&
                                Number(line.snapshotUnitPrice) === 0 &&
                                line.description.includes('Đã bao gồm') && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200/80 text-[10px] font-semibold whitespace-nowrap">
                                    Trong gói
                                  </span>
                                )}
                            </div>
                            {showJobSubtext && (
                              <div className="text-[11px] text-on-surface-variant mt-0.5 flex items-center gap-1">
                                <span className="material-symbols-outlined text-[13px] text-outline">
                                  subdirectory_arrow_right
                                </span>
                                <span>Công đoạn: <strong className="font-medium text-on-surface">{line.jobName}</strong></span>
                              </div>
                            )}
                            {line.partItem?.sku && (
                              <div className="text-[11px] font-mono text-outline mt-0.5 flex items-center gap-1">
                                <span className="material-symbols-outlined text-[13px]">tag</span>
                                <span>Mã SKU: <strong className="text-on-surface">{line.partItem.sku}</strong></span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
                                isLabour
                                  ? 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                                  : isPart
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : isPackage
                                  ? 'bg-purple-50 text-purple-800 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
                                  : 'bg-slate-50 text-slate-800 border-slate-200/80 dark:bg-slate-900/50 dark:text-slate-300 dark:border-slate-700'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[14px] shrink-0 leading-none">
                                {isLabour ? 'engineering' : isPart ? 'inventory_2' : isPackage ? 'package_2' : 'toll'}
                              </span>
                              {isLabour ? 'Nhân công' : isPart ? 'Phụ tùng' : isPackage ? 'Trọn gói' : 'Phụ phí'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono tabular-nums font-medium text-xs text-on-surface">
                            {line.quantity}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-on-surface-variant tabular-nums hidden md:table-cell">
                            {formatVND(line.snapshotUnitPrice)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-xs text-on-surface tabular-nums whitespace-nowrap">
                            <div>{formatVND(line.amount)}</div>
                            <div className="md:hidden text-[11px] font-normal text-on-surface-variant mt-0.5">
                              {line.quantity} × {formatVND(line.snapshotUnitPrice)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 3. Tóm tắt tài chính Bento Box (Financial Summary) */}
        <div className="p-5 border-t border-outline-variant bg-surface-container-low/20 flex flex-col sm:flex-row items-end sm:items-center justify-between gap-4">
          <div className="text-xs text-on-surface-variant space-y-1">
            <div>• Giá nhân công là giá khoán trọn gói theo tiêu chuẩn, không tính lũy tiến theo giờ.</div>
            <div>• 100% phụ tùng và vật tư được xuất từ kho phụ tùng chính hãng của trung tâm.</div>
            <div>• Toàn bộ chi phí đã được niêm yết trọn gói, cam kết không phát sinh thuế hoặc phụ phí ẩn.</div>
          </div>

          <div className="w-full sm:w-80 space-y-2.5 bg-slate-50/80 p-4.5 rounded-2xl border border-slate-200/80">
            <div className="flex justify-between text-xs text-on-surface-variant">
              <span>Tạm tính hạng mục:</span>
              <span className="font-mono tabular-nums font-bold text-on-surface">{formatVND(activeQuotation?.subtotal || 0)}</span>
            </div>

            <div className="flex justify-between text-xs items-center">
              <span className="text-on-surface-variant flex items-center gap-1.5">
                Chiết khấu / Giảm giá:
                {!isReadOnly && activeQuotation?.status !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountValue(activeQuotation?.discountAmount || 0);
                      setIsDiscountModalOpen(true);
                    }}
                    className="sa-press px-2 py-0.5 rounded-md bg-blue-50 text-[#0050cd] hover:bg-blue-100 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Điều chỉnh
                  </button>
                )}
              </span>
              <span className="font-mono tabular-nums font-bold text-rose-600">
                - {formatVND(activeQuotation?.discountAmount || 0)}
              </span>
            </div>

            <div className="flex justify-between text-xs text-on-surface-variant">
              <span>Thuế GTGT (VAT 0% - Không thu):</span>
              <span className="font-mono tabular-nums text-emerald-600 font-semibold">0 đ</span>
            </div>

            <div className="pt-2 border-t border-outline-variant/60 flex justify-between items-baseline">
              <span className="text-sm font-bold text-on-surface">TỔNG THANH TOÁN:</span>
              <span className="font-mono tabular-nums text-lg font-extrabold text-primary">
                {formatVND(activeQuotation?.grandTotal || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Action Buttons Bar (Theo trạng thái vòng đời) */}
      {!isReadOnly && (
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {/* Trạng thái DRAFT: Cho phép gửi khách hoặc hủy nháp */}
          {activeQuotation?.status === 'DRAFT' && (
            <>
              <button
                onClick={() => setIsConfirmCancelOpen(true)}
                disabled={actionLoading}
                className="px-4 py-2 min-h-[44px] border border-outline-variant text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Hủy báo giá nháp
              </button>

              <button
                onClick={() => {
                  setDiscountValue(activeQuotation.discountAmount);
                  setIsDiscountModalOpen(true);
                }}
                disabled={actionLoading}
                className="px-4 py-2 min-h-[44px] border border-outline-variant hover:bg-surface-container rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Chỉnh sửa chiết khấu
              </button>

              <button
                onClick={() => setIsSendModalOpen(true)}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                {actionLoading ? 'Đang gửi...' : 'Gửi cho khách hàng duyệt'}
              </button>
            </>
          )}

          {/* Trạng thái SENT: Chờ khách duyệt hoặc Advisor xác nhận trực tiếp */}
          {activeQuotation?.status === 'SENT' && (
            <>
              <button
                onClick={() => setIsRejectModalOpen(true)}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] border border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
                Khách từ chối (Nhập lý do)
              </button>

              <button
                onClick={handleApproveQuotation}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">done_all</span>
                {actionLoading ? 'Đang xác nhận...' : 'Khách đã đồng ý (Duyệt báo giá)'}
              </button>
            </>
          )}

          {/* Trạng thái APPROVED: Đã khóa giá */}
          {activeQuotation?.status === 'APPROVED' && (
            <div className="flex flex-wrap items-center justify-between gap-3 w-full bg-emerald-50 px-4 sm:px-5 py-3 rounded-xl border border-emerald-200/60">
              <div className="flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
                <span className="material-symbols-outlined text-[20px] text-emerald-600">verified</span>
                <span>
                  Báo giá đã được phê duyệt và khóa đơn giá. Phụ tùng đã chuyển sang trạng thái <strong>Giữ hàng (Reserved)</strong>.
                </span>
              </div>
              {workOrder.status === 'APPROVED' && setActiveTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab('job')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  <span>Chuyển sang Tab Công việc để Bắt đầu</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ACTION MODALS (Discount / Reject / Cancel / Send) */}
      {(isDiscountModalOpen || isRejectModalOpen || isConfirmCancelOpen || isSendModalOpen) && (
        <QuotationActionModals
          workOrder={workOrder}
          activeQuotation={activeQuotation}
          actionLoading={actionLoading}
          isDiscountModalOpen={isDiscountModalOpen}
          discountType={discountType}
          discountValue={discountValue}
          discountValidationError={discountValidationError}
          setDiscountType={setDiscountType}
          setDiscountValue={setDiscountValue}
          onCloseDiscount={() => setIsDiscountModalOpen(false)}
          onSaveDiscount={handleSaveDiscount}
          isRejectModalOpen={isRejectModalOpen}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          onCloseReject={() => setIsRejectModalOpen(false)}
          onRejectQuotation={handleRejectQuotation}
          isConfirmCancelOpen={isConfirmCancelOpen}
          onCloseConfirmCancel={() => setIsConfirmCancelOpen(false)}
          onCancelQuotation={handleCancelQuotation}
          isSendModalOpen={isSendModalOpen}
          onCloseSend={() => setIsSendModalOpen(false)}
          onSendQuotation={handleSendQuotation}
        />
      )}

      {/* MODAL LỊCH SỬ BÁO GIÁ */}
      {isHistoryModalOpen && (
        <QuotationHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          quotations={quotations}
          activeQuotationId={activeQuotationId}
          onSelectQuotation={(id) => setActiveQuotationId(id)}
          workOrder={workOrder}
        />
      )}

      {/* MODAL BÀN GIAO & XUẤT TRẢ XE */}
      {isVehicleReturnModalOpen && (
        <VehicleReturnModal
          isOpen={isVehicleReturnModalOpen}
          onClose={() => setIsVehicleReturnModalOpen(false)}
          workOrder={workOrder}
          refetchWO={refetchWO}
          initialReason={parsedReject?.reason}
        />
      )}
    </div>
  );
}
