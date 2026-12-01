import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/service-category.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

// UC-63: Xem danh sách danh mục dịch vụ
router.get('/', authorize(...READ_ROLES), getCategories);

// UC-62: Tạo danh mục dịch vụ
router.post('/', authorize('ADMIN'), createCategory);

// UC-64: Cập nhật danh mục dịch vụ
router.put('/:id', authorize('ADMIN'), updateCategory);

// UC-65: Xóa danh mục dịch vụ
router.delete('/:id', authorize('ADMIN'), deleteCategory);

export default router;
