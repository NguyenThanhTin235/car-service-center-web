import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { auditLogController } from '../controllers/audit-log.controller';

const router = Router();

// Strictly ADMIN-only and strictly Read-Only (Append-only audit trail)
router.use(authenticate, authorize('ADMIN'));

router.get('/', auditLogController.list.bind(auditLogController));
router.get('/meta', auditLogController.meta.bind(auditLogController));
router.get('/export', auditLogController.exportCsv.bind(auditLogController));
router.get('/:id', auditLogController.getById.bind(auditLogController));

export default router;
