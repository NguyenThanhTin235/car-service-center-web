'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { WorkOrder } from '@/lib/api/work-order.api';
import {
  QcDetailsResponse,
  QcServiceItem,
  getWOQcDetails,
  submitQcEvaluation,
  submitBatchQcEvaluation,
  requestBilling,
} from '@/lib/api/qc.api';
import toast from 'react-hot-toast';
import { WO_STATUS_META } from '../work-order.constants';

interface TabQCProps {
  workOrder: WorkOrder;
  refetchWO: () => void;
  isReadOnly?: boolean;
  setActiveTab?: (tabId: string) => void;
  isActive?: boolean;
}

export default function TabQC({
  workOrder,
  refetchWO,
  isReadOnly: propIsReadOnly = false,
  setActiveTab,
  isActive = true,
}: TabQCProps) {
  const [qcData, setQcData] = useState<QcDetailsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);

  // Khi Work Order không còn trong trạng thái kiểm định (chỉ thực hiện khi IN_PROGRESS)
  // hoặc đã chuyển sang các trạng thái hoàn tất/đóng/thanh toán: BILLING_REQUESTED, FINANCIAL_CLEARED, RELEASED, CLOSED, CANCELLED
  // thì toàn bộ giao diện KCS chuyển sang chế độ CHỈ ĐỌC (Read-only)
  const isQcActive = workOrder?.status === 'IN_PROGRESS';
  const isReadOnly = propIsReadOnly || !isQcActive || qcData?.stats?.isBillingRequested;

  // Lưu trạng thái đánh giá form tạm cho từng service: serviceId -> Record<itemId, { result: 'PASS' | 'FAIL' | null, notes: string, reworkDescription?: string }>
  const [evaluationForms, setEvaluationForms] = useState<
    Record<
      number,
      Record<
        number,
        {
          itemName: string;
          result: 'PASS' | 'FAIL' | null;
          notes: string;
          reworkDescription: string;
        }
      >
    >
  >({});

  const lastSyncedUpdatedAtRef = useRef<string | undefined>(workOrder?.updated_at);

  const workOrderId = workOrder?.id;
  // Tải dữ liệu QC
  const fetchQcData = useCallback(async (silent = false) => {
    if (!workOrderId) return;
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await getWOQcDetails(workOrderId);
      if (res.success && res.data) {
        setQcData(res.data);
        if (res.data.services.length > 0) {
          setSelectedServiceId((prev) => (prev ? prev : res.data.services[0].id));
        }

        // Khởi tạo form evaluation từ template/latestQc (nếu chưa QC thì để null - Chờ đánh giá)
        const initialForms: Record<number, Record<number, {
          itemName: string;
          result: 'PASS' | 'FAIL' | null;
          notes: string;
          reworkDescription: string;
        }>> = {};
        res.data.services.forEach((s) => {
          initialForms[s.id] = {};
          s.template.items.forEach((item) => {
            const existingItem = s.latestQc?.items.find((i) => i.itemName === item.name);
            const cleanStr = (val?: string | null) => (val ? val.split(/\s*\(Sửa lại:/i)[0].trim() : '');
            const savedNote = cleanStr(existingItem?.notes);
            const savedReworkDesc = cleanStr(existingItem?.reworkDescription);
            initialForms[s.id][item.id] = {
              itemName: item.name,
              result: existingItem ? (existingItem.result as 'PASS' | 'FAIL') : null,
              notes: savedNote,
              reworkDescription: savedReworkDesc,
            };
          });
        });
        setEvaluationForms(initialForms);
      }
    } catch (err: unknown) {
      console.error('Lỗi khi tải thông tin QC:', err);
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      const msg = e?.response?.data?.message || e?.message || 'Không thể tải dữ liệu kiểm định chất lượng';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [workOrderId]);

  useEffect(() => {
    void Promise.resolve().then(() => fetchQcData());
  }, [fetchQcData]);

  useEffect(() => {
    if (isActive && workOrder?.updated_at && lastSyncedUpdatedAtRef.current !== workOrder.updated_at) {
      lastSyncedUpdatedAtRef.current = workOrder.updated_at;
      fetchQcData(true);
    }
  }, [isActive, workOrder?.updated_at, fetchQcData]);

  // Cập nhật kết quả đánh giá cho một item (hỗ trợ toggle khi bấm lại)
  const handleItemResultChange = (
    serviceId: number,
    itemId: number,
    result: 'PASS' | 'FAIL'
  ) => {
    setEvaluationForms((prev) => {
      const serviceForm = prev[serviceId] || {};
      const currentItem = serviceForm[itemId] || { itemName: '', result: null, notes: '', reworkDescription: '' };
      // Nếu bấm lại chính nút đang chọn -> toggle về null (bỏ chọn)
      const nextResult = currentItem.result === result ? null : result;
      return {
        ...prev,
        [serviceId]: {
          ...serviceForm,
          [itemId]: {
            ...currentItem,
            result: nextResult,
          },
        },
      };
    });
  };

  // Cập nhật ghi chú / mô tả sửa lại
  const handleItemNoteChange = (
    serviceId: number,
    itemId: number,
    field: 'notes' | 'reworkDescription',
    val: string
  ) => {
    setEvaluationForms((prev) => {
      const serviceForm = prev[serviceId] || {};
      const currentItem = serviceForm[itemId] || { itemName: '', result: null, notes: '', reworkDescription: '' };
      return {
        ...prev,
        [serviceId]: {
          ...serviceForm,
          [itemId]: {
            ...currentItem,
            [field]: val,
          },
        },
      };
    });
  };

  // Đánh dấu tất cả hạng mục của service này là ĐẠT
  const handleMarkAllPass = (service: QcServiceItem) => {
    setEvaluationForms((prev) => {
      const updatedServiceForm: Record<number, {
        itemName: string;
        result: 'PASS' | 'FAIL' | null;
        notes: string;
        reworkDescription: string;
      }> = {};
      service.template.items.forEach((item) => {
        const currentItem = prev[service.id]?.[item.id] || {};
        updatedServiceForm[item.id] = {
          itemName: item.name,
          result: 'PASS',
          notes: currentItem.notes || '',
          reworkDescription: '',
        };
      });
      return {
        ...prev,
        [service.id]: updatedServiceForm,
      };
    });
    toast.success(`Đã chọn ĐẠT cho toàn bộ ${service.template.items.length} hạng mục của "${service.name}"`);
  };

  // Đánh dấu tất cả hạng mục của TẤT CẢ các dịch vụ trong phiếu là ĐẠT
  const handleMarkAllServicesPass = () => {
    if (!qcData?.services || qcData.services.length === 0) return;
    setEvaluationForms((prev) => {
      const updatedForms = { ...prev };
      qcData.services.forEach((service) => {
        const updatedServiceForm: Record<number, {
          itemName: string;
          result: 'PASS' | 'FAIL' | null;
          notes: string;
          reworkDescription: string;
        }> = {};
        service.template.items.forEach((item) => {
          const currentItem = prev[service.id]?.[item.id] || {};
          updatedServiceForm[item.id] = {
            itemName: item.name,
            result: 'PASS',
            notes: currentItem.notes || '',
            reworkDescription: '',
          };
        });
        updatedForms[service.id] = updatedServiceForm;
      });
      return updatedForms;
    });
    toast.success(`Đã đánh dấu ĐẠT cho toàn bộ ${qcData.services.length} dịch vụ! Nhấn "Lưu toàn bộ" để hoàn tất.`);
  };

  // Gửi đánh giá QC cho service
  const incompleteJobs = useMemo(() => {
    const list: Array<{ id: number; name: string; status: string }> = [];
    for (const svc of qcData?.services || []) {
      for (const job of svc.jobs || []) {
        if (job.status !== 'COMPLETED' && job.status !== 'PASSED') {
          list.push({ id: job.id, name: job.name, status: job.status });
        }
      }
    }
    return list;
  }, [qcData]);

  const validateAndBuildServiceQc = (service: QcServiceItem, prefixServiceName = false) => {
    const serviceForm = evaluationForms[service.id];
    if (!serviceForm) {
      return { error: `Dịch vụ "${service.name}" chưa có dữ liệu đánh giá` } as const;
    }

    const unsetItem = service.template.items.find((tItem) => {
      const form = serviceForm[tItem.id];
      return !form || form.result === null || form.result === undefined;
    });
    if (unsetItem) {
      return {
        error: prefixServiceName
          ? `Dịch vụ "${service.name}": Vui lòng đánh giá mục "${unsetItem.name}" trước khi lưu toàn bộ`
          : `Vui lòng đánh giá toàn bộ các tiêu chí (mục "${unsetItem.name}" chưa chọn kết quả)`,
      } as const;
    }

    const failWithoutReason = service.template.items.find((tItem) => {
      const form = serviceForm[tItem.id];
      return form?.result === 'FAIL' && !form.reworkDescription?.trim();
    });
    if (failWithoutReason) {
      return {
        error: prefixServiceName
          ? `Dịch vụ "${service.name}": Vui lòng nhập lý do sửa lại cho mục "${failWithoutReason.name}"`
          : `Vui lòng nhập lý do sửa lại cho mục "${failWithoutReason.name}"`,
      } as const;
    }

    const items = service.template.items.map((tItem) => {
      const formData = serviceForm[tItem.id] || {
        itemName: tItem.name,
        result: 'PASS',
        notes: '',
        reworkDescription: '',
      };
      return {
        templateItemId: tItem.id > 0 ? tItem.id : undefined,
        itemName: tItem.name,
        result: formData.result as 'PASS' | 'FAIL',
        notes: formData.notes?.trim() || undefined,
        reworkDescription: formData.result === 'FAIL' ? formData.reworkDescription?.trim() : undefined,
        reworkJobName: formData.result === 'FAIL' ? `[Sửa lại - KCS] ${tItem.name}` : undefined,
      };
    });

    return {
      payload: {
        woServiceId: service.id,
        templateId: service.template.id,
        items,
      },
    } as const;
  };

  const handleSubmitServiceQc = async (service: QcServiceItem) => {
    if (incompleteJobs.length > 0) {
      toast.error(
        `Không thể nghiệm thu chất lượng vì vẫn còn ${incompleteJobs.length} công việc thi công dở dang chưa hoàn thành.`
      );
      return;
    }
    const built = validateAndBuildServiceQc(service, false);
    if ('error' in built) {
      toast.error(built.error || 'Dữ liệu kiểm định chưa hợp lệ');
      return;
    }

    try {
      setActionLoading(true);
      const res = await submitQcEvaluation(workOrder.id, built.payload);

      if (res.success) {
        if (res.data?.overallResult === 'PASS') {
          toast.success(`Nghiệm thu ĐẠT chuẩn cho dịch vụ "${service.name}"`);
        } else {
          toast(
            `Đã ghi nhận ${res.data?.failCount} hạng mục lỗi. Hệ thống đã tự động tạo Job sửa lại (Rework).`,
            { duration: 4000 }
          );
        }
        await Promise.all([fetchQcData(true), refetchWO()]);
      } else {
        toast.error(res.message || 'Lỗi khi lưu kết quả kiểm định');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi lưu kết quả kiểm định');
    } finally {
      setActionLoading(false);
    }
  };

  // Gửi đánh giá QC cho TOÀN BỘ các dịch vụ trong phiếu cùng một lúc
  const handleSubmitAllQc = async () => {
    if (incompleteJobs.length > 0) {
      toast.error(
        `Không thể nghiệm thu chất lượng vì vẫn còn ${incompleteJobs.length} công việc thi công dở dang chưa hoàn thành.`
      );
      return;
    }
    if (!qcData?.services || qcData.services.length === 0) return;

    // 1. Kiểm tra validation & gom payload cho toàn bộ các dịch vụ
    const evaluations = [];
    for (const service of qcData.services) {
      const built = validateAndBuildServiceQc(service, true);
      if ('error' in built) {
        setSelectedServiceId(service.id);
        toast.error(built.error || 'Dữ liệu kiểm định chưa hợp lệ');
        return;
      }
      evaluations.push(built.payload);
    }

    try {
      setActionLoading(true);
      const res = await submitBatchQcEvaluation(workOrder.id, { evaluations });

      if (res.success) {
        if (!res.data?.totalFailCount || res.data.totalFailCount === 0) {
          toast.success(`Nghiệm thu ĐẠT chuẩn cho toàn bộ ${evaluations.length} dịch vụ!`);
        } else {
          toast(
            `Đã lưu kết quả KCS (${res.data.overallPassCount} đạt, ${res.data.totalFailCount} lỗi). Hệ thống đã tự động tạo Job sửa lại (Rework).`,
            { duration: 4500 }
          );
        }
        await Promise.all([fetchQcData(true), refetchWO()]);
      } else {
        toast.error(res.message || 'Lỗi khi lưu kết quả kiểm định');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi lưu kết quả kiểm định');
    } finally {
      setActionLoading(false);
    }
  };

  // Kích hoạt Billing Gate: Yêu cầu lập hóa đơn
  const handleRequestBilling = async () => {
    try {
      setActionLoading(true);
      const res = await requestBilling(workOrder.id);
      if (res.success) {
        toast.success('Đã gửi yêu cầu thanh toán sang quầy Thu ngân thành công!');
        await Promise.all([fetchQcData(true), refetchWO()]);
      } else {
        toast.error(res.message || 'Lỗi khi yêu cầu thanh toán');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi yêu cầu thanh toán');
    } finally {
      setActionLoading(false);
    }
  };

  const activeService = useMemo(() => {
    if (!qcData?.services) return null;
    return qcData.services.find((s) => s.id === selectedServiceId) || qcData.services[0] || null;
  }, [qcData, selectedServiceId]);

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
        <h3 className="text-sm font-bold text-rose-900">Không thể tải dữ liệu kiểm định chất lượng</h3>
        <p className="text-xs text-rose-700 max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => fetchQcData()}
          className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  if (!qcData || qcData.services.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-outline-variant rounded-2xl bg-surface-container-lowest">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
          <span className="material-symbols-outlined text-[32px]">fact_check</span>
        </div>
        <h3 className="text-title-lg font-bold text-on-surface">Chưa có dịch vụ nào để kiểm định QC</h3>
        <p className="text-body-md text-on-surface-variant mt-2 max-w-md">
          Phiếu công việc cần có ít nhất một dịch vụ được lên kế hoạch và hoàn thành trước khi kiểm định chất lượng xuất xưởng.
        </p>
      </div>
    );
  }

  const { stats } = qcData;

  return (
    <div className="space-y-6">
      {/* 1. KPI STATS - Flattened Unified Strip */}
      <div className="bg-[#f8fafc] border border-slate-200/90 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-slate-200/80">
        {/* Stat 1: Tiến độ kiểm định */}
        <div className="lg:pr-4 pb-3 sm:pb-0 border-b sm:border-b-0 border-slate-200/80">
          <div className="flex items-center justify-between text-slate-600 mb-1.5">
            <span className="text-xs font-bold">Tiến độ KCS</span>
            <span className="material-symbols-outlined text-[#0050cd] text-[18px]">verified</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-black text-zinc-900 font-mono tabular-nums">{stats.progressPercent}%</span>
            <span className="text-xs text-slate-500 font-medium tabular-nums">({stats.passedServices}/{stats.totalServices} dịch vụ)</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full mt-2.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ease-out ${
                stats.progressPercent === 100 ? 'bg-emerald-500' : 'bg-[#0050cd]'
              }`}
              style={{ width: `${stats.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Stat 2: Công việc đã nghiệm thu */}
        <div className="lg:px-4 pb-3 sm:pb-0 border-b sm:border-b-0 border-slate-200/80">
          <div className="flex items-center justify-between text-slate-600 mb-1.5">
            <span className="text-xs font-bold">Hạng mục đạt chuẩn</span>
            <span className="material-symbols-outlined text-emerald-600 text-[18px]">check_circle</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-black text-emerald-600 font-mono tabular-nums">{stats.passedJobs}</span>
            <span className="text-xs text-slate-500 font-medium tabular-nums">/ {stats.totalJobs} công việc kỹ thuật</span>
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            Đã đạt chuẩn an toàn &amp; chạy thử
          </p>
        </div>

        {/* Stat 3: Công việc cần làm lại */}
        <div className="lg:px-4 pb-3 sm:pb-0 sm:pt-3 lg:pt-0 border-b sm:border-b-0 sm:border-t lg:border-t-0 border-slate-200/80">
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-bold ${
              stats.reworkJobs > 0 ? 'text-rose-700' : 'text-slate-600'
            }`}>
              Cần làm lại
            </span>
            <span className={`material-symbols-outlined text-[18px] ${
              stats.reworkJobs > 0 ? 'text-rose-600' : 'text-slate-500'
            }`}>
              build_circle
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-xl sm:text-2xl font-black font-mono tabular-nums ${
              stats.reworkJobs > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}>
              {stats.reworkJobs}
            </span>
            <span className="text-xs text-slate-500 font-medium">hạng mục phát hiện lỗi</span>
          </div>
          <p className="text-xs text-slate-600 mt-2 font-medium flex items-center gap-1">
            {stats.reworkJobs > 0 ? (
              <>
                <span className="material-symbols-outlined text-[14px] text-amber-600 shrink-0">warning</span>
                <span>Cần thợ khắc phục trước khi giao xe</span>
              </>
            ) : (
              'Không có lỗi kỹ thuật nào'
            )}
          </p>
        </div>

        {/* Stat 4: Trạng thái chốt cổng xuất xưởng */}
        <div className="lg:pl-4 sm:pt-3 lg:pt-0 sm:border-t lg:border-t-0 border-slate-200/80">
          <div className="flex items-center justify-between text-slate-600 mb-1.5">
            <span className="text-xs font-bold">Cổng nghiệm thu</span>
            <span className="material-symbols-outlined text-amber-600 text-[18px]">door_front</span>
          </div>
          <div>
            {stats.isBillingRequested ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800 font-bold text-xs">
                <span className="material-symbols-outlined text-[14px]">receipt_long</span>
                Đã chuyển thu ngân
              </span>
            ) : stats.canRequestBilling ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Sẵn sàng thanh toán
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs">
                <span className="material-symbols-outlined text-[14px]">hourglass_top</span>
                Đang thi công &amp; KCS
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            {stats.canRequestBilling ? 'Đạt chuẩn 100% để xuất hóa đơn' : 'Cần nghiệm thu đủ các dịch vụ'}
          </p>
        </div>
      </div>

      {/* 2. Billing Gate Notification Banner */}
      {stats.canRequestBilling && !stats.isBillingRequested && !isReadOnly && (
        <div className="sa-enter bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[24px]">verified</span>
            </div>
            <div>
              <h4 className="font-bold text-base text-emerald-950">Toàn bộ dịch vụ đã hoàn tất &amp; Vượt qua kiểm định KCS!</h4>
              <p className="text-xs text-emerald-800 mt-0.5">
                Chất lượng kỹ thuật xe đã đạt 100%. Nhấn nút bên dưới để gửi lệnh sang quầy Thu ngân phát hành hóa đơn.
              </p>
            </div>
          </div>

          <button
            onClick={handleRequestBilling}
            disabled={actionLoading}
            className="sa-press w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            {actionLoading ? 'Đang gửi...' : 'Gửi yêu cầu lập hóa đơn'}
          </button>
        </div>
      )}

      {stats.isBillingRequested && (
        <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 text-purple-900 dark:text-purple-200 rounded-2xl p-4 flex items-center gap-3">
          <span className="material-symbols-outlined text-purple-600 text-[24px]">task_alt</span>
          <div className="text-xs sm:text-sm">
            <span className="font-bold">Hồ sơ đã được nghiệm thu KCS hoàn tất.</span> Đang chờ Thu ngân xử lý thanh toán tại quầy (chế độ chỉ xem).
          </div>
        </div>
      )}

      {isReadOnly && !stats.isBillingRequested && (
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#0050cd] text-[22px]">lock</span>
            <div>
              <span className="font-bold text-slate-900">Chế độ chỉ xem: </span>
              <span className="text-slate-600">
                {['BILLING_REQUESTED', 'FINANCIAL_CLEARED', 'RELEASED', 'CLOSED'].includes(workOrder?.status || '')
                  ? `Phiếu công việc đã hoàn thành giai đoạn kiểm định (${WO_STATUS_META[workOrder?.status || '']?.label || workOrder?.status}). Không thể chỉnh sửa kết quả KCS.`
                  : workOrder?.status === 'CANCELLED'
                  ? 'Phiếu công việc đã bị hủy.'
                  : `Phiếu công việc đang ở trạng thái "${WO_STATUS_META[workOrder?.status || '']?.label || workOrder?.status || 'Chưa xác định'}", chỉ có thể đánh giá KCS khi đang thi công.`}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-xs shrink-0 shadow-2xs">
            {WO_STATUS_META[workOrder?.status || '']?.label || workOrder?.status}
          </span>
        </div>
      )}

      {/* 3. Main Workspace: Service Selector Tabs & Inspection Checklist */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {/* Service Switcher Tabs */}
        <div className="flex items-center gap-2 p-2.5 bg-slate-50/80 border-b border-slate-200/80 overflow-x-auto no-scrollbar">
          {qcData.services.map((service, idx) => {
            const isSelected = selectedServiceId === service.id;
            const isPassed = service.latestQc?.overallResult === 'PASS';
            const hasRework = service.jobs.some(
              (j) => j.status === 'REWORK' || (j.isRework && j.status !== 'PASSED' && j.status !== 'COMPLETED')
            );

            return (
              <button
                key={service.id}
                type="button"
                onClick={() => setSelectedServiceId(service.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#0050cd] shadow-2xs border border-slate-200/90 font-bold'
                    : 'text-slate-600 hover:text-zinc-900 hover:bg-white/60'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums ${
                    isSelected ? 'bg-[#0050cd] text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {idx + 1}
                </span>
                <span>{service.name}</span>

                {isPassed ? (
                  <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">check</span>
                    Đạt
                  </span>
                ) : hasRework ? (
                  <span className="text-xs bg-rose-50 text-rose-700 border border-rose-200/80 font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">build</span>
                    Rework
                  </span>
                ) : (
                  <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200/80 font-bold px-2 py-0.5 rounded-md">
                    Chờ QC
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Service QC Checklist Workspace */}
        {activeService && (
          <div className="p-4 sm:p-5 lg:p-6 space-y-5">
            {/* Header: Service Info & Jobs Summary */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 pb-4 border-b border-slate-200/80">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 flex items-center gap-2">
                  <span>{activeService.name}</span>
                  <span className="text-xs font-normal text-slate-500">
                    ({activeService.template.name})
                  </span>
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-xs text-slate-500 font-medium">Công việc thi công:</span>
                  {activeService.jobs.map((job) => (
                    <span
                      key={job.id}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border ${
                        job.status === 'PASSED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : job.status === 'REWORK'
                          ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {job.status === 'PASSED' ? 'done_all' : job.status === 'REWORK' ? 'handyman' : 'engineering'}
                      </span>
                      {job.name} ({job.technician})
                    </span>
                  ))}
                </div>
              </div>

              {/* Quick Actions & Save at Top */}
              {!isReadOnly && (
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {/* Đánh dấu ĐẠT cho dịch vụ hiện tại */}
                  <button
                    type="button"
                    onClick={() => handleMarkAllPass(activeService)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
                    title="Tất cả các tiêu chí của dịch vụ này đều đạt"
                  >
                    <span className="material-symbols-outlined text-[16px]">done_all</span>
                    <span>Đạt mục này</span>
                  </button>

                  {/* Đánh dấu ĐẠT cho toàn bộ dịch vụ */}
                  {qcData.services.length > 1 && (
                    <button
                      type="button"
                      onClick={handleMarkAllServicesPass}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
                      title={`Đánh dấu ĐẠT cho toàn bộ ${qcData.services.length} dịch vụ trong phiếu`}
                    >
                      <span className="material-symbols-outlined text-[16px]">checklist_rtl</span>
                      <span>Đạt tất cả ({qcData.services.length})</span>
                    </button>
                  )}

                  {/* Lưu dịch vụ này (tùy chọn) */}
                  <button
                    type="button"
                    onClick={() => handleSubmitServiceQc(activeService)}
                    disabled={actionLoading}
                    aria-disabled={incompleteJobs.length > 0}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 border ${
                      incompleteJobs.length > 0
                        ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200 cursor-pointer disabled:opacity-50'
                    }`}
                    title={
                      incompleteJobs.length > 0
                        ? `Còn ${incompleteJobs.length} công việc chưa hoàn thành, chưa thể nghiệm thu`
                        : 'Chỉ lưu kết quả kiểm định của dịch vụ hiện tại'
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]">save</span>
                    <span>Lưu mục này</span>
                  </button>

                  {/* NÚT LƯU TOÀN BỘ KẾT QUẢ KCS */}
                  <button
                    type="button"
                    onClick={handleSubmitAllQc}
                    disabled={actionLoading}
                    aria-disabled={incompleteJobs.length > 0}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs ${
                      incompleteJobs.length > 0
                        ? 'bg-slate-200 text-slate-400 opacity-70 cursor-not-allowed'
                        : 'bg-[#0050cd] hover:bg-[#0866ff] text-white active:scale-95 disabled:opacity-50 cursor-pointer'
                    }`}
                    title={
                      incompleteJobs.length > 0
                        ? `Còn ${incompleteJobs.length} công việc chưa hoàn thành, chưa thể nghiệm thu`
                        : 'Lưu kết quả kiểm định cho toàn bộ các dịch vụ và công việc'
                    }
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {actionLoading ? 'progress_activity' : 'fact_check'}
                    </span>
                    <span>
                      {actionLoading ? 'Đang lưu...' : `Lưu toàn bộ (${qcData.services.length} dịch vụ)`}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Inline notice when save is blocked by incomplete jobs */}
            {!isReadOnly && incompleteJobs.length > 0 && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-amber-600 shrink-0">warning</span>
                  <span>
                    Còn <strong>{incompleteJobs.length} công việc</strong> chưa hoàn thành thi công — chưa thể lưu nghiệm thu KCS cho dịch vụ này.
                  </span>
                </div>
                {setActiveTab && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('job')}
                    className="sa-press px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    Xem hạng mục sửa chữa
                  </button>
                )}
              </div>
            )}

            {/* Checklist Items Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
                <span>Tiêu chuẩn kỹ thuật nghiệm thu ({activeService.template.items.length})</span>
                <span>Kết quả đánh giá</span>
              </div>

              {activeService.template.items.map((item, index) => {
                const serviceForm = evaluationForms[activeService.id] || {};
                const itemState = serviceForm[item.id] || { itemName: item.name, result: null, notes: '', reworkDescription: '' };
                const isPass = itemState.result === 'PASS';
                const isFail = itemState.result === 'FAIL';
                const isUnset = itemState.result === null || itemState.result === undefined;

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isFail
                        ? 'bg-rose-50/40 border-rose-200/90'
                        : isPass
                        ? 'bg-emerald-50/30 border-emerald-200/80'
                        : 'bg-white hover:bg-slate-50/60 border-slate-200/80'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-colors ${
                            isPass
                              ? 'bg-emerald-600 text-white'
                              : isFail
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-sm text-zinc-900 leading-snug">{item.name}</p>
                            {isUnset && (
                              <span className="text-[11px] text-amber-800 font-semibold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80 whitespace-nowrap shrink-0">
                                Chờ đánh giá
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="Ghi chú kỹ thuật (tùy chọn)..."
                            value={itemState.notes || ''}
                            onChange={(e) => handleItemNoteChange(activeService.id, item.id, 'notes', e.target.value)}
                            disabled={isReadOnly}
                            className={`mt-1.5 w-full md:max-w-md text-xs px-3 py-2 rounded-lg border text-zinc-900 placeholder:text-slate-400 ${
                              isReadOnly
                                ? 'bg-slate-100 text-slate-500 cursor-not-allowed border-dashed border-slate-200'
                                : 'bg-white border-slate-200/90 focus:outline-none focus:ring-1 focus:ring-[#0050cd] focus:border-[#0050cd]'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Segmented Buttons: ĐẠT vs KHÔNG ĐẠT */}
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleItemResultChange(activeService.id, item.id, 'PASS')}
                          disabled={isReadOnly}
                          title={isPass ? 'Nhấn lại để hủy chọn ĐẠT' : 'Đánh dấu ĐẠT'}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] whitespace-nowrap rounded-xl text-xs font-bold transition-all ${
                            isPass
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50'
                          } ${isReadOnly ? 'cursor-not-allowed opacity-90' : 'active:scale-95 cursor-pointer'}`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {isPass ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <span>{isPass ? 'ĐÃ ĐẠT' : 'ĐẠT'}</span>
                        </button>

                        {/* Khi ĐẠT rồi thì ẩn các button không đạt theo yêu cầu */}
                        {!isPass && (
                          <button
                            type="button"
                            onClick={() => handleItemResultChange(activeService.id, item.id, 'FAIL')}
                            disabled={isReadOnly}
                            title={isFail ? 'Nhấn lại để hủy chọn' : 'Đánh dấu KHÔNG ĐẠT'}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] whitespace-nowrap rounded-xl text-xs font-bold transition-all ${
                              isFail
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'bg-white text-rose-700 border border-rose-300 hover:bg-rose-50'
                            } ${isReadOnly ? 'cursor-not-allowed opacity-90' : 'active:scale-95 cursor-pointer'}`}
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {isFail ? 'cancel' : 'radio_button_unchecked'}
                            </span>
                            <span>KHÔNG ĐẠT</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Rework Form when FAIL */}
                    {isFail && (
                      <div className="mt-3 pt-3 border-t border-rose-200/80 space-y-2 text-xs">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
                          <span className="inline-flex items-center gap-1 text-rose-700 font-bold shrink-0">
                            <span className="material-symbols-outlined text-[16px]">warning</span>
                            Yêu cầu sửa lại (Rework):
                          </span>
                          <input
                            type="text"
                            placeholder="Mô tả cụ thể nguyên nhân lỗi để thợ kỹ thuật sửa lại (bắt buộc)..."
                            value={itemState.reworkDescription || ''}
                            onChange={(e) =>
                              handleItemNoteChange(activeService.id, item.id, 'reworkDescription', e.target.value)
                            }
                            disabled={isReadOnly}
                            className={`w-full flex-1 px-3 py-1.5 rounded-lg border text-zinc-900 font-medium ${
                              isReadOnly
                                ? 'bg-rose-50 text-rose-900 cursor-not-allowed border-dashed border-rose-200'
                                : 'bg-white border-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500'
                            }`}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Latest QC info if available */}
            {activeService.latestQc && (
              <div className="pt-3 border-t border-slate-200/80 text-xs text-slate-500">
                <span>
                  Lần kiểm định gần nhất: <b className="text-zinc-800">{new Date(activeService.latestQc.createdAt).toLocaleString('vi-VN')}</b> bởi{' '}
                  <b className="text-zinc-800">{activeService.latestQc.inspectorName}</b>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
