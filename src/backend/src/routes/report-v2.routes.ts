import { NextFunction, Request, Response, Router } from 'express';
import {
  exportReportV2,
  createExportJobV2,
  listExportJobsV2,
  getExportJobV2,
  downloadExportJobV2,
  getExecutiveReportV2,
  getFinancialReportV2,
  getInventoryReportV2,
  getQualityReportV2,
  getServicesReportV2,
  getWarrantyReportV2,
  getWorkforceReportV2,
  getWorkshopReportV2,
} from '../controllers/report-v2.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAnyPermission, requirePermissionSets } from '../middlewares/permission.middleware';
import { reportExportRateLimiter, reportReadRateLimiter } from '../middlewares/report-rate-limit.middleware';

const router = Router();
const canViewReports = requireAnyPermission('analytics.report.view');
const canViewFinancial = requireAnyPermission('analytics.report.view', 'analytics.report.financial.view');
const canViewOperations = requireAnyPermission('analytics.report.view', 'analytics.report.operations.view');
const canViewInventory = requireAnyPermission('analytics.report.view', 'analytics.report.inventory.view');
const canViewWorkforce = requireAnyPermission('analytics.report.view', 'analytics.report.workforce.view');

const canExportReport = (req: Request, res: Response, next: NextFunction) => {
  const scope = String(req.query.scope ?? req.body?.scope ?? '');
  const domain = scope === 'financial' ? 'financial'
    : ['operations', 'services', 'workshop'].includes(scope) ? 'operations'
      : scope === 'inventory' ? 'inventory'
        : scope === 'workforce' ? 'workforce'
          : null;
  const permissionSets: string[][] = [['analytics.report.view', 'analytics.report.export']];
  if (domain) permissionSets.push([`analytics.report.${domain}.view`, `analytics.report.${domain}.export`]);
  requirePermissionSets(...permissionSets)(req, res, next);
};

router.get('/executive', authenticate, canViewReports, reportReadRateLimiter, getExecutiveReportV2);
router.get('/financial', authenticate, canViewFinancial, reportReadRateLimiter, getFinancialReportV2);
router.get('/services', authenticate, canViewOperations, reportReadRateLimiter, getServicesReportV2);
router.get('/inventory', authenticate, canViewInventory, reportReadRateLimiter, getInventoryReportV2);
router.get('/workshop', authenticate, canViewOperations, reportReadRateLimiter, getWorkshopReportV2);
router.get('/workforce', authenticate, canViewWorkforce, reportReadRateLimiter, getWorkforceReportV2);
router.get('/quality', authenticate, canViewReports, reportReadRateLimiter, getQualityReportV2);
router.get('/warranty', authenticate, canViewReports, reportReadRateLimiter, getWarrantyReportV2);

router.post('/export-jobs', authenticate, canExportReport, reportExportRateLimiter, createExportJobV2);
router.get('/export-jobs', authenticate, listExportJobsV2);
router.get('/export-jobs/:jobId', authenticate, getExportJobV2);
router.get('/export-jobs/:jobId/download', authenticate, downloadExportJobV2);
router.get('/export', authenticate, canExportReport, reportExportRateLimiter, exportReportV2);

export default router;
