'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import StatusPill from '@/components/shared/StatusPill';
import PermissionMatrixTree from '@/components/admin/rbac/PermissionMatrixTree';
import apiClient from '@/lib/axios';
import {
  PermissionCatalogModule,
  rbacApi,
  RbacRoleDetail,
} from '@/lib/api/rbac.api';

interface CandidateUser {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
}

export default function RoleDetailPage() {
  const params = useParams();
  const roleId = Number(params?.id);

  const [role, setRole] = useState<RbacRoleDetail | null>(null);
  const [modules, setModules] = useState<PermissionCatalogModule[]>([]);
  const [activeTab, setActiveTab] = useState<'permissions' | 'users'>('permissions');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [candidateUsers, setCandidateUsers] = useState<CandidateUser[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [assigningUserId, setAssigningUserId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    if (!roleId) return;
    setLoading(true);
    setError(null);
    try {
      const [detailRes, catalogRes] = await Promise.all([
        rbacApi.getRoleDetail(roleId),
        rbacApi.listPermissions(),
      ]);
      setRole(detailRes);
      setModules(catalogRes.modules);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Không thể tải chi tiết vai trò.');
    } finally {
      setLoading(false);
    }
  }, [roleId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleSavePermissions = async (nextCodes: string[]) => {
    try {
      const updated = await rbacApi.updateRolePermissions(roleId, nextCodes);
      setRole(updated);
      toast.success('Đã lưu phân quyền cho vai trò');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Không thể lưu phân quyền.');
      throw err;
    }
  };

  const handleRemoveUser = async (userId: number, email: string) => {
    try {
      const updated = await rbacApi.removeUserFromRole(roleId, userId);
      setRole(updated);
      toast.success(`Đã thu hồi vai trò khỏi ${email}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Không thể thu hồi vai trò.');
    }
  };

  const openAssignModal = async () => {
    setAssignModalOpen(true);
    setUserSearch('');
    setLoadingCandidates(true);
    try {
      const res = await apiClient.get('/api/users', { params: { limit: 100 } });
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setCandidateUsers(list);
    } catch {
      toast.error('Không thể tải danh sách tài khoản.');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleAssignUser = async (u: CandidateUser) => {
    setAssigningUserId(u.id);
    try {
      const updated = await rbacApi.assignUserToRole(roleId, u.id);
      setRole(updated);
      toast.success(`Đã gán vai trò cho ${u.email}`);
      setAssignModalOpen(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Không thể gán vai trò cho tài khoản.');
    } finally {
      setAssigningUserId(null);
    }
  };

  const filteredCandidates = useMemo(() => {
    const existingIds = new Set((role?.users || []).map((u) => u.id));
    const q = userSearch.trim().toLowerCase();
    return candidateUsers.filter((u) => {
      if (!u.is_active || existingIds.has(u.id)) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [candidateUsers, role?.users, userSearch]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-2xl bg-white border border-slate-200" />
        <div className="h-96 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error || !role) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-rose-800">{error || 'Không tìm thấy vai trò.'}</p>
        <Link
          href="/roles"
          className="inline-flex h-9 px-4 items-center rounded-xl bg-rose-600 text-white text-xs font-semibold"
        >
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const isAdminRole = role.code.toUpperCase() === 'ADMIN';

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/roles"
              className="text-xs font-semibold text-[#0050cd] hover:underline"
            >
              ← Danh sách vai trò
            </Link>
            <StatusPill
              label={role.isSystem ? 'Hệ thống' : 'Tùy chỉnh'}
              tone={role.isSystem ? 'primary' : 'purple'}
            />
            <StatusPill
              label={role.isActive ? 'Hoạt động' : 'Vô hiệu hóa'}
              tone={role.isActive ? 'success' : 'danger'}
            />
            {!role.isAssignablePermissions && (
              <StatusPill label="Định danh · Không phân quyền" tone="neutral" />
            )}
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {role.displayName}{' '}
            <span className="font-mono text-sm font-semibold text-slate-500">({role.code})</span>
          </h1>
          {role.description && <p className="text-xs text-slate-600">{role.description}</p>}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'permissions'
                ? 'bg-[#0050cd] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Ma trận phân quyền ({role.permissionCodes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'users'
                ? 'bg-[#0050cd] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Tài khoản thuộc vai trò ({role.users.length})
          </button>
        </div>
      </div>

      {activeTab === 'permissions' ? (
        !role.isAssignablePermissions ? (
          <div className="rounded-2xl bg-white border border-slate-200/90 p-8 text-center space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              Vai trò chỉ dùng để định danh nhân sự
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Vai trò <strong>{role.displayName}</strong> ({role.code}) không phải tác nhân đăng
              nhập hệ thống nên không gán quyền truy cập API hay màn hình quản trị.
            </p>
          </div>
        ) : (
          <PermissionMatrixTree
            key={`${role.id}-${role.permissionCodes.length}`}
            modules={modules}
            initialCodes={role.permissionCodes}
            isAdminRole={isAdminRole}
            canEdit={true}
            onSave={handleSavePermissions}
          />
        )
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách tài khoản được gán vai trò ({role.users.length})
            </h2>
            <button
              type="button"
              onClick={() => void openAssignModal()}
              className="h-9 px-3.5 rounded-xl bg-[#0050cd] hover:bg-[#003ea1] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              + Gán tài khoản
            </button>
          </div>
          {role.users.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Chưa có tài khoản nào được gán vai trò này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Họ và tên</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Số điện thoại</th>
                    <th className="px-4 py-3 text-center">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {role.users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{u.fullName}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{u.email}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{u.phone || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusPill
                          label={u.isActive ? 'Hoạt động' : 'Đã khóa'}
                          tone={u.isActive ? 'success' : 'danger'}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleRemoveUser(u.id, u.email)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold"
                        >
                          Thu hồi vai trò
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {assignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Gán tài khoản vào vai trò {role.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1"
              >
                Đóng
              </button>
            </div>
            <div className="p-4 space-y-3">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc email tài khoản..."
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs text-slate-900"
              />
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {loadingCandidates ? (
                  <div className="p-6 text-center text-xs text-slate-500">Đang tải...</div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Không còn tài khoản khả dụng phù hợp.
                  </div>
                ) : (
                  filteredCandidates.map((u) => (
                    <div
                      key={u.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {u.full_name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">
                          {u.email}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={assigningUserId === u.id}
                        onClick={() => void handleAssignUser(u)}
                        className="h-8 px-3 rounded-lg bg-[#0050cd]/10 text-[#0050cd] hover:bg-[#0050cd] hover:text-white text-xs font-semibold shrink-0 transition-colors disabled:opacity-50"
                      >
                        {assigningUserId === u.id ? 'Đang gán...' : 'Gán'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
