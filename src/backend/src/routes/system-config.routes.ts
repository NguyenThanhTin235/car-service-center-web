import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { systemConfigController } from '../controllers/system-config.controller';

const router = Router();

router.use(authenticate);

const READ_ROLES = ['ADMIN', 'MANAGER', 'SA', 'ADVISOR', 'DESK STAFF'];

router.get('/workshop', authorize(...READ_ROLES), systemConfigController.getWorkshop.bind(systemConfigController));
router.put('/workshop', authorize('ADMIN'), systemConfigController.updateWorkshop.bind(systemConfigController));

router.get('/appearance', authorize(...READ_ROLES), systemConfigController.getAppearance.bind(systemConfigController));
router.put('/appearance', authorize('ADMIN'), systemConfigController.updateAppearance.bind(systemConfigController));

router.get('/notifications', authorize('ADMIN'), systemConfigController.getNotifications.bind(systemConfigController));
router.put('/notifications', authorize('ADMIN'), systemConfigController.updateNotifications.bind(systemConfigController));

router.get('/maintenance', authorize(...READ_ROLES), systemConfigController.getMaintenance.bind(systemConfigController));
router.put('/maintenance', authorize('ADMIN'), systemConfigController.updateMaintenance.bind(systemConfigController));

export default router;
