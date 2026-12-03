import { Router } from 'express';
import { getOperationalReport, getWarrantyReport } from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';

const router = Router();

// GET /api/reports/operational?type=revenue|services|inventory&start=YYYY-MM-DD&end=YYYY-MM-DD
router.get('/operational', authenticate, requirePermissions('analytics.report.view'), getOperationalReport);

// GET /api/reports/warranty?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&groupBy=TECHNICIAN|CATEGORY|PART
// UC-87: Báo cáo Thống kê & Phân tích Quản trị Bảo hành (Chỉ Quản lý dịch vụ & Quản trị viên)
router.get(
  '/warranty',
  authenticate,
  requirePermissions('analytics.report.view'),
  getWarrantyReport
);

export default router;
