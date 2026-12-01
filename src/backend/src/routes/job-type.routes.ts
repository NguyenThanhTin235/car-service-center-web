import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import {
  getJobTypes,
  createJobType,
  updateJobType,
  toggleJobType,
  deleteJobType,
} from '../controllers/job-type.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR'];

// UC-63: Danh sách loại công việc
router.get('/', authorize(...READ_ROLES), getJobTypes);

// UC-62: Tạo loại công việc
router.post('/', authorize('ADMIN'), createJobType);

// UC-64: Cập nhật loại công việc
router.put('/:id', authorize('ADMIN'), updateJobType);

// UC-65: Toggle active/inactive
router.patch('/:id/toggle', authorize('ADMIN'), toggleJobType);

// UC-69: Xóa loại công việc (hard delete nếu không có ràng buộc)
router.delete('/:id', authorize('ADMIN'), deleteJobType);

export default router;
