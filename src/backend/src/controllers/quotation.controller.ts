import { Request, Response } from 'express';
import { quotationService } from '../services/quotation.service';
import { generateQuotationPdfBuffer } from '../utils/pdf-quotation.util';
import { extractRequestUser, sendApiError, sendApiSuccess } from '../utils/http-response.util';

function parsePositiveId(value: string | string[] | undefined): number | null {
  const num = Number(value);
  return Number.isNaN(num) || num <= 0 ? null : num;
}

function getUserIdAndRole(req: Request): { userId: number; userRole: string } {
  const { userId, userRoles } = extractRequestUser(req);
  const rawRole = (req.user as { role?: string } | undefined)?.role;
  return { userId, userRole: rawRole ?? userRoles[0] ?? '' };
}

function handleCaughtError(res: Response, error: unknown, fallback: string, defaultCode = 400): void {
  const errObj = error as { statusCode?: number; message?: string } | null;
  sendApiError(res, errObj?.message || fallback, errObj?.statusCode || defaultCode);
}

/**
 * GET /api/quotations/work-orders/:workOrderId
 * Lấy danh sách toàn bộ báo giá của phiếu công việc
 */
export const getQuotationsByWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.workOrderId);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const data = await quotationService.getQuotationsByWorkOrder(workOrderId);
    sendApiSuccess(res, data, 'Lấy danh sách báo giá thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi lấy danh sách báo giá', 500);
  }
};

/**
 * GET /api/quotations/:id
 * Lấy chi tiết báo giá theo ID
 */
export const getQuotationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId, userRole } = getUserIdAndRole(req);
    const data = await quotationService.getQuotationById(id, userRole, userId);
    sendApiSuccess(res, data, 'Lấy chi tiết báo giá thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi lấy chi tiết báo giá', 500);
  }
};

/**
 * POST /api/quotations/work-orders/:workOrderId
 * Tạo báo giá tự động từ kế hoạch công việc (UC-37)
 */
export const createQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.workOrderId);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { userId: advisorUserId } = getUserIdAndRole(req);
    const data = await quotationService.createQuotation(workOrderId, advisorUserId, req.body);
    const dupMeta = data as { isDuplicate?: boolean; duplicateMessage?: string } | null;
    const isDuplicate = Boolean(dupMeta?.isDuplicate);
    sendApiSuccess(
      res,
      data,
      isDuplicate ? dupMeta?.duplicateMessage || 'Tạo báo giá thành công' : 'Tạo báo giá thành công',
      isDuplicate ? 200 : 201
    );
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi tạo báo giá');
  }
};

/**
 * PATCH /api/quotations/:id
 * Cập nhật báo giá (chiết khấu, ghi chú) (UC-39)
 */
export const updateQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId: advisorUserId } = getUserIdAndRole(req);
    const data = await quotationService.updateQuotation(id, advisorUserId, req.body);
    sendApiSuccess(res, data, 'Cập nhật báo giá thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi cập nhật báo giá');
  }
};

/**
 * POST /api/quotations/:id/send
 * Gửi báo giá cho khách hàng -> chuyển Work Order sang PENDING_APPROVAL
 */
export const sendQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId: advisorUserId } = getUserIdAndRole(req);
    const data = await quotationService.sendQuotation(id, advisorUserId);
    sendApiSuccess(res, data, 'Đã gửi báo giá cho khách hàng thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi gửi báo giá');
  }
};

/**
 * POST /api/quotations/:id/approve
 * Phê duyệt báo giá (Customer duyệt hoặc Advisor ghi nhận) (UC-39)
 */
export const approveQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId, userRole } = getUserIdAndRole(req);
    const data = await quotationService.approveQuotation(id, userId, userRole);
    sendApiSuccess(res, data, 'Phê duyệt báo giá thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi phê duyệt báo giá');
  }
};

/**
 * POST /api/quotations/:id/reject
 * Từ chối báo giá (Customer từ chối hoặc Advisor ghi nhận) (UC-39)
 */
export const rejectQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId, userRole } = getUserIdAndRole(req);
    const { reason, rejectReason, rejectType } = req.body;
    const validRejectType = rejectType === 'CANCEL' ? 'CANCEL' : 'REVISE';
    const data = await quotationService.rejectQuotation(
      id,
      reason || rejectReason,
      userId,
      userRole,
      validRejectType
    );
    sendApiSuccess(res, data, 'Đã ghi nhận từ chối báo giá');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi từ chối báo giá');
  }
};

/**
 * POST /api/quotations/:id/cancel
 * Hủy báo giá nháp (UC-40)
 */
export const cancelQuotation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId: advisorUserId } = getUserIdAndRole(req);
    const data = await quotationService.cancelQuotation(id, advisorUserId);
    sendApiSuccess(res, data, 'Hủy báo giá thành công');
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi hủy báo giá');
  }
};

/**
 * GET /api/quotations/:id/pdf
 * Xuất file PDF Báo giá
 */
export const exportQuotationPdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      sendApiError(res, 'Mã báo giá không hợp lệ', 400);
      return;
    }
    const { userId, userRole } = getUserIdAndRole(req);
    const quotation = await quotationService.getQuotationById(id, userRole, userId);
    const pdfBuffer = await generateQuotationPdfBuffer({
      quotationNumber: quotation.quotationNumber,
      quotationType: quotation.quotationType,
      status: quotation.status,
      createdAt: quotation.createdAt,
      customerName: quotation.workOrder.customer?.full_name || 'Khách hàng',
      customerPhone: quotation.workOrder.customer?.phone || '',
      customerEmail: quotation.workOrder.customer?.email || '',
      licensePlate: quotation.workOrder.vehicle?.license_plate || '',
      vehicleName: `${quotation.workOrder.vehicle?.make || ''} ${quotation.workOrder.vehicle?.model || ''}`,
      advisorName: quotation.workOrder.advisor?.full_name || '',
      subtotal: quotation.subtotal,
      discountAmount: quotation.discountAmount,
      grandTotal: quotation.grandTotal,
      lines: quotation.lines.map((l: (typeof quotation.lines)[number]) => ({
        lineType: l.lineType,
        description: l.description,
        quantity: l.quantity,
        unitPrice: l.snapshotUnitPrice,
        amount: l.amount,
      })),
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${quotation.quotationNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (error: unknown) {
    handleCaughtError(res, error, 'Lỗi khi xuất file PDF báo giá', 500);
  }
};
