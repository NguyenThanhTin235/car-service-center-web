import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import { auditLogController } from '../controllers/audit-log.controller';

const router = Router();

router.use(authenticate);

router.get('/', requirePermissions('system.audit_log.view'), auditLogController.list.bind(auditLogController));
router.get('/meta', requirePermissions('system.audit_log.view'), auditLogController.meta.bind(auditLogController));
router.get('/export', requirePermissions('system.audit_log.export'), auditLogController.exportCsv.bind(auditLogController));
router.get('/:id', requirePermissions('system.audit_log.view'), auditLogController.getById.bind(auditLogController));

export default router;
