import crypto from 'crypto';
import { mkdir, access, unlink, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { reportExportQuerySchema, validateReportQuery, type ReportQuery } from '../../dtos/report-v2.dto';
import { getPresignedDownloadUrl, uploadObjectToS3 } from '../aws-s3.service';
import { emitToUser } from '../../socket';
import { ReportError } from './report-date.util';
import { reportExportService } from './report-export.service';
import { getCache, setCache } from '../../utils/redis.util';

const JOB_TTL_SECONDS = 24 * 60 * 60;
const MAX_RECENT_JOBS = 20;
const LOCAL_EXPORT_DIR = path.join(os.tmpdir(), 'car-service-report-exports');

type ExportFormat = 'csv' | 'pdf' | 'json';
type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';
type ExportActor = { id?: number; email?: string; roles?: string[]; permissions?: string[] };
type ExportJobInput = ReportQuery & { scope: string; format: ExportFormat };
type JobStorage = 'local' | 's3';

interface ExportJobRecord {
  id: string;
  userId: number;
  status: JobStatus;
  scope: string;
  format: ExportFormat;
  requestedAt: string;
  expiresAt: string;
  fileName: string;
  contentType?: string;
  rowCount?: number;
  truncated?: boolean;
  errorMessage?: string;
  storage?: JobStorage;
  artifactPath?: string;
  s3Key?: string;
}

export interface ReportExportJobView {
  id: string;
  status: JobStatus;
  scope: string;
  format: ExportFormat;
  requestedAt: string;
  expiresAt: string;
  fileName: string;
  rowCount?: number;
  truncated?: boolean;
  errorMessage?: string;
}

export type ReportExportJobDownload =
  | { storage: 'local'; path: string; fileName: string; contentType: string }
  | { storage: 's3'; url: string; fileName: string; contentType: string };

function metadataKey(jobId: string): string {
  return `report:export-job:${jobId}`;
}

function userIndexKey(userId: number): string {
  return `report:export-jobs:user:${userId}`;
}

function asView(job: ExportJobRecord): ReportExportJobView {
  return {
    id: job.id,
    status: job.status,
    scope: job.scope,
    format: job.format,
    requestedAt: job.requestedAt,
    expiresAt: job.expiresAt,
    fileName: job.fileName,
    ...(job.rowCount !== undefined ? { rowCount: job.rowCount } : {}),
    ...(job.truncated !== undefined ? { truncated: job.truncated } : {}),
    ...(job.errorMessage ? { errorMessage: job.errorMessage } : {}),
  };
}

function safeFileName(fileName: string): string {
  return path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
}

class ReportExportJobService {
  async enqueueExportJob(input: unknown, actor: ExportActor): Promise<ReportExportJobView> {
    const userId = Number(actor.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new ReportError(401, 'UNAUTHORIZED', 'Chưa xác thực người dùng.');
    }
    const query = validateReportQuery<ExportJobInput>(reportExportQuerySchema, input);
    const now = Date.now();
    const job: ExportJobRecord = {
      id: crypto.randomUUID(),
      userId,
      status: 'queued',
      scope: query.scope,
      format: query.format,
      requestedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + JOB_TTL_SECONDS * 1000).toISOString(),
      fileName: `bao-cao-${query.scope}-${new Date(now).toISOString().slice(0, 10)}.${query.format}`,
    };

    await this.saveJob(job);
    const currentIds = await this.readUserIndex(userId);
    await setCache(userIndexKey(userId), JSON.stringify([job.id, ...currentIds.filter((id) => id !== job.id)].slice(0, MAX_RECENT_JOBS)), JOB_TTL_SECONDS);

    setImmediate(() => {
      void this.processJob(job, query, actor);
    });
    return asView(job);
  }

  async listExportJobs(userId: number): Promise<ReportExportJobView[]> {
    const ids = await this.readUserIndex(userId);
    const jobs = await Promise.all(ids.slice(0, MAX_RECENT_JOBS).map((id) => this.readJob(id)));
    return jobs
      .filter((job): job is ExportJobRecord => Boolean(job && job.userId === userId && Date.now() <= Date.parse(job.expiresAt)))
      .map(asView);
  }

  async getExportJob(jobId: string, userId: number): Promise<ReportExportJobView> {
    const job = await this.requireOwnedJob(jobId, userId);
    return asView(job);
  }

  async getExportJobDownload(jobId: string, userId: number): Promise<ReportExportJobDownload> {
    const job = await this.requireOwnedJob(jobId, userId);
    if (job.status !== 'completed' || !job.storage || !job.contentType) {
      throw new ReportError(409, 'REPORT_EXPORT_JOB_NOT_READY', 'Tệp báo cáo chưa sẵn sàng để tải.');
    }

    if (job.storage === 's3') {
      if (!job.s3Key || !process.env.AWS_S3_BUCKET) {
        throw new ReportError(404, 'REPORT_EXPORT_FILE_NOT_FOUND', 'Tệp báo cáo không còn sẵn sàng.');
      }
      const url = await getPresignedDownloadUrl(job.s3Key, 300, process.env.AWS_S3_BUCKET);
      return { storage: 's3', url, fileName: job.fileName, contentType: job.contentType };
    }

    if (!job.artifactPath || !this.isPrivateArtifactPath(job.artifactPath)) {
      throw new ReportError(404, 'REPORT_EXPORT_FILE_NOT_FOUND', 'Tệp báo cáo không còn sẵn sàng.');
    }
    try {
      await access(job.artifactPath);
    } catch {
      throw new ReportError(404, 'REPORT_EXPORT_FILE_NOT_FOUND', 'Tệp báo cáo không còn sẵn sàng.');
    }
    return { storage: 'local', path: job.artifactPath, fileName: job.fileName, contentType: job.contentType };
  }

  private async processJob(initialJob: ExportJobRecord, query: ExportJobInput, actor: ExportActor): Promise<void> {
    let job: ExportJobRecord = { ...initialJob, status: 'processing' };
    await this.saveJob(job);
    try {
      const file = await reportExportService.exportReport(query, actor);
      const fileName = safeFileName(file.fileName);
      const storage: JobStorage = process.env.AWS_S3_BUCKET ? 's3' : 'local';
      if (storage === 's3') {
        const s3Key = `car-service/report-exports/${job.userId}/${job.id}/${fileName}`;
        await uploadObjectToS3({
          buffer: file.buffer,
          key: s3Key,
          contentType: file.contentType,
          bucket: process.env.AWS_S3_BUCKET,
        });
        job = {
          ...job,
          status: 'completed',
          fileName,
          storage,
          s3Key,
          contentType: file.contentType,
          rowCount: file.rowCount,
          truncated: file.truncated,
        };
      } else {
        await mkdir(LOCAL_EXPORT_DIR, { recursive: true, mode: 0o700 });
        const artifactPath = path.join(LOCAL_EXPORT_DIR, `${job.id}.${job.format}`);
        await writeFile(artifactPath, file.buffer, { mode: 0o600 });
        job = {
          ...job,
          status: 'completed',
          fileName,
          storage,
          artifactPath,
          contentType: file.contentType,
          rowCount: file.rowCount,
          truncated: file.truncated,
        };
      }
      await this.saveJob(job);
      emitToUser(job.userId, 'report:export:ready', asView(job));
    } catch {
      job = {
        ...job,
        status: 'failed',
        errorMessage: 'Không thể tạo tệp báo cáo. Vui lòng thử lại.',
      };
      await this.saveJob(job);
      emitToUser(job.userId, 'report:export:failed', asView(job));
    }
  }

  private async requireOwnedJob(jobId: string, userId: number): Promise<ExportJobRecord> {
    const job = await this.readJob(jobId);
    if (!job) throw new ReportError(404, 'REPORT_EXPORT_JOB_NOT_FOUND', 'Không tìm thấy tác vụ xuất báo cáo.');
    if (job.userId !== userId) throw new ReportError(403, 'REPORT_EXPORT_JOB_FORBIDDEN', 'Bạn không có quyền truy cập tác vụ này.');
    if (Date.now() > Date.parse(job.expiresAt)) {
      if (job.storage === 'local' && job.artifactPath && this.isPrivateArtifactPath(job.artifactPath)) {
        await unlink(job.artifactPath).catch(() => undefined);
      }
      throw new ReportError(410, 'REPORT_EXPORT_JOB_EXPIRED', 'Tác vụ xuất báo cáo đã hết hạn.');
    }
    return job;
  }

  private async saveJob(job: ExportJobRecord): Promise<void> {
    await setCache(metadataKey(job.id), JSON.stringify(job), JOB_TTL_SECONDS);
  }

  private async readJob(jobId: string): Promise<ExportJobRecord | null> {
    const raw = await getCache(metadataKey(jobId));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ExportJobRecord;
    } catch {
      return null;
    }
  }

  private async readUserIndex(userId: number): Promise<string[]> {
    const raw = await getCache(userIndexKey(userId));
    if (!raw) return [];
    try {
      const value = JSON.parse(raw) as unknown;
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  private isPrivateArtifactPath(candidate: string): boolean {
    const root = path.resolve(LOCAL_EXPORT_DIR) + path.sep;
    return path.resolve(candidate).startsWith(root);
  }
}

export const reportExportJobService = new ReportExportJobService();
