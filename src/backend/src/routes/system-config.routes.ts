import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import { systemConfigController } from '../controllers/system-config.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

router.get('/workshop', authorize(...READ_ROLES), systemConfigController.getWorkshop.bind(systemConfigController));
router.put('/workshop', requirePermissions('system.config.update'), systemConfigController.updateWorkshop.bind(systemConfigController));

router.get('/appearance', authorize(...READ_ROLES), systemConfigController.getAppearance.bind(systemConfigController));
router.put('/appearance', requirePermissions('system.config.update'), systemConfigController.updateAppearance.bind(systemConfigController));

router.get('/notifications', requirePermissions('system.config.view'), systemConfigController.getNotifications.bind(systemConfigController));
router.put('/notifications', requirePermissions('system.config.update'), systemConfigController.updateNotifications.bind(systemConfigController));

router.get('/maintenance', authorize(...READ_ROLES), systemConfigController.getMaintenance.bind(systemConfigController));
router.put('/maintenance', requirePermissions('system.maintenance.manage'), systemConfigController.updateMaintenance.bind(systemConfigController));

export default router;
