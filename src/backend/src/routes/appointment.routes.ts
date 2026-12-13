import { Router } from 'express';
import { 
  getAppointments, 
  createAppointment, 
  updateAppointment, 
  confirmAppointment, 
  cancelAppointment,
  getAppointmentById,
  arriveAppointment
} from '../controllers/appointment.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';

const router = Router();

// Lấy danh sách & Chi tiết
router.get('/', authenticate, requirePermissions('booking.appointment.view'), getAppointments);
router.get('/:id', authenticate, requirePermissions('booking.appointment.view'), getAppointmentById);

// Thêm mới & Cập nhật
router.post('/', authenticate, requirePermissions('booking.appointment.create'), createAppointment);
router.put('/:id', authenticate, requirePermissions('booking.appointment.update'), updateAppointment);

// Đổi trạng thái
router.patch('/:id/confirm', authenticate, requirePermissions('booking.appointment.confirm'), confirmAppointment);
router.patch('/:id/cancel', authenticate, requirePermissions('booking.appointment.cancel'), cancelAppointment);
router.patch('/:id/arrive', authenticate, requirePermissions('booking.appointment.arrive'), arriveAppointment);

export default router;
