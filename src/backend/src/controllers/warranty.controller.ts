import { Request, Response } from 'express';
import { WarrantyService } from '../services/warranty.service';
import { extractRequestUser } from '../utils/http-response.util';

const warrantyService = new WarrantyService();

function buildWarrantyUserContext(req: Request) {
  if (!req.user) return undefined;
  const { userId, userRoles } = extractRequestUser(req);
  const rawRole = (req.user as { role?: string } | undefined)?.role;
  return {
    userId,
    roles: userRoles.length > 0 ? userRoles : [rawRole || 'CUSTOMER'],
  };
}

function sendWarrantyError(res: Response, error: unknown, fallback: string): void {
  const message = error instanceof Error ? error.message : '';
  const statusCode = message.includes('Không tìm thấy')
    ? 404
    : message.includes('quyền truy cập')
      ? 403
      : 400;
  res.status(statusCode).json({ success: false, message: message || fallback });
}

/**
 * GET /api/warranty/vehicles/:vehicleId/eligibility
 * UC-81: Tra cứu thông tin hạn bảo hành theo ID xe (chỉ tính theo tháng)
 */
export const checkVehicleWarrantyEligibility = async (req: Request, res: Response): Promise<void> => {
  try {
    const vehicleId = Number(req.params.vehicleId);
    if (Number.isNaN(vehicleId) || vehicleId <= 0) {
      res.status(400).json({ success: false, message: 'Mã phương tiện không hợp lệ.' });
      return;
    }
    const result = await warrantyService.checkVehicleWarrantyEligibility(
      { vehicleId },
      buildWarrantyUserContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    sendWarrantyError(res, error, 'Lỗi khi tra cứu thông tin bảo hành phương tiện.');
  }
};

/**
 * GET /api/warranty/lookup
 * UC-81: Tra cứu bảo hành linh hoạt theo Biển số xe hoặc vehicleId
 */
export const lookupWarranty = async (req: Request, res: Response): Promise<void> => {
  try {
    const { licensePlate, vehicleId } = req.query;
    if (!licensePlate && !vehicleId) {
      res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp Biển số xe (licensePlate) hoặc Mã xe (vehicleId) để tra cứu.',
      });
      return;
    }
    const result = await warrantyService.checkVehicleWarrantyEligibility(
      {
        vehicleId: vehicleId ? Number(vehicleId) : undefined,
        licensePlate: licensePlate ? String(licensePlate) : undefined,
      },
      buildWarrantyUserContext(req)
    );
    res.status(200).json({ success: true, data: result });
  } catch (error: unknown) {
    sendWarrantyError(res, error, 'Lỗi khi tra cứu thông tin bảo hành.');
  }
};

/**
 * GET /api/warranty/vehicles/:vehicleId/history
 * UC-83: Lấy danh sách phiếu dịch vụ đã hoàn thành của xe để nhân viên chọn phiếu gốc
 */
export const getCompletedWorkOrdersForVehicle = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const vehicleId = Number(req.params.vehicleId);
    if (Number.isNaN(vehicleId) || vehicleId <= 0) {
      res.status(400).json({ success: false, message: 'Mã phương tiện không hợp lệ.' });
      return;
    }
    const data = await warrantyService.getCompletedWorkOrdersForVehicle(vehicleId);
    res.status(200).json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error && error.message ? error.message : 'Lỗi khi tải lịch sử phiếu dịch vụ của xe.';
    res.status(400).json({ success: false, message });
  }
};
