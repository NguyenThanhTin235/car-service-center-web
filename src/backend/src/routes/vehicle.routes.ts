import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import {
  getMyVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  restoreVehicle,
} from '../controllers/vehicle.controller';

const router = Router();

// Tất cả routes cần xác thực
router.use(authenticate);

// UC-08: Lấy danh sách xe của tôi
router.get('/', requirePermissions('crm.vehicle.view'), getMyVehicles);

// UC-07: Thêm xe mới
router.post('/', requirePermissions('crm.vehicle.create'), createVehicle);

// UC-09: Cập nhật xe
router.put('/:id', requirePermissions('crm.vehicle.update'), updateVehicle);

// UC-10: Xóa hoặc vô hiệu hóa xe
router.delete('/:id', requirePermissions('crm.vehicle.delete'), deleteVehicle);

// Kích hoạt lại xe đã vô hiệu hóa
router.patch('/:id/restore', requirePermissions('crm.vehicle.update'), restoreVehicle);

export default router;
