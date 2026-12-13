'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import StatusPill from '@/components/shared/StatusPill';
import {
  PermissionCatalogModule,
  rbacApi,
  RbacRoleListItem,
} from '@/lib/api/rbac.api';

export default function PermissionsMatrixPage() {
  const [roles, setRoles] = useState<RbacRoleListItem[]>([]);
  const [modules, setModules] = useState<PermissionCatalogModule[]>([]);
  const [initialByRole, setInitialByRole] = useState<Record<number, string[]>>({});
  const [draftByRole, setDraftByRole] = useState<Record<number, string[]>>({});

  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmCriticalOpen, setConfirmCriticalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesRes, catalogRes] = await Promise.all([
        rbacApi.listRoles(),
        rbacApi.listPermissions(),
      ]);
      const assignable = rolesRes.filter((r) => r.isAssignablePermissions);
      const details = await Promise.all(assignable.map((r) => rbacApi.getRoleDetail(r.id)));

      const map: Record<number, string[]> = {};
      details.forEach((d) => {
        map[d.id] = d.permissionCodes;
      });

      setRoles(assignable);
      setModules(catalogRes.modules);
      setInitialByRole(map);
      setDraftByRole(map);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Không thể tải ma trận phân quyền.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadMatrix());
  }, [loadMatrix]);

  const totalPermissions = useMemo(
    () =>
      modules.reduce(
        (acc, m) => acc + m.resources.reduce((ra, r) => ra + r.permissions.length, 0),
        0
      ),
    [modules]
  );

  const criticalSet = useMemo(() => {
    const s = new Set<string>();
    modules.forEach((m) =>
      m.resources.forEach((r) =>
        r.permissions.forEach((p) => {
          if (p.isCritical) s.add(p.code);
        })
      )
    );
    return s;
  }, [modules]);

  const changesSummary = useMemo(() => {
    const changedRoleIds: number[] = [];
    let addedCount = 0;
    let removedCount = 0;
    let criticalRemovedCount = 0;

    roles.forEach((r) => {
      const initSet = new Set(initialByRole[r.id] || []);
      const draftSet = new Set(draftByRole[r.id] || []);
      let roleChanged = false;
      draftSet.forEach((c) => {
        if (!initSet.has(c)) {
          addedCount++;
          roleChanged = true;
        }
      });
      initSet.forEach((c) => {
        if (!draftSet.has(c)) {
          removedCount++;
          if (criticalSet.has(c)) criticalRemovedCount++;
          roleChanged = true;
        }
      });
      if (roleChanged) changedRoleIds.push(r.id);
    });

    return {
      changedRoleIds,
      addedCount,
      removedCount,
      criticalRemovedCount,
      isDirty: changedRoleIds.length > 0,
    };
  }, [criticalSet, draftByRole, initialByRole, roles]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules
      .filter((m) => moduleFilter === 'ALL' || m.module === moduleFilter)
      .map((mod) => {
        const resources = mod.resources
          .map((res) => {
            const permissions = res.permissions.filter((p) => {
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
  }, [moduleFilter, modules, search]);

  const toggleCell = (roleId: number, permCode: string, locked: boolean) => {
    if (locked) return;
    setDraftByRole((prev) => {
      const current = new Set(prev[roleId] || []);
      if (current.has(permCode)) current.delete(permCode);
      else current.add(permCode);
      return { ...prev, [roleId]: Array.from(current) };
    });
  };

  const executeSave = async () => {
    setSaving(true);
    try {
      const updatedDetails = await Promise.all(
        changesSummary.changedRoleIds.map((roleId) =>
          rbacApi.updateRolePermissions(roleId, draftByRole[roleId] || [])
        )
      );

      setInitialByRole((prev) => {
        const next = { ...prev };
        updatedDetails.forEach((d) => {
          next[d.id] = d.permissionCodes;
        });
        return next;
      });
      setDraftByRole((prev) => {
        const next = { ...prev };
        updatedDetails.forEach((d) => {
          next[d.id] = d.permissionCodes;
        });
        return next;
      });
      setConfirmCriticalOpen(false);
      toast.success(`Đã cập nhật phân quyền cho ${updatedDetails.length} vai trò`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Không thể lưu ma trận phân quyền.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    if (changesSummary.criticalRemovedCount > 0) {
      setConfirmCriticalOpen(true);
    } else {
      void executeSave();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-16 rounded-2xl bg-white border border-slate-200" />
        <div className="h-[500px] rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-rose-800">{error}</p>
        <button
          type="button"
          onClick={() => void loadMatrix()}
          className="h-9 px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mã quyền..."
            className="h-10 w-full sm:w-72 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0050cd] focus:ring-2 focus:ring-[#0050cd]/15 transition-colors"
          />
          <select
            aria-label="Lọc theo phân hệ"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-[#0050cd] focus:ring-2 focus:ring-[#0050cd]/15 transition-colors"
          >
            <option value="ALL">Tất cả phân hệ ({modules.length})</option>
            {modules.map((m) => (
              <option key={m.module} value={m.module}>
                {m.moduleLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Tổng danh mục:{' '}
          <span className="font-mono tabular-nums font-bold text-slate-900">
            {totalPermissions}
          </span>{' '}
          quyền ·{' '}
          <span className="font-mono tabular-nums font-bold text-slate-900">{roles.length}</span>{' '}
          vai trò
        </div>
      </div>

      {/* Matrix Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-230px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200 shadow-xs">
              <tr>
                <th className="px-4 py-3 min-w-[260px] text-[11px] font-bold uppercase tracking-wider text-slate-600 sticky left-0 z-30 bg-slate-50 border-r border-slate-200">
                  Phân hệ / Quyền hạn
                </th>
                {roles.map((r) => {
                  const count = (draftByRole[r.id] || []).length;
                  return (
                    <th
                      key={r.id}
                      className="px-3 py-3 text-center min-w-[120px] border-l border-slate-200/80 bg-slate-50"
                    >
                      <div className="font-bold text-xs text-slate-900 whitespace-nowrap">
                        {r.displayName}
                      </div>
                      <div className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-mono tabular-nums font-semibold text-[#0050cd]">
                        {count}/{totalPermissions}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredModules.length === 0 ? (
                <tr>
                  <td colSpan={roles.length + 1} className="p-8 text-center text-sm text-slate-500">
                    Không có quyền nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredModules.map((mod) => {
                  const isCollapsed = Boolean(collapsedModules[mod.module]);
                  const modPermCount = mod.resources.reduce(
                    (acc, r) => acc + r.permissions.length,
                    0
                  );
                  return (
                    <React.Fragment key={mod.module}>
                      {/* Module Group Header Row */}
                      <tr className="bg-slate-100/90 border-y border-slate-200">
                        <td
                          colSpan={roles.length + 1}
                          className="px-4 py-2.5 sticky left-0 z-10 bg-slate-100/90"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedModules((prev) => ({
                                ...prev,
                                [mod.module]: !isCollapsed,
                              }))
                            }
                            className="flex items-center justify-between w-full text-left font-bold text-xs text-slate-900 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2">
                              <span>{mod.moduleLabel}</span>
                              <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-mono tabular-nums font-semibold text-slate-600">
                                {modPermCount}
                              </span>
                            </span>
                            <span className="text-[11px] font-semibold text-[#0050cd]">
                              {isCollapsed ? 'Mở rộng' : 'Thu gọn'}
                            </span>
                          </button>
                        </td>
                      </tr>

                      {!isCollapsed &&
                        mod.resources.map((res) => (
                          <React.Fragment key={res.resource}>
                            <tr className="bg-slate-50/70">
                              <td
                                colSpan={roles.length + 1}
                                className="px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"
                              >
                                {res.resourceLabel}
                              </td>
                            </tr>
                            {res.permissions.map((perm) => (
                              <tr key={perm.code} className="hover:bg-blue-50/35 transition-colors">
                                <td
                                  title={perm.code}
                                  className="px-4 py-2.5 sticky left-0 z-10 bg-white border-r border-slate-200"
                                >
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-medium text-slate-800">
                                      {perm.name}
                                    </span>
                                    {perm.lockedForAdmin && (
                                      <StatusPill label="Cốt lõi" tone="primary" />
                                    )}
                                    {!perm.lockedForAdmin && perm.isCritical && (
                                      <StatusPill label="Nhạy cảm" tone="warning" />
                                    )}
                                  </div>
                                </td>
                                {roles.map((r) => {
                                  const checked = (draftByRole[r.id] || []).includes(perm.code);
                                  const locked =
                                    r.code.toUpperCase() === 'ADMIN' && perm.lockedForAdmin;
                                  return (
                                    <td
                                      key={`${perm.code}-${r.id}`}
                                      className="px-3 py-2.5 text-center border-l border-slate-100"
                                    >
                                      <input
                                        type="checkbox"
                                        aria-label={`${perm.name} - ${r.displayName}`}
                                        checked={checked}
                                        disabled={locked}
                                        onChange={() => toggleCell(r.id, perm.code, locked)}
                                        className="w-4 h-4 rounded border-slate-300 text-[#0050cd] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                      />
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sticky Dirty State Bar */}
      {changesSummary.isDirty && (
        <div className="sticky bottom-4 z-30 rounded-2xl bg-[#0c2340] text-white px-5 py-3.5 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs">
            Đang chỉnh sửa{' '}
            <span className="font-mono font-bold text-blue-300">
              {changesSummary.changedRoleIds.length}
            </span>{' '}
            vai trò:{' '}
            <span className="font-mono font-bold text-emerald-300">
              +{changesSummary.addedCount}
            </span>{' '}
            cấp thêm,{' '}
            <span className="font-mono font-bold text-rose-300">
              -{changesSummary.removedCount}
            </span>{' '}
            thu hồi
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDraftByRole(initialByRole)}
              className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Hủy thay đổi
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveClick}
              className="h-9 px-4 rounded-xl bg-[#0050cd] hover:bg-[#003ea1] text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu ma trận phân quyền'}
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
              <span className="font-mono font-bold text-rose-600">
                {changesSummary.criticalRemovedCount}
              </span>{' '}
              quyền nhạy cảm. Thay đổi sẽ có hiệu lực ngay lập tức đối với các tài khoản đang đăng
              nhập.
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
