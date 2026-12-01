import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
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
router.post('/', authorize('ADMIN'), createEmployee);

// UC-56: Cập nhật nhân viên
router.put('/:id', authorize('ADMIN'), updateEmployee);

// UC-57: Vô hiệu hóa nhân viên
router.delete('/:id', authorize('ADMIN'), deactivateEmployee);

// Khôi phục nhân viên
router.patch('/:id/reactivate', authorize('ADMIN'), reactivateEmployee);

export default router;
