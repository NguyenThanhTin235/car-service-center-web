import { Request, Response, NextFunction } from 'express';
import { incrRateLimitWindow } from '../utils/redis.util';

export interface AuthRateLimiterOptions {
  prefix: string;
  windowSeconds: number;
  maxRequests: number;
  message?: string;
}

/**
 * Rate limiter for authentication and OTP endpoints using Redis sliding window
 * with bounded in-memory fallback via `incrRateLimitWindow`.
 */
export function createAuthRateLimiter(options: AuthRateLimiterOptions) {
  const {
    prefix,
    windowSeconds,
    maxRequests,
    message = 'Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.',
  } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Allow automated integration test suites to run freely unless explicitly testing rate-limit
    if (process.env.NODE_ENV === 'test' && req.headers?.['x-test-rate-limit'] !== 'true') {
      next();
      return;
    }

    try {
      const ip = String(req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';
      const key = email ? `auth_rl:${prefix}:${ip}:${email}` : `auth_rl:${prefix}:${ip}`;

      const { count, ttlSeconds } = await incrRateLimitWindow(key, windowSeconds);
      if (count > maxRequests) {
        res.setHeader('Retry-After', String(ttlSeconds));
        res.status(429).json({
          success: false,
          code: 429,
          message,
          data: null,
          timestamp: Math.floor(Date.now() / 1000),
        });
        return;
      }

      next();
    } catch {
      // Fail open if rate-limit store unexpectedly throws
      next();
    }
  };
}

export const authLoginRateLimiter = createAuthRateLimiter({
  prefix: 'login',
  windowSeconds: 60,
  maxRequests: 20,
  message: 'Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau 1 phút.',
});

export const authOtpSendRateLimiter = createAuthRateLimiter({
  prefix: 'otp_send',
  windowSeconds: 15 * 60,
  maxRequests: 5,
  message: 'Bạn đã yêu cầu gửi mã OTP quá nhiều lần. Vui lòng thử lại sau 15 phút.',
});

export const authOtpVerifyRateLimiter = createAuthRateLimiter({
  prefix: 'otp_verify',
  windowSeconds: 15 * 60,
  maxRequests: 10,
  message: 'Quá nhiều lần thử mã OTP. Vui lòng thử lại sau 15 phút.',
});
