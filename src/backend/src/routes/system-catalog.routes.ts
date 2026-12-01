import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import {
  getCatalogs,
  createCatalog,
  updateCatalog,
  toggleCatalog,
  deleteCatalog,
  getBookingConfig,
  updateBookingConfig,
} from '../controllers/system-catalog.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

// Cấu hình khung giờ & ràng buộc ngày giờ đặt lịch (Admin quản trị, Staff đọc)
router.get('/booking-config', authorize(...READ_ROLES), getBookingConfig);
router.put('/booking-config', authorize('ADMIN'), updateBookingConfig);

// UC-71: Danh sách danh mục chung
router.get('/', authorize(...READ_ROLES), getCatalogs);

// UC-70: Tạo danh mục chung
router.post('/', authorize('ADMIN'), createCatalog);

// UC-72: Cập nhật danh mục chung
router.put('/:id', authorize('ADMIN'), updateCatalog);

// UC-73: Toggle active/inactive
router.patch('/:id/toggle', authorize('ADMIN'), toggleCatalog);

// UC-74: Xóa danh mục chung
router.delete('/:id', authorize('ADMIN'), deleteCatalog);

export default router;
