'use client';

import React, { useMemo, useState } from 'react';
import { PermissionCatalogModule } from '@/lib/api/rbac.api';
import StatusPill from '@/components/shared/StatusPill';

interface PermissionMatrixTreeProps {
  modules: PermissionCatalogModule[];
  initialCodes: string[];
  isAdminRole: boolean;
  canEdit: boolean;
  onSave: (nextCodes: string[]) => Promise<void>;
}

export default function PermissionMatrixTree({
  modules,
  initialCodes,
  isAdminRole,
  canEdit,
  onSave,
}: PermissionMatrixTreeProps) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(initialCodes));
  const [search, setSearch] = useState('');
  const [onlyAssigned, setOnlyAssigned] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [confirmCriticalOpen, setConfirmCriticalOpen] = useState(false);

  const initialSet = useMemo(() => new Set(initialCodes), [initialCodes]);

  const diff = useMemo(() => {
    const added: string[] = [];
    const removed: string[] = [];
    selected.forEach((c) => {
      if (!initialSet.has(c)) added.push(c);
    });
    initialSet.forEach((c) => {
      if (!selected.has(c)) removed.push(c);
    });
    return { added, removed, isDirty: added.length > 0 || removed.length > 0 };
  }, [initialSet, selected]);

  const criticalRemovedCount = useMemo(() => {
    const criticalCodes = new Set<string>();
    modules.forEach((m) =>
      m.resources.forEach((r) =>
        r.permissions.forEach((p) => {
          if (p.isCritical) criticalCodes.add(p.code);
        })
      )
    );
    return diff.removed.filter((c) => criticalCodes.has(c)).length;
  }, [diff.removed, modules]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules
      .map((mod) => {
        const resources = mod.resources
          .map((res) => {
            const permissions = res.permissions.filter((p) => {
              if (onlyAssigned && !selected.has(p.code)) return false;
              if (!q) return true;
              return (
                p.name.toLowerCase().includes(q) ||
                p.code.toLowerCase().includes(q) ||
                res.resourceLabel.toLowerCase().includes(q) ||
                mod.moduleLabel.toLowerCase().includes(q)
              );
            });
            return { ...res, permissions };
          })
          .filter((res) => res.permissions.length > 0);
        return { ...mod, resources };
      })
      .filter((mod) => mod.resources.length > 0);
  }, [modules, onlyAssigned, search, selected]);

  const togglePermission = (code: string, locked: boolean) => {
    if (!canEdit || locked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const toggleResource = (codes: Array<{ code: string; locked: boolean }>) => {
    if (!canEdit) return;
    const editableCodes = codes.filter((c) => !c.locked).map((c) => c.code);
    if (editableCodes.length === 0) return;
    const allSelected = editableCodes.every((c) => selected.has(c));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        editableCodes.forEach((c) => next.delete(c));
      } else {
        editableCodes.forEach((c) => next.add(c));
      }
      return next;
    });
  };

  const executeSave = async () => {
    setSaving(true);
    try {
      await onSave(Array.from(selected));
      setConfirmCriticalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (criticalRemovedCount > 0) {
      setConfirmCriticalOpen(true);
    } else {
      void executeSave();
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-1 items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên quyền hoặc mã quyền..."
            className="h-10 flex-1 max-w-sm px-3.5 rounded-xl border border-slate-200 text-xs text-slate-900"
          />
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAssigned}
              onChange={(e) => setOnlyAssigned(e.target.checked)}
              className="rounded border-slate-300 text-[#0050cd]"
            />
            <span>Chỉ xem quyền đã cấp</span>
          </label>
        </div>

        <div className="text-xs text-slate-600">
          Đã chọn:{' '}
          <span className="font-mono tabular-nums font-bold text-[#0050cd]">
            {selected.size}
          </span>{' '}
          quyền
        </div>
      </div>

      {/* Module -> Resource -> Action Tree */}
      {filteredModules.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          Không tìm thấy quyền nào khớp bộ lọc.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredModules.map((mod) => {
            const modPerms = mod.resources.flatMap((r) => r.permissions);
            const modSelectedCount = modPerms.filter((p) => selected.has(p.code)).length;
            const isCollapsed = Boolean(collapsedModules[mod.module]);

            return (
              <div
                key={mod.module}
                className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedModules((prev) => ({ ...prev, [mod.module]: !isCollapsed }))
                  }
                  className="w-full px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900">{mod.moduleLabel}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-mono tabular-nums font-semibold text-slate-700">
                      {modSelectedCount}/{modPerms.length}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {isCollapsed ? 'Mở rộng' : 'Thu gọn'}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="divide-y divide-slate-100">
                    {mod.resources.map((res) => {
                      const resEditable = res.permissions.map((p) => ({
                        code: p.code,
                        locked: isAdminRole && p.lockedForAdmin,
                      }));
                      const resSelected = res.permissions.filter((p) => selected.has(p.code)).length;

                      return (
                        <div key={res.resource} className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                {res.resourceLabel}
                              </h4>
                              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                                ({resSelected}/{res.permissions.length})
                              </span>
                            </div>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => toggleResource(resEditable)}
                                className="text-xs font-semibold text-[#0050cd] hover:underline"
                              >
                                {resSelected === res.permissions.length ? 'Bỏ chọn nhóm' : 'Chọn nhóm'}
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {res.permissions.map((perm) => {
                              const checked = selected.has(perm.code);
                              const locked = isAdminRole && perm.lockedForAdmin;
                              return (
                                <label
                                  key={perm.code}
                                  className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-3 transition-colors ${
                                    checked
                                      ? 'bg-blue-50/40 border-[#0050cd]/30'
                                      : 'bg-slate-50/50 border-slate-200/70'
                                  } ${canEdit && !locked ? 'cursor-pointer hover:border-[#0050cd]/50' : 'opacity-85'}`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={!canEdit || locked}
                                    onChange={() => togglePermission(perm.code, locked)}
                                    className="mt-0.5 rounded border-slate-300 text-[#0050cd]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-semibold text-slate-900">
                                        {perm.name}
                                      </span>
                                      {locked && <StatusPill label="Cốt lõi Admin" tone="primary" />}
                                      {!locked && perm.isCritical && (
                                        <StatusPill label="Nhạy cảm" tone="warning" />
                                      )}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                      {perm.code}
                                    </div>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Dirty State Bar */}
      {canEdit && diff.isDirty && (
        <div className="sticky bottom-4 z-30 rounded-2xl bg-[#0c2340] text-white px-5 py-3.5 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs">
            Có thay đổi chưa lưu:{' '}
            <span className="font-mono font-bold text-emerald-300">+{diff.added.length}</span> cấp thêm,{' '}
            <span className="font-mono font-bold text-rose-300">-{diff.removed.length}</span> thu hồi
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelected(new Set(initialCodes))}
              className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              Hủy thay đổi
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveClick}
              className="h-9 px-4 rounded-xl bg-[#0050cd] hover:bg-[#003ea1] text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu phân quyền'}
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal for revoking critical permissions */}
      {confirmCriticalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-5 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Xác nhận thu hồi quyền nhạy cảm
            </h3>
            <p className="text-sm text-slate-600">
              Bạn đang thu hồi{' '}
              <span className="font-mono font-bold text-rose-600">{criticalRemovedCount}</span>{' '}
              quyền nhạy cảm khỏi vai trò này. Thay đổi sẽ có hiệu lực ngay lập tức đối với tất cả
              người dùng đang đăng nhập.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmCriticalOpen(false)}
                className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Xem lại
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void executeSave()}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {saving ? 'Đang lưu...' : 'Xác nhận lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
