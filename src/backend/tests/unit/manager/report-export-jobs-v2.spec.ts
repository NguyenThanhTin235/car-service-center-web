import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  cacheStore,
  getCacheMock,
  setCacheMock,
  exportReportMock,
  uploadObjectToS3Mock,
  getPresignedDownloadUrlMock,
  emitToUserMock,
} = vi.hoisted(() => {
  const cacheStore = new Map<string, string>();
  const getCacheMock = vi.fn(async (key: string) => cacheStore.get(key) ?? null);
  const setCacheMock = vi.fn(async (key: string, value: string) => { cacheStore.set(key, value); });
  return {
    cacheStore,
    getCacheMock,
    setCacheMock,
    exportReportMock: vi.fn(),
    uploadObjectToS3Mock: vi.fn().mockResolvedValue({ bucket: 'private-test', key: 'unused', url: 'unused' }),
    getPresignedDownloadUrlMock: vi.fn().mockResolvedValue('https://signed.example.test/report.csv'),
    emitToUserMock: vi.fn(),
  };
});

vi.mock('../../../src/utils/redis.util', () => ({ getCache: getCacheMock, setCache: setCacheMock }));
vi.mock('../../../src/services/aws-s3.service', () => ({
  uploadObjectToS3: uploadObjectToS3Mock,
  getPresignedDownloadUrl: getPresignedDownloadUrlMock,
}));
vi.mock('../../../src/socket', () => ({ emitToUser: emitToUserMock }));
vi.mock('../../../src/services/reports/report-export.service', () => ({
  reportExportService: { exportReport: exportReportMock },
}));

import { ReportError } from '../../../src/services/reports/report-date.util';
import { reportExportJobService } from '../../../src/services/reports/report-export-job.service';

const originalBucket = process.env.AWS_S3_BUCKET;
const query = {
  scope: 'financial',
  format: 'csv',
  startDate: '2026-12-04',
  endDate: '2026-12-04',
};
const actor = { id: 14, email: 'manager@example.test', roles: ['MANAGER'], permissions: [] };

async function waitForStatus(jobId: string, status: 'completed' | 'failed') {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const job = await reportExportJobService.getExportJob(jobId, actor.id);
    if (job.status === status) return job;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`Export job did not reach ${status}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  cacheStore.clear();
  process.env.AWS_S3_BUCKET = 'private-test';
  exportReportMock.mockResolvedValue({
    buffer: Buffer.from('csv-data'),
    contentType: 'text/csv; charset=utf-8',
    fileName: 'bao-cao-financial.csv',
    rowCount: 1,
    truncated: false,
    format: 'csv',
  });
});

afterEach(() => {
  if (originalBucket === undefined) delete process.env.AWS_S3_BUCKET;
  else process.env.AWS_S3_BUCKET = originalBucket;
});

describe('Asynchronous report export jobs', () => {
  it("[AT-UT-346][UC-54] enqueues, completes, lists and provides an owner-only signed download", async () => {
    const queued = await reportExportJobService.enqueueExportJob(query, actor);
    expect(queued.status).toBe('queued');
    const completed = await waitForStatus(queued.id, 'completed');

    expect(completed.rowCount).toBe(1);
    expect((await reportExportJobService.listExportJobs(actor.id)).map((job) => job.id)).toContain(queued.id);
    const download = await reportExportJobService.getExportJobDownload(queued.id, actor.id);
    expect(download).toMatchObject({ storage: 's3', fileName: 'bao-cao-financial.csv' });
    expect(getPresignedDownloadUrlMock).toHaveBeenCalledWith(
      expect.stringContaining(`/${actor.id}/${queued.id}/`), 300, 'private-test'
    );
    expect(emitToUserMock).toHaveBeenCalledWith(actor.id, 'report:export:ready', expect.objectContaining({ id: queued.id }));
  });

  it("[AT-UT-347][UC-54] denies a different user access to an existing job", async () => {
    const queued = await reportExportJobService.enqueueExportJob(query, actor);
    await waitForStatus(queued.id, 'completed');

    await expect(reportExportJobService.getExportJob(queued.id, actor.id + 1)).rejects.toMatchObject({
      statusCode: 403,
      errorCode: 'REPORT_EXPORT_JOB_FORBIDDEN',
    });
    await expect(reportExportJobService.getExportJobDownload(queued.id, actor.id + 1)).rejects.toBeInstanceOf(ReportError);
  });

  it("[AT-UT-348][UC-54] returns 410 for an owned job whose expiry timestamp has passed", async () => {
    const queued = await reportExportJobService.enqueueExportJob(query, actor);
    await waitForStatus(queued.id, 'completed');
    const cacheKey = `report:export-job:${queued.id}`;
    const record = JSON.parse(cacheStore.get(cacheKey) ?? '{}') as Record<string, unknown>;
    cacheStore.set(cacheKey, JSON.stringify({ ...record, expiresAt: '2000-01-01T00:00:00.000Z' }));

    await expect(reportExportJobService.getExportJob(queued.id, actor.id)).rejects.toMatchObject({
      statusCode: 410,
      errorCode: 'REPORT_EXPORT_JOB_EXPIRED',
    });
  });

  it("[AT-UT-349][UC-54] records a sanitized failed status when report generation fails", async () => {
    exportReportMock.mockRejectedValue(new Error('database details must not leak'));
    const queued = await reportExportJobService.enqueueExportJob(query, actor);
    const failed = await waitForStatus(queued.id, 'failed');

    expect(failed.errorMessage).toBe('Không thể tạo tệp báo cáo. Vui lòng thử lại.');
    expect(emitToUserMock).toHaveBeenCalledWith(actor.id, 'report:export:failed', expect.objectContaining({ id: queued.id }));
  });
});
