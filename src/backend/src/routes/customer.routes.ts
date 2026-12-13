import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import { getCustomers, getCustomerServiceHistory, addCustomerVehicle, createCustomer, updateCustomer, deleteCustomer, restoreCustomer, hardDeleteCustomer } from '../controllers/customer.controller';

const router = Router();

router.use(authenticate);

// Lấy danh sách khách hàng (kèm tìm kiếm)
router.get('/', requirePermissions('crm.customer.view'), getCustomers);

// Lấy lịch sử dịch vụ tại xưởng của khách hàng
router.get('/:id/service-history', requirePermissions('crm.customer.view'), getCustomerServiceHistory);

// Thêm nhanh phương tiện cho khách hàng
router.post('/:id/vehicles', requirePermissions('crm.vehicle.create'), addCustomerVehicle);

// Thêm mới khách hàng
router.post('/', requirePermissions('crm.customer.create'), createCustomer);

// Cập nhật thông tin khách hàng
router.put('/:id', requirePermissions('crm.customer.update'), updateCustomer);

// Xóa mềm khách hàng (UC-25)
router.delete('/:id', requirePermissions('crm.customer.delete'), deleteCustomer);

// Khôi phục khách hàng đã xóa
router.patch('/:id/restore', requirePermissions('crm.customer.restore'), restoreCustomer);

// Xóa vĩnh viễn khách hàng (chỉ ADMIN)
router.delete('/:id/hard', authorize('ADMIN'), requirePermissions('crm.customer.delete'), hardDeleteCustomer);

export default router;
