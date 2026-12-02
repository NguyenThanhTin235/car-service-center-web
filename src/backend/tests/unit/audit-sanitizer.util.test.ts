import { describe, it, expect } from 'vitest';
import {
  computeAuditDiff,
  escapeCsvCell,
  sanitizeAuditPayload,
  sanitizeHeaderText,
} from '../../src/utils/audit-sanitizer.util';

describe('audit-sanitizer.util', () => {
  it('redacts sensitive keys recursively while keeping safe fields', () => {
    const input = {
      email: 'admin@autocare.vn',
      password: 'SecretPassword123',
      nested: {
        otp_hash: 'hash-abc',
        accessToken: 'jwt-xyz',
        authorization: 'Bearer 123',
        safeNote: 'Cập nhật thành công',
      },
    };

    const sanitized = sanitizeAuditPayload(input) as Record<string, any>;
    expect(sanitized.email).toBe('admin@autocare.vn');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.nested.otp_hash).toBe('[REDACTED]');
    expect(sanitized.nested.accessToken).toBe('[REDACTED]');
    expect(sanitized.nested.authorization).toBe('[REDACTED]');
    expect(sanitized.nested.safeNote).toBe('Cập nhật thành công');
  });

  it('truncates oversized payloads safely below maxBytes', () => {
    const bigPayload = { content: 'A'.repeat(25000) };
    const sanitized = sanitizeAuditPayload(bigPayload, 16384) as Record<string, any>;

    expect(sanitized._truncated).toBe(true);
    expect(sanitized._originalBytes).toBeGreaterThan(16384);
    expect(typeof sanitized.preview).toBe('string');
  });

  it('computes diff with only changed fields + identity keys', () => {
    const before = { id: 10, fullName: 'Nguyễn A', phone: '0901111111', isActive: true };
    const after = { id: 10, fullName: 'Nguyễn B', phone: '0901111111', isActive: false };

    const diff = computeAuditDiff(before, after, ['id', 'fullName', 'phone', 'isActive']);
    expect(diff.before).toEqual({ id: 10, fullName: 'Nguyễn A', isActive: true });
    expect(diff.after).toEqual({ id: 10, fullName: 'Nguyễn B', isActive: false });
  });

  it('strips control characters in header text to prevent log injection', () => {
    const dirty = 'Login\r\nFake-Log: Admin\x00';
    expect(sanitizeHeaderText(dirty)).toBe('Login Fake-Log: Admin');
  });

  it('neutralizes CSV formula injection prefixes', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
    expect(escapeCsvCell('Normal text')).toBe(`"Normal text"`);
  });
});
