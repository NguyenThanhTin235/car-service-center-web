'use client';
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { WorkOrder, saveCheckIn, addServiceToWO, removeServiceFromWO, ServiceTemplateOption } from '@/lib/api/work-order.api';
import { getCachedServiceCatalog } from '@/lib/cache/sa-catalogs';
import toast from 'react-hot-toast';
import EvidenceUploader from './EvidenceUploader';
import VehicleInspectionPanel from './VehicleInspectionPanel';
import ImageLightbox from '@/components/advisor/common/ImageLightbox';
import { useClickOutside } from '@/hooks/useClickOutside';
import { formatVND } from '@/lib/utils/formatters';
import { formatDisplayNotes } from '@/lib/utils/notes';

interface TabCheckinProps {
  workOrder?: WorkOrder;
  refetchWO?: () => void;
  isReadOnly?: boolean;
  setActiveTab?: (tabId: string) => void;
}

const COMMON_COMPLAINTS = [
  'Đèn báo lỗi động cơ',
  'Tiếng kêu lạ dưới gầm',
  'Điều hòa không lạnh',
  'Rò rỉ nhớt',
  'Vô lăng rung lắc',
  'Động cơ quá nhiệt',
  'Phanh không ăn',
  'Móp méo thân xe',
];

export default function TabCheckinInspection({ workOrder, refetchWO, isReadOnly: propIsReadOnly = false, setActiveTab }: TabCheckinProps) {
  const [customerReported, setCustomerReported] = useState<string[]>([]);

  // Danh sách dịch vụ khách hàng yêu cầu: Tổng hợp đầy đủ từ workOrder.services và intake_record.services
  const requestedServices = useMemo(() => {
    const list: Array<{ id: number | string; name: string; category?: string }> = [];
    const seenNames = new Set<string>();

    // 1. Nếu Work Order đã có danh sách dịch vụ (services), đây là dữ liệu thực tế và chuẩn xác nhất
    if (workOrder?.services && workOrder.services.length > 0) {
      for (const s of workOrder.services) {
        const name = (s.name || s.service?.name || 'Dịch vụ').trim();
        const key = name.toLowerCase();
        if (!seenNames.has(key)) {
          seenNames.add(key);
          list.push({
            id: s.id,
            name: name,
            category: s.service?.category?.name,
          });
        }
      }
      return list;
    }

    // 2. Nếu Work Order chưa có services, lấy từ phiếu tiếp nhận intake_record
    if (workOrder?.intake_record?.services && workOrder.intake_record.services.length > 0) {
      for (const s of workOrder.intake_record.services as Array<{
        id: number;
        service?: { name?: string; fixed_price?: number | string; category?: { name?: string } };
      }>) {
        const name = (s.service?.name || s.service?.category?.name || 'Dịch vụ yêu cầu').trim();
        const key = name.toLowerCase();
        if (!seenNames.has(key)) {
          seenNames.add(key);
          list.push({
            id: s.id,
            name: name,
            category: s.service?.category?.name,
          });
        }
      }
    }

    return list;
  }, [workOrder]);

  // Chi phí ước tính động (thay thế hardcode)
  const estimatedCostText = useMemo(() => {
    if (!workOrder) return 'Chờ báo giá';
    let total = 0;
    let hasPrice = false;

    // 1. Tính từ workOrder.services
    if (workOrder.services && workOrder.services.length > 0) {
      for (const svc of workOrder.services) {
        if (svc.service?.fixed_price) {
          total += Number(svc.service.fixed_price);
          hasPrice = true;
        }
        if (svc.jobs && svc.jobs.length > 0) {
          for (const job of svc.jobs) {
            if (job.parts && job.parts.length > 0) {
              for (const p of job.parts) {
                const partObj = p as { unit_price?: number | string; quantity?: number | string; item?: { selling_price?: number | string } };
                const price = Number(partObj.unit_price || partObj.item?.selling_price || 0);
                const qty = Number(partObj.quantity || 1);
                if (price > 0) {
                  total += price * qty;
                  hasPrice = true;
                }
              }
            }
          }
        }
      }
    }

    // 2. Tính từ intake_record.services nếu chưa có wo.services
    if (!hasPrice && workOrder.intake_record?.services) {
      for (const s of workOrder.intake_record.services as Array<{ service?: { fixed_price?: number | string } }>) {
        if (s.service?.fixed_price) {
          total += Number(s.service.fixed_price);
          hasPrice = true;
        }
      }
    }

    if (hasPrice && total > 0) {
      return formatVND(total);
    }

    return 'Chờ báo giá';
  }, [workOrder]);

  // Thời gian dự kiến hoàn thành động (thay thế hardcode)
  const expectedCompletionText = useMemo(() => {
    if (!workOrder) return 'Dự kiến trong ngày';

    // 1. Ưu tiên từ lịch hẹn
    if (workOrder.appointment?.scheduled_date) {
      try {
        const d = new Date(workOrder.appointment.scheduled_date);
        let timePart = '';
        if (workOrder.appointment.scheduled_time) {
          const rawTime = String(workOrder.appointment.scheduled_time);
          if (rawTime.includes('T')) {
            const timeDate = new Date(rawTime);
            timePart = ` ${timeDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
          } else {
            timePart = ` ${rawTime.slice(0, 5)}`;
          }
        }
        return `${d.toLocaleDateString('vi-VN')}${timePart}`;
      } catch {
        return workOrder.appointment.scheduled_date;
      }
    }

    // 2. Lấy từ ngày tiếp nhận / check-in
    const baseDate = workOrder.check_in?.created_at || workOrder.created_at;
    if (baseDate) {
      try {
        const d = new Date(baseDate);
        return `${d.toLocaleDateString('vi-VN')} (Dự kiến trong ngày)`;
      } catch {
        return 'Dự kiến trong ngày';
      }
    }

    return 'Dự kiến trong ngày';
  }, [workOrder]);

  const toggleCustomerReported = (type: string) => {
    if (!type.trim()) return;
    setCustomerReported(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const [isAddingComplaint, setIsAddingComplaint] = useState(false);
  const [complaintSearch, setComplaintSearch] = useState('');
  const complaintDropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(
    complaintDropdownRef,
    () => {
      setIsAddingComplaint(false);
      setComplaintSearch('');
    },
    isAddingComplaint
  );

  // Add/Remove Service state
  const [isAdding, setIsAdding] = useState(false);
  const [catalog, setCatalog] = useState<ServiceTemplateOption[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [submittingService, setSubmittingService] = useState(false);
  const [removingServiceId, setRemovingServiceId] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const data = await getCachedServiceCatalog();
      setCatalog(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Không thể tải danh mục dịch vụ');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  // Load catalog when dropdown opens
  useEffect(() => {
    if (isAdding && catalog.length === 0) {
      void Promise.resolve().then(() => loadCatalog());
    }
  }, [isAdding, catalog.length, loadCatalog]);

  useClickOutside(
    dropdownRef,
    () => {
      setIsAdding(false);
      setSearchTerm('');
    },
    isAdding
  );

  const handleAddService = async (templateId: number) => {
    if (!workOrder || submittingService) return;
    try {
      setSubmittingService(true);
      const res = await addServiceToWO(workOrder.id, templateId);
      if (res.success) {
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi thêm dịch vụ');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi khi thêm dịch vụ');
    } finally {
      setSubmittingService(false);
    }
  };

  const handleRemoveService = async (woServiceId: number) => {
    if (!workOrder || removingServiceId) return;
    try {
      setRemovingServiceId(woServiceId);
      const res = await removeServiceFromWO(workOrder.id, woServiceId);
      if (res.success) {
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi xóa dịch vụ');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi khi xóa dịch vụ');
    } finally {
      setRemovingServiceId(null);
    }
  };

  const deferredSearchTerm = useDeferredValue(searchTerm);
  const filteredCatalog = useMemo(() => {
    if (!isAdding) return [];
    const existingSet = new Set(
      (workOrder?.services || [])
        .map((s) => s.service_id)
        .filter((id): id is number => id !== null)
    );
    const q = deferredSearchTerm.toLowerCase();
    return catalog.filter((t) => !existingSet.has(t.id) && t.name.toLowerCase().includes(q));
  }, [isAdding, catalog, workOrder?.services, deferredSearchTerm]);

  // Form state for Check-in
  const [mileage, setMileage] = useState<string>('');
  const [fuelLevel, setFuelLevel] = useState<'EMPTY' | 'QUARTER' | 'HALF' | 'THREE_QUARTER' | 'FULL'>('EMPTY');
  const [complaint, setComplaint] = useState<string>('');
  const [exteriorCondition, setExteriorCondition] = useState<string>('');
  const [belongings, setBelongings] = useState<string>('');
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<{ mileage?: string; exteriorCondition?: string }>({});
  const mileageInputRef = useRef<HTMLInputElement>(null);
  const exteriorInputRef = useRef<HTMLTextAreaElement>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(!workOrder?.check_in);

  const resetCheckInFields = (wo?: WorkOrder) => {
    if (wo?.check_in) {
      const ci = wo.check_in;
      setMileage((ci.mileage ?? '').toString());
      setFuelLevel(ci.fuel_level);
      setExteriorCondition(ci.exterior_condition);
      setBelongings(ci.belongings || '');
      setEvidenceUrls(ci.evidence_urls || []);

      try {
        const parsed = JSON.parse(ci.complaint);
        setCustomerReported(Array.isArray(parsed.tags) ? parsed.tags : []);
        setComplaint(parsed.notes || '');
      } catch {
        setCustomerReported([]);
        setComplaint(ci.complaint || '');
      }
    } else {
      setMileage('');
      setFuelLevel('EMPTY');
      setExteriorCondition('');
      setBelongings('');
      setEvidenceUrls([]);
      setCustomerReported([]);
      setComplaint(wo?.intake_record?.notes || '');
    }
  };

  // Initialize from workOrder if check_in exists
  useEffect(() => {
    queueMicrotask(() => {
      resetCheckInFields(workOrder);
      if (workOrder?.check_in) {
        // If it's already confirmed or pending confirmation, show read-only view by default
        if (workOrder.check_in.status === 'CONFIRMED' || workOrder.check_in.status === 'PENDING_CONFIRMATION') {
          setIsEditing(false);
        }
      } else if (workOrder?.intake_record?.notes) {
        setIsEditing(true);
      }
    });
  }, [workOrder]);

  const handleCancelEdit = () => {
    resetCheckInFields(workOrder);
    if (workOrder?.check_in) {
      setIsEditing(false);
    }
  };

  const fuelOptions = [
    { value: 'EMPTY', label: 'E', percentage: 0 },
    { value: 'QUARTER', label: '1/4', percentage: 25 },
    { value: 'HALF', label: '1/2', percentage: 50 },
    { value: 'THREE_QUARTER', label: '3/4', percentage: 75 },
    { value: 'FULL', label: 'F', percentage: 100 },
  ] as const;

  const handleSave = async () => {
    if (!workOrder) return;
    
    // Validation with friendly inline errors & scrollIntoView focus
    const nextErrors: { mileage?: string; exteriorCondition?: string } = {};
    const mil = parseInt(mileage);
    if (isNaN(mil) || mil < 0) {
      nextErrors.mileage = 'Thiếu số ODO hợp lệ → Vui lòng nhập số km hiện tại (số nguyên ≥ 0, ví dụ: 45000).';
    }
    const finalComplaint = JSON.stringify({
      tags: customerReported,
      notes: complaint.trim()
    });

    if (!exteriorCondition.trim()) {
      nextErrors.exteriorCondition = 'Thiếu mô tả ngoại thất → Vui lòng ghi nhận tình trạng thân vỏ, vết xước hoặc nhập "Bình thường".';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (nextErrors.mileage) {
        mileageInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        mileageInputRef.current?.focus();
        toast.error('Vui lòng nhập số ODO (km) hợp lệ trước khi lưu.');
      } else if (nextErrors.exteriorCondition) {
        exteriorInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        exteriorInputRef.current?.focus();
        toast.error('Vui lòng ghi nhận tình trạng ngoại thất trước khi lưu.');
      }
      return;
    }

    setFieldErrors({});

    try {
      setIsSaving(true);
      const res = await saveCheckIn(workOrder.id, {
        mileage: mil,
        fuel_level: fuelLevel,
        complaint: finalComplaint,
        exterior_condition: exteriorCondition.trim(),
        belongings: belongings.trim() || null,
        evidence_urls: evidenceUrls.length > 0 ? evidenceUrls : null
      });

      if (res.success) {
        toast.success('Lưu ghi nhận tình trạng xe thành công');
        setIsEditing(false);
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi lưu');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi hệ thống');
    } finally {
      setIsSaving(false);
    }
  };

  // Khách hàng chỉ xác nhận 1 lần khi duyệt báo giá -> Sau khi duyệt báo giá sẽ khóa thông tin tiếp nhận
  const isCustomerApproved = ['APPROVED', 'IN_PROGRESS', 'BILLING_REQUESTED', 'FINANCIAL_CLEARED', 'RELEASED', 'CLOSED'].includes(workOrder?.status || '');
  const isCancelled = workOrder?.status === 'CANCELLED';
  const isReadOnly = propIsReadOnly || !isEditing || isCustomerApproved || isCancelled;
  const showRejectReason = workOrder?.check_in?.status === 'REJECTED' || workOrder?.check_in?.status === 'REVISION_REQUIRED';

  return (
    <div className="flex flex-col gap-6">
      {showRejectReason && (
        <div className="bg-error-container border border-error text-on-error-container p-4 rounded-2xl flex items-start gap-3 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">warning</span>
          <div>
            <strong className="block text-label-md">Khách hàng từ chối / Yêu cầu sửa đổi</strong>
            <p className="text-body-sm">{workOrder.check_in?.rejection_reason}</p>
          </div>
        </div>
      )}

      {/* Pill Selectors (Chỉ hiển thị khi đang chỉnh sửa) */}
      {!isReadOnly && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
          {/* Job Request / Type (Dynamic Services) */}
          <div>
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3">YÊU CẦU / LOẠI CÔNG VIỆC</h3>
            <div className="flex flex-wrap gap-2 items-center">
              {workOrder?.services?.map(svc => {
                const hasApprovedQuotation =
                  ((workOrder as { quotations?: Array<{ status: string }> })?.quotations)?.some(
                    (q) => q.status === 'APPROVED'
                  ) ?? false;
                const isServiceDeleteLocked =
                  isCustomerApproved ||
                  hasApprovedQuotation ||
                  svc.status === 'IN_PROGRESS' ||
                  (svc.jobs?.some((j: { status: string }) => j.status === 'IN_PROGRESS') ?? false);

                return (
                <div key={svc.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-surface-container-high border-outline text-on-surface text-body-sm font-medium transition-colors hover:bg-surface-container-highest">
                  <span className="material-symbols-outlined text-[16px] text-primary">build</span>
                  {svc.name}
                  {!isReadOnly && (
                    <button
                      onClick={() => {
                        if (isServiceDeleteLocked) {
                          toast.error('Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện.');
                          return;
                        }
                        handleRemoveService(svc.id);
                      }}
                      disabled={removingServiceId === svc.id}
                      aria-disabled={isServiceDeleteLocked}
                      className={`flex items-center justify-center transition-colors disabled:opacity-50 ml-1 ${
                        isServiceDeleteLocked
                          ? 'text-slate-300 opacity-60 cursor-not-allowed'
                          : 'text-on-surface-variant hover:text-error'
                      }`}
                      title={
                        isServiceDeleteLocked
                          ? 'Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện.'
                          : 'Xóa dịch vụ'
                      }
                    >
                      <span className="material-symbols-outlined text-[16px]">{removingServiceId === svc.id ? 'progress_activity' : 'close'}</span>
                    </button>
                  )}
                </div>
                );
              })}
              
              {!isReadOnly && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-primary text-primary text-body-sm font-medium hover:bg-primary/5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span> Thêm dịch vụ
                  </button>

                  {/* Dropdown Catalog */}
                  {isAdding && (
                    <div className="sa-tab-enter absolute left-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] sm:w-80 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant z-50 overflow-hidden">
                      <div className="p-3 border-b border-outline-variant/40">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
                          <input
                            type="text"
                            placeholder="Tìm dịch vụ..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 text-body-sm bg-surface-container-low border border-outline-variant rounded-lg focus:outline-none focus:border-primary transition-colors"
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto styled-scrollbar">
                        {loadingCatalog ? (
                          <div className="p-6 text-center text-on-surface-variant text-body-sm flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span> Đang tải...
                          </div>
                        ) : filteredCatalog.length > 0 ? (
                          <ul className="py-1">
                            {filteredCatalog.map((template) => (
                              <li key={template.id}>
                                <button
                                  onClick={() => handleAddService(template.id)}
                                  disabled={submittingService}
                                  className="w-full text-left px-4 py-3 hover:bg-surface-container-low focus:bg-surface-container-low outline-none transition-colors disabled:opacity-50"
                                >
                                  <span className="font-medium text-body-sm text-on-surface block truncate">{template.name}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="p-6 text-center text-on-surface-variant text-body-sm">Không tìm thấy dịch vụ phù hợp</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {workOrder?.services?.length === 0 && isReadOnly && (
                <span className="text-body-sm text-outline italic">Không có dịch vụ nào được chọn</span>
              )}
            </div>
          </div>

          {/* Customer Reported (Dynamic Tags) */}
          <div>
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3">KHÁCH HÀNG BÁO</h3>
            <div className="flex flex-wrap gap-2 items-center">
              {customerReported.map(cr => (
                <div key={cr} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-surface-container-high border-outline text-on-surface text-body-sm font-medium transition-colors hover:bg-surface-container-highest">
                  <span className="material-symbols-outlined text-[16px] text-primary">chat</span>
                  {cr}
                  {!isReadOnly && (
                    <button
                      onClick={() => toggleCustomerReported(cr)}
                      className="flex items-center justify-center text-on-surface-variant hover:text-error transition-colors ml-1"
                      title="Xóa"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                </div>
              ))}
              
              {!isReadOnly && (
                <div className="relative" ref={complaintDropdownRef}>
                  <button
                    onClick={() => setIsAddingComplaint(!isAddingComplaint)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-primary text-primary text-body-sm font-medium hover:bg-primary/5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span> Thêm báo lỗi
                  </button>

                  {/* Dropdown Catalog */}
                  {isAddingComplaint && (
                    <div className="sa-tab-enter absolute left-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] sm:w-80 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant z-50 overflow-hidden">
                      <div className="p-3 border-b border-outline-variant/40">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Gõ để tìm hoặc thêm mới..."
                            value={complaintSearch}
                            onChange={(e) => setComplaintSearch(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && complaintSearch.trim()) {
                                toggleCustomerReported(complaintSearch.trim());
                                setComplaintSearch('');
                              }
                            }}
                            className="flex-1 px-3 py-2 text-body-sm bg-surface-container-low border border-outline-variant rounded-lg focus:outline-none focus:border-primary transition-colors"
                            autoFocus
                          />
                          <button 
                            onClick={() => {
                              if (complaintSearch.trim()) {
                                toggleCustomerReported(complaintSearch.trim());
                                setComplaintSearch('');
                              }
                            }}
                            className="bg-primary text-white px-3 py-2 rounded-lg text-label-sm font-bold hover:bg-primary/90 transition-colors"
                          >
                            Thêm
                          </button>
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto styled-scrollbar">
                        {COMMON_COMPLAINTS.filter(c => !customerReported.includes(c) && c.toLowerCase().includes(complaintSearch.toLowerCase())).length > 0 ? (
                          <ul className="py-1">
                            {COMMON_COMPLAINTS.filter(c => !customerReported.includes(c) && c.toLowerCase().includes(complaintSearch.toLowerCase())).map((c) => (
                              <li key={c}>
                                <button
                                  onClick={() => {
                                    toggleCustomerReported(c);
                                    setComplaintSearch('');
                                  }}
                                  className="w-full text-left px-4 py-3 hover:bg-surface-container-low focus:bg-surface-container-low outline-none transition-colors"
                                >
                                  <span className="font-medium text-body-sm text-on-surface block truncate">{c}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="p-6 text-center text-on-surface-variant text-body-sm">
                            {complaintSearch ? 'Nhấn Thêm để tạo lỗi mới' : 'Tất cả lỗi phổ biến đã được thêm'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {customerReported.length === 0 && isReadOnly && (
                <span className="text-body-sm text-outline italic">Không có ghi nhận</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Vehicle Condition At Check-in */}
      <div className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-2 bg-[#f2f4f8]/60">
          <h3 className="text-xs font-extrabold text-zinc-800 uppercase tracking-wider">TÌNH TRẠNG XE LÚC TIẾP NHẬN</h3>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {workOrder?.check_in && !isCustomerApproved && !isCancelled && !isEditing && !propIsReadOnly && (
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 text-[#0050cd] hover:bg-blue-50 px-3 py-1.5 rounded-full text-xs font-bold transition-colors border border-blue-200"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                Sửa thông tin
              </button>
            )}
            {workOrder?.check_in && (
              <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                isCustomerApproved
                  ? 'bg-emerald-100 text-emerald-800'
                  : isCancelled
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {isCustomerApproved ? 'Đã khóa (Khách đã duyệt báo giá)' : isCancelled ? 'Đã khóa (Lệnh đã hủy)' : 'Có thể chỉnh sửa (Chưa duyệt báo giá)'}
              </span>
            )}
          </div>
        </div>
        <div className="p-4 sm:p-6">
          {isReadOnly ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
              <div className="md:col-span-2 flex flex-col gap-3 mb-2">
                {requestedServices.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-body-sm text-on-surface-variant font-medium min-w-[120px]">Yêu cầu dịch vụ:</span>
                    {requestedServices.map((s, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0050cd] text-xs font-bold">
                        <span className="material-symbols-outlined text-[14px]">check</span>
                        <span>{s.name}</span>
                        {s.category && s.category.toLowerCase() !== s.name.toLowerCase() && (
                          <span className="text-[11px] opacity-75 font-normal">({s.category})</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {customerReported.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-body-sm text-on-surface-variant font-medium min-w-[120px]">Khách hàng báo:</span>
                    {customerReported.map(t => (
                      <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-zinc-800 text-xs font-semibold">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {requestedServices.length === 0 && customerReported.length === 0 && (
                  <span className="text-body-sm text-outline italic">Không có ghi nhận yêu cầu / báo lỗi.</span>
                )}
              </div>
              
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-center">
                  <span className="text-body-sm text-on-surface-variant">Số ODO</span>
                  <span className="text-body-sm font-bold font-mono tabular-nums">{mileage ? `${parseInt(mileage).toLocaleString()} km` : ''}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-start">
                  <span className="text-body-sm text-on-surface-variant">Tài sản để trên xe</span>
                  <span className="text-body-sm font-medium">{belongings || 'Không có'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-start">
                  <span className="text-body-sm text-on-surface-variant">Chi phí ước tính</span>
                  <span className="text-body-sm text-[#0050cd] font-bold font-mono tabular-nums">{estimatedCostText}</span>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-center">
                  <span className="text-body-sm text-on-surface-variant">Mức nhiên liệu</span>
                  <div className="flex items-center gap-2">
                    <div className="w-full max-w-[192px] h-6 bg-gradient-to-r from-[#F6D2CA] via-[#F3E7B7] to-[#D5E9D4] rounded-md overflow-hidden flex relative shadow-sm border border-black/10">
                      <div className="flex-1 border-r border-black/10 flex items-center justify-center text-[11px] font-bold font-mono text-slate-800 z-10">E</div>
                      <div className="flex-1 border-r border-black/10 flex items-center justify-center text-[11px] font-bold font-mono text-slate-800 z-10">25</div>
                      <div className="flex-1 border-r border-black/10 flex items-center justify-center text-[11px] font-bold font-mono text-slate-800 z-10">50</div>
                      <div className="flex-1 border-r border-black/10 flex items-center justify-center text-[11px] font-bold font-mono text-slate-800 z-10">75</div>
                      <div className="flex-1 flex items-center justify-center text-[11px] font-bold font-mono text-slate-800 z-10">F</div>
                      <div className="absolute top-[10%] h-[80%] w-1.5 rounded-full bg-[#0c2340] shadow-sm z-20" style={{ left: `calc(${fuelOptions.find(o => o.value === fuelLevel)?.percentage ?? 0}% - 3px)` }}></div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-start">
                  <span className="text-body-sm text-on-surface-variant">Ghi chú</span>
                  <span className="text-body-sm font-medium whitespace-pre-wrap">
                    {formatDisplayNotes(workOrder?.intake_record?.notes || complaint) || 'Không có ghi chú.'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-start">
                  <span className="text-body-sm text-on-surface-variant">Dự kiến xong</span>
                  <span className="text-body-sm font-medium">{expectedCompletionText}</span>
                </div>
              </div>

              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1 sm:gap-4 items-start pt-4 border-t border-slate-100">
                <span className="text-body-sm text-on-surface-variant">Ngoại thất</span>
                <span className="text-body-sm font-medium whitespace-pre-wrap">{exteriorCondition}</span>
              </div>
              
              {evidenceUrls.length > 0 && (
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2 sm:gap-4 items-start">
                  <span className="text-body-sm text-on-surface-variant">Hình ảnh</span>
                  <div className="flex gap-2 flex-wrap">
                    {evidenceUrls.map((url, idx) => (
                      <Image
                        key={idx}
                        unoptimized
                        src={url}
                        alt="Evidence"
                        width={64}
                        height={64}
                        className="w-16 h-16 object-cover rounded-xl border border-outline-variant cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => setPreviewImage(url)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
              {/* Phàn nàn / Yêu cầu (Từ Lễ tân) */}
              <div className="md:col-span-2">
                <label className="block text-body-sm text-on-surface-variant mb-1">
                  Yêu cầu &amp; triệu chứng khách báo (Lễ tân ghi nhận)
                </label>
                <div className="w-full px-3.5 py-3 bg-[#f2f4f8] rounded-xl text-body-md text-slate-600 italic whitespace-pre-wrap">
                  {formatDisplayNotes(workOrder?.intake_record?.notes || complaint) || 'Không có ghi chú từ bộ phận tiếp nhận.'}
                </div>
              </div>

              {/* Số KM */}
              <div>
                <label className="block text-body-sm text-on-surface-variant mb-1">Số ODO (km) hiện tại <span className="text-error">*</span></label>
                <input
                  ref={mileageInputRef}
                  type="number"
                  value={mileage}
                  onChange={e => {
                    setMileage(e.target.value);
                    if (fieldErrors.mileage) {
                      setFieldErrors(prev => ({ ...prev, mileage: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.mileage)}
                  className={`w-full px-3.5 py-2.5 bg-[#f2f4f8] border rounded-xl text-body-md focus:bg-white outline-none ${
                    fieldErrors.mileage
                      ? 'border-rose-400 focus:border-rose-500 ring-1 ring-rose-200'
                      : 'border-slate-200 focus:border-[#0050cd]'
                  }`}
                  placeholder="VD: 45000"
                />
                {fieldErrors.mileage && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700 flex items-start gap-1">
                    <span className="material-symbols-outlined text-[15px] shrink-0 mt-0.5">error</span>
                    <span>{fieldErrors.mileage}</span>
                  </p>
                )}
              </div>
              
              {/* Mức Nhiên Liệu */}
              <div>
                <label className="block text-body-sm text-on-surface-variant mb-1">Mức nhiên liệu <span className="text-error">*</span></label>
                <div className="flex gap-2">
                  {fuelOptions.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFuelLevel(opt.value)}
                      className={`flex-1 py-2.5 border rounded-xl text-body-sm font-bold transition-colors ${fuelLevel === opt.value ? 'bg-[#0050cd] text-white border-[#0050cd]' : 'bg-[#f2f4f8] border-transparent text-slate-600 hover:bg-slate-200'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tài sản đi kèm */}
              <div className="md:col-span-2">
                <label className="block text-body-sm text-on-surface-variant mb-1">Tài sản đi kèm / Ghi chú khác</label>
                <input
                  type="text"
                  value={belongings}
                  onChange={e => setBelongings(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#f2f4f8] border border-slate-200 rounded-xl text-body-md focus:border-[#0050cd] focus:bg-white outline-none"
                  placeholder="VD: USB, Thẻ từ, Kính râm..."
                />
              </div>

              {/* Tình trạng ngoại thất */}
              <div className="md:col-span-2">
                <label className="block text-body-sm text-on-surface-variant mb-1">Tình trạng ngoại thất <span className="text-error">*</span></label>
                <textarea
                  ref={exteriorInputRef}
                  value={exteriorCondition}
                  onChange={e => {
                    setExteriorCondition(e.target.value);
                    if (fieldErrors.exteriorCondition) {
                      setFieldErrors(prev => ({ ...prev, exteriorCondition: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.exteriorCondition)}
                  rows={3}
                  className={`w-full px-3.5 py-2.5 bg-[#f2f4f8] border rounded-xl text-body-md focus:bg-white outline-none ${
                    fieldErrors.exteriorCondition
                      ? 'border-rose-400 focus:border-rose-500 ring-1 ring-rose-200'
                      : 'border-slate-200 focus:border-[#0050cd]'
                  }`}
                  placeholder="Ghi nhận các vết xước, móp méo hiển nhiên..."
                />
                {fieldErrors.exteriorCondition && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700 flex items-start gap-1">
                    <span className="material-symbols-outlined text-[15px] shrink-0 mt-0.5">error</span>
                    <span>{fieldErrors.exteriorCondition}</span>
                  </p>
                )}
              </div>
              
              {/* Hình ảnh minh chứng (collapsible trên Tablet để gọn form) */}
              <details open={evidenceUrls.length > 0} className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <summary className="cursor-pointer text-body-sm font-semibold text-slate-700 flex items-center justify-between select-none">
                  <span>Hình ảnh minh chứng ({evidenceUrls.length} ảnh — tùy chọn)</span>
                  <span className="material-symbols-outlined text-[18px] text-slate-500">expand_more</span>
                </summary>
                <div className="mt-3">
                  <EvidenceUploader 
                    images={evidenceUrls} 
                    onChange={setEvidenceUrls} 
                    readOnly={isReadOnly} 
                  />
                </div>
              </details>

              {!isReadOnly && (
                <div className="md:col-span-2 flex flex-wrap justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                    className="sa-press px-4 py-2.5 rounded-xl font-bold text-xs border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Hủy chỉnh sửa
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="sa-press bg-[#0050cd] hover:bg-[#0866ff] text-white px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> : <span className="material-symbols-outlined text-[18px]">save</span>}
                    Lưu biên bản tiếp nhận
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Vehicle Inspection Interactive Diagram (UC-33) */}
      {workOrder && (
        <VehicleInspectionPanel
          workOrder={workOrder}
          refetchWO={refetchWO}
          isReadOnly={propIsReadOnly || isCustomerApproved || isCancelled}
        />
      )}

      {/* Next-Step Lifecycle CTA */}
      {setActiveTab && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-slate-900">Bước tiếp theo:</span> Chuyển sang lập hạng mục sửa chữa và phân công kỹ thuật viên.
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('job')}
            className="sa-press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0c2340] hover:bg-[#0050cd] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <span>Tiếp tục: Lập hạng mục sửa chữa</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      {/* Image Preview Modal */}
      <ImageLightbox
        src={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
