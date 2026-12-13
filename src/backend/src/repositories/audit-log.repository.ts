import { AuditAction, AuditStatus, Prisma, PrismaClient } from '@prisma/client';
import prisma from '../utils/prisma';

export type PrismaTxOrClient = PrismaClient | Prisma.TransactionClient;

export interface AuditLogFilterParams {
  search?: string;
  module?: string;
  action?: AuditAction;
  actorRole?: string;
  userId?: number;
  entityType?: string;
  entityId?: number;
  status?: AuditStatus;
  requestId?: string;
  fromDate?: Date;
  toDate?: Date;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

const LIST_SELECT = {
  id: true,
  user_id: true,
  actor_name: true,
  actor_email: true,
  actor_role: true,
  module: true,
  action: true,
  entity_type: true,
  entity_id: true,
  entity_key: true,
  status: true,
  summary: true,
  error_code: true,
  ip_address: true,
  request_id: true,
  created_at: true,
} satisfies Prisma.AuditLogSelect;

function buildWhereClause(filters: AuditLogFilterParams): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.module) where.module = filters.module;
  if (filters.action) where.action = filters.action;
  if (filters.actorRole) where.actor_role = filters.actorRole;
  if (filters.userId !== undefined) where.user_id = filters.userId;
  if (filters.entityType) where.entity_type = filters.entityType;
  if (filters.entityId !== undefined) where.entity_id = filters.entityId;
  if (filters.status) where.status = filters.status;
  if (filters.requestId) where.request_id = filters.requestId;

  if (filters.fromDate || filters.toDate) {
    where.created_at = {};
    if (filters.fromDate) where.created_at.gte = filters.fromDate;
    if (filters.toDate) where.created_at.lte = filters.toDate;
  }

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim();
    where.OR = [
      { summary: { contains: q } },
      { actor_email: { contains: q } },
      { actor_name: { contains: q } },
      { entity_key: { contains: q } },
      { request_id: { contains: q } },
    ];
  }

  return where;
}

export class AuditLogRepository {
  async create(
    client: PrismaTxOrClient,
    data: Prisma.AuditLogUncheckedCreateInput
  ) {
    if (typeof client?.auditLog?.create !== 'function') {
      return null;
    }
    return client.auditLog.create({ data });
  }

  async findManyPaginated(filters: AuditLogFilterParams) {
    const where = buildWhereClause(filters);
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
    const skip = (page - 1) * limit;
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        select: LIST_SELECT,
        orderBy: [{ created_at: sortOrder }, { id: sortOrder }],
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findById(id: number) {
    return prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            email: true,
            is_active: true,
          },
        },
      },
    });
  }

  async findForExport(filters: AuditLogFilterParams, maxRows = 5000) {
    const where = buildWhereClause(filters);
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';
    return prisma.auditLog.findMany({
      where,
      select: {
        ...LIST_SELECT,
        user_agent: true,
      },
      orderBy: [{ created_at: sortOrder }, { id: sortOrder }],
      take: maxRows,
    });
  }

  async getQuickStats() {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [todayCount, failedLast24hCount, latestAdminLog] = await Promise.all([
      prisma.auditLog.count({
        where: { created_at: { gte: startOfToday } },
      }),
      prisma.auditLog.count({
        where: {
          status: AuditStatus.FAILURE,
          created_at: { gte: last24h },
        },
      }),
      prisma.auditLog.findFirst({
        where: { actor_role: 'ADMIN' },
        select: {
          id: true,
          summary: true,
          action: true,
          created_at: true,
          actor_name: true,
          actor_email: true,
        },
        orderBy: { created_at: 'desc' },
      }),
    ]);

    return {
      todayCount,
      failedLast24hCount,
      latestAdminLog,
    };
  }

  async deleteOlderThanBatch(cutoffDate: Date, batchSize = 5000): Promise<number> {
    const rows = await prisma.auditLog.findMany({
      where: { created_at: { lt: cutoffDate } },
      select: { id: true },
      orderBy: { id: 'asc' },
      take: batchSize,
    });

    if (rows.length === 0) return 0;

    const result = await prisma.auditLog.deleteMany({
      where: { id: { in: rows.map((r) => r.id) } },
    });

    return result.count;
  }
}

export const auditLogRepository = new AuditLogRepository();
