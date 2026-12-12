'use client';

import React from 'react';

interface CategoryOption {
  id: number;
  name: string;
}

interface InventoryItemsFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  itemType: string;
  onItemTypeChange: (value: string) => void;
  categoryId: string;
  onCategoryIdChange: (value: string) => void;
  categories: CategoryOption[];
  stockStatus: string;
  onStockStatusChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export default function InventoryItemsFilterBar({
  search,
  onSearchChange,
  itemType,
  onItemTypeChange,
  categoryId,
  onCategoryIdChange,
  categories,
  stockStatus,
  onStockStatusChange,
  onSubmit,
  onReset,
}: InventoryItemsFilterBarProps) {
  return (
    <div className="saas-card p-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 w-full sm:w-auto sm:min-w-[280px] flex-1 sm:flex-initial h-9 px-3 rounded-xl bg-slate-50/80 border border-slate-200/80 focus-within:bg-white focus-within:border-[#0866ff] transition-all">
            <span className="material-symbols-outlined text-slate-500 text-[18px] shrink-0">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
              placeholder="Tìm mã SKU, tên vật tư, thương hiệu (tự lọc hoặc nhấn Enter)..."
              aria-label="Tìm kiếm mã SKU, tên vật tư, thương hiệu"
              className="flex-1 min-w-0 bg-transparent text-slate-900 placeholder:text-slate-500 text-xs focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>

          <select
            value={itemType}
            onChange={(e) => onItemTypeChange(e.target.value)}
            className="h-9 px-3 text-xs font-semibold text-slate-700 bg-slate-50/80 border border-slate-200/80 rounded-xl focus:border-[#0866ff] outline-none cursor-pointer"
          >
            <option value="all">Loại: Tất cả</option>
            <option value="PART">Phụ tùng</option>
            <option value="CONSUMABLE">Vật tư tiêu hao</option>
            <option value="CHEMICAL">Hóa chất</option>
            <option value="ACCESSORY">Phụ kiện</option>
          </select>

          <select
            id="inventory-filter-category"
            value={categoryId}
            onChange={(e) => onCategoryIdChange(e.target.value)}
            className="h-9 px-3 text-xs font-semibold text-slate-700 bg-slate-50/80 border border-slate-200/80 rounded-xl focus:border-[#0866ff] outline-none max-w-[220px] cursor-pointer"
          >
            <option value="all">Danh mục: Tất cả</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockStatus}
            onChange={(e) => onStockStatusChange(e.target.value)}
            className="h-9 px-3 text-xs font-semibold text-slate-700 bg-slate-50/80 border border-slate-200/80 rounded-xl focus:border-[#0866ff] outline-none cursor-pointer"
          >
            <option value="all">Trạng thái: Tất cả</option>
            <option value="low">Sắp hết hàng (≤ Định mức)</option>
            <option value="sufficient">Đủ tồn kho</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            className="h-9 px-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100/80 rounded-xl border border-dashed border-slate-300 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">filter_alt_off</span>
            <span>Đặt lại</span>
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="h-9 px-3.5 flex items-center gap-1.5 text-xs font-bold text-[#0866ff] bg-blue-50/80 hover:bg-blue-100/80 rounded-xl border border-blue-200/80 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">search</span>
            <span>Lọc</span>
          </button>
        </div>
      </div>
    </div>
  );
}
