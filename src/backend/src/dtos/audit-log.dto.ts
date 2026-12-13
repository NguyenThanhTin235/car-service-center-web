import Joi from 'joi';
import { AuditAction, AuditStatus } from '@prisma/client';

const AUDIT_ACTIONS = Object.values(AuditAction);
const AUDIT_STATUSES = Object.values(AuditStatus);

export const listAuditLogsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().max(150).allow('').optional(),
  module: Joi.string().trim().max(50).allow('').optional(),
  action: Joi.string().valid(...AUDIT_ACTIONS).allow('').optional(),
  actorRole: Joi.string().trim().max(50).allow('').optional(),
  userId: Joi.number().integer().positive().optional(),
  entityType: Joi.string().trim().max(50).allow('').optional(),
  entityId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid(...AUDIT_STATUSES).allow('').optional(),
  requestId: Joi.string().trim().max(64).allow('').optional(),
  fromDate: Joi.date().iso().optional(),
  toDate: Joi.date().iso().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  format: Joi.string().valid('csv', 'json').default('csv'),
});

export const exportAuditLogsQuerySchema = Joi.object({
  search: Joi.string().trim().max(150).allow('').optional(),
  module: Joi.string().trim().max(50).allow('').optional(),
  action: Joi.string().valid(...AUDIT_ACTIONS).allow('').optional(),
  actorRole: Joi.string().trim().max(50).allow('').optional(),
  userId: Joi.number().integer().positive().optional(),
  entityType: Joi.string().trim().max(50).allow('').optional(),
  entityId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid(...AUDIT_STATUSES).allow('').optional(),
  requestId: Joi.string().trim().max(64).allow('').optional(),
  fromDate: Joi.date().iso().optional(),
  toDate: Joi.date().iso().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  format: Joi.string().valid('csv', 'json').default('csv'),
});

export const auditLogIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});
