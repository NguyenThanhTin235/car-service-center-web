import { Request, Response } from 'express';
import { paymentService } from '../services/payment.service';
import { recordManualPaymentSchema } from '../dtos/invoice.dto';
import logger from '../loggers/logger';
import {
  extractRequestUser,
  getHttpError,
  sendApiError,
  sendApiSuccess,
} from '../utils/http-response.util';

function parsePositiveId(raw: string | string[] | undefined): number | null {
  const id = Number(raw);
  return Number.isNaN(id) || id <= 0 ? null : id;
}

/**
 * POST /api/invoices/:id/payments
 * Ghi nhận thanh toán thủ công (Tiền mặt hoặc thẻ) (UC-28)
 */
export const recordManualPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const { error, value } = recordManualPaymentSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      sendApiError(res, 'Dữ liệu thanh toán không hợp lệ', 400, error.details.map((d) => d.message));
      return;
    }

    const data = await paymentService.recordManualPayment(invoiceId, userId, value);
    sendApiSuccess(res, data, data.message, 201);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi ghi nhận thanh toán');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/payments/:id/status
 * Tra cứu trạng thái thanh toán (hỗ trợ polling UI)
 */
export const getPaymentStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const paymentId = parsePositiveId(req.params.id);
    if (!paymentId) {
      sendApiError(res, 'Mã giao dịch không hợp lệ', 400);
      return;
    }

    const { userId, userRoles } = extractRequestUser(req);
    const data = await paymentService.getPaymentStatus(paymentId, userId, userRoles);
    sendApiSuccess(res, data, 'Tra cứu trạng thái thanh toán thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi tra cứu trạng thái thanh toán');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/payments/:id/cancel
 * Hủy giao dịch thanh toán đang ở trạng thái PENDING
 */
export const cancelPendingPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userRoles } = extractRequestUser(req);
    const paymentId = parsePositiveId(req.params.id);
    if (!paymentId) {
      sendApiError(res, 'Mã giao dịch không hợp lệ', 400);
      return;
    }

    const data = await paymentService.cancelPendingPayment(paymentId, userId, req.body?.reason, userRoles);
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi hủy giao dịch thanh toán');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/payments/:id/simulate-success
 * Giả lập thanh toán thành công (chỉ cho môi trường Test / Dev)
 */
export const simulateQrSuccess = async (req: Request, res: Response): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'production' || process.env.SEPAY_ENV === 'production') {
      sendApiError(res, 'Tính năng giả lập thanh toán bị vô hiệu hóa trên môi trường production', 403);
      return;
    }

    const { userId, userRoles } = extractRequestUser(req);
    const paymentId = parsePositiveId(req.params.id);
    if (!paymentId) {
      sendApiError(res, 'Mã giao dịch không hợp lệ', 400);
      return;
    }

    const data = await paymentService.simulateQrSuccess(paymentId, userId, userRoles);
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi giả lập thanh toán');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/invoices/:id/payments/sepay
 * Khởi tạo phiên thanh toán SePay (VietQR / Napas) cho hóa đơn
 */
export const createSepayPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userRoles } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const { returnUrl, cancelUrl, amount } = req.body || {};
    const data = await paymentService.createSepayPayment(invoiceId, userId, userRoles, returnUrl, cancelUrl, amount);
    sendApiSuccess(res, data, 'Khởi tạo phiên thanh toán SePay thành công', 201);
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi tạo phiên thanh toán SePay');
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/payments/sepay/ipn
 * Tiếp nhận thông báo tức thời (IPN / Webhook) từ SePay Payment Gateway hoặc SePay Bank Hub
 */
export const handleSepayIpn = async (req: Request, res: Response): Promise<void> => {
  try {
    const secretKeyHeader = req.headers['x-secret-key'];
    const authHeader = req.headers['authorization'];

    logger.info('[SePay Webhook] Received IPN', {
      hasSecretKey: Boolean(secretKeyHeader),
      hasAuthHeader: Boolean(authHeader),
      orderInvoiceNumber: req.body?.order?.order_invoice_number || req.body?.order_invoice_number || null,
      notificationType: req.body?.notification_type || req.body?.transferType || null,
    });

    const result = await paymentService.handleSepayIpn(req.body, secretKeyHeader, authHeader);
    sendApiSuccess(res, result, result.message || 'IPN processed successfully');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi xử lý SePay IPN');
    logger.error('[SePay Webhook] Processing failed', { statusCode, message });
    sendApiError(res, statusCode >= 500 ? 'Lỗi khi xử lý SePay IPN' : message, statusCode);
  }
};

/**
 * GET /api/invoices/:id/payments/status
 * Tra cứu trạng thái thanh toán của hóa đơn
 */
export const getInvoicePaymentStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, userRoles } = extractRequestUser(req);
    const invoiceId = parsePositiveId(req.params.id);
    if (!invoiceId) {
      sendApiError(res, 'Mã hóa đơn không hợp lệ', 400);
      return;
    }

    const data = await paymentService.getInvoicePaymentStatus(invoiceId, userId, userRoles);
    sendApiSuccess(res, data, 'Lấy trạng thái thanh toán hóa đơn thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi tra cứu trạng thái thanh toán');
    sendApiError(res, message, statusCode);
  }
};
