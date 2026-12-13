import { Request, Response } from 'express';
import { invoiceService } from '../services/invoice.service';
import {
  createInvoiceDraftSchema,
  updateInvoiceDraftSchema,
  cancelInvoiceSchema,
  billingQueueQuerySchema,
} from '../dtos/invoice.dto';
import {
  extractRequestUser,
  getHttpError,
  sendApiError,
  sendApiSuccess,
} from '../utils/http-response.util';

function parsePositiveId(raw: unknown): number | null {
  const id = Number(raw);
  return Number.isNaN(id) || id <= 0 ? null : id;
}

/**
 * GET /api/invoices/my-invoices
 * Lấy danh sách hóa đơn của khách hàng đăng nhập (UC-16)
 */
export const getMyInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const { status, search, page, limit } = req.query;

    const data = await invoiceService.getMyInvoices(userId, {
      status: status as string | undefined,
      search: search as string | undefined,
      page: page ? parseInt(page as string) : 1,
      limit: limit ? parseInt(limit as string) : 20,
    });

    sendApiSuccess(
      res,
      { invoices: data.invoices, summary: data.summary },
      'Lấy danh sách hóa đơn thành công',
      200,
      { pagination: data.pagination }
    );
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi lấy danh sách hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/invoices/billing-queue
 * Hàng chờ lập hóa đơn và danh sách quản lý hóa đơn của Nhân viên quầy (UC-27)
 */
export const getBillingQueue = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = billingQueueQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      sendApiError(res, 'Tham số truy vấn không hợp lệ', 400, error.details.map((d) => d.message));
      return;
    }

    const result = await invoiceService.getBillingQueue(value);
    sendApiSuccess(
      res,
      { tab: result.tab, summary: result.summary, records: result.records },
      'Lấy hàng chờ lập hóa đơn thành công',
      200,
      { pagination: result.pagination }
    );
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi lấy hàng chờ hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/invoices/preview?workOrderId=
 * Xem trước bảng kê chi phí và các dòng hóa đơn dự kiến trước khi tạo nháp (UC-27)
 */
export const previewInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.query.workOrderId);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc (workOrderId) không hợp lệ', 400);
      return;
    }

    const data = await invoiceService.previewInvoice(workOrderId);
    sendApiSuccess(res, data, 'Xem trước bảng tính hóa đơn thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Không thể tạo bản xem trước hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/invoices
 * Tạo hóa đơn nháp (UC-27: Create Draft Invoice)
 */
export const createInvoiceDraft = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const { error, value } = createInvoiceDraftSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      sendApiError(res, 'Dữ liệu yêu cầu không hợp lệ', 400, error.details.map((d) => d.message));
      return;
    }

    const data = await invoiceService.createDraft(value.workOrderId, userId, value.notes);
    sendApiSuccess(res, data, 'Tạo hóa đơn nháp thành công', 201);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi tạo hóa đơn nháp');
    sendApiError(res, message, statusCode);
  }
};

/**
 * PATCH /api/invoices/:id
 * Chỉnh sửa chiết khấu và ghi chú của hóa đơn nháp (UC-27: Update Draft Discount)
 */
export const updateInvoiceDraft = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const { error, value } = updateInvoiceDraftSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      sendApiError(res, 'Dữ liệu cập nhật chiết khấu không hợp lệ', 400, error.details.map((d) => d.message));
      return;
    }

    const data = await invoiceService.updateDraft(invoiceId, userId, value);
    sendApiSuccess(res, data, 'Cập nhật chiết khấu hóa đơn nháp thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi cập nhật chiết khấu hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/invoices/:id/issue
 * Phát hành hóa đơn chính thức (UC-27: Issue Invoice)
 */
export const issueInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const data = await invoiceService.issueInvoice(invoiceId, userId);
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi phát hành hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/invoices/:id/cancel
 * Hủy hóa đơn (UC-27: Cancel Invoice)
 */
export const cancelInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const { error, value } = cancelInvoiceSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      sendApiError(res, 'Dữ liệu hủy hóa đơn không hợp lệ', 400, error.details.map((d) => d.message));
      return;
    }

    const data = await invoiceService.cancelInvoice(invoiceId, userId, value.reason);
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi hủy hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/invoices/:id
 * Lấy chi tiết hóa đơn (kèm kiểm tra quyền sở hữu) (UC-16, UC-27)
 */
export const getInvoiceById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userRoles } = extractRequestUser(req);
    const userRole = (req.user as { role?: string } | undefined)?.role || userRoles[0];
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const data = await invoiceService.getInvoiceById(invoiceId, userId, userRole);
    sendApiSuccess(res, data, 'Lấy chi tiết hóa đơn thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi lấy chi tiết hóa đơn');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/invoices/:id/pdf
 * Tải file hóa đơn dịch vụ định dạng PDF (UC-27, UC-16, FR-18)
 */
export const downloadInvoicePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userRoles } = extractRequestUser(req);
    const userRole = (req.user as { role?: string } | undefined)?.role || userRoles[0];
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const pdfBuffer = await invoiceService.generateInvoicePdf(invoiceId, userId, userRole);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Hoa_Don_${invoiceId}.pdf"`);
    res.send(pdfBuffer);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi xuất file PDF hóa đơn');
    sendApiError(res, message, statusCode);
  }
};
