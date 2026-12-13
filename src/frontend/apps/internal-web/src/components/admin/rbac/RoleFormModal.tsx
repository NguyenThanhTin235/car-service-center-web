'use client';

import React, { useEffect, useState } from 'react';
import { RbacRoleListItem } from '@/lib/api/rbac.api';

interface RoleFormModalProps {
  open: boolean;
  editingRole: RbacRoleListItem | null;
  allRoles: RbacRoleListItem[];
  onClose: () => void;
  onSubmit: (payload: {
    code: string;
    displayName: string;
    description: string;
    portalScope: 'INTERNAL' | 'CUSTOMER' | 'NONE';
    cloneFromRoleId?: number;
  }) => Promise<void>;
}

export default function RoleFormModal({
  open,
  editingRole,
  allRoles,
  onClose,
  onSubmit,
}: RoleFormModalProps) {
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [portalScope, setPortalScope] = useState<'INTERNAL' | 'CUSTOMER' | 'NONE'>('INTERNAL');
  const [cloneFromRoleId, setCloneFromRoleId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      queueMicrotask(() => {
        if (editingRole) {
          setCode(editingRole.code);
          setDisplayName(editingRole.displayName);
          setDescription(editingRole.description || '');
          setPortalScope(editingRole.portalScope);
          setCloneFromRoleId('');
        } else {
          setCode('');
          setDisplayName('');
          setDescription('');
          setPortalScope('INTERNAL');
          setCloneFromRoleId('');
        }
        setError(null);
      });
    }
  }, [open, editingRole]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole && !code.trim()) {
      setError('Vui lòng nhập mã vai trò.');
      return;
    }
    if (!displayName.trim()) {
      setError('Vui lòng nhập tên hiển thị.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        code: code.trim().toUpperCase(),
        displayName: displayName.trim(),
        description: description.trim(),
        portalScope,
        cloneFromRoleId: cloneFromRoleId ? Number(cloneFromRoleId) : undefined,
      });
      onClose();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'Không thể lưu thông tin vai trò.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingRole ? 'Cập nhật vai trò' : 'Tạo vai trò mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-semibold px-2 py-1"
          >
            Đóng
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã vai trò (Code)
            </label>
            <input
              type="text"
              value={code}
              disabled={Boolean(editingRole)}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
              placeholder="VD: WAREHOUSE_STAFF"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên hiển thị
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="VD: Nhân viên kho phụ tùng"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mô tả trách nhiệm
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả phạm vi công việc của vai trò này..."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-900"
            />
          </div>

          {!editingRole && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phạm vi cổng truy cập
                </label>
                <select
                  value={portalScope}
                  onChange={(e) =>
                    setPortalScope(e.target.value as 'INTERNAL' | 'CUSTOMER' | 'NONE')
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                >
                  <option value="INTERNAL">Cổng nội bộ (Nhân viên / Quản trị)</option>
                  <option value="NONE">Chỉ định danh (Không đăng nhập hệ thống)</option>
                </select>
              </div>

              {portalScope !== 'NONE' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sao chép bộ quyền từ vai trò có sẵn (tùy chọn)
                  </label>
                  <select
                    value={cloneFromRoleId}
                    onChange={(e) => setCloneFromRoleId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                  >
                    <option value="">Không sao chép (bắt đầu trống)</option>
                    {allRoles
                      .filter((r) => r.isAssignablePermissions)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.displayName} ({r.code}) — {r.permissionCount} quyền
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-4 rounded-xl bg-[#0050cd] text-white text-xs font-semibold hover:bg-[#003ea1] disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : editingRole ? 'Lưu thay đổi' : 'Tạo vai trò'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
