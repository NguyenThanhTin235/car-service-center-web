import { Request, Response } from 'express';
import { RbacHttpError, rbacService } from './rbac.service';

function handleError(res: Response, err: unknown, fallback: string) {
  if (err instanceof RbacHttpError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.statusCode,
      message: err.message,
      error: { code: err.code },
      timestamp: new Date().toISOString(),
    });
    return;
  }
  const msg = err instanceof Error ? err.message : fallback;
  res.status(500).json({
    success: false,
    code: 500,
    message: msg || fallback,
    error: { code: 'INTERNAL_SERVER_ERROR' },
    timestamp: new Date().toISOString(),
  });
}

function ok(res: Response, data: unknown, message = 'Thành công.', statusCode = 200) {
  res.status(statusCode).json({
    success: true,
    code: statusCode,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

export class RbacController {
  async listRoles(req: Request, res: Response) {
    try {
      const data = await rbacService.listRoles({
        search: req.query.search ? String(req.query.search) : undefined,
        type: req.query.type ? String(req.query.type) : undefined,
        status: req.query.status ? String(req.query.status) : undefined,
      });
      ok(res, data, 'Lấy danh sách vai trò thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể tải danh sách vai trò.');
    }
  }

  async getRoleDetail(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const data = await rbacService.getRoleDetail(roleId);
      ok(res, data, 'Lấy chi tiết vai trò thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể tải chi tiết vai trò.');
    }
  }

  async listPermissions(_req: Request, res: Response) {
    try {
      const data = await rbacService.listPermissionCatalog();
      ok(res, data, 'Lấy danh mục quyền hạn thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể tải danh mục quyền hạn.');
    }
  }

  async createRole(req: Request, res: Response) {
    try {
      const { code, displayName, description, portalScope, cloneFromRoleId } = req.body || {};
      if (!code || !displayName) {
        throw new RbacHttpError(400, 'VALIDATION_ERROR', 'Vui lòng nhập mã vai trò và tên hiển thị.');
      }
      const data = await rbacService.createRole(
        {
          code: String(code),
          displayName: String(displayName),
          description: description ? String(description) : undefined,
          portalScope,
          cloneFromRoleId: cloneFromRoleId ? Number(cloneFromRoleId) : undefined,
        },
        req.user!.id
      );
      ok(res, data, 'Tạo vai trò thành công.', 201);
    } catch (err) {
      handleError(res, err, 'Không thể tạo vai trò.');
    }
  }

  async updateRole(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const { displayName, description } = req.body || {};
      const data = await rbacService.updateRole(roleId, { displayName, description }, req.user!.id);
      ok(res, data, 'Cập nhật vai trò thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể cập nhật vai trò.');
    }
  }

  async toggleRoleStatus(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const isActive = Boolean(req.body?.isActive);
      const data = await rbacService.toggleRoleStatus(roleId, isActive, req.user!.id);
      ok(res, data, 'Cập nhật trạng thái vai trò thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể cập nhật trạng thái vai trò.');
    }
  }

  async deleteRole(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const data = await rbacService.deleteRole(roleId, req.user!.id);
      ok(res, data, 'Xóa vai trò thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể xóa vai trò.');
    }
  }

  async updateRolePermissions(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const permissionCodes = Array.isArray(req.body?.permissionCodes)
        ? req.body.permissionCodes.map(String)
        : [];
      const data = await rbacService.updateRolePermissions(roleId, permissionCodes, req.user!.id);
      ok(res, data, 'Cập nhật phân quyền thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể cập nhật phân quyền.');
    }
  }

  async assignUserToRole(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const userId = Number(req.body?.userId);
      if (!userId) {
        throw new RbacHttpError(400, 'VALIDATION_ERROR', 'Thiếu userId.');
      }
      const data = await rbacService.assignUserToRole(roleId, userId, req.user!.id);
      ok(res, data, 'Gán vai trò cho người dùng thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể gán vai trò cho người dùng.');
    }
  }

  async removeUserFromRole(req: Request, res: Response) {
    try {
      const roleId = Number(req.params.id);
      const userId = Number(req.params.userId);
      const data = await rbacService.removeUserFromRole(roleId, userId, req.user!.id);
      ok(res, data, 'Thu hồi vai trò khỏi người dùng thành công.');
    } catch (err) {
      handleError(res, err, 'Không thể thu hồi vai trò.');
    }
  }
}

export const rbacController = new RbacController();
