import Joi from 'joi';

export const infraMetricsQuerySchema = Joi.object({
  range: Joi.string().valid('1h', '6h', '24h', '7d').default('1h'),
});

export const infraLogsQuerySchema = Joi.object({
  group: Joi.string().valid('staging-app', 'prod-app', 'nginx').default('prod-app'),
  stream: Joi.string().trim().max(256).allow('').optional(),
  keyword: Joi.string().trim().max(120).allow('').optional(),
  level: Joi.string().valid('INFO', 'WARN', 'ERROR').allow('').optional(),
  fromDate: Joi.date().iso().optional(),
  toDate: Joi.date().iso().optional(),
  nextToken: Joi.string().trim().max(1024).allow('').optional(),
  limit: Joi.number().integer().min(1).max(100).default(50),
});

export const runtimeWindowQuerySchema = Joi.object({
  window: Joi.number().valid(15, 60).default(15),
});

export const apiPerfQuerySchema = Joi.object({
  window: Joi.number().valid(15, 60).default(60),
  sortBy: Joi.string().valid('p95', 'errorRate', 'count').default('p95'),
});

export const alertsQuerySchema = Joi.object({
  status: Joi.string().valid('ALL', 'ALARM', 'OK').default('ALL'),
});
