import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/permission.middleware';
import { rbacController } from './rbac.controller';

const router = Router();

router.use(authenticate);

router.get('/roles', requirePermissions('rbac.role.view'), (req, res) =>
  rbacController.listRoles(req, res)
);
router.get('/roles/:id', requirePermissions('rbac.role.view'), (req, res) =>
  rbacController.getRoleDetail(req, res)
);
router.get('/permissions', requirePermissions('rbac.role.view'), (req, res) =>
  rbacController.listPermissions(req, res)
);

router.post('/roles', requirePermissions('rbac.role.create'), (req, res) =>
  rbacController.createRole(req, res)
);
router.put('/roles/:id', requirePermissions('rbac.role.update'), (req, res) =>
  rbacController.updateRole(req, res)
);
router.patch('/roles/:id/status', requirePermissions('rbac.role.update'), (req, res) =>
  rbacController.toggleRoleStatus(req, res)
);
router.delete('/roles/:id', requirePermissions('rbac.role.delete'), (req, res) =>
  rbacController.deleteRole(req, res)
);

router.put('/roles/:id/permissions', requirePermissions('rbac.role.assign_permission'), (req, res) =>
  rbacController.updateRolePermissions(req, res)
);

router.post('/roles/:id/users', requirePermissions('user.role.assign'), (req, res) =>
  rbacController.assignUserToRole(req, res)
);
router.delete('/roles/:id/users/:userId', requirePermissions('user.role.assign'), (req, res) =>
  rbacController.removeUserFromRole(req, res)
);

export default router;
