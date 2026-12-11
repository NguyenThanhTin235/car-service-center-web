import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateToken, verifyToken, JwtPayload, generateAccessToken, verifyAccessToken } from '../../../src/utils/jwt.util';
import { generateOtp, hashOtp, verifyOtp, getOtpExpiresAt, isOtpExpired } from '../../../src/utils/otp.util';
import { sendOtpRegisterSchema, FULL_NAME_REGEX } from '../../../src/dtos/auth.dto';
import { authenticate, authorize } from '../../../src/middlewares/auth.middleware';
import { BLACKLIST_JTI_KEY, TOKEN_INVALID_BEFORE_KEY } from '../../../src/services/auth.service';

// Mock from tests/unit/auth/auth-middleware.spec.ts
vi.mock('../../../src/utils/redis.util', () => cacheMock);

// Mock from tests/unit/auth/auth-middleware.spec.ts
vi.mock('../../../src/utils/prisma', () => ({ default: prismaMock }));

// ============================================================================
// Merged from: tests/unit/auth/auth-helpers.spec.ts
// ============================================================================
describe('Auth Helpers & Security Utilities (SPEC-AUTH-01)', () => {
  describe('JWT Utility (jwt.util.ts)', () => {
    const mockPayload: JwtPayload = {
      id: 101,
      email: 'advisor@carservice.vn',
      fullName: 'Trần Văn Cố Vấn',
      roles: ['SA'],
    };

    it("[AT-UT-403][UC-03] JWT-01: Sinh token và giải mã payload chính xác", () => {
      const token = generateToken(mockPayload);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // Header.Payload.Signature

      const decoded = verifyToken(token);
      expect(decoded.id).toBe(mockPayload.id);
      expect(decoded.email).toBe(mockPayload.email);
      expect(decoded.fullName).toBe(mockPayload.fullName);
      expect(decoded.roles).toEqual(['SA']);
    });

    it("[AT-UT-404][UC-03] JWT-02: Báo lỗi khi token bị giả mạo chữ ký (Tampered Token)", () => {
      const validToken = generateToken(mockPayload);
      const tamperedToken = validToken.slice(0, -6) + 'abcdef';

      expect(() => verifyToken(tamperedToken)).toThrow();
    });

    it("[AT-UT-405][UC-03] JWT-03: Báo lỗi khi truyền chuỗi token rỗng hoặc không đúng định dạng", () => {
      expect(() => verifyToken('')).toThrow();
      expect(() => verifyToken('invalid.token.here')).toThrow();
    });
  });

  describe('OTP Utility (otp.util.ts)', () => {
    it("[AT-UT-406][UC-02] OTP-01: Sinh mã OTP đúng 6 chữ số ngẫu nhiên", () => {
      const otp1 = generateOtp();
      const otp2 = generateOtp();

      expect(otp1).toHaveLength(6);
      expect(/^\d{6}$/.test(otp1)).toBe(true);
      expect(Number(otp1)).toBeGreaterThanOrEqual(100000);
      expect(Number(otp1)).toBeLessThanOrEqual(999999);
      expect(otp1).not.toBe(otp2); // Xác suất trùng lặp 1 / 900,000
    });

    it("[AT-UT-407][UC-02] OTP-02: Hash và Verify OTP bằng bcrypt", async () => {
      const plainOtp = generateOtp();
      const hashedOtp = await hashOtp(plainOtp);

      expect(typeof hashedOtp).toBe('string');
      expect(hashedOtp).not.toBe(plainOtp);

      // Verify đúng mã
      const isMatch = await verifyOtp(plainOtp, hashedOtp);
      expect(isMatch).toBe(true);

      // Verify sai mã
      const isMismatch = await verifyOtp('000000', hashedOtp);
      expect(isMismatch).toBe(false);
    });

    it("[AT-UT-408][UC-02] OTP-03: Tính thời hạn hiệu lực 5 phút và kiểm tra hết hạn (isOtpExpired)", () => {
      const expiresAt = getOtpExpiresAt();
      const now = new Date();

      // Thời điểm hết hạn phải lớn hơn hiện tại khoảng 4.9 - 5.1 phút
      const diffMinutes = (expiresAt.getTime() - now.getTime()) / (1000 * 60);
      expect(diffMinutes).toBeGreaterThan(4.8);
      expect(diffMinutes).toBeLessThan(5.2);

      // Chưa hết hạn
      expect(isOtpExpired(expiresAt)).toBe(false);

      // Đã hết hạn (trong quá khứ)
      const pastDate = new Date(Date.now() - 60 * 1000);
      expect(isOtpExpired(pastDate)).toBe(true);

      // null date
      expect(isOtpExpired(null)).toBe(true);
    });
  });
});

// ============================================================================
// Merged from: tests/unit/auth/full-name-validation.spec.ts
// ============================================================================
const INVALID_MSG = 'Vui lòng nhập họ và tên hợp lệ, không nhập số hoặc ký tự đặc biệt.';

const base = {
  phone: '0901234567',
  email: 'an.tran@example.com',
  password: 'MatKhau@123',
};

describe('Full name validation (register & update profile)', () => {
  it.each(['Trần Văn An', 'Nguyễn Thị Ánh Tuyết', 'Lê Ngọc Ẩn'])(
    "[AT-UT-409][UC-06] accepts Vietnamese name \"%s\"",
    (fullName) => {
      const { error } = sendOtpRegisterSchema.validate({ ...base, fullName });
      expect(error).toBeUndefined();
    }
  );

  it.each(['Trần Văn An 123', 'Nguyen@An', 'An_Tran', '<script>', 'Lê Văn #1'])(
    "[AT-UT-410][UC-06] rejects name with digits or special characters \"%s\"",
    (fullName) => {
      const { error } = sendOtpRegisterSchema.validate({ ...base, fullName });
      expect(error?.details[0].message).toBe(INVALID_MSG);
    }
  );

  it("[AT-UT-411][UC-06] exposes the same regex for profile update checks", () => {
    expect(FULL_NAME_REGEX.test('Nhân Viên 9')).toBe(false);
    expect(FULL_NAME_REGEX.test('Nguyễn Văn Bình')).toBe(true);
  });
});

// ============================================================================
// Merged from: tests/unit/auth/auth-middleware.spec.ts
// ============================================================================
const cacheStore = new Map<string, string>();
const cacheMock = vi.hoisted(() => ({
  getCache: vi.fn(async (key: string) => cacheStore.get(key) ?? null),
  setCache: vi.fn(async (key: string, val: string) => {
    cacheStore.set(key, val);
  }),
  deleteCache: vi.fn(async (key: string) => {
    cacheStore.delete(key);
  }),
}));

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
}));



function createRes() {
  const res: any = { statusCode: 200, body: undefined };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((payload: any) => {
    res.body = payload;
    return res;
  });
  return res;
}

describe('Auth Middleware — Revocation, Portal Isolation & RBAC', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cacheStore.clear();
  });

  it("[AT-UT-412][UC-04] rejects blacklisted access token (logged out) with 401", async () => {
    const token = generateAccessToken({
      id: 1,
      email: 'a@b.com',
      fullName: 'User A',
      roles: ['ADMIN'],
    });
    const decoded = verifyAccessToken(token);
    cacheStore.set(BLACKLIST_JTI_KEY(decoded.jti!), '1');

    const req: any = {
      headers: { authorization: `Bearer ${token}`, 'x-portal': 'internal' },
      cookies: {},
    };
    const res = createRes();
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("[AT-UT-413][UC-03] rejects access token issued before password change (token_invalid_before)", async () => {
    const token = generateAccessToken({
      id: 2,
      email: 'b@b.com',
      fullName: 'User B',
      roles: ['CUSTOMER'],
    });
    const decoded = verifyAccessToken(token);
    cacheStore.set(TOKEN_INVALID_BEFORE_KEY(2), String((decoded.iat || 0) + 5));

    const req: any = {
      headers: { authorization: `Bearer ${token}`, 'x-portal': 'customer' },
      cookies: {},
    };
    const res = createRes();
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("[AT-UT-414][UC-03] does not fall back to customer_jwt cookie on internal portal", async () => {
    const customerToken = generateAccessToken({
      id: 3,
      email: 'c@b.com',
      fullName: 'Customer',
      roles: ['CUSTOMER'],
    });

    const req: any = {
      headers: { 'x-portal': 'internal' },
      cookies: { customer_jwt: customerToken },
    };
    const res = createRes();
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("[AT-UT-415][UC-03] authorizes roles case-insensitively and blocks unauthorized roles with 403", () => {
    const guard = authorize('ADMIN', 'MANAGER');
    const nextOk = vi.fn();
    guard(
      { user: { id: 1, email: 'a@b.com', fullName: 'A', roles: ['admin'] } } as any,
      createRes(),
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);

    const res403 = createRes();
    const nextDenied = vi.fn();
    guard(
      { user: { id: 2, email: 'c@b.com', fullName: 'C', roles: ['CUSTOMER'] } } as any,
      res403,
      nextDenied
    );
    expect(res403.statusCode).toBe(403);
    expect(nextDenied).not.toHaveBeenCalled();
  });
});
