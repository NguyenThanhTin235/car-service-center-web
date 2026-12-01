import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import {
  getServices,
  getCategories,
  createService,
  updateService,
  toggleService,
  deleteService,
} from '../controllers/service.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

// Categories dropdown
router.get('/categories', authorize(...READ_ROLES), getCategories);

// UC-59: Danh sách danh mục dịch vụ
router.get('/', authorize(...READ_ROLES), getServices);

// UC-58: Tạo danh mục dịch vụ
router.post('/', authorize('ADMIN'), createService);

// UC-60: Cập nhật danh mục dịch vụ
router.put('/:id', authorize('ADMIN'), updateService);

// UC-61: Toggle active/inactive
router.patch('/:id/toggle', authorize('ADMIN'), toggleService);

// UC-61b: Xóa dịch vụ
router.delete('/:id', authorize('ADMIN'), deleteService);

export default router;
