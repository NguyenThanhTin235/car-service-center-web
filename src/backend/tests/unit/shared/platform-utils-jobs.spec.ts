import http from 'node:http';
import { AddressInfo } from 'node:net';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import app from '../../../src/app';
import { buildAllowedOrigins, getFrontendBaseUrl, getInternalFrontendBaseUrl, isOriginAllowed, resolvePortalFromHeaders } from '../../../src/utils/cors.util';
import type { S3Client } from '@aws-sdk/client-s3';
import type { SESClient } from '@aws-sdk/client-ses';
import { deleteObjectFromS3, uploadObjectToS3 } from '../../../src/services/aws-s3.service';
import { sendSesEmail } from '../../../src/services/aws-ses.service';
import { UploadService } from '../../../src/services/upload.service';
import { sendOtpEmail } from '../../../src/utils/email.util';
import { runAppointmentReminderCheck } from '../../../src/jobs/appointment-reminder.job';
import prisma from '../../../src/utils/prisma';
import { notificationService } from '../../../src/services/notification.service';
import * as healthService from '../../../src/services/health.service';
import * as sesService from '../../../src/services/aws-ses.service';
import * as s3Service from '../../../src/services/aws-s3.service';

// Mock from tests/unit/aws-sdk.spec.ts
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

// Mock from tests/unit/jobs/auto-reminder.spec.ts
vi.mock('../../../src/services/notification.service', () => {
  const sendEmail = vi.fn().mockResolvedValue(true);
  const notifyAndEmail = vi.fn(async (payload: any) => {
    if (payload?.email && payload?.subject && payload?.html) {
      await sendEmail(payload.email, payload.subject, payload.html);
    }
    return undefined;
  });

  return {
    notificationService: {
      sendEmail,
      notifyAndEmail,
    },
  };
});

// Mock from tests/unit/jobs/auto-reminder.spec.ts
vi.mock('../../../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    appointment: {
      findMany: vi.fn(),
    },
  },
}));

// ============================================================================
// Merged from: tests/unit/health.spec.ts
// ============================================================================
describe('Health Check Service & HTTP Endpoint', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.CORS_ORIGINS;
  });

  it('returns 200 ok when both database and Redis respond', async () => {
    const result = await healthService.checkHealth({
      checkDb: async () => [{ 1: 1 }],
      checkRedis: async () => 'PONG',
    });

    expect(result.httpStatus).toBe(200);
    expect(result.report.status).toBe('ok');
    expect(result.report.checks).toEqual({
      database: 'up',
      redis: 'up',
    });
  });

  it('returns 200 degraded when database is up but Redis is unavailable', async () => {
    const result = await healthService.checkHealth({
      checkDb: async () => [{ 1: 1 }],
      checkRedis: async () => {
        throw new Error('ECONNREFUSED');
      },
    });

    expect(result.httpStatus).toBe(200);
    expect(result.report.status).toBe('degraded');
    expect(result.report.checks).toEqual({
      database: 'up',
      redis: 'degraded',
    });
  });

  it('returns 503 unhealthy when database check fails', async () => {
    const result = await healthService.checkHealth({
      checkDb: async () => {
        throw new Error('MySQL connection lost');
      },
      checkRedis: async () => 'PONG',
    });

    expect(result.httpStatus).toBe(503);
    expect(result.report.status).toBe('unhealthy');
    expect(result.report.checks.database).toBe('down');
  });

  it('GET /health responds with standard envelope and supports CORS_ORIGINS', async () => {
    process.env.CORS_ORIGINS = 'https://app.example.com, https://admin.example.com';

    vi.spyOn(healthService, 'checkHealth').mockResolvedValue({
      httpStatus: 200,
      report: {
        status: 'ok',
        version: '1.0.0',
        uptimeSeconds: 12,
        checks: { database: 'up', redis: 'up' },
      },
    });

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

    try {
      const { port } = server.address() as AddressInfo;
      const res = await fetch(`http://127.0.0.1:${port}/health`, {
        headers: { Origin: 'https://admin.example.com' },
      });
      const body = (await res.json()) as {
        success: boolean;
        code: number;
        data: { status: string; version: string };
        timestamp: string;
      };

      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('https://admin.example.com');
      expect(body.success).toBe(true);
      expect(body.code).toBe(200);
      expect(body.data.status).toBe('ok');
      expect(body.timestamp).toBeTruthy();
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});

// ============================================================================
// Merged from: tests/unit/cors-socket.spec.ts
// ============================================================================
describe('cors.util (Multi-Origin CORS & Portal Resolution)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('includes CORS_ORIGINS, FRONTEND_URL, and INTERNAL_FRONTEND_URL in allowed origins', () => {
    process.env.CORS_ORIGINS = 'https://staging.carservice.id.vn/, https://staging-ops.carservice.id.vn';
    process.env.FRONTEND_URL = 'https://staging.carservice.id.vn/';
    process.env.INTERNAL_FRONTEND_URL = 'https://staging-ops.carservice.id.vn/';

    const origins = buildAllowedOrigins();
    expect(origins).toContain('https://staging.carservice.id.vn');
    expect(origins).toContain('https://staging-ops.carservice.id.vn');
    expect(getFrontendBaseUrl()).toBe('https://staging.carservice.id.vn');
    expect(getInternalFrontendBaseUrl()).toBe('https://staging-ops.carservice.id.vn');

    expect(isOriginAllowed('https://staging.carservice.id.vn')).toBe(true);
    expect(isOriginAllowed('https://staging-ops.carservice.id.vn')).toBe(true);
    expect(isOriginAllowed('https://evil.example.com')).toBe(false);
    expect(isOriginAllowed(undefined)).toBe(true);
  });

  it('resolves internal vs customer portal from headers, env URLs, ops hostname, and dev ports', () => {
    process.env.FRONTEND_URL = 'https://staging.carservice.id.vn';
    process.env.INTERNAL_FRONTEND_URL = 'https://staging-ops.carservice.id.vn';

    expect(
      resolvePortalFromHeaders({ headerPortal: 'internal', origin: 'https://staging.carservice.id.vn' })
    ).toBe('internal');

    expect(
      resolvePortalFromHeaders({ origin: 'https://staging-ops.carservice.id.vn' })
    ).toBe('internal');

    expect(
      resolvePortalFromHeaders({ origin: 'https://ops.carservice.id.vn' })
    ).toBe('internal');

    expect(
      resolvePortalFromHeaders({ origin: 'https://staging.carservice.id.vn' })
    ).toBe('customer');

    expect(
      resolvePortalFromHeaders({ referer: 'http://localhost:3001/advisor' })
    ).toBe('internal');

    expect(
      resolvePortalFromHeaders({ referer: 'http://localhost:3000/customer' })
    ).toBe('customer');
  });
});

// ============================================================================
// Merged from: tests/unit/aws-sdk.spec.ts
// ============================================================================
const mockGetSignedUrl = vi.fn();


describe('AWS SDK v3 Integration (S3 & SES)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockGetSignedUrl.mockReset();
    delete process.env.AWS_S3_BUCKET;
    delete process.env.STORAGE_PROVIDER;
    delete process.env.SES_FROM_EMAIL;
    delete process.env.EMAIL_PROVIDER;
  });

  it('uploads buffer to S3 and returns a presigned download URL', async () => {
    process.env.AWS_S3_BUCKET = 'test-garage-bucket';
    const mockSend = vi.fn().mockResolvedValue({});
    const fakeS3 = { send: mockSend } as unknown as S3Client;
    mockGetSignedUrl.mockResolvedValue('https://test-garage-bucket.s3.amazonaws.com/invoices/1.pdf?sig=abc');

    const result = await uploadObjectToS3(
      {
        buffer: Buffer.from('pdf-bytes'),
        key: 'invoices/1.pdf',
        contentType: 'application/pdf',
      },
      fakeS3
    );

    expect(mockSend).toHaveBeenCalledTimes(1);
    const putCommand = mockSend.mock.calls[0][0];
    expect(putCommand.input).toEqual({
      Bucket: 'test-garage-bucket',
      Key: 'invoices/1.pdf',
      Body: Buffer.from('pdf-bytes'),
      ContentType: 'application/pdf',
    });
    expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      bucket: 'test-garage-bucket',
      key: 'invoices/1.pdf',
      url: 'https://test-garage-bucket.s3.amazonaws.com/invoices/1.pdf?sig=abc',
    });
  });

  it('throws clear error if AWS_S3_BUCKET is missing', async () => {
    const fakeS3 = { send: vi.fn() } as unknown as S3Client;
    await expect(
      uploadObjectToS3({ buffer: Buffer.from('x'), key: 'k' }, fakeS3)
    ).rejects.toThrow('AWS_S3_BUCKET is not configured');
  });

  it('deletes object from S3 with DeleteObjectCommand', async () => {
    process.env.AWS_S3_BUCKET = 'test-garage-bucket';
    const mockSend = vi.fn().mockResolvedValue({});
    const fakeS3 = { send: mockSend } as unknown as S3Client;

    await deleteObjectFromS3('invoices/1.pdf', undefined, fakeS3);

    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend.mock.calls[0][0].input).toEqual({
      Bucket: 'test-garage-bucket',
      Key: 'invoices/1.pdf',
    });
  });

  it('sends UTF-8 HTML email via Amazon SES', async () => {
    process.env.SES_FROM_EMAIL = 'no-reply@autocare.vn';
    const mockSend = vi.fn().mockResolvedValue({ MessageId: 'ses-msg-123' });
    const fakeSes = { send: mockSend } as unknown as SESClient;

    const res = await sendSesEmail(
      {
        to: 'customer@example.com',
        subject: 'Xác nhận lịch hẹn',
        html: '<p>Xin chào</p>',
      },
      fakeSes
    );

    expect(res.messageId).toBe('ses-msg-123');
    expect(mockSend).toHaveBeenCalledTimes(1);
    const sendCmd = mockSend.mock.calls[0][0];
    expect(sendCmd.input.Source).toBe('no-reply@autocare.vn');
    expect(sendCmd.input.Destination.ToAddresses).toEqual(['customer@example.com']);
    expect(sendCmd.input.Message.Subject.Charset).toBe('UTF-8');
    expect(sendCmd.input.Message.Body.Html.Charset).toBe('UTF-8');
  });

  it('throws clear error if SES_FROM_EMAIL is missing', async () => {
    const fakeSes = { send: vi.fn() } as unknown as SESClient;
    await expect(
      sendSesEmail({ to: 'a@b.com', subject: 's', html: '<p>x</p>' }, fakeSes)
    ).rejects.toThrow('SES_FROM_EMAIL is not configured');
  });

  it('routes UploadService.uploadImage to S3 when STORAGE_PROVIDER=s3', async () => {
    process.env.STORAGE_PROVIDER = 's3';
    process.env.AWS_S3_BUCKET = 'test-garage-bucket';

    const uploadSpy = vi.spyOn(s3Service, 'uploadObjectToS3').mockResolvedValue({
      bucket: 'test-garage-bucket',
      key: 'inspections/test-id',
      url: 'https://signed.example.com/inspections/test-id',
    });

    const url = await UploadService.uploadImage(Buffer.from('img'), '/inspections/', 'image/png');

    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(uploadSpy.mock.calls[0][0].contentType).toBe('image/png');
    expect(uploadSpy.mock.calls[0][0].key).toMatch(/^inspections\//);
    expect(url).toBe('https://signed.example.com/inspections/test-id');
  });

  it('routes sendOtpEmail to SES when EMAIL_PROVIDER=ses', async () => {
    process.env.EMAIL_PROVIDER = 'ses';
    const sesSpy = vi.spyOn(sesService, 'sendSesEmail').mockResolvedValue({ messageId: 'otp-1' });

    await sendOtpEmail('user@example.com', '123456', 'register');

    expect(sesSpy).toHaveBeenCalledTimes(1);
    expect(sesSpy.mock.calls[0][0].to).toBe('user@example.com');
    expect(sesSpy.mock.calls[0][0].html).toContain('1');
  });
});

// ============================================================================
// Merged from: tests/unit/utils/formatters.spec.ts
// ============================================================================
function formatVND(value: number, compact = false): string {
  if (isNaN(value)) return '0 ₫';

  if (compact) {
    if (Math.abs(value) >= 1_000_000_000) {
      const billions = (value / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '');
      return `${billions} tỷ ₫`;
    }
    if (Math.abs(value) >= 1_000_000) {
      const millions = (value / 1_000_000).toFixed(1).replace(/\.?0+$/, '');
      return `${millions} tr ₫`;
    }
  }

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number): string {
  if (isNaN(value)) return '0%';
  const rounded = (Math.round((value + Number.EPSILON) * 10) / 10).toFixed(1);
  const sign = value > 0 ? '+' : '';
  return `${sign}${rounded}%`;
}

describe('Unit Test - Dashboard Formatters & Numeric Taste Discipline', () => {
  it('FMT-01: Định dạng tiền tệ đầy đủ theo chuẩn vi-VN', () => {
    const res = formatVND(1500000);
    expect(res).toContain('1.500.000');
    expect(res).toContain('₫');
  });

  it('FMT-02: Định dạng rút gọn tiền triệu (tr ₫) cho thẻ KPI', () => {
    expect(formatVND(185400000, true)).toBe('185.4 tr ₫');
    expect(formatVND(20000000, true)).toBe('20 tr ₫');
  });

  it('FMT-03: Định dạng rút gọn tiền tỷ (tỷ ₫) cho doanh thu quý/năm', () => {
    expect(formatVND(1500000000, true)).toBe('1.5 tỷ ₫');
    expect(formatVND(2000000000, true)).toBe('2 tỷ ₫');
  });

  it('FMT-04: Định dạng phần trăm tăng trưởng (+ / -)', () => {
    expect(formatPercent(12.45)).toBe('+12.5%');
    expect(formatPercent(-8.32)).toBe('-8.3%');
    expect(formatPercent(0)).toBe('0.0%');
  });

  it('FMT-05: Xử lý an toàn khi đầu vào là NaN', () => {
    expect(formatVND(NaN)).toBe('0 ₫');
    expect(formatPercent(NaN)).toBe('0%');
  });
});

// ============================================================================
// Merged from: tests/unit/jobs/auto-reminder.spec.ts
// ============================================================================
describe('Unit Test - Auto Reminder Background Job (UC-78)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('REMIND-01: Quét và gửi email nhắc nhở cho các lịch hẹn trong khoảng 24h tới', async () => {
    const mockUpcoming = [
      {
        id: 10,
        customer_id: 1,
        vehicle_id: 2,
        scheduled_date: new Date('2026-11-03T00:00:00.000Z'),
        scheduled_time: new Date('1970-01-01T09:30:00.000Z'),
        status: 'CONFIRMED',
        customer: {
          id: 1,
          full_name: 'Nguyễn Văn A',
          email: 'nguyenvana@example.com',
        },
        vehicle: {
          id: 2,
          license_plate: '51F-123.45',
          make: 'Toyota',
          model: 'Corolla Cross',
        },
      },
      {
        id: 11,
        customer_id: 2,
        vehicle_id: 3,
        scheduled_date: new Date('2026-11-03T00:00:00.000Z'),
        scheduled_time: new Date('1970-01-01T14:00:00.000Z'),
        status: 'REQUESTED',
        customer: {
          id: 2,
          full_name: 'Trần Thị B',
          email: 'tranthib@example.com',
        },
        vehicle: {
          id: 3,
          license_plate: '30A-999.88',
          make: 'Honda',
          model: 'CR-V',
        },
      },
    ];

    (prisma.appointment.findMany as any).mockResolvedValue(mockUpcoming);

    const count = await runAppointmentReminderCheck();

    expect(count).toBe(2);
    expect(notificationService.sendEmail).toHaveBeenCalledTimes(2);
    expect(notificationService.sendEmail).toHaveBeenCalledWith(
      'nguyenvana@example.com',
      expect.stringContaining('Nhắc nhở: Lịch hẹn bảo dưỡng ngày mai'),
      expect.any(String)
    );
    expect(notificationService.sendEmail).toHaveBeenCalledWith(
      'tranthib@example.com',
      expect.stringContaining('Nhắc nhở: Lịch hẹn bảo dưỡng ngày mai'),
      expect.any(String)
    );
  });

  it('REMIND-02: Không gửi email nếu không có lịch hẹn nào sắp tới trong khung giờ 24h', async () => {
    (prisma.appointment.findMany as any).mockResolvedValue([]);

    const count = await runAppointmentReminderCheck();

    expect(count).toBe(0);
    expect(notificationService.sendEmail).not.toHaveBeenCalled();
  });

  it('REMIND-03: Bỏ qua không gửi nếu khách hàng không có địa chỉ email', async () => {
    (prisma.appointment.findMany as any).mockResolvedValue([
      {
        id: 12,
        customer: { id: 3, full_name: 'Khách Không Mail', email: null },
        vehicle: { license_plate: '59C-111.22', make: 'Ford', model: 'Ranger' },
        scheduled_date: new Date(),
        scheduled_time: new Date(),
      },
    ]);

    const count = await runAppointmentReminderCheck();

    expect(count).toBe(1);
    expect(notificationService.sendEmail).not.toHaveBeenCalled();
  });
});
