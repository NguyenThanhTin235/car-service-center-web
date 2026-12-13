import { Request, Response } from 'express';
import { VehicleService } from '../services/vehicle.service';

const vehicleService = new VehicleService();
const STAFF_ROLES = ['ADMIN', 'MANAGER', 'DESK STAFF', 'SA', 'STAFF', 'SERVICE_ADVISOR', 'TECHNICIAN'];

function handleVehicleError(res: Response, error: unknown, fallback = 'Lỗi xử lý phương tiện.', defaultCode = 400): void {
  const message = error instanceof Error && error.message ? error.message : fallback;
  const statusCode = message.includes('không có quyền')
    ? 403
    : message.includes('Không tìm thấy')
      ? 404
      : message.includes('Không thể xóa phương tiện này')
        ? 409
        : defaultCode;
  res.status(statusCode).json({ status: 'error', message });
}

// UC-08: Lấy danh sách xe của chính mình
export const getMyVehicles = async (req: Request, res: Response) => {
  try {
    const vehicles = await vehicleService.getMyVehicles(req.user!.id);
    res.json({ status: 'success', data: vehicles });
  } catch (error: unknown) {
    handleVehicleError(res, error, 'Lỗi khi tải danh sách xe.', 500);
  }
};

// UC-07: Thêm xe mới
export const createVehicle = async (req: Request, res: Response) => {
  try {
    const vehicle = await vehicleService.createVehicle(req.user!.id, req.body);
    res.status(201).json({ status: 'success', message: 'Thêm xe thành công.', data: vehicle });
  } catch (error: unknown) {
    const message = error instanceof Error && error.message ? error.message : 'Lỗi khi thêm xe.';
    res.status(message.includes('đã tồn tại') ? 409 : 400).json({ status: 'error', message });
  }
};

// UC-09: Cập nhật thông tin xe
export const updateVehicle = async (req: Request, res: Response) => {
  try {
    const isStaff = req.user?.roles?.some((r: string) => STAFF_ROLES.includes(r.toUpperCase())) || false;
    const updated = await vehicleService.updateVehicle(Number(req.params.id), req.user!.id, req.body, isStaff);
    res.json({ status: 'success', message: 'Cập nhật xe thành công.', data: updated });
  } catch (error: unknown) {
    handleVehicleError(res, error);
  }
};

// UC-10: Xóa hoặc vô hiệu hóa xe
export const deleteVehicle = async (req: Request, res: Response) => {
  try {
    const result = await vehicleService.deleteVehicle(Number(req.params.id), req.user!.id);
    res.json({ status: 'success', ...result });
  } catch (error: unknown) {
    handleVehicleError(res, error);
  }
};

// Kích hoạt lại xe đã tạm dừng
export const restoreVehicle = async (req: Request, res: Response) => {
  try {
    const result = await vehicleService.restoreVehicle(Number(req.params.id), req.user!.id);
    res.json({ status: 'success', ...result });
  } catch (error: unknown) {
    handleVehicleError(res, error);
  }
};
