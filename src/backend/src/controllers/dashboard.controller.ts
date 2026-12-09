import { Request, Response } from 'express';
import { dashboardService } from '../services/dashboard.service';
import { multiDashboardService, DashboardPeriodKey, DashboardScope } from '../services/multi-dashboard.service';

export const getWorkshopDashboard = async (_req: Request, res: Response) => {
  try {
    const result = await dashboardService.getWorkshopDashboard();
    res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ success: false, message: msg });
  }
};

const PORTAL_ROLES_MAP: Record<string, string[]> = {
  admin: ['ADMIN'],
  manager: ['MANAGER', 'ADMIN'],
  sa: ['SERVICE ADVISOR', 'SERVICE_ADVISOR', 'SA', 'ADVISOR', 'MANAGER', 'ADMIN'],
  staff: ['TECHNICIAN', 'DESK STAFF', 'PARTS COORDINATOR', 'MANAGER', 'ADMIN'],
};

export const getMultiPortalDashboard = async (req: Request, res: Response) => {
  try {
    const rawPortal = req.params.portal;
    const portal = (typeof rawPortal === 'string' ? rawPortal : Array.isArray(rawPortal) ? rawPortal[0] : '').toLowerCase();
    const allowedPortals = ['admin', 'manager', 'sa', 'staff'];

    if (!allowedPortals.includes(portal)) {
      return res.status(400).json({
        success: false,
        message: 'Portal không hợp lệ. Giá trị cho phép: admin, manager, sa, staff',
      });
    }

    const userRoles = req.user?.roles || [];
    const allowedRoles = PORTAL_ROLES_MAP[portal] || [];
    const hasRole = userRoles.some((r) => allowedRoles.includes(r.toUpperCase()));

    if (!hasRole) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền truy cập bảng điều khiển này.',
      });
    }

    const period = (req.query.period as DashboardPeriodKey) || '7days';
    const scope = (req.query.scope as DashboardScope) || 'my';
    const startDate = req.query.start_date as string | undefined;
    const endDate = req.query.end_date as string | undefined;
    const userId = req.user?.id || 0;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Không xác định được người dùng.',
      });
    }

    let result;
    switch (portal) {
      case 'admin':
        result = await multiDashboardService.getAdminDashboard(period, startDate, endDate);
        break;
      case 'manager':
        result = await multiDashboardService.getManagerDashboard(
          period,
          startDate,
          endDate,
          req.query.include_completed === 'true'
        );
        break;
      case 'sa':
        // Zero-trust isolation: SA portal always scopes strictly to req.user.id
        result = await multiDashboardService.getSaDashboard(userId, period, startDate, endDate);
        break;
      case 'staff':
        result = await multiDashboardService.getStaffDashboard(userId, scope, period, startDate, endDate);
        break;
    }

    return res.status(200).json({
      success: true,
      data: result,
      message: `Lấy dữ liệu dashboard ${portal} thành công`,
      meta: { timestamp: new Date().toISOString() },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Lỗi xử lý bảng điều khiển';
    return res.status(500).json({
      success: false,
      message: msg,
    });
  }
};
