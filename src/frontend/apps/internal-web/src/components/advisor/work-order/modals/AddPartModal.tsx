'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  WorkOrder,
  WoJobPart,
  addJobPart,
  updateJobPart,
  getAIPartSuggestions,
  AIPartSuggestion,
  AIPartSuggestionData,
} from '@/lib/api/work-order.api';
import {
  inventoryApi,
  AvailableInventoryItem,
  getInventoryItemAvailable,
  getPartEffectiveAvailable,
} from '@/lib/api/inventory.api';
import ModalPortal from '@/components/advisor/common/ModalPortal';
import toast from 'react-hot-toast';

interface AddPartModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrder: WorkOrder;
  preselectedJobId?: number | null;
  editingPart?: WoJobPart | null;
  onSuccess: () => void;
}

const PART_SUGGESTION_CACHE_TTL_MS = 45_000;
const aiPartSuggestionCache = new Map<string, { data: AIPartSuggestionData; expiresAt: number }>();

function getFreshCachedPartSuggestion(key: string): AIPartSuggestionData | null {
  const entry = aiPartSuggestionCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    aiPartSuggestionCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedPartSuggestion(key: string, data: AIPartSuggestionData) {
  aiPartSuggestionCache.set(key, {
    data,
    expiresAt: Date.now() + PART_SUGGESTION_CACHE_TTL_MS,
  });
}

export default function AddPartModal({
  isOpen,
  onClose,
  workOrder,
  preselectedJobId,
  editingPart,
  onSuccess,
}: AddPartModalProps) {
  // Extract all available jobs across services
  const availableJobs = useMemo(() => {
    const list: Array<{ id: number; name: string; serviceName: string }> = [];
    (workOrder.services || []).forEach((service) => {
      (service.jobs || []).forEach((job) => {
        list.push({
          id: job.id,
          name: job.name,
          serviceName: service.name,
        });
      });
    });
    return list;
  }, [workOrder]);

  // Form states
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [isJobDropdownOpen, setIsJobDropdownOpen] = useState(false);
  const [jobSearchTerm, setJobSearchTerm] = useState('');
  const jobDropdownRef = useRef<HTMLDivElement>(null);

  // AI Suggestion states
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiData, setAiData] = useState<AIPartSuggestionData | null>(null);
  const [aiExpanded, setAiExpanded] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [inventoryItems, setInventoryItems] = useState<AvailableInventoryItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AvailableInventoryItem | null>(null);
  const [plannedQuantity, setPlannedQuantity] = useState<number>(1);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [selectedParts, setSelectedParts] = useState<
    Array<{ item: AvailableInventoryItem; plannedQuantity: number; unitPrice: number }>
  >([]);
  const [submitting, setSubmitting] = useState(false);

  const currentSelectedJob = useMemo(() => {
    return availableJobs.find((j) => j.id === selectedJobId) || null;
  }, [availableJobs, selectedJobId]);

  const filteredJobs = useMemo(() => {
    if (!jobSearchTerm.trim()) return availableJobs;
    const q = jobSearchTerm.toLowerCase().trim();
    return availableJobs.filter(
      (j) => j.name.toLowerCase().includes(q) || j.serviceName.toLowerCase().includes(q)
    );
  }, [availableJobs, jobSearchTerm]);

  // Handle outside click to close job dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (jobDropdownRef.current && !jobDropdownRef.current.contains(e.target as Node)) {
        setIsJobDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize or reset state on modal open
  useEffect(() => {
    if (!isOpen) return;

    queueMicrotask(() => {
      setIsJobDropdownOpen(false);
      setJobSearchTerm('');
      setAiData(null);
      setLoadingAi(false);
      setAiExpanded(true);

      if (editingPart) {
        setSelectedJobId(editingPart.job_id);
        setPlannedQuantity(Number(editingPart.planned_quantity) || 1);
        setUnitPrice(Number(editingPart.unit_price) || 0);

        if (editingPart.item) {
          setSelectedItem({
            id: editingPart.item.id,
            sku: editingPart.item.sku,
            name: editingPart.item.part_category?.name
              ? `${editingPart.item.part_category.name}${editingPart.item.brand?.name ? ' - ' + editingPart.item.brand.name : ''}`
              : editingPart.item.sku,
            sellingPrice: Number(editingPart.item.selling_price) || 0,
            onHand: editingPart.item.on_hand ?? 0,
            reserved: editingPart.item.reserved ?? 0,
            available: editingPart.item.available,
            isActive: true,
            uom: editingPart.item.part_category?.uom,
            brand: editingPart.item.brand,
            partCategory: editingPart.item.part_category as AvailableInventoryItem['partCategory'],
          });
        }
      } else {
        const initialJobId = preselectedJobId || (availableJobs.length > 0 ? availableJobs[0].id : null);
        setSelectedJobId(initialJobId);
        setSelectedItem(null);
        setSelectedParts([]);
        setSearchTerm('');
        setPlannedQuantity(1);
        setUnitPrice(0);
        if (initialJobId) {
          const cached = getFreshCachedPartSuggestion(`${workOrder.id}:${initialJobId}`);
          if (cached) setAiData(cached);
        }
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingPart, preselectedJobId, workOrder.id]);

  // Load inventory items with optional search
  const loadInventoryItems = async (query: string) => {
    try {
      setLoadingItems(true);
      const res = await inventoryApi.getItems({ search: query, limit: 15, activeOnly: true });
      if (res.success && res.data?.items) {
        setInventoryItems(
          res.data.items.filter((item) => item.isActive && item.partCategory?.isActive !== false)
        );
      }
    } catch (err: unknown) {
      console.error('Failed to load inventory items:', err);
    } finally {
      setLoadingItems(false);
    }
  };

  // Debounced search
  useEffect(() => {
    if (!isOpen || editingPart) return;
    const timer = setTimeout(() => {
      loadInventoryItems(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, isOpen, editingPart]);

  const handleSelectItem = (item: AvailableInventoryItem) => {
    setSelectedParts((prev) => {
      const exists = prev.some((p) => p.item.id === item.id);
      if (exists) {
        return prev.filter((p) => p.item.id !== item.id);
      }
      return [
        ...prev,
        {
          item,
          plannedQuantity: 1,
          unitPrice: item.sellingPrice || 0,
        },
      ];
    });
  };

  const handleUpdateSelectedPart = (
    itemId: number,
    patch: Partial<{ plannedQuantity: number; unitPrice: number }>
  ) => {
    setSelectedParts((prev) =>
      prev.map((p) => (p.item.id === itemId ? { ...p, ...patch } : p))
    );
  };

  const handleRemoveSelectedPart = (itemId: number) => {
    setSelectedParts((prev) => prev.filter((p) => p.item.id !== itemId));
  };

  // Fetch AI Part Suggestions for the selected job (hỗ trợ refresh cache)
  const handleFetchAiSuggestions = async (targetId?: number | null, refresh = false) => {
    const jId = targetId || selectedJobId;
    if (!jId) return;

    const cacheKey = `${workOrder.id}:${jId}`;
    if (!refresh) {
      const cached = getFreshCachedPartSuggestion(cacheKey);
      if (cached) {
        setAiData(cached);
        setAiExpanded(true);
        return;
      }
    }

    try {
      setLoadingAi(true);
      setAiExpanded(true);
      const res = await getAIPartSuggestions(workOrder.id, jId, refresh);
      if (res.success && res.data) {
        setCachedPartSuggestion(cacheKey, res.data);
        setAiData(res.data);
      } else {
        toast.error(res.message || 'Không thể tạo gợi ý phụ tùng từ AI');
      }
    } catch (err: unknown) {
      console.error('Failed to get AI part suggestions:', err);
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'Lỗi khi gọi AI gợi ý phụ tùng');
    } finally {
      setLoadingAi(false);
    }
  };

  const buildItemFromSuggestion = (suggestion: AIPartSuggestion): AvailableInventoryItem => ({
    id: suggestion.item_id,
    sku: suggestion.sku,
    name: suggestion.part_name,
    sellingPrice: Number(suggestion.unit_price) || 0,
    onHand: suggestion.on_hand,
    isActive: true,
    uom: suggestion.uom ? { id: 0, name: suggestion.uom } : undefined,
    brand: suggestion.brand_name ? { id: 0, name: suggestion.brand_name } : undefined,
    partCategory: suggestion.category_name
      ? { id: 0, code: '', name: suggestion.category_name, itemType: 'PART' }
      : undefined,
  });

  // Apply/toggle an AI Suggestion in the multi-part selection list
  const handleApplyAiSuggestion = (suggestion: AIPartSuggestion) => {
    const itemToSelect = buildItemFromSuggestion(suggestion);
    const alreadySelected = selectedParts.some((p) => p.item.id === itemToSelect.id);

    setSelectedParts((prev) => {
      if (prev.some((p) => p.item.id === itemToSelect.id)) {
        return prev.filter((p) => p.item.id !== itemToSelect.id);
      }
      return [
        ...prev,
        {
          item: itemToSelect,
          plannedQuantity: suggestion.suggested_quantity || 1,
          unitPrice: Number(suggestion.unit_price) || 0,
        },
      ];
    });

    // Ensure it's in the inventoryItems list for consistent display
    setInventoryItems((prev) => {
      if (prev.some((it) => it.id === itemToSelect.id)) return prev;
      return [itemToSelect, ...prev];
    });

    if (!alreadySelected) {
      toast.success(`Đã thêm vào danh sách: ${suggestion.part_name} (${suggestion.suggested_quantity} ${suggestion.uom || ''})`);
    }
  };

  // Apply all AI suggestions at once
  const handleApplyAllAiSuggestions = () => {
    if (!aiData?.suggestions?.length) return;
    const newItems: AvailableInventoryItem[] = [];
    setSelectedParts((prev) => {
      const next = [...prev];
      for (const sug of aiData.suggestions) {
        const item = buildItemFromSuggestion(sug);
        newItems.push(item);
        if (!next.some((p) => p.item.id === item.id)) {
          next.push({
            item,
            plannedQuantity: sug.suggested_quantity || 1,
            unitPrice: Number(sug.unit_price) || 0,
          });
        }
      }
      return next;
    });
    setInventoryItems((prev) => {
      const existingIds = new Set(prev.map((it) => it.id));
      const missing = newItems.filter((it) => !existingIds.has(it.id));
      return missing.length > 0 ? [...missing, ...prev] : prev;
    });
    toast.success(`Đã chọn toàn bộ ${aiData.suggestions.length} phụ tùng AI đề xuất`);
  };

  const totalAmount = useMemo(() => {
    if (editingPart) {
      return Math.max(0, plannedQuantity * unitPrice);
    }
    return selectedParts.reduce(
      (sum, p) => sum + Math.max(0, p.plannedQuantity * p.unitPrice),
      0
    );
  }, [editingPart, plannedQuantity, unitPrice, selectedParts]);

  const editAvailableInfo = useMemo(() => {
    if (!editingPart) return null;
    return getPartEffectiveAvailable({
      ...editingPart,
      planned_quantity: plannedQuantity,
    });
  }, [editingPart, plannedQuantity]);

  const isStockShortage = useMemo(() => {
    if (editAvailableInfo) return editAvailableInfo.isShortage;
    if (!selectedItem) return false;
    const avail = getInventoryItemAvailable(selectedItem);
    return avail <= 0 || avail < plannedQuantity;
  }, [editAvailableInfo, selectedItem, plannedQuantity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId) {
      toast.error('Vui lòng chọn công việc thực hiện');
      return;
    }

    if (editingPart) {
      if (plannedQuantity <= 0) {
        toast.error('Số lượng dự kiến phải lớn hơn 0');
        return;
      }
      try {
        setSubmitting(true);
        await updateJobPart(workOrder.id, selectedJobId, editingPart.id, {
          planned_quantity: plannedQuantity,
          unit_price: unitPrice,
        });
        aiPartSuggestionCache.delete(`${workOrder.id}:${selectedJobId}`);
        toast.success('Cập nhật phụ tùng thành công');
        onSuccess();
        onClose();
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } }; message?: string };
        toast.error(e.response?.data?.message || e.message || 'Lỗi khi lưu phụ tùng');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (selectedParts.length === 0) {
      toast.error('Vui lòng chọn ít nhất một phụ tùng từ danh mục kho');
      return;
    }
    const invalidQty = selectedParts.find((p) => p.plannedQuantity <= 0);
    if (invalidQty) {
      toast.error(`Số lượng dự kiến của "${invalidQty.item.name}" phải lớn hơn 0`);
      return;
    }

    try {
      setSubmitting(true);
      let successCount = 0;
      const failedParts: typeof selectedParts = [];
      let lastErrorMsg = '';

      for (const part of selectedParts) {
        try {
          await addJobPart(workOrder.id, selectedJobId, {
            item_id: part.item.id,
            planned_quantity: part.plannedQuantity,
            unit_price: part.unitPrice,
          });
          successCount++;
        } catch (err: unknown) {
          failedParts.push(part);
          const e = err as { response?: { data?: { message?: string } }; message?: string };
          lastErrorMsg = e.response?.data?.message || e.message || 'Lỗi khi thêm phụ tùng';
        }
      }

      aiPartSuggestionCache.delete(`${workOrder.id}:${selectedJobId}`);

      if (failedParts.length === 0) {
        toast.success(
          successCount > 1
            ? `Đã khai báo ${successCount} phụ tùng vào công việc thành công`
            : 'Khai báo phụ tùng vào công việc thành công'
        );
        onSuccess();
        onClose();
      } else {
        setSelectedParts(failedParts);
        if (successCount > 0) {
          onSuccess();
          toast.error(`Đã thêm ${successCount} phụ tùng, ${failedParts.length} phụ tùng lỗi: ${lastErrorMsg}`);
        } else {
          toast.error(lastErrorMsg || 'Lỗi khi lưu phụ tùng');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md sa-modal-backdrop"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingPart ? 'Chỉnh sửa phụ tùng / vật tư' : 'Khai báo phụ tùng cho công việc'}
          className="sa-modal-panel bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden"
        >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-outline-variant flex items-center justify-between gap-3 bg-surface-container-low/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <span className="material-symbols-outlined text-[24px]">construction</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-on-surface truncate">
                {editingPart ? 'Chỉnh sửa phụ tùng / vật tư' : 'Khai báo phụ tùng cho công việc'}
              </h2>
              <p className="text-xs text-on-surface-variant truncate">
                Phiếu công việc: <span className="font-mono font-bold text-primary tabular-nums">{workOrder.wo_number}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="sa-press w-11 h-11 rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 styled-scrollbar">
          {/* Target Job Selection */}
          <div className="relative" ref={jobDropdownRef}>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Công việc chỉ định <span className="text-error">*</span>
            </label>
            {editingPart ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface text-sm">
                {editingPart.job?.name || 'Công việc không xác định'}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={Boolean(preselectedJobId) || availableJobs.length === 0}
                  onClick={() => setIsJobDropdownOpen((prev) => !prev)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-surface text-left flex items-center justify-between text-sm transition-colors ${
                    isJobDropdownOpen
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-outline-variant hover:border-outline'
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    {currentSelectedJob ? (
                      <>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary/10 text-primary shrink-0 max-w-[130px] truncate">
                          {currentSelectedJob.serviceName}
                        </span>
                        <span className="font-semibold text-on-surface truncate">
                          {currentSelectedJob.name}
                        </span>
                      </>
                    ) : (
                      <span className="text-on-surface-variant">-- Chọn công việc --</span>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant text-[20px] shrink-0 transition-transform duration-200">
                    {isJobDropdownOpen ? 'arrow_drop_up' : 'arrow_drop_down'}
                  </span>
                </button>

                {/* Dropdown Menu Popup - constrained within modal width */}
                {isJobDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-2xl overflow-hidden animate-fade-in">
                    {/* Search inside jobs list if more than 4 jobs */}
                    {availableJobs.length > 4 && (
                      <div className="p-2 border-b border-outline-variant/50 bg-surface-container-low/40">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[16px]">
                            search
                          </span>
                          <input
                            type="text"
                            placeholder="Tìm nhanh công việc..."
                            value={jobSearchTerm}
                            onChange={(e) => setJobSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-on-surface text-body-small focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    )}

                    {/* Jobs List */}
                    <div className="max-h-56 overflow-y-auto divide-y divide-outline-variant/30 styled-scrollbar">
                      {filteredJobs.length === 0 ? (
                        <div className="p-4 text-center text-body-small text-on-surface-variant">
                          Không tìm thấy công việc phù hợp
                        </div>
                      ) : (
                        filteredJobs.map((j) => {
                          const isSelected = j.id === selectedJobId;
                          return (
                            <div
                              key={j.id}
                              onClick={() => {
                                setSelectedJobId(j.id);
                                setIsJobDropdownOpen(false);
                                setJobSearchTerm('');
                                setAiData(null);
                                handleFetchAiSuggestions(j.id, false);
                              }}
                              className={`p-3 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-primary/10 ring-1 ring-inset ring-primary/30'
                                  : 'hover:bg-surface-container-low'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-surface-container text-on-surface-variant">
                                  {j.serviceName}
                                </span>
                              </div>
                              <div className="font-semibold text-on-surface text-body-medium break-words leading-snug">
                                {j.name}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
            {availableJobs.length === 0 && (
              <p className="text-xs text-amber-700 mt-1.5 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-amber-600 shrink-0">warning</span>
                <span>Cần tạo ít nhất một công việc trong tab &quot;Hạng mục sửa chữa&quot; trước khi thêm phụ tùng.</span>
              </p>
            )}
          </div>

          {/* AI Parts Suggestion Section */}
          {!editingPart && selectedJobId && (
            <div className="rounded-2xl border border-blue-200/80 bg-[#edf4fe] p-4 transition-all duration-300 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#0050cd] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-title-small font-bold text-on-surface truncate">
                        AI Đề xuất phụ tùng định mức
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
                        RAG Gemini
                      </span>
                    </div>
                    <p className="text-body-small text-on-surface-variant truncate">
                      Gợi ý phụ tùng theo thông số xe &amp; kinh nghiệm kỹ thuật
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!aiData && !loadingAi && (
                    <button
                      type="button"
                      onClick={() => handleFetchAiSuggestions()}
                      className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary hover:bg-primary/90 text-label-medium font-semibold shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                      Nhận gợi ý
                    </button>
                  )}

                  {aiData && (
                    <>
                      {aiData.suggestions.length > 1 && (
                        <button
                          type="button"
                          onClick={handleApplyAllAiSuggestions}
                          className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary/90 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[15px]">done_all</span>
                          Áp dụng tất cả ({aiData.suggestions.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleFetchAiSuggestions(selectedJobId, true)}
                        disabled={loadingAi}
                        title="Tải lại gợi ý từ AI (Làm mới cache)"
                        className="w-8 h-8 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${loadingAi ? 'animate-spin' : ''}`}>
                          refresh
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiExpanded(!aiExpanded)}
                        className="w-8 h-8 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {aiExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Loading State with Shimmer */}
              {loadingAi && (
                <div className="mt-3.5 pt-3.5 border-t border-outline-variant/40 space-y-3">
                  <div className="flex items-center gap-2 text-body-small font-medium text-primary">
                    <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
                    <span>AI đang phân tích thông số xe, định mức và đối soát kho...</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-16 rounded-xl bg-surface-container animate-pulse" />
                    <div className="h-16 rounded-xl bg-surface-container animate-pulse" />
                  </div>
                </div>
              )}

              {/* AI Content Result */}
              {!loadingAi && aiData && aiExpanded && (
                <div className="mt-3.5 pt-3.5 border-t border-outline-variant/40 space-y-3 animate-fade-in">
                  {/* Technical Advice Banner */}
                  {aiData.technical_advice && (
                    <div className="p-2.5 rounded-xl bg-primary/[0.06] border border-primary/15 text-body-small text-on-surface flex items-start gap-2">
                      <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">
                        info
                      </span>
                      <p className="leading-relaxed">
                        <strong className="text-primary font-semibold">Tư vấn kỹ thuật: </strong>
                        {aiData.technical_advice}
                      </p>
                    </div>
                  )}

                  {/* Suggestions List */}
                  {aiData.suggestions.length === 0 ? (
                    <div className="p-3 text-center text-body-small text-on-surface-variant bg-surface-container/30 rounded-xl">
                      Công việc này thuần thao tác kỹ thuật hoặc xưởng chưa có linh kiện định mức tương ứng trong kho.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1 styled-scrollbar">
                      {aiData.suggestions.map((sug, idx) => {
                        const isChosen = selectedParts.some((p) => p.item.id === sug.item_id);
                        return (
                          <div
                            key={`${sug.item_id}-${idx}`}
                            className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                              isChosen
                                ? 'bg-primary/10 border-primary ring-1 ring-primary/30'
                                : 'bg-surface hover:bg-surface-container-low border-outline-variant/60'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                  {sug.sku}
                                </span>
                                <span className="font-semibold text-on-surface text-body-medium truncate">
                                  {sug.part_name}
                                </span>
                                {sug.brand_name && (
                                  <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                                    {sug.brand_name}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-3 text-xs mt-1 text-on-surface-variant">
                                <span className="font-semibold text-primary">
                                  Đề xuất: {sug.suggested_quantity} {sug.uom}
                                </span>
                                <span>•</span>
                                <span
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    sug.is_in_stock ? 'text-emerald-600' : 'text-amber-600'
                                  }`}
                                >
                                  {sug.is_in_stock
                                    ? `Tồn: ${sug.on_hand} ${sug.uom}`
                                    : `Tồn kho: ${sug.on_hand} (Thiếu hàng)`}
                                </span>
                                {sug.unit_price > 0 && (
                                  <>
                                    <span>•</span>
                                    <span className="font-mono tabular-nums font-semibold">{Number(sug.unit_price).toLocaleString('vi-VN')} đ</span>
                                  </>
                                )}
                              </div>

                              {sug.reason && (
                                <p className="text-[11px] text-on-surface-variant/80 mt-1 line-clamp-1 italic flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[14px] text-amber-600 shrink-0">lightbulb</span>
                                  <span>{sug.reason}</span>
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleApplyAiSuggestion(sug)}
                              className={`sa-press px-3 py-1.5 rounded-xl font-semibold text-xs transition-colors shrink-0 flex items-center gap-1 shadow-sm cursor-pointer ${
                                isChosen
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-primary/10 text-primary hover:bg-primary hover:text-on-primary'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                {isChosen ? 'check' : 'touch_app'}
                              </span>
                              {isChosen ? 'Đang chọn' : 'Áp dụng'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Phụ tùng / Vật tư (Inventory Item) */}
          {!editingPart ? (
            <div>
              <label className="block text-label-medium font-semibold text-on-surface mb-1.5">
                Chọn phụ tùng từ kho <span className="text-error">*</span>
              </label>

              {/* Search Bar */}
              <div className="relative mb-3">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  placeholder="Tìm theo mã SKU, tên phụ tùng, thương hiệu..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {/* Items List */}
              <div className="border border-outline-variant rounded-xl max-h-48 overflow-y-auto divide-y divide-outline-variant/40 bg-surface styled-scrollbar">
                {loadingItems ? (
                  <div className="p-4 text-center text-body-small text-on-surface-variant flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                    Đang tra cứu kho phụ tùng...
                  </div>
                ) : inventoryItems.length === 0 ? (
                  <div className="p-4 text-center text-body-small text-on-surface-variant">
                    Không tìm thấy phụ tùng phù hợp với từ khóa
                  </div>
                ) : (
                  inventoryItems.map((item) => {
                    const isSelected = selectedParts.some((p) => p.item.id === item.id);
                    const itemAvailable = getInventoryItemAvailable(item);
                    const itemReserved = Number(item.reserved ?? 0);
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleSelectItem(item)}
                        className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-primary/10 ring-1 ring-inset ring-primary/30'
                            : 'hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                              {item.sku}
                            </span>
                            <span className="font-semibold text-on-surface text-body-medium truncate">
                              {item.name}
                            </span>
                          </div>
                          <div className="text-body-small text-on-surface-variant flex items-center gap-3 mt-1">
                            {item.brand && <span>Hãng: {item.brand.name}</span>}
                            <span>ĐVT: {item.uom?.name || 'Cái'}</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {Number(item.sellingPrice).toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                              itemAvailable > 0
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[13px]">
                              {itemAvailable > 0 ? 'inventory_2' : 'warning'}
                            </span>
                            Khả dụng: {itemAvailable}
                          </span>
                          {itemReserved > 0 && (
                            <div className="text-[10px] text-on-surface-variant mt-0.5 font-mono tabular-nums">
                              Tồn: {item.onHand} · Giữ: {itemReserved}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* Selected item preview for edit */
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {selectedItem?.sku}
                </span>
                <p className="font-semibold text-on-surface mt-1">{selectedItem?.name}</p>
                <p className="text-body-small text-on-surface-variant">
                  ĐVT: {selectedItem?.uom?.name || 'Cái'} | Hãng: {selectedItem?.brand?.name || 'N/A'}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums ${
                  (editAvailableInfo?.effectiveAvailable ?? getInventoryItemAvailable(selectedItem)) > 0
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20'
                }`}
              >
                Khả dụng: {editAvailableInfo?.effectiveAvailable ?? getInventoryItemAvailable(selectedItem)} (Tồn:{' '}
                {selectedItem?.onHand ?? 0})
              </span>
            </div>
          )}

          {/* Quantities & Pricing */}
          {editingPart ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Planned Quantity */}
                <div>
                  <label className="block text-label-medium font-semibold text-on-surface mb-1.5">
                    Số lượng dự kiến <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={plannedQuantity}
                      onChange={(e) => setPlannedQuantity(parseFloat(e.target.value) || 0)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="VD: 1, 4, 0.5..."
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-body-small text-on-surface-variant">
                      {selectedItem?.uom?.name || 'Cái'}
                    </span>
                  </div>
                </div>

                {/* Unit Price */}
                <div>
                  <label className="block text-label-medium font-semibold text-on-surface mb-1.5">
                    Đơn giá dự kiến (VNĐ)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface text-on-surface text-body-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder="0"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-body-small text-on-surface-variant">
                      đ
                    </span>
                  </div>
                </div>
              </div>

              {selectedItem && isStockShortage && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">
                    warning
                  </span>
                  <div className="text-body-small space-y-1">
                    <p className="font-semibold">Cảnh báo thiếu hụt kho:</p>
                    <p>
                      Phụ tùng hiện có tồn khả dụng{' '}
                      <b>{editAvailableInfo?.effectiveAvailable ?? getInventoryItemAvailable(selectedItem)}</b> (Tồn vật lý:{' '}
                      {selectedItem.onHand}, Đang giữ chỗ: {selectedItem.reserved ?? 0}), không đủ đáp ứng số lượng cần (
                      <b>{plannedQuantity}</b>).
                    </p>
                    <p className="text-xs">
                      Gợi ý: Liên hệ bộ phận kho tạo đơn đặt hàng từ nhà cung cấp hoặc chọn linh kiện tương đương khác cùng danh mục.
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-label-medium font-semibold text-on-surface">
                  Danh sách phụ tùng sẽ khai báo ({selectedParts.length})
                </label>
                {selectedParts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedParts([])}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Xóa tất cả
                  </button>
                )}
              </div>

              {selectedParts.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-outline-variant text-center text-body-small text-on-surface-variant">
                  Chọn một hoặc nhiều phụ tùng từ danh sách kho hoặc từ gợi ý AI ở trên.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 styled-scrollbar">
                  {selectedParts.map((part) => {
                    const itemAvailable = getInventoryItemAvailable(part.item);
                    const shortage = itemAvailable <= 0 || itemAvailable < part.plannedQuantity;
                    const lineTotal = Math.max(0, part.plannedQuantity * part.unitPrice);
                    return (
                      <div
                        key={part.item.id}
                        className="p-3 rounded-xl border border-outline-variant bg-surface-container-low space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                              {part.item.sku}
                            </span>
                            <span className="font-semibold text-sm text-on-surface truncate">
                              {part.item.name}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                                shortage
                                  ? 'bg-amber-500/15 text-amber-700'
                                  : 'bg-emerald-500/10 text-emerald-700'
                              }`}
                            >
                              Khả dụng: {itemAvailable} (Tồn: {part.item.onHand})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSelectedPart(part.item.id)}
                            aria-label={`Bỏ chọn ${part.item.name}`}
                            className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-on-surface-variant hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">close</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-center">
                          <div>
                            <span className="text-[11px] text-on-surface-variant block mb-0.5">
                              Số lượng ({part.item.uom?.name || 'Cái'})
                            </span>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={part.plannedQuantity}
                              onChange={(e) =>
                                handleUpdateSelectedPart(part.item.id, {
                                  plannedQuantity: parseFloat(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-sm font-mono tabular-nums focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <span className="text-[11px] text-on-surface-variant block mb-0.5">
                              Đơn giá (VNĐ)
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="1000"
                              value={part.unitPrice}
                              onChange={(e) =>
                                handleUpdateSelectedPart(part.item.id, {
                                  unitPrice: parseFloat(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface text-sm font-mono tabular-nums focus:outline-none focus:border-primary"
                            />
                          </div>
                          <div className="col-span-2 sm:col-span-1 text-right">
                            <span className="text-[11px] text-on-surface-variant block mb-0.5">Thành tiền</span>
                            <span className="text-sm font-bold text-primary font-mono tabular-nums">
                              {lineTotal.toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        </div>

                        {shortage && (
                          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                            <span className="material-symbols-outlined text-[15px] text-amber-600 shrink-0 mt-0.5">warning</span>
                            <div>
                              <span className="font-semibold">
                                Cảnh báo thiếu hụt kho: Khả dụng {itemAvailable} (Tồn: {part.item.onHand}
                                {(part.item.reserved ?? 0) > 0 ? `, Giữ chỗ: ${part.item.reserved}` : ''}), Cần:{' '}
                                {part.plannedQuantity}.{' '}
                              </span>
                              <span>
                                Vui lòng liên hệ bộ phận kho đặt hàng từ nhà cung cấp hoặc chọn linh kiện tương đương khác cùng danh mục.
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Real-time Calculation Summary */}
          <div className="p-4 rounded-xl bg-surface-container border border-outline-variant/60 flex items-center justify-between">
            <span className="text-body-medium font-medium text-on-surface-variant">
              {editingPart
                ? 'Thành tiền dự kiến:'
                : `Tổng thành tiền dự kiến (${selectedParts.length} phụ tùng):`}
            </span>
            <span className="text-title-medium font-bold text-primary font-mono tabular-nums">
              {totalAmount.toLocaleString('vi-VN')} VNĐ
            </span>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low/50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface hover:bg-surface-container font-semibold text-body-medium transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || (!editingPart && selectedParts.length === 0) || !selectedJobId}
            className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary/90 font-semibold text-body-medium shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {submitting && (
              <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
            )}
            {editingPart
              ? 'Lưu thay đổi'
              : selectedParts.length > 1
                ? `Khai báo ${selectedParts.length} phụ tùng`
                : 'Khai báo phụ tùng'}
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
