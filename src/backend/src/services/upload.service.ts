import crypto from 'node:crypto';
import cloudinary from '../config/cloudinary';
import { uploadObjectToS3 } from './aws-s3.service';
import { recordExternalCall } from '../monitoring/collectors/integration.collector';

export class UploadService {
  static async uploadImage(
    fileBuffer: Buffer,
    folder: string = 'car_service',
    contentType: string = 'image/jpeg'
  ): Promise<string> {
    const start = Date.now();
    if (process.env.STORAGE_PROVIDER === 's3' && process.env.AWS_S3_BUCKET) {
      try {
        const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
        const key = `${cleanFolder}/${Date.now()}-${crypto.randomUUID()}`;
        const result = await uploadObjectToS3({
          buffer: fileBuffer,
          key,
          contentType,
        });
        recordExternalCall('storage', true, Date.now() - start);
        return result.url;
      } catch (err) {
        recordExternalCall(
          'storage',
          false,
          Date.now() - start,
          err instanceof Error ? err.message : String(err)
        );
        throw err;
      }
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto', timeout: 30000 },
        (error, result) => {
          if (error) {
            recordExternalCall('storage', false, Date.now() - start, error.message);
            return reject(error);
          }
          recordExternalCall('storage', true, Date.now() - start);
          resolve(result?.secure_url as string);
        }
      );
      uploadStream.end(fileBuffer);
    });
  }
}
