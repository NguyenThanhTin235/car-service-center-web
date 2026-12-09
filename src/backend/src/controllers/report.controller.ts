import { Request, Response } from 'express';
import { reportService } from '../services/report.service';
import { warrantyReportQuerySchema } from '../dtos/report.dto';

export const getOperationalReport = async (req: Request, res: Response) => {
  try {
    const type = (req.query.type as string) || 'revenue';
    const start = req.query.start as string | undefined;
    const end = req.query.end as string | undefined;

    if (!['revenue', 'services', 'inventory'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Loại báo cáo không hợp lệ (revenue, services hoặc inventory)' });
    }

    const result = await reportService.getOperationalReport(type as 'revenue' | 'services' | 'inventory', start, end);
    res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const isInvalidPeriod = msg.includes('Khoảng thời gian không hợp lệ');
    res.status(isInvalidPeriod ? 400 : 500).json({ success: false, message: msg });
  }
};

/**
 * GET /api/reports/warranty
 * UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành
 * Đối tượng: Chỉ duy nhất Quản lý dịch vụ hoặc Quản trị viên hệ thống.
 */
export const getWarrantyReport = async (req: Request, res: Response) => {
  try {
    const allowedRoles = ['SERVICE_MANAGER', 'SYSTEM_ADMIN', 'ADMIN', 'MANAGER'];
    const userRoles: string[] = req.user
      ? Array.isArray(req.user.roles) && req.user.roles.length > 0
        ? req.user.roles
        : ['CUSTOMER']
      : [];

    const hasPermission = userRoles.some((r) => allowedRoles.includes(r.toUpperCase()));
    if (!hasPermission) {
      console.warn(
        `[SECURITY WARNING - UC-86] Người dùng ID ${req.user?.id} (Roles: ${userRoles.join(
          ', '
        )}) cố gắng truy cập trái phép Báo cáo Quản trị Bảo hành.`
      );
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền truy cập dữ liệu báo cáo tài chính và chất lượng của xưởng.',
      });
    }

    const { error, value } = warrantyReportQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details.map((d) => d.message).join('; '),
      });
    }

    const result = await reportService.getWarrantyReport(value, userRoles);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Lỗi khi trích xuất báo cáo bảo hành quản trị.';
    const isForbidden = msg.includes('quyền truy cập');
    const isInvalidPeriod = msg.includes('Khoảng thời gian không hợp lệ');
    const statusCode = isForbidden ? 403 : isInvalidPeriod ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: msg,
    });
  }
};
