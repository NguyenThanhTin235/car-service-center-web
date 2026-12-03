import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deactivateEmployee,
  reactivateEmployee,
  getSkills,
} from '../controllers/employee.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

// Danh sách kỹ năng (dùng cho form thêm/sửa nhân viên)
router.get('/skills', authorize(...READ_ROLES), getSkills);

// UC-55: Danh sách nhân viên
router.get('/', authorize(...READ_ROLES), getEmployees);

// UC-55: Chi tiết nhân viên
router.get('/:id', authorize(...READ_ROLES), getEmployeeById);

// UC-54: Thêm nhân viên
router.post('/', requirePermissions('hr.employee.create'), createEmployee);

// UC-56: Cập nhật nhân viên
router.put('/:id', requirePermissions('hr.employee.update'), updateEmployee);

// UC-57: Vô hiệu hóa nhân viên
router.delete('/:id', requirePermissions('hr.employee.delete'), deactivateEmployee);

// Khôi phục nhân viên
router.patch('/:id/reactivate', requirePermissions('hr.employee.delete'), reactivateEmployee);

export default router;
