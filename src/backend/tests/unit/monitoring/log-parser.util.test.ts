import { describe, it, expect } from 'vitest';
import {
  maskSensitiveLogText,
  parseCloudWatchLogLine,
} from '../../../src/monitoring/aws/log-parser.util';

describe('log-parser.util', () => {
  it('masks Bearer JWTs and sensitive key-value pairs', () => {
    const raw = 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6MX0.sig123 password=mysecret';
    const masked = maskSensitiveLogText(raw);
    expect(masked).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(masked).not.toContain('mysecret');
    expect(masked).toContain('[JWT_REDACTED]');
    expect(masked).toContain('password=[REDACTED]');
  });

  it('parses Winston JSON production logs accurately', () => {
    const line = JSON.stringify({
      level: 'error',
      message: 'Payment failed with token=abc123',
      timestamp: '2026-12-02T03:00:00.000Z',
      service: 'car-service-backend',
      requestId: 'req-99',
    });

    const parsed = parseCloudWatchLogLine({
      eventId: 'ev-1',
      timestampMs: 1700000000000,
      logStreamName: 'backend-1',
      rawMessage: line,
    });

    expect(parsed.level).toBe('ERROR');
    expect(parsed.service).toBe('car-service-backend');
    expect(parsed.requestId).toBe('req-99');
    expect(parsed.message).toContain('token=[REDACTED]');
  });

  it('parses Nginx CLF 500 access logs and Next.js plain text logs', () => {
    const nginxLine = '10.0.0.1 - - [02/Dec/2026:10:00:00 +0000] "POST /api/invoices HTTP/1.1" 502 150 "-" "Mozilla/5.0"';
    const parsedNginx = parseCloudWatchLogLine({
      eventId: 'ev-2',
      timestampMs: 1700000000000,
      logStreamName: 'nginx-access',
      rawMessage: nginxLine,
    });
    expect(parsedNginx.level).toBe('ERROR');
    expect(parsedNginx.service).toBe('nginx');

    const nextLine = 'Ready in 1.2s on port 3001';
    const parsedNext = parseCloudWatchLogLine({
      eventId: 'ev-3',
      timestampMs: 1700000000000,
      logStreamName: 'internal-web-1',
      rawMessage: nextLine,
    });
    expect(parsedNext.level).toBe('INFO');
    expect(parsedNext.service).toBe('internal-web');
  });
});
