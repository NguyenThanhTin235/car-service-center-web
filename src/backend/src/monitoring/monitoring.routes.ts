import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { monitoringController } from './monitoring.controller';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/overview', monitoringController.overview.bind(monitoringController));
router.get('/infra/metrics', monitoringController.infraMetrics.bind(monitoringController));
router.get('/infra/logs', monitoringController.infraLogs.bind(monitoringController));
router.get('/infra/cost', monitoringController.infraCost.bind(monitoringController));
router.get('/application', monitoringController.application.bind(monitoringController));
router.get('/api-performance', monitoringController.apiPerformance.bind(monitoringController));
router.get('/integrations', monitoringController.integrations.bind(monitoringController));
router.get('/business-health', monitoringController.businessHealth.bind(monitoringController));
router.get('/security-availability', monitoringController.securityAvailability.bind(monitoringController));
router.get('/alerts', monitoringController.alerts.bind(monitoringController));

export default router;
