import apiClient from '../axios';

export interface RbacRoleListItem {
  id: number;
  name: string;
  code: string;
  displayName: string;
  description: string;
  portalScope: 'INTERNAL' | 'CUSTOMER' | 'NONE';
  isSystem: boolean;
  isAssignablePermissions: boolean;
  isActive: boolean;
  userCount: number;
  permissionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RbacRoleUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
}

export interface RbacRoleDetail {
  id: number;
  name: string;
  code: string;
  displayName: string;
  description: string;
  portalScope: 'INTERNAL' | 'CUSTOMER' | 'NONE';
  isSystem: boolean;
  isAssignablePermissions: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  permissionCodes: string[];
  users: RbacRoleUser[];
}

export interface PermissionCatalogItem {
  id: number;
  code: string;
  action: string;
  name: string;
  description: string;
  isCritical: boolean;
  lockedForAdmin: boolean;
}

export interface PermissionCatalogResource {
  resource: string;
  resourceLabel: string;
  permissions: PermissionCatalogItem[];
}

export interface PermissionCatalogModule {
  module: string;
  moduleLabel: string;
  resources: PermissionCatalogResource[];
}

export interface PermissionCatalogResponse {
  totalPermissions: number;
  modules: PermissionCatalogModule[];
}

export const rbacApi = {
  async getMyPermissions(signal?: AbortSignal): Promise<{
    roles: string[];
    permissions: string[];
    portalScopes: string[];
  }> {
    const res = await apiClient.get('/api/auth/me/permissions', { signal });
    return res.data.data;
  },

  async listRoles(
    params?: { search?: string; type?: string; status?: string },
    signal?: AbortSignal
  ): Promise<RbacRoleListItem[]> {
    const res = await apiClient.get('/api/rbac/roles', { params, signal });
    return res.data.data;
  },

  async getRoleDetail(id: number, signal?: AbortSignal): Promise<RbacRoleDetail> {
    const res = await apiClient.get(`/api/rbac/roles/${id}`, { signal });
    return res.data.data;
  },

  async listPermissions(signal?: AbortSignal): Promise<PermissionCatalogResponse> {
    const res = await apiClient.get('/api/rbac/permissions', { signal });
    return res.data.data;
  },

  async createRole(payload: {
    code: string;
    displayName: string;
    description?: string;
    portalScope?: 'INTERNAL' | 'CUSTOMER' | 'NONE';
    cloneFromRoleId?: number;
  }): Promise<RbacRoleDetail> {
    const res = await apiClient.post('/api/rbac/roles', payload);
    return res.data.data;
  },

  async updateRole(
    id: number,
    payload: { displayName?: string; description?: string }
  ): Promise<RbacRoleDetail> {
    const res = await apiClient.put(`/api/rbac/roles/${id}`, payload);
    return res.data.data;
  },

  async toggleRoleStatus(id: number, isActive: boolean): Promise<{ id: number; isActive: boolean }> {
    const res = await apiClient.patch(`/api/rbac/roles/${id}/status`, { isActive });
    return res.data.data;
  },

  async deleteRole(id: number): Promise<{ deletedId: number }> {
    const res = await apiClient.delete(`/api/rbac/roles/${id}`);
    return res.data.data;
  },

  async updateRolePermissions(id: number, permissionCodes: string[]): Promise<RbacRoleDetail> {
    const res = await apiClient.put(`/api/rbac/roles/${id}/permissions`, { permissionCodes });
    return res.data.data;
  },

  async assignUserToRole(roleId: number, userId: number): Promise<RbacRoleDetail> {
    const res = await apiClient.post(`/api/rbac/roles/${roleId}/users`, { userId });
    return res.data.data;
  },

  async removeUserFromRole(roleId: number, userId: number): Promise<RbacRoleDetail> {
    const res = await apiClient.delete(`/api/rbac/roles/${roleId}/users/${userId}`);
    return res.data.data;
  },
};
