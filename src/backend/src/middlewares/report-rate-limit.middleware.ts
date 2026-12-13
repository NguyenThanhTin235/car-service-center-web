import { NextFunction, Request, Response } from 'express';
import { createAiRateLimiter } from './ai-chat-rate-limit.middleware';

const reportReadWindowLimiter = createAiRateLimiter({
  prefix: 'reports:v2:read',
  windowSeconds: 60,
  guestMax: 0,
  authMax: 30,
  errorCode: 'REPORT_RATE_LIMIT_EXCEEDED',
  message: 'Đã vượt quá giới hạn truy vấn báo cáo. Vui lòng thử lại sau.',
});

const reportExportWindowLimiter = createAiRateLimiter({
  prefix: 'reports:v2:export',
  windowSeconds: 60,
  guestMax: 0,
  authMax: 5,
  errorCode: 'REPORT_EXPORT_RATE_LIMIT_EXCEEDED',
  message: 'Đã vượt quá giới hạn xuất báo cáo. Vui lòng thử lại sau.',
});

const activeExports = new Set<number>();

export const reportReadRateLimiter = reportReadWindowLimiter;

export async function reportExportRateLimiter(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  await reportExportWindowLimiter(req, res, () => {
    const userId = req.user?.id;
    if (typeof userId !== 'number') {
      next();
      return;
    }
    if (activeExports.has(userId)) {
      res.status(429).json({
        success: false,
        code: 429,
        message: 'Yêu cầu xuất báo cáo trước của bạn vẫn đang được xử lý.',
        error: { code: 'REPORT_EXPORT_IN_PROGRESS' },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    activeExports.add(userId);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      activeExports.delete(userId);
    };
    res.once('finish', release);
    res.once('close', release);
    next();
  });
}
