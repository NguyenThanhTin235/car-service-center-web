import { Request, Response } from 'express';
import { ReportError } from '../services/reports/report-date.util';
import { executiveReportService } from '../services/reports/executive-report.service';
import { financialReportService } from '../services/reports/financial-report.service';
import { operationsReportService } from '../services/reports/operations-report.service';
import { inventoryReportService } from '../services/reports/inventory-report.service';
import { qualityWarrantyReportService } from '../services/reports/quality-warranty-report.service';
import { reportExportService } from '../services/reports/report-export.service';
import { reportExportJobService } from '../services/reports/report-export-job.service';

type ReportReader = (filters: unknown) => Promise<unknown>;
type ExportActor = { id?: number; email?: string; roles?: string[] };

function reportErrorResponse(error: unknown, res: Response): void {
  const reportError = error instanceof ReportError ? error : null;
  const status = reportError?.statusCode ?? 500;
  res.status(status).json({
    success: false,
    code: status,
    message: reportError?.message ?? 'Không thể tải báo cáo lúc này.',
    error: {
      code: reportError?.errorCode ?? 'REPORT_REQUEST_FAILED',
      ...(reportError?.details !== undefined ? { details: reportError.details } : {}),
    },
    timestamp: new Date().toISOString(),
  });
}

function createReportHandler(reader: ReportReader, message: string) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const data = await reader(req.query);
      res.status(200).json({
        success: true,
        code: 200,
        message,
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      reportErrorResponse(error, res);
    }
  };
}

export const getExecutiveReportV2 = createReportHandler(
  (filters) => executiveReportService.getExecutiveReport(filters),
  'Tải báo cáo tổng quan thành công.'
);
export const getFinancialReportV2 = createReportHandler(
  (filters) => financialReportService.getFinancialReport(filters),
  'Tải báo cáo tài chính thành công.'
);
export const getServicesReportV2 = createReportHandler(
  (filters) => operationsReportService.getServicesReport(filters),
  'Tải báo cáo dịch vụ thành công.'
);
export const getInventoryReportV2 = createReportHandler(
  (filters) => inventoryReportService.getInventoryReport(filters),
  'Tải báo cáo tồn kho thành công.'
);
export const getWorkshopReportV2 = createReportHandler(
  (filters) => operationsReportService.getWorkshopReport(filters),
  'Tải báo cáo luồng công việc thành công.'
);
export const getWorkforceReportV2 = createReportHandler(
  (filters) => operationsReportService.getWorkforceReport(filters),
  'Tải báo cáo nhân sự thành công.'
);
export const getQualityReportV2 = createReportHandler(
  (filters) => qualityWarrantyReportService.getQualityReport(filters),
  'Tải báo cáo chất lượng thành công.'
);
export const getWarrantyReportV2 = createReportHandler(
  (filters) => qualityWarrantyReportService.getWarrantyReport(filters),
  'Tải báo cáo bảo hành thành công.'
);

export async function createExportJobV2(req: Request, res: Response): Promise<void> {
  const actor: ExportActor = (req as Request & { user?: ExportActor }).user ?? {};
  try {
    const data = await reportExportJobService.enqueueExportJob(req.body, actor);
    res.status(202).json({
      success: true,
      code: 202,
      message: 'Đã tiếp nhận tác vụ xuất báo cáo.',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    reportErrorResponse(error, res);
  }
}

export async function listExportJobsV2(req: Request, res: Response): Promise<void> {
  const actor: ExportActor = (req as Request & { user?: ExportActor }).user ?? {};
  try {
    const data = await reportExportJobService.listExportJobs(Number(actor.id));
    res.status(200).json({
      success: true,
      code: 200,
      message: 'Tải danh sách tệp báo cáo gần đây thành công.',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    reportErrorResponse(error, res);
  }
}

export async function getExportJobV2(req: Request, res: Response): Promise<void> {
  const actor: ExportActor = (req as Request & { user?: ExportActor }).user ?? {};
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : String(req.params.jobId ?? '');
  try {
    const data = await reportExportJobService.getExportJob(jobId, Number(actor.id));
    res.status(200).json({
      success: true,
      code: 200,
      message: 'Tải trạng thái tác vụ xuất báo cáo thành công.',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    reportErrorResponse(error, res);
  }
}

export async function downloadExportJobV2(req: Request, res: Response): Promise<void> {
  const actor: ExportActor = (req as Request & { user?: ExportActor }).user ?? {};
  const jobId = Array.isArray(req.params.jobId) ? req.params.jobId[0] : String(req.params.jobId ?? '');
  try {
    const file = await reportExportJobService.getExportJobDownload(jobId, Number(actor.id));
    if (file.storage === 's3') {
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tạo liên kết tải báo cáo thành công.',
        data: { downloadUrl: file.url, fileName: file.fileName },
        timestamp: new Date().toISOString(),
      });
      return;
    }
    res.setHeader('Content-Type', file.contentType)
      .download(file.path, file.fileName, (error) => {
        if (error && !res.headersSent) reportErrorResponse(error, res);
      });
  } catch (error) {
    reportErrorResponse(error, res);
  }
}

export async function exportReportV2(req: Request, res: Response): Promise<void> {
  const actor: ExportActor = (req as Request & { user?: ExportActor }).user ?? {};
  try {
    const file = await reportExportService.exportReport(req.query, actor);
    res.status(200)
      .setHeader('X-Report-Row-Count', String(file.rowCount))
      .setHeader('X-Report-Truncated', String(file.truncated));
    if (file.format === 'json') {
      res.json({
        success: true,
        code: 200,
        message: 'Xuất dữ liệu báo cáo thành công.',
        data: file.payload,
        timestamp: new Date().toISOString(),
      });
      return;
    }
    res.setHeader('Content-Type', file.contentType)
      .setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`)
      .send(file.buffer);
  } catch (error) {
    reportErrorResponse(error, res);
  }
}
