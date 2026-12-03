import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuditAction, AuditStatus } from '@prisma/client';
import { runWithRequestContext } from '../../src/utils/request-context.util';
import { auditLogService } from '../../src/services/audit-log.service';
import prisma from '../../src/utils/prisma';
import logger from '../../src/loggers/logger';

vi.mock('../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

describe('AuditLogService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('propagates AsyncLocalStorage request context automatically on record()', async () => {
    const tx = {
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 1 }),
      },
    } as any;

    await runWithRequestContext(
      {
        requestId: 'req-trace-123',
        ipAddress: '10.0.0.5',
        userAgent: 'Mozilla/5.0',
        actorId: 7,
        actorEmail: 'admin@autocare.vn',
        actorName: 'Admin',
        actorRole: 'ADMIN',
      },
      async () => {
        await auditLogService.record(tx, {
          module: 'SYSTEM_CONFIG',
          action: AuditAction.CONFIG_CHANGE,
          entityType: 'SYSTEM_CONFIG',
          entityKey: 'MAINTENANCE',
          summary: 'Bật bảo trì',
          afterData: { enabled: true, secret: 'should-redact' },
        });
      }
    );

    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
    const arg = tx.auditLog.create.mock.calls[0][0].data;
    expect(arg.user_id).toBe(7);
    expect(arg.actor_role).toBe('ADMIN');
    expect(arg.ip_address).toBe('10.0.0.5');
    expect(arg.request_id).toBe('req-trace-123');
    expect(arg.after_data).toEqual({ enabled: true, secret: '[REDACTED]' });
  });

  it('recordSafe() swallows DB errors and falls back to Winston logger', async () => {
    vi.mocked(prisma.auditLog.create).mockRejectedValueOnce(new Error('DB connection lost'));
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => logger);

    await expect(
      auditLogService.recordSafe({
        module: 'AUTH',
        action: AuditAction.LOGIN,
        entityType: 'AUTH_SESSION',
        status: AuditStatus.SUCCESS,
        summary: 'Đăng nhập thành công',
      })
    ).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('recordLoginFailed() rate-limits repeated attempts for same (ip, email) without logging passwords', async () => {
    vi.mocked(prisma.auditLog.create).mockResolvedValue({ id: 1 } as any);

    await runWithRequestContext(
      { requestId: 'req-brute', ipAddress: '192.168.1.99', userAgent: 'Bot/1.0' },
      async () => {
        for (let i = 0; i < 8; i++) {
          await auditLogService.recordLoginFailed({
            email: 'victim@autocare.vn',
            portal: 'internal',
            reasonCode: 'INVALID_CREDENTIALS',
          });
        }
      }
    );

    // Throttled at 5 writes per 60s window
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(5);
    const firstPayload = vi.mocked(prisma.auditLog.create).mock.calls[0][0].data;
    expect(firstPayload.status).toBe(AuditStatus.FAILURE);
    expect(firstPayload.action).toBe(AuditAction.LOGIN_FAILED);
    expect(JSON.stringify(firstPayload)).not.toContain('password');
  });
});
