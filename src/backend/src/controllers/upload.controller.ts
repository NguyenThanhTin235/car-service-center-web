import { Request, Response } from 'express';
import { UploadService } from '../services/upload.service';
import logger from '../loggers/logger';

const ALLOWED_UPLOAD_FOLDERS = new Set([
  'car_service/general',
  'car_service/checkin',
  'car_service/inspections',
  'car_service/vehicles',
  'car_service/avatars',
  'car_service/parts',
  'car_service/workshop',
]);

function hasValidImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // GIF: 47 49 46 38
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  return false;
}

export class UploadController {
  static async uploadImage(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Không tìm thấy file ảnh' });
        return;
      }

      if (!hasValidImageMagicBytes(req.file.buffer)) {
        res.status(400).json({ error: 'Nội dung file không phải ảnh hợp lệ (JPEG/PNG/WEBP/GIF)' });
        return;
      }

      const rawFolder = typeof req.body?.folder === 'string' ? req.body.folder.trim() : '';
      const folder = ALLOWED_UPLOAD_FOLDERS.has(rawFolder) ? rawFolder : 'car_service/general';
      const secureUrl = await UploadService.uploadImage(req.file.buffer, folder, req.file.mimetype);

      res.status(200).json({
        message: 'Tải ảnh lên thành công',
        url: secureUrl,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error('[UploadController] uploadImage failed', { message: msg });
      res.status(500).json({ error: 'Lỗi server khi upload ảnh' });
    }
  }
}
