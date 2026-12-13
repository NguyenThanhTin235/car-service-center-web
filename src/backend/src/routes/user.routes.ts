import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deactivateUser,
  reactivateUser,
  resetUserPassword,
} from '../controllers/user.controller';

const router = Router();

router.use(authenticate);

// UC-51: Danh sách tài khoản
router.get('/', requirePermissions('user.account.view'), getUsers);

// UC-51: Chi tiết tài khoản
router.get('/:id', requirePermissions('user.account.view'), getUserById);

// UC-50: Thêm tài khoản
router.post('/', requirePermissions('user.account.create'), createUser);

// UC-52: Cập nhật tài khoản
router.put('/:id', requirePermissions('user.account.update'), updateUser);

// UC-53: Vô hiệu hóa tài khoản
router.delete('/:id', requirePermissions('user.account.deactivate'), deactivateUser);

// Khôi phục tài khoản
router.patch('/:id/reactivate', requirePermissions('user.account.deactivate'), reactivateUser);

// Đặt lại mật khẩu
router.patch('/:id/reset-password', requirePermissions('user.account.reset_password'), resetUserPassword);

export default router;
