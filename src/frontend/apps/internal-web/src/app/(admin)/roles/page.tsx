'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import StatusPill from '@/components/shared/StatusPill';
import RoleFormModal from '@/components/admin/rbac/RoleFormModal';
import { MONITORING_TILE_THEMES } from '@/components/admin/monitoring/monitoring-labels';
import { rbacApi, RbacRoleListItem } from '@/lib/api/rbac.api';

export default function RolesManagementPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<RbacRoleListItem[]>([]);
  const [totalCatalogPerms, setTotalCatalogPerms] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RbacRoleListItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        rbacApi.listRoles({
          search: search.trim() || undefined,
          type: typeFilter === 'ALL' ? undefined : typeFilter,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
        }),
        rbacApi.listPermissions(),
      ]);
      setRoles(rolesRes);
      setTotalCatalogPerms(permsRes.totalPermissions);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không thể tải danh sách vai trò.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const assignableRoles = useMemo(
    () => roles.filter((r) => r.isAssignablePermissions),
    [roles]
  );

  const stats = useMemo(() => {
    const systemCount = assignableRoles.filter((r) => r.isSystem).length;
    const customCount = assignableRoles.filter((r) => !r.isSystem).length;
    return { total: assignableRoles.length, systemCount, customCount };
  }, [assignableRoles]);

  const handleSaveRole = async (payload: {
    code: string;
    displayName: string;
    description: string;
    portalScope: 'INTERNAL' | 'CUSTOMER' | 'NONE';
    cloneFromRoleId?: number;
  }) => {
    if (editingRole) {
      await rbacApi.updateRole(editingRole.id, {
        displayName: payload.displayName,
        description: payload.description,
      });
      toast.success('Đã cập nhật thông tin vai trò');
    } else {
      await rbacApi.createRole(payload);
      toast.success('Đã tạo vai trò mới');
    }
    await loadData();
  };

  const handleToggleStatus = async (role: RbacRoleListItem) => {
    try {
      await rbacApi.toggleRoleStatus(role.id, !role.isActive);
      toast.success(role.isActive ? 'Đã vô hiệu hóa vai trò' : 'Đã kích hoạt vai trò');
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể đổi trạng thái vai trò.');
    }
  };

  const handleDelete = async (role: RbacRoleListItem) => {
    try {
      await rbacApi.deleteRole(role.id);
      toast.success(`Đã xóa vai trò ${role.displayName}`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xóa vai trò.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 4-Card Bento KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { theme: MONITORING_TILE_THEMES.navy, label: 'Tổng số vai trò', value: stats.total },
          { theme: MONITORING_TILE_THEMES.cobalt, label: 'Vai trò hệ thống', value: stats.systemCount },
          { theme: MONITORING_TILE_THEMES.obsidian, label: 'Vai trò tùy chỉnh', value: stats.customCount },
          { theme: MONITORING_TILE_THEMES.indigo, label: 'Quyền trong danh mục', value: totalCatalogPerms },
        ].map((tile) => (
          <div
            key={tile.label}
            className={`rounded-2xl p-5 min-h-[112px] flex flex-col justify-between ${tile.theme.container}`}
          >
            <span className={`text-xs font-semibold tracking-wide ${tile.theme.label}`}>
              {tile.label}
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums tracking-tight mt-2">
              {tile.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Actions Bar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mã vai trò..."
            className="h-10 w-full sm:w-64 px-3.5 rounded-xl border border-slate-200 text-xs text-slate-900"
          />
          <select
            aria-label="Lọc loại vai trò"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'SYSTEM' | 'CUSTOM')}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="ALL">Tất cả loại</option>
            <option value="SYSTEM">Hệ thống</option>
            <option value="CUSTOM">Tùy chỉnh</option>
          </select>
          <select
            aria-label="Lọc trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Vô hiệu hóa</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingRole(null);
            setModalOpen(true);
          }}
          className="h-10 px-4 rounded-xl bg-[#0050cd] hover:bg-[#003ea1] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
        >
          + Tạo vai trò mới
        </button>
      </div>

      {/* Table */}
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <p className="text-sm text-rose-800 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="h-9 px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
          >
            Thử lại
          </button>
        </div>
      ) : loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : assignableRoles.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Không tìm thấy vai trò nào phù hợp.
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3 text-center">Tài khoản</th>
                  <th className="px-4 py-3 text-center">Quyền hạn</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignableRoles.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => router.push(`/roles/${r.id}`)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-sm text-slate-900">{r.displayName}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPill
                          label={r.isSystem ? 'Hệ thống' : 'Tùy chỉnh'}
                          tone={r.isSystem ? 'primary' : 'purple'}
                        />
                        {!r.isAssignablePermissions && (
                          <StatusPill label="Định danh · Không phân quyền" tone="neutral" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono tabular-nums font-bold text-slate-900">
                      {r.userCount}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono tabular-nums font-bold text-[#0050cd]">
                      {r.isAssignablePermissions ? r.permissionCount : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <StatusPill
                        label={r.isActive ? 'Hoạt động' : 'Vô hiệu hóa'}
                        tone={r.isActive ? 'success' : 'danger'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RoleFormModal
        open={modalOpen}
        editingRole={editingRole}
        allRoles={roles}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveRole}
      />
    </div>
  );
}
