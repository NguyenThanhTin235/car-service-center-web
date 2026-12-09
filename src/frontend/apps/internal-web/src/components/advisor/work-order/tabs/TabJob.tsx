'use client';

import React, { useState, useEffect, useRef, useMemo, useDeferredValue } from 'react';
import {
  WorkOrder,
  WoService,
  WoJob,
  ServiceTemplateOption,
  addServiceToWO,
  removeServiceFromWO,
  updateManualJob,
  deleteJob,
  reorderJobs,
  updateJobStatus,
} from '@/lib/api/work-order.api';
import type { EmployeeData } from '@/lib/api/employees';
import { getCachedServiceCatalog, getCachedActiveTechnicians } from '@/lib/cache/sa-catalogs';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';

const AIJobPlannerModal = dynamic(() => import('../modals/AIJobPlannerModal'), { ssr: false });
const CreateDispatchJobModal = dynamic(() => import('../modals/CreateDispatchJobModal'), { ssr: false });
const AddPartModal = dynamic(() => import('../modals/AddPartModal'), { ssr: false });
const CompleteJobPartsModal = dynamic(() => import('../modals/CompleteJobPartsModal'), { ssr: false });

interface TabJobProps {
  workOrder?: WorkOrder;
  refetchWO?: () => void;
  isReadOnly?: boolean;
  setActiveTab?: (tabId: string) => void;
}

export type ServiceDerivedStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'PASSED' | 'REWORK';

const SERVICE_STATUS_MAP: Record<ServiceDerivedStatus, { label: string; color: string; bg: string; icon: string }> = {
  PENDING: { label: 'Chờ xử lý', color: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', icon: 'schedule' },
  IN_PROGRESS: { label: 'Đang thực hiện', color: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', icon: 'autorenew' },
  COMPLETED: { label: 'Hoàn thành thi công', color: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: 'check_circle' },
  REWORK: { label: 'Cần làm lại', color: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-500/10 border-rose-500/20', icon: 'refresh' },
  PASSED: { label: 'Đạt KCS', color: 'text-purple-700 dark:text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20', icon: 'verified' },
};

const JOB_STATUS_META: Record<string, { label: string; bg: string; text: string; icon: string }> = {
  COMPLETED: { label: 'Đã hoàn thành', bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-400', icon: 'check_circle' },
  IN_PROGRESS: { label: 'Đang làm', bg: 'bg-blue-500/10 border-blue-500/20', text: 'text-blue-700 dark:text-blue-400', icon: 'timelapse' },
  REWORK: { label: 'Cần làm lại', bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-700 dark:text-amber-400', icon: 'refresh' },
  PASSED: { label: 'Đạt KĐ', bg: 'bg-purple-500/10 border-purple-500/20', text: 'text-purple-700 dark:text-purple-400', icon: 'verified' },
};

const getJobStatusInfo = (job: WoJob, currentEmployeeId: number | null) => {
  if (JOB_STATUS_META[job.status]) return JOB_STATUS_META[job.status];
  if (currentEmployeeId) {
    return {
      label: 'Đã phân công',
      bg: 'bg-primary/10 border-primary/20',
      text: 'text-primary',
      icon: 'how_to_reg',
    };
  }
  return {
    label: 'Chờ điều phối',
    bg: 'bg-surface-container border-outline-variant/60',
    text: 'text-on-surface-variant',
    icon: 'pending',
  };
};

const PRICING_TYPE_MAP: Record<string, string> = {
  FIXED: 'Trọn gói',
  VEHICLE_SIZE: 'Theo cỡ xe',
  LABOUR_PARTS: 'Công & Phụ tùng',
};

// Hàm lấy chữ cái đầu của tên KTV (VD: "Nguyễn Văn A" -> "NA")
const getInitials = (name?: string | null) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const JOB_STATUS_OPTIONS = [
  { value: 'PLANNED', label: 'Chờ thực hiện' },
  { value: 'IN_PROGRESS', label: 'Đang làm' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'REWORK', label: 'Cần làm lại' },
  { value: 'PASSED', label: 'Đạt KĐ' },
] as const;

const ALLOWED_JOB_STATUS_TRANSITIONS: Record<string, string[]> = {
  PLANNED: ['PLANNED', 'IN_PROGRESS', 'COMPLETED'],
  IN_PROGRESS: ['IN_PROGRESS', 'COMPLETED'],
  COMPLETED: ['COMPLETED', 'REWORK', 'PASSED'],
  REWORK: ['REWORK', 'IN_PROGRESS', 'COMPLETED'],
  PASSED: ['PASSED'],
};

export default function TabJob({ workOrder, refetchWO, isReadOnly = false, setActiveTab }: TabJobProps) {
  const services = useMemo(() => workOrder?.services || [], [workOrder?.services]);
  const isWOClosed = isReadOnly || ['CLOSED', 'CANCELLED', 'RELEASED'].includes(workOrder?.status || '');
  const isExecutionActive = workOrder?.status === 'IN_PROGRESS';
  const isApprovedOrBeyond = [
    'APPROVED',
    'IN_PROGRESS',
    'BILLING_REQUESTED',
    'FINANCIAL_CLEARED',
    'RELEASED',
    'CLOSED',
  ].includes(workOrder?.status || '');
  const hasApprovedQuotation =
    ((workOrder as { quotations?: Array<{ status: string }> })?.quotations)?.some(
      (q) => q.status === 'APPROVED'
    ) ?? false;

  // Lọc các lỗi chưa được liên kết với bất kỳ công việc nào
  const unlinkedFindings = useMemo(() => {
    const allFindings = workOrder?.inspections?.flatMap((i) => i.findings) || [];
    return allFindings.filter((f) => !f.job_findings || f.job_findings.length === 0);
  }, [workOrder?.inspections]);

  const [dispatchFinding, setDispatchFinding] = useState<Record<string, unknown> | null>(null);

  // Trạng thái thu gọn/mở rộng từng Hạng mục
  const [expandedServiceIds, setExpandedServiceIds] = useState<Set<number>>(new Set());

  // Tìm kiếm theo tên hạng mục hoặc công việc
  const [filterQuery, setFilterQuery] = useState('');
  const deferredFilterQuery = useDeferredValue(filterQuery);

  // Tự động mở rộng tất cả các hạng mục khi mới load dữ liệu
  useEffect(() => {
    if (services.length > 0) {
      queueMicrotask(() => {
        setExpandedServiceIds(new Set(services.map((s) => s.id)));
      });
    }
  }, [services]);

  const toggleExpand = (serviceId: number) => {
    setExpandedServiceIds((prev) => {
      const next = new Set(prev);
      if (next.has(serviceId)) {
        next.delete(serviceId);
      } else {
        next.add(serviceId);
      }
      return next;
    });
  };

  const expandAll = () => setExpandedServiceIds(new Set(services.map((s) => s.id)));
  const collapseAll = () => setExpandedServiceIds(new Set());

  // Thêm dịch vụ thủ công từ catalog
  const [isAdding, setIsAdding] = useState(false);
  const [catalog, setCatalog] = useState<ServiceTemplateOption[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [submitting, setSubmitting] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Modal AI Job Planner
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiTargetService, setAiTargetService] = useState<{ id: number; name: string } | null>(null);

  // Kỹ thuật viên & Phân công trực tiếp trên bảng
  const [technicians, setTechnicians] = useState<EmployeeData[]>([]);
  const [assigningJobId, setAssigningJobId] = useState<number | null>(null);

  // Modal Thêm / Chỉnh sửa công việc thủ công
  const [manualJobModalOpen, setManualJobModalOpen] = useState(false);
  const [manualJobTargetService, setManualJobTargetService] = useState<WoService | null>(null);
  const [editingJob, setEditingJob] = useState<WoJob | null>(null);

  // Modal Khai báo phụ tùng cho công việc (UC-36)
  const [addPartJobId, setAddPartJobId] = useState<number | null>(null);

  // Trạng thái của hạng mục phụ thuộc hoàn toàn vào các job con
  const getServiceDerivedStatus = (service: WoService): ServiceDerivedStatus => {
    const jobs = service.jobs || [];
    if (jobs.length === 0) return (service.status as ServiceDerivedStatus) || 'PENDING';

    const hasRework = jobs.some(
      (j) => j.status === 'REWORK' || (Boolean((j as { is_rework?: boolean }).is_rework) && j.status !== 'PASSED' && j.status !== 'COMPLETED')
    );
    if (hasRework) return 'REWORK';

    const allPassed = jobs.every((j) => j.status === 'PASSED');
    if (allPassed) return 'PASSED';

    const allDone = jobs.every((j) => j.status === 'COMPLETED' || j.status === 'PASSED');
    if (allDone) return 'COMPLETED';

    const allPlanned = jobs.every((j) => j.status === 'PLANNED');
    if (allPlanned) return 'PENDING';

    return 'IN_PROGRESS';
  };



  // Cập nhật trạng thái công việc trực tiếp (Trạng thái dịch vụ cha sẽ tự động đồng bộ theo các job)
  const [updatingJobId, setUpdatingJobId] = useState<number | null>(null);
  const [completeJobModal, setCompleteJobModal] = useState<{
    job: WoJob;
    usageMap: Record<number, number>;
  } | null>(null);

  const submitJobStatusUpdate = async (
    jobId: number,
    newStatus: WoJob['status'],
    partsUsage?: Array<{ jobPartId: number; usedQuantity: number }>
  ) => {
    if (!workOrder || updatingJobId) return;
    try {
      setUpdatingJobId(jobId);
      const res = await updateJobStatus(
        workOrder.id,
        jobId,
        newStatus as 'IN_PROGRESS' | 'PLANNED' | 'COMPLETED' | 'REWORK' | 'PASSED',
        partsUsage
      );
      if (res.success) {
        toast.success('Đã cập nhật trạng thái công việc');
        setCompleteJobModal(null);
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi cập nhật trạng thái công việc');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi cập nhật');
    } finally {
      setUpdatingJobId(null);
    }
  };

  const handleUpdateJobStatus = async (jobId: number, newStatus: WoJob['status']) => {
    if (!workOrder || updatingJobId) return;
    if (newStatus === 'COMPLETED') {
      const targetJob = services.flatMap((s) => s.jobs || []).find((j) => j.id === jobId);
      const activeParts = (targetJob?.parts || []).filter(
        (p) =>
          p.status !== 'RETURNED' &&
          (Number(p.issued_quantity) > 0 || Number(p.planned_quantity) > 0)
      );
      if (targetJob && activeParts.length > 0) {
        const usageMap: Record<number, number> = {};
        for (const p of activeParts) {
          const partWithReturn = p as { status?: string; returned_quantity?: number | string };
          const alreadyReturned =
            partWithReturn.status === 'USED' ? Number(partWithReturn.returned_quantity) || 0 : 0;
          const baseIssued =
            Number(p.issued_quantity) > 0
              ? Number(p.issued_quantity)
              : Number(p.planned_quantity) || 0;
          const issued = Math.max(0, Number((baseIssued - alreadyReturned).toFixed(2)));
          usageMap[p.id] = issued;
        }
        setCompleteJobModal({ job: targetJob, usageMap });
        return;
      }
    }
    await submitJobStatusUpdate(jobId, newStatus);
  };

  // Load danh sách nhân viên kỹ thuật (cached)
  useEffect(() => {
    let mounted = true;
    getCachedActiveTechnicians()
      .then((list) => {
        if (!mounted) return;
        setTechnicians(list.filter((e) => Boolean(e.isActive) && e.position === 'TECHNICIAN'));
      })
      .catch((err) => {
        console.error('Lỗi khi tải danh sách kỹ thuật viên:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Xử lý phân công KTV trực tiếp từ select box trên bảng công việc
  const handleAssignTechnicianOnTable = async (job: WoJob, employeeId: number | null) => {
    if (!workOrder || assigningJobId) return;
    try {
      setAssigningJobId(job.id);
      const res = await updateManualJob(workOrder.id, job.id, {
        technician_id: employeeId,
      });
      if (res.success) {
        const assignedTech = technicians.find((t) => t.id === employeeId);
        if (employeeId && assignedTech) {
          toast.success(`Đã phân công "${job.name}" cho KTV ${assignedTech.fullName}`);
        } else {
          toast.success(`Đã hủy phân công cho công việc "${job.name}"`);
        }
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi phân công kỹ thuật viên');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi cập nhật phân công');
    } finally {
      setAssigningJobId(null);
    }
  };

  // Xóa công việc khi chưa phân công
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<number | null>(null);
  const [deletingJobId, setDeletingJobId] = useState<number | null>(null);

  const handleDeleteJob = async (job: WoJob) => {
    if (!workOrder || deletingJobId) return;
    if (isApprovedOrBeyond) {
      toast.error('Không thể xóa công việc khi báo giá đã được khách hàng phê duyệt.');
      return;
    }
    try {
      setDeletingJobId(job.id);
      const res = await deleteJob(workOrder.id, job.id);
      if (res.success) {
        toast.success(res.message || `Đã xóa công việc "${job.name}"`);
        setConfirmDeleteJobId(null);
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi xóa công việc');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi xóa công việc');
    } finally {
      setDeletingJobId(null);
    }
  };

  // Sắp xếp thứ tự công việc trong hạng mục
  const [reorderingServiceId, setReorderingServiceId] = useState<number | null>(null);

  const handleMoveJob = async (svc: WoService, currentIndex: number, direction: -1 | 1) => {
    if (!workOrder || reorderingServiceId) return;
    const currentJobs = [...(svc.jobs || [])];
    const targetIndex = currentIndex + direction;
    if (targetIndex < 0 || targetIndex >= currentJobs.length) return;

    const [movedJob] = currentJobs.splice(currentIndex, 1);
    currentJobs.splice(targetIndex, 0, movedJob);

    try {
      setReorderingServiceId(svc.id);
      const jobIds = currentJobs.map((j) => j.id);
      const res = await reorderJobs(workOrder.id, svc.id, jobIds);
      if (res.success) {
        toast.success(`Đã chuyển: "${movedJob.name}"`);
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi sắp xếp thứ tự');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi sắp xếp');
    } finally {
      setReorderingServiceId(null);
    }
  };

  // Xóa Hạng mục
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCatalog = React.useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const list = await getCachedServiceCatalog();
      setCatalog(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Không thể tải danh mục dịch vụ');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    if (isAdding && catalog.length === 0) {
      void Promise.resolve().then(() => loadCatalog());
    }
  }, [isAdding, catalog.length, loadCatalog]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsAdding(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddService = async (templateId: number) => {
    if (!workOrder || submitting) return;
    try {
      setSubmitting(true);
      const res = await addServiceToWO(workOrder.id, templateId);
      if (res.success) {
        toast.success(res.message || 'Thêm hạng mục dịch vụ thành công');
        setIsAdding(false);
        setSearchTerm('');
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi thêm dịch vụ');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi khi thêm dịch vụ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveService = async (woServiceId: number) => {
    if (!workOrder || deleting) return;
    try {
      setDeleting(true);
      const res = await removeServiceFromWO(workOrder.id, woServiceId);
      if (res.success) {
        toast.success(res.message || 'Đã xóa hạng mục dịch vụ');
        setDeleteConfirm(null);
        if (refetchWO) refetchWO();
      } else {
        toast.error(res.message || 'Lỗi khi xóa dịch vụ');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e.response?.data?.message || 'Lỗi khi xóa dịch vụ');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCatalog = useMemo(() => {
    if (!isAdding) return [];
    const existingSet = new Set(
      services.map((s) => s.service_id).filter((id): id is number => id !== null)
    );
    const q = deferredSearchTerm.toLowerCase().trim();
    return catalog.filter((t) => {
      if (existingSet.has(t.id)) return false;
      if (!q) return true;
      const matchName = t.name.toLowerCase().includes(q);
      const matchCategory = ((t as { category?: { name?: string } }).category?.name || '').toLowerCase().includes(q);
      return matchName || matchCategory;
    });
  }, [isAdding, services, catalog, deferredSearchTerm]);

  // Thống kê tổng số lượng công việc & giờ định mức
  const { grandTotalJobs, grandTotalHours, grandAssignedJobs, grandCompletedJobs } = useMemo(() => {
    let totalJobs = 0;
    let totalHours = 0;
    let assigned = 0;
    let completed = 0;

    services.forEach((s) => {
      const jobs = s.jobs || [];
      totalJobs += jobs.length;
      jobs.forEach((j) => {
        totalHours += Number(j.estimated_hours) || 0;
        const empId = (j as { technician_id?: number }).technician_id || j.labours?.[0]?.employee_id || j.labours?.[0]?.employee?.id;
        if (empId) assigned++;
        if (j.status === 'COMPLETED' || j.status === 'PASSED') completed++;
      });
    });

    return {
      grandTotalJobs: totalJobs,
      grandTotalHours: totalHours,
      grandAssignedJobs: assigned,
      grandCompletedJobs: completed,
    };
  }, [services]);

  // Lọc theo tìm kiếm
  const displayedServices = useMemo(() => {
    if (!deferredFilterQuery.trim()) return services;
    const q = deferredFilterQuery.toLowerCase().trim();
    return services.filter((s) => {
      if (s.name.toLowerCase().includes(q)) return true;
      return (s.jobs || []).some((j) => j.name.toLowerCase().includes(q));
    });
  }, [services, deferredFilterQuery]);

  return (
    <div className="flex flex-col gap-4">
            {/* 1. MINI KPI STATS BAR - Nắm bắt chỉ số trong 1 giây */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f8fafc] border border-slate-200/80 rounded-2xl p-2 sm:p-2.5">
        <div className="flex items-center gap-3 px-3 py-1.5 sm:border-r border-slate-200/80">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0050cd] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">category</span>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Hạng mục</div>
            <div className="text-sm font-bold text-zinc-900 tabular-nums">{services.length} mục</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3 py-1.5 sm:border-r border-slate-200/80">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">assignment</span>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Công việc con</div>
            <div className="text-sm font-bold text-zinc-900 tabular-nums">{grandTotalJobs} việc</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3 py-1.5 sm:border-r border-slate-200/80">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">schedule</span>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Định mức giờ</div>
            <div className="text-sm font-bold text-zinc-900 font-mono tabular-nums">{grandTotalHours.toFixed(1)}h</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3 py-1.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Đã phân công KTV</div>
            <div className="text-sm font-bold text-zinc-900 font-mono tabular-nums">
              {grandAssignedJobs}/{grandTotalJobs}
            </div>
          </div>
        </div>
      </div>




      {/* 2. DYNAMIC WORK ORDER EXECUTION BANNER */}
      {workOrder?.status === 'IN_PROGRESS' && (() => {
        // Nếu toàn bộ công việc đã kiểm định chất lượng (PASSED) -> Xóa / Ẩn tag này
        const isAllQcPassed =
          grandTotalJobs > 0 &&
          services.every((s) => {
            const jobs = s.jobs || [];
            return jobs.length > 0 && jobs.every((j) => j.status === 'PASSED');
          });

        if (isAllQcPassed) {
          return null;
        }

        const allServicesCompleted = services.length > 0 && services.every((s) => s.status === 'COMPLETED');
        const allJobsCompleted = grandTotalJobs > 0 && grandCompletedJobs === grandTotalJobs;
        const hasJobsWaitingQc = services.some((s) => (s.jobs || []).some((j) => j.status === 'COMPLETED'));
        const hasReworkJobs = services.some((s) => (s.jobs || []).some((j) => j.status === 'REWORK'));

        if ((allServicesCompleted || allJobsCompleted) && hasJobsWaitingQc && !hasReworkJobs) {
          return (
            <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">task_alt</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-body-sm font-bold text-emerald-950 dark:text-emerald-200">
                      Toàn bộ công việc thi công đã hoàn thành
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-emerald-600 text-white">
                      HOÀN THÀNH 100%
                    </span>
                  </div>
                  <p className="text-[12px] text-emerald-800 dark:text-emerald-300">
                    Tất cả {grandTotalJobs} công việc ({services.length} hạng mục) đã hoàn tất. Sẵn sàng chuyển sang Tab Kiểm tra chất lượng (KCS) hoặc gửi lệnh thanh toán.
                  </p>
                </div>
              </div>

              {setActiveTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab('qc')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">verified</span>
                  <span>Kiểm tra chất lượng (KCS)</span>
                </button>
              )}
            </div>
          );
        }

        if (hasReworkJobs) {
          return (
            <div className="p-3.5 rounded-2xl bg-rose-50/90 border border-rose-200 flex items-center justify-between gap-3 shadow-xs animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">build_circle</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-body-sm font-bold text-rose-950 dark:text-rose-200">
                      Có công việc cần sửa lại (Rework)
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-rose-600 text-white">
                      CẦN LÀM LẠI
                    </span>
                  </div>
                  <p className="text-[12px] text-rose-800 dark:text-rose-300">
                    Kiểm định viên KCS đã phát hiện hạng mục chưa đạt. Vui lòng phân công KTV và khắc phục trước khi nghiệm thu lại.
                  </p>
                </div>
              </div>
            </div>
          );
        }

        if (allServicesCompleted || allJobsCompleted) {
          return null;
        }

        return (
          <div className="p-3.5 rounded-2xl bg-[#edf4fe] border border-blue-200 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0050cd] text-white flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[20px]">engineering</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-body-sm font-bold text-blue-950 dark:text-blue-200">
                    Đang trong quá trình thi công
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-[#0050cd] text-white">
                    ĐANG THI CÔNG
                  </span>
                </div>
                <p className="text-[12px] text-blue-800 dark:text-blue-300">
                  Các hạng mục và KTV đang tiến hành theo kế hoạch ({grandCompletedJobs}/{grandTotalJobs} công việc hoàn thành). Khách hàng đang theo dõi tiến độ thời gian thực.
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {workOrder?.status === 'BILLING_REQUESTED' && (
        <div className="sa-enter p-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-body-sm font-bold text-purple-950 dark:text-purple-200">
                  Đã hoàn tất nghiệm thu & Chờ thanh toán
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-purple-600 text-white">
                  CHỜ THANH TOÁN
                </span>
              </div>
              <p className="text-[12px] text-purple-800 dark:text-purple-300">
                Toàn bộ công việc thi công và kiểm định chất lượng KCS đã hoàn tất đạt chuẩn. Đang chờ thu ngân xác nhận thanh toán.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. UNIFIED ACTION TOOLBAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Tìm kiếm & Thu gọn/Mở rộng */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-sm">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-2.5">
              search
            </span>
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Tìm hạng mục hoặc công việc..."
              className="w-full pl-9 pr-3 py-2 bg-white hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs text-zinc-900 placeholder:text-slate-400 outline-none focus:border-[#0050cd] transition-all shadow-2xs"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="absolute right-2.5 top-2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 border-l border-outline-variant/40 pl-2">
            <button
              type="button"
              onClick={expandAll}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
              title="Mở rộng tất cả hạng mục"
            >
              <span className="material-symbols-outlined text-[18px]">unfold_more</span>
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
              title="Thu gọn tất cả hạng mục"
            >
              <span className="material-symbols-outlined text-[18px]">unfold_less</span>
            </button>
          </div>
        </div>

        {/* Action Buttons: Add service & AI suggest */}
        {!isWOClosed && (
          <div className="flex items-center gap-2 shrink-0">
            {/* Dropdown Thêm dịch vụ thủ công */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsAdding(!isAdding)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-xl text-label-sm font-semibold transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Thêm dịch vụ</span>
              </button>

              {isAdding && (
                <div className="sa-tab-enter absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(20rem,calc(100vw-2rem))] bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant p-3 z-30">
                  <div className="relative mb-2">
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-2.5 top-2">
                      search
                    </span>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Tìm dịch vụ từ danh mục..."
                      autoFocus
                      className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-xl text-body-xs text-on-surface outline-none focus:border-primary"
                    />
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {loadingCatalog ? (
                      <div className="py-6 text-center text-on-surface-variant text-body-xs">
                        Đang tải danh mục...
                      </div>
                    ) : filteredCatalog.length === 0 ? (
                      <div className="py-6 text-center text-on-surface-variant text-body-xs">
                        Không tìm thấy dịch vụ phù hợp
                      </div>
                    ) : (
                      filteredCatalog.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAddService(item.id)}
                          className="w-full text-left p-2 rounded-xl hover:bg-surface-container transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-body-xs font-semibold text-on-surface group-hover:text-primary truncate">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-on-surface-variant truncate">
                              {(item as { category?: { name?: string } }).category?.name || 'Dịch vụ'} • {PRICING_TYPE_MAP[item.pricing_type] || item.pricing_type}
                            </div>
                          </div>
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary shrink-0">
                            add_circle
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>



            {/* Nút Đề xuất Job bằng AI (Nổi bật) */}
            <button
              type="button"
              onClick={() => {
                setAiTargetService(null);
                setIsAIModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0050cd] hover:bg-[#0866ff] active:scale-95 text-white rounded-xl text-label-sm font-bold shadow-xs transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              <span>Đề xuất bằng AI</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. DANH SÁCH HẠNG MỤC DỊCH VỤ / SỬA CHỮA */}
      {displayedServices.length > 0 ? (
        <div className="space-y-3.5">
          {displayedServices.map((svc) => {
            const isExpanded = expandedServiceIds.has(svc.id);
            const isRepair = Boolean(svc.service?.category?.name?.toLowerCase().includes('sửa chữa') || svc.service_id === null || (svc as { finding_id?: number | null }).finding_id);
            const jobs = svc.jobs || [];

            // Thống kê riêng cho hạng mục
            const totalHours = jobs.reduce((sum, j) => sum + (Number(j.estimated_hours) || 0), 0);
            const completedJobs = jobs.filter((j) => j.status === 'COMPLETED' || j.status === 'PASSED').length;
            const progressPercent = jobs.length > 0 ? Math.round((completedJobs / jobs.length) * 100) : 0;

            return (
              <div
                key={svc.id}
                className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-2xs overflow-hidden transition-all"
              >
                {/* HEADER HẠNG MỤC (Chevron + Icon cố định bên trái, Tiêu đề + Trạng thái + Meta thẳng hàng) */}
                <div
                  onClick={() => toggleExpand(svc.id)}
                  className="px-4 py-3 bg-surface-container-low/70 hover:bg-surface-container-low border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 cursor-pointer select-none transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1 basis-[260px]">
                    {/* Nút mở rộng chevron + Icon loại hình cố định trái */}
                    <div className="flex items-center gap-2 shrink-0 pt-0.5 sm:pt-0">
                      <button
                        type="button"
                        className="p-0.5 rounded text-on-surface-variant hover:text-on-surface transition-transform shrink-0"
                        style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      >
                        <span className="material-symbols-outlined text-[18px]">expand_more</span>
                      </button>

                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isRepair
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          {isRepair ? 'handyman' : 'build_circle'}
                        </span>
                      </div>
                    </div>

                    {/* Tiêu đề, Trạng thái & Meta badges thẳng hàng với nhau */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0 flex-1">
                      <h4 className="text-body-sm font-bold text-on-surface leading-snug break-words">
                        {svc.name}
                      </h4>

                      {/* Badge Trạng thái Hạng mục Dịch vụ */}
                      {(() => {
                        const svcStatus = getServiceDerivedStatus(svc);
                        const statusInfo = SERVICE_STATUS_MAP[svcStatus] || SERVICE_STATUS_MAP.PENDING;
                        return (
                          <span
                            onClick={(e) => e.stopPropagation()}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs whitespace-nowrap shrink-0 ${statusInfo.bg} ${statusInfo.color}`}
                            title={`Trạng thái hạng mục: ${statusInfo.label}`}
                          >
                            <span
                              className={`material-symbols-outlined text-[13px] ${
                                svcStatus === 'IN_PROGRESS' ? 'animate-spin' : ''
                              }`}
                            >
                              {statusInfo.icon}
                            </span>
                            <span>{statusInfo.label}</span>
                          </span>
                        );
                      })()}

                      {/* Badge loại giá */}
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 shrink-0 shadow-2xs whitespace-nowrap">
                        {PRICING_TYPE_MAP[svc.pricing_type] || svc.pricing_type}
                      </span>

                      {/* Mini Progress Pill */}
                      {jobs.length > 0 && (
                        <div className="hidden sm:flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-mono tabular-nums text-slate-700 shrink-0 whitespace-nowrap">
                          <span className="font-bold text-on-surface">{jobs.length} việc</span>
                          <span>•</span>
                          <span>{totalHours.toFixed(1)}h</span>
                          {progressPercent > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">{progressPercent}%</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Header */}
                  <div
                    className="flex items-center gap-1.5 shrink-0 ml-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!isWOClosed && (
                      <>
                        {/* Nút AI đề xuất riêng cho hạng mục (Chỉ khả dụng khi hạng mục ở trạng thái Chờ xử lý) */}
                        {svc.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAiTargetService({ id: svc.id, name: svc.name });
                              setIsAIModalOpen(true);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-label-xs font-semibold bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            title="AI đề xuất các bước thi công cho hạng mục này"
                          >
                            <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                            <span>AI gợi ý việc</span>
                          </button>
                        )}

                        {/* Nút thêm việc con */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingJob(null);
                            setManualJobTargetService(svc);
                            setManualJobModalOpen(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-label-xs font-semibold bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          title="Thêm công việc thủ công"
                        >
                          <span className="material-symbols-outlined text-[14px]">add</span>
                          <span>Thêm việc</span>
                        </button>

                        {/* Xóa hạng mục */}
                        {(() => {
                          const isServiceDeleteLocked =
                            isApprovedOrBeyond ||
                            hasApprovedQuotation ||
                            getServiceDerivedStatus(svc) === 'IN_PROGRESS' ||
                            svc.status === 'IN_PROGRESS';

                          if (isServiceDeleteLocked) {
                            return (
                              <button
                                type="button"
                                aria-disabled="true"
                                onClick={() =>
                                  toast.error(
                                    'Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện.'
                                  )
                                }
                                className="p-1 text-slate-300 opacity-60 cursor-not-allowed rounded-lg"
                                title="Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện."
                              >
                                <span className="material-symbols-outlined text-[16px]">delete_outline</span>
                              </button>
                            );
                          }

                          return deleteConfirm === svc.id ? (
                            <div className="flex items-center gap-1 bg-surface-container px-1 py-0.5 rounded-lg border border-error/30 animate-fade-in">
                              <button
                                type="button"
                                onClick={() => handleRemoveService(svc.id)}
                                disabled={deleting}
                                className="px-2 py-0.5 bg-error text-white rounded text-[11px] font-bold cursor-pointer"
                              >
                                Xóa?
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm(null)}
                                className="p-0.5 text-on-surface-variant hover:text-on-surface cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[14px]">close</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(svc.id)}
                              className="p-1 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg transition-colors cursor-pointer"
                              title="Xóa hạng mục này"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete_outline</span>
                            </button>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>

                {/* NỘI DUNG JOBS TRONG HẠNG MỤC */}
                {isExpanded && (
                  <div className="overflow-x-auto border-t border-slate-200/80">
                    {jobs.length > 0 ? (
                      <div className="w-full">
                        <table className="w-full min-w-[660px] text-left text-body-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase font-bold tracking-wide">
                              <th className="px-2.5 lg:px-4 py-3 text-center w-10 lg:w-12 font-mono">#</th>
                              <th className="px-2.5 lg:px-4 py-3 min-w-[185px]">Công việc & Loại thợ</th>
                              <th className="px-2 lg:px-4 py-3 w-40 lg:w-56">Kỹ thuật viên phụ trách</th>
                              <th className="px-2 lg:px-4 py-3 text-center w-16 lg:w-20">Định mức</th>
                              <th className="px-2 lg:px-4 py-3 text-center w-26 lg:w-28">Trạng thái</th>
                              {!isWOClosed && <th className="px-2 lg:px-4 py-3 text-center w-[88px]">Thao tác</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline-variant/30">
                            {jobs.map((job, jIdx) => {
                              const currentEmployeeId =
                                (job as { technician_id?: number }).technician_id ||
                                job.labours?.[0]?.employee_id ||
                                job.labours?.[0]?.employee?.id ||
                                null;
                              const currentEmp = technicians.find((t) => t.id === currentEmployeeId);
                              const technicianName =
                                currentEmp?.fullName ||
                                job.labours?.[0]?.employee?.full_name ||
                                (currentEmployeeId ? `KTV #${currentEmployeeId}` : '');

                              const jobStatus = getJobStatusInfo(job, currentEmployeeId);

                              return (
                                <tr
                                  key={job.id}
                                  className="hover:bg-surface-container-low/40 transition-colors group"
                                >
                                  {/* STT & Di chuyển */}
                                  <td className="px-4 py-3 text-center">
                                    <div className="flex items-center justify-center gap-0.5">
                                      <span className="font-mono text-on-surface-variant font-bold">
                                        {jIdx + 1}
                                      </span>
                                      {!isWOClosed && jobs.length > 1 && (
                                        <div className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 flex flex-col transition-opacity">
                                          <button
                                            type="button"
                                            disabled={jIdx === 0 || reorderingServiceId === svc.id}
                                            onClick={() => handleMoveJob(svc, jIdx, -1)}
                                            className="text-on-surface-variant hover:text-primary disabled:opacity-20 cursor-pointer"
                                            title="Lên trên"
                                          >
                                            <span className="material-symbols-outlined text-[13px]">expand_less</span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={jIdx === jobs.length - 1 || reorderingServiceId === svc.id}
                                            onClick={() => handleMoveJob(svc, jIdx, 1)}
                                            className="text-on-surface-variant hover:text-primary disabled:opacity-20 cursor-pointer"
                                            title="Xuống dưới"
                                          >
                                            <span className="material-symbols-outlined text-[13px]">expand_more</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  {/* Tên công việc & Phân loại */}
                                  <td className="px-4 py-3">
                                    <div
                                      onClick={() => {
                                        setManualJobTargetService(svc);
                                        setEditingJob(job);
                                        setManualJobModalOpen(true);
                                      }}
                                      className="font-semibold text-body-xs text-on-surface hover:text-primary transition-colors cursor-pointer"
                                    >
                                      <span>{job.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                      <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                                        {job.job_type?.name || 'Kỹ thuật'}
                                      </span>
                                      {job.parts && job.parts.length > 0 ? (
                                        <span
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (!isWOClosed) setAddPartJobId(job.id);
                                          }}
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-[#0050cd] border border-blue-200/60 ${!isWOClosed ? 'cursor-pointer hover:bg-primary/20' : ''}`}
                                          title={!isWOClosed ? 'Nhấn để khai báo thêm phụ tùng' : ''}
                                        >
                                          <span className="material-symbols-outlined text-[11px]">construction</span>
                                          {job.parts.length} phụ tùng
                                        </span>
                                      ) : !isWOClosed ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setAddPartJobId(job.id);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-slate-600 hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                                          title="Khai báo phụ tùng"
                                        >
                                          <span className="material-symbols-outlined text-[11px]">add</span>
                                          + Phụ tùng
                                        </button>
                                      ) : null}
                                      {job.description && (
                                        <span className="text-xs text-slate-600 truncate max-w-sm">
                                          {job.description}
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  {/* Kỹ thuật viên phụ trách (Select box với initials avatar) */}
                                  <td className="px-3 lg:px-4 py-3">
                                    {!isWOClosed && (job.status === 'PLANNED' || job.status === 'REWORK') ? (
                                      <div className="relative flex items-center w-full min-w-[150px] lg:min-w-[190px]">
                                        <div
                                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold absolute left-2 pointer-events-none ${
                                            currentEmployeeId
                                              ? 'bg-primary text-white'
                                              : 'bg-surface-container-high text-on-surface-variant'
                                          }`}
                                        >
                                          {currentEmployeeId ? getInitials(technicianName) : '+'}
                                        </div>
                                        <select
                                          value={currentEmployeeId || ''}
                                          disabled={assigningJobId === job.id}
                                          onChange={(e) =>
                                            handleAssignTechnicianOnTable(
                                              job,
                                              e.target.value ? Number(e.target.value) : null
                                            )
                                          }
                                          className={`w-full pl-9 pr-6 py-1 bg-surface-container-low hover:bg-surface-container border rounded-lg text-body-xs outline-none transition-all cursor-pointer appearance-none shadow-2xs ${
                                            currentEmployeeId
                                              ? 'border-primary/40 text-on-surface font-semibold bg-primary/5'
                                              : 'border-outline-variant/60 text-on-surface-variant italic'
                                          } focus:border-primary focus:bg-surface-container-lowest`}
                                        >
                                          <option value="">-- Chưa phân công --</option>
                                          {currentEmployeeId && !technicians.some((t) => t.id === currentEmployeeId) && (
                                            <option value={currentEmployeeId}>
                                              {technicianName || `KTV #${currentEmployeeId}`}
                                            </option>
                                          )}
                                          {technicians.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                              {emp.fullName}
                                            </option>
                                          ))}
                                        </select>
                                        <span className="material-symbols-outlined text-[15px] absolute right-2 text-on-surface-variant pointer-events-none">
                                          arrow_drop_down
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1.5 text-body-xs">
                                        {technicianName ? (
                                          <>
                                            <div className="w-7 h-7 rounded-full bg-[#0c2340] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                                              {getInitials(technicianName)}
                                            </div>
                                            <span className="font-bold text-zinc-900 truncate text-xs">{technicianName}</span>
                                          </>
                                        ) : (
                                          <span className="text-on-surface-variant italic">Chưa phân công</span>
                                        )}
                                      </div>
                                    )}
                                  </td>

                                  {/* Định mức giờ */}
                                  <td className="px-4 py-3 text-center">
                                    <span className="font-mono text-body-xs font-bold text-on-surface tabular-nums">
                                      {Number(job.estimated_hours || 0).toFixed(1)}h
                                    </span>
                                  </td>

                                  {/* Trạng thái */}
                                  <td className="px-4 py-3 text-center whitespace-nowrap">
                                    {(() => {
                                      const allowedValues = ALLOWED_JOB_STATUS_TRANSITIONS[job.status] || [job.status];
                                      const availableOptions = JOB_STATUS_OPTIONS.filter((opt) =>
                                        allowedValues.includes(opt.value)
                                      );
                                      const canChangeStatus =
                                        !isWOClosed &&
                                        (isExecutionActive || workOrder?.status === 'APPROVED') &&
                                        availableOptions.length > 1;

                                      if (canChangeStatus) {
                                        return (
                                          <div className="relative inline-flex items-center group">
                                            <div
                                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all shadow-2xs group-hover:shadow-xs group-hover:brightness-95 ${jobStatus.bg} ${jobStatus.text}`}
                                            >
                                              {updatingJobId === job.id ? (
                                                <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                                              ) : (
                                                <span
                                                  className={`material-symbols-outlined text-[13px] leading-none shrink-0 ${
                                                    job.status === 'IN_PROGRESS' ? 'animate-spin' : ''
                                                  }`}
                                                >
                                                  {jobStatus.icon}
                                                </span>
                                              )}
                                              <span className="whitespace-nowrap">{jobStatus.label}</span>
                                              <span className="material-symbols-outlined text-[14px] leading-none opacity-60 shrink-0">
                                                arrow_drop_down
                                              </span>
                                            </div>
                                            <select
                                              value={job.status}
                                              disabled={updatingJobId === job.id}
                                              onChange={(e) => handleUpdateJobStatus(job.id, e.target.value as WoJob['status'])}
                                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                                              title="Nhấp để thay đổi trạng thái công việc"
                                            >
                                              {availableOptions.map((opt) => (
                                                <option key={opt.value} value={opt.value}>
                                                  {opt.label}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        );
                                      }

                                      return (
                                        <span
                                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${jobStatus.bg} ${jobStatus.text}`}
                                        >
                                          <span className="material-symbols-outlined text-[13px]">
                                            {jobStatus.icon}
                                          </span>
                                          <span>{jobStatus.label}</span>
                                        </span>
                                      );
                                    })()}
                                  </td>

                                  {/* Thao tác */}
                                  {!isWOClosed && (
                                    <td className="px-4 py-3 text-center">
                                      {confirmDeleteJobId === job.id ? (
                                        <div className="inline-flex items-center gap-1 bg-surface-container px-1 py-0.5 rounded border border-error/30 animate-fade-in">
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteJob(job)}
                                            disabled={deletingJobId === job.id}
                                            className="px-1.5 py-0.5 bg-error text-white rounded text-[11px] font-bold cursor-pointer"
                                          >
                                            Xóa
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteJobId(null)}
                                            className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                                          >
                                            <span className="material-symbols-outlined text-[13px]">close</span>
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="flex items-center justify-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setManualJobTargetService(svc);
                                              setEditingJob(job);
                                              setManualJobModalOpen(true);
                                            }}
                                            aria-label={`Sửa công việc ${job.name}`}
                                            className="sa-press w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-[#0050cd] hover:bg-slate-100 transition-colors cursor-pointer"
                                            title="Sửa công việc"
                                          >
                                            <span className="material-symbols-outlined text-[16px]">edit</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setAddPartJobId(job.id)}
                                            aria-label={`Khai báo phụ tùng cho ${job.name}`}
                                            className="sa-press w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-[#0050cd] hover:bg-slate-100 transition-colors cursor-pointer"
                                            title="Khai báo phụ tùng cho công việc này"
                                          >
                                            <span className="material-symbols-outlined text-[16px]">construction</span>
                                          </button>
                                          {job.status === 'PLANNED' && !isApprovedOrBeyond && (
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteJobId(job.id)}
                                              aria-label={`Xóa công việc ${job.name}`}
                                              className="sa-press w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                              title="Xóa công việc"
                                            >
                                              <span className="material-symbols-outlined text-[16px]">delete_outline</span>
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      /* HẠNG MỤC TRỐNG CHƯA CÓ JOB */
                      <div className="flex items-center gap-2.5 p-3 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low/30 text-body-xs text-on-surface-variant">
                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant shrink-0">
                          info
                        </span>
                        <span>
                          Hạng mục này chưa có công việc con.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* TRẠNG THÁI CHƯA CÓ HẠNG MỤC NÀO */
        <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-outline-variant rounded-2xl bg-surface-container-lowest">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-[32px]">
              {unlinkedFindings.length > 0 ? 'warning' : 'playlist_add'}
            </span>
          </div>
          <h3 className="text-title-sm font-bold text-on-surface">
            {unlinkedFindings.length > 0
              ? `Có ${unlinkedFindings.length} vết lỗi kiểm tra xe cần lập Hạng mục sửa chữa`
              : 'Chưa có hạng mục sửa chữa hay dịch vụ nào'}
          </h3>
          <p className="text-body-xs text-on-surface-variant mt-1.5 max-w-md leading-relaxed">
            {isReadOnly
              ? 'Phiếu công việc này hiện chưa có hạng mục dịch vụ nào được thiết lập.'
              : unlinkedFindings.length > 0
              ? 'Dùng tính năng AI để tự động gom vết lỗi thành Hạng mục thi công dứt điểm, hoặc thêm dịch vụ thủ công.'
              : 'Nhấn "Đề xuất bằng AI" để tự động lập kế hoạch theo xe hoặc chọn dịch vụ thủ công từ danh mục.'}
          </p>

          {!isWOClosed && (
            <div className="flex items-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setIsAIModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#0050cd] hover:bg-[#0866ff] active:scale-95 text-white rounded-xl text-label-sm font-bold shadow-xs transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                Đề xuất bằng AI
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-xl text-label-sm font-semibold border border-outline-variant transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                Thêm dịch vụ thủ công
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL AI JOB PLANNER */}
      {workOrder && isAIModalOpen && (
        <AIJobPlannerModal
          isOpen={isAIModalOpen}
          onClose={() => {
            setIsAIModalOpen(false);
            setAiTargetService(null);
          }}
          workOrderId={workOrder.id}
          workOrderNumber={workOrder.wo_number}
          targetServiceId={aiTargetService?.id}
          targetServiceName={aiTargetService?.name}
          onSuccess={() => {
            setAiTargetService(null);
            if (refetchWO) refetchWO();
          }}
        />
      )}

      {/* MODAL THÊM / SỬA CÔNG VIỆC THỦ CÔNG */}
      {workOrder && (manualJobModalOpen || dispatchFinding) && (
        <CreateDispatchJobModal
          isOpen={manualJobModalOpen || Boolean(dispatchFinding)}
          onClose={() => {
            setManualJobModalOpen(false);
            setManualJobTargetService(null);
            setEditingJob(null);
            setDispatchFinding(null);
          }}
          workOrder={workOrder}
          finding={dispatchFinding as React.ComponentProps<typeof CreateDispatchJobModal>['finding']}
          targetServiceId={manualJobTargetService?.id}
          targetServiceName={manualJobTargetService?.name}
          job={editingJob}
          onSuccess={() => {
            setManualJobModalOpen(false);
            setManualJobTargetService(null);
            setEditingJob(null);
            setDispatchFinding(null);
            if (refetchWO) refetchWO();
          }}
        />
      )}

      {/* MODAL KHAI BÁO PHỤ TÙNG (UC-36) */}
      {workOrder && addPartJobId !== null && (
        <AddPartModal
          isOpen={addPartJobId !== null}
          onClose={() => setAddPartJobId(null)}
          workOrder={workOrder}
          preselectedJobId={addPartJobId}
          onSuccess={() => {
            setAddPartJobId(null);
            if (refetchWO) refetchWO();
          }}
        />
      )}


      {/* MODAL XÁC NHẬN VẬT TƯ THỰC DÙNG KHI HOÀN TẤT CÔNG VIỆC */}
      {workOrder && completeJobModal && (
        <CompleteJobPartsModal
          modalState={completeJobModal}
          updatingJobId={updatingJobId}
          onClose={() => setCompleteJobModal(null)}
          onUpdateUsage={(partId, val) => {
            setCompleteJobModal((prev) =>
              prev
                ? {
                    ...prev,
                    usageMap: {
                      ...prev.usageMap,
                      [partId]: val,
                    },
                  }
                : null
            );
          }}
          onConfirm={(jobId, entries) => submitJobStatusUpdate(jobId, 'COMPLETED', entries)}
        />
      )}
    </div>
  );
}
