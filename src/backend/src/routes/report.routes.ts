import { Router } from 'express';
import { getOperationalReport } from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';

const router = Router();

// GET /api/reports/operational?type=revenue|services|inventory&start=YYYY-MM-DD&end=YYYY-MM-DD
router.get('/operational', authenticate, requirePermissions('analytics.report.view'), getOperationalReport);

export default router;
