import { Request, Response } from 'express';
import { WorkOrderService } from '../services/work-order.service';
import { createWorkOrderSchema, closeWorkOrderSchema } from '../dtos/work-order.dto';
import { addWoServiceSchema } from '../dtos/wo-service.dto';
import { addJobPartSchema, updateJobPartSchema } from '../dtos/job-part.dto';
import {
  extractJoiErrors,
  extractRequestUser,
  getHttpError,
  sendApiError,
  sendApiSuccess,
} from '../utils/http-response.util';

const workOrderService = new WorkOrderService();

type IntakeQueueStatus = Parameters<WorkOrderService['getIntakeQueueForAdvisor']>[0]['status'];
type WorkOrderListStatus = Parameters<WorkOrderService['getWorkOrders']>[0]['status'];

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function handleCaughtHttpError(res: Response, error: unknown, fallback: string, defaultCode = 400): void {
  const errObj = error as { statusCode?: number; message?: string } | null;
  const statusCode = typeof errObj?.statusCode === 'number' ? errObj.statusCode : defaultCode;
  sendApiError(res, errObj?.message || fallback, statusCode);
}

function parsePositiveId(value: string | string[] | undefined): number | null {
  const num = Number(value);
  return Number.isNaN(num) || num <= 0 ? null : num;
}

/**
 * GET /api/work-orders/intake-queue
 * Lấy danh sách hàng đợi tiếp nhận cho Cố vấn dịch vụ
 */
export const getIntakeQueueForAdvisor = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, page, limit } = req.query;
    const result = await workOrderService.getIntakeQueueForAdvisor({
      status: status as IntakeQueueStatus,
      search: search as string | undefined,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50,
    });
    sendApiSuccess(res, result.data, 'Lấy danh sách hàng đợi thành công', 200, { pagination: result.pagination });
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi lấy danh sách hàng đợi'), 500);
  }
};

/**
 * GET /api/work-orders
 * Lấy danh sách phiếu công việc
 */
export const getWorkOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, page, limit } = req.query;
    const result = await workOrderService.getWorkOrders({
      status: status as WorkOrderListStatus,
      search: search as string | undefined,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 50,
    });
    sendApiSuccess(res, result.data, 'Lấy danh sách phiếu công việc thành công', 200, { pagination: result.pagination });
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi lấy danh sách phiếu công việc'), 500);
  }
};

/**
 * POST /api/work-orders
 * Tạo phiếu công việc (Work Order) từ phiếu tiếp nhận
 */
export const createWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = createWorkOrderSchema.validate(req.body, { abortEarly: false });
    if (error) {
      sendApiError(res, 'Dữ liệu không hợp lệ', 400, extractJoiErrors(error));
      return;
    }

    const { userId: advisorId } = extractRequestUser(req);
    if (!advisorId) {
      sendApiError(res, 'Chưa xác thực người dùng', 401);
      return;
    }

    const workOrder = await workOrderService.createWorkOrder(value.intakeRecordId, advisorId);
    sendApiSuccess(res, workOrder, 'Tạo phiếu công việc thành công', 201);
  } catch (error: unknown) {
    const message = getErrorMessage(error, 'Lỗi khi tạo phiếu công việc');
    let statusCode = 400;
    if (message.includes('Không tìm thấy')) statusCode = 404;
    else if (message.includes('không ở trạng thái') || message.includes('đang có phiếu') || message.includes('thiếu thông tin')) statusCode = 422;
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/work-orders/:id
 * Lấy chi tiết phiếu công việc
 */
export const getWorkOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrder = await workOrderService.getWorkOrderById(Number(req.params.id));
    sendApiSuccess(res, workOrder, 'Lấy chi tiết phiếu công việc thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Không tìm thấy phiếu công việc'), 404);
  }
};

/**
 * PUT /api/work-orders/:id
 * Cập nhật thông tin phiếu công việc (Ghi chú, số km...)
 */
export const updateWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrder = await workOrderService.updateWorkOrder(Number(req.params.id), { notes: req.body.notes });
    sendApiSuccess(res, workOrder, 'Cập nhật phiếu công việc thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi cập nhật phiếu công việc'), 400);
  }
};

/**
 * POST /api/work-orders/:id/services
 * UC-31: Thêm hạng mục dịch vụ vào Work Order
 */
export const addServiceToWO = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const { error, value } = addWoServiceSchema.validate(req.body, { abortEarly: false });
    if (error) {
      sendApiError(res, 'Dữ liệu không hợp lệ', 400, extractJoiErrors(error));
      return;
    }

    const woService = await workOrderService.addService(workOrderId, value.serviceId);
    sendApiSuccess(res, woService, 'Thêm dịch vụ thành công', 201);
  } catch (error: unknown) {
    const message = getErrorMessage(error, 'Lỗi khi thêm dịch vụ');
    let statusCode = 400;
    if (message.includes('Không tìm thấy')) statusCode = 404;
    else if (message.includes('đã có trong') || message.includes('đã bị vô hiệu')) statusCode = 409;
    else if (message.includes('đã đóng') || message.includes('đã hủy') || message.includes('đã giao xe')) statusCode = 422;
    sendApiError(res, message, statusCode);
  }
};

/**
 * DELETE /api/work-orders/:id/services/:serviceId
 * UC-32: Xóa hạng mục dịch vụ khỏi Work Order
 */
export const removeServiceFromWO = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const woServiceId = parsePositiveId(req.params.serviceId);
    if (!woServiceId) {
      sendApiError(res, 'Mã dịch vụ không hợp lệ', 400);
      return;
    }

    const result = await workOrderService.removeService(workOrderId, woServiceId);
    sendApiSuccess(res, null, `Đã xóa dịch vụ "${result.serviceName}" khỏi phiếu công việc`);
  } catch (error: unknown) {
    const message = getErrorMessage(error, 'Lỗi khi xóa dịch vụ');
    let statusCode = 400;
    if (message.includes('Không tìm thấy')) statusCode = 404;
    else if (message.includes('Không thể xóa') || message.includes('không thuộc') || message.includes('đã đóng') || message.includes('đã hủy') || message.includes('đã giao xe')) statusCode = 422;
    sendApiError(res, message, statusCode);
  }
};

/**
 * PATCH /api/work-orders/:id/services/:serviceId
 * Cập nhật thông tin dịch vụ trong Work Order (chỉ khi chưa phân công)
 */
export const updateServiceInWO = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await workOrderService.updateService(Number(req.params.id), Number(req.params.serviceId), {
      name: req.body.name,
      pricing_type: req.body.pricing_type,
    });
    sendApiSuccess(res, result, 'Cập nhật dịch vụ thành công');
  } catch (error: unknown) {
    const message = getErrorMessage(error, 'Lỗi khi cập nhật dịch vụ');
    let statusCode = 400;
    if (message.includes('Không tìm thấy')) statusCode = 404;
    else if (message.includes('Không thể sửa')) statusCode = 422;
    sendApiError(res, message, statusCode);
  }
};

/**
 * POST /api/work-orders/:id/services/from-finding
 * Tạo nhanh Hạng mục sửa chữa & Công việc con từ Finding
 */
export const createServiceFromFinding = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const findingId = parsePositiveId(req.body.finding_id);
    const { userId: advisorUserId } = extractRequestUser(req);

    if (!findingId) {
      sendApiError(res, 'Mã vết lỗi (finding_id) không hợp lệ', 400);
      return;
    }
    if (!advisorUserId) {
      sendApiError(res, 'Không xác định được danh tính cố vấn dịch vụ', 401);
      return;
    }

    const result = await workOrderService.createServiceFromFinding(workOrderId, findingId, advisorUserId);
    sendApiSuccess(res, result, `Đã tạo Hạng mục sửa chữa "${result.service.name}" thành công`, 201);
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi tạo hạng mục sửa chữa từ vết lỗi'), 500);
  }
};

/**
 * POST /api/work-orders/:id/jobs
 * Tạo công việc thủ công (Dispatch Job)
 */
export const createManualJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId: advisorUserId } = extractRequestUser(req);
    if (!advisorUserId) {
      sendApiError(res, 'Không xác định được danh tính cố vấn dịch vụ', 401);
      return;
    }
    const result = await workOrderService.createManualJob(Number(req.params.id), advisorUserId, req.body);
    sendApiSuccess(res, result, `Đã tạo công việc "${result.job?.name}" thành công`, 201);
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi tạo công việc thủ công'), 400);
  }
};

/**
 * PATCH /api/work-orders/:id/jobs/:jobId
 * Cập nhật công việc thủ công khi chưa phân công (status === 'PLANNED')
 */
export const updateManualJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId: advisorUserId } = extractRequestUser(req);
    if (!advisorUserId) {
      sendApiError(res, 'Không xác định được danh tính cố vấn dịch vụ', 401);
      return;
    }
    const updatedJob = await workOrderService.updateManualJob(
      Number(req.params.id),
      Number(req.params.jobId),
      advisorUserId,
      req.body
    );
    sendApiSuccess(res, updatedJob, `Đã cập nhật công việc "${updatedJob?.name}" thành công`);
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi cập nhật công việc'), 400);
  }
};

/**
 * DELETE /api/work-orders/:id/jobs/:jobId
 * Xóa công việc khi chưa phân công
 */
export const deleteJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId: advisorUserId } = extractRequestUser(req);
    if (!advisorUserId) {
      sendApiError(res, 'Không xác định được danh tính cố vấn dịch vụ', 401);
      return;
    }
    const result = await workOrderService.deleteJob(Number(req.params.id), Number(req.params.jobId), advisorUserId);
    sendApiSuccess(res, null, result.message || 'Đã xóa công việc thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi xóa công việc'), 400);
  }
};

/**
 * PUT /api/work-orders/:id/services/:serviceId/reorder-jobs
 * Cập nhật thứ tự các công việc trong hạng mục
 */
export const reorderJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { job_ids } = req.body;
    if (!Array.isArray(job_ids) || job_ids.length === 0) {
      sendApiError(res, 'Danh sách job_ids không hợp lệ.', 400);
      return;
    }
    await workOrderService.reorderJobs(Number(req.params.id), Number(req.params.serviceId), job_ids);
    sendApiSuccess(res, null, 'Đã cập nhật thứ tự công việc thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi sắp xếp thứ tự công việc'), 400);
  }
};

/**
 * GET /api/work-orders/my-tracking
 * Lấy danh sách phiếu công việc của khách hàng đang đăng nhập (UC-15)
 */
export const getMyTrackingOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const data = await workOrderService.getMyTrackingOrders(userId);
    sendApiSuccess(res, data, 'Lấy danh sách tiến độ sửa chữa thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi lấy tiến độ sửa chữa'), 500);
  }
};

/**
 * GET /api/work-orders/my-tracking/:id
 * Lấy chi tiết một phiếu công việc theo dõi của khách hàng (UC-15)
 */
export const getMyTrackingOrderDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = extractRequestUser(req);
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const data = await workOrderService.getMyTrackingOrderDetail(workOrderId, userId);
    sendApiSuccess(res, data, 'Lấy chi tiết tiến độ thành công');
  } catch (error: unknown) {
    const { statusCode, message } = getHttpError(error, 'Lỗi khi lấy chi tiết tiến độ');
    sendApiError(res, message, statusCode);
  }
};

/**
 * GET /api/work-orders/:id/parts
 * UC-36: Lấy toàn bộ danh sách phụ tùng trong phiếu công việc
 */
export const getWorkOrderParts = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const parts = await workOrderService.getWorkOrderParts(workOrderId);
    sendApiSuccess(res, parts, 'Lấy danh sách phụ tùng thành công');
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi lấy danh sách phụ tùng');
  }
};

/**
 * POST /api/work-orders/:id/jobs/:jobId/parts
 * UC-36: Khai báo thêm phụ tùng vào một Job
 */
export const addPartToJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    const jobId = parsePositiveId(req.params.jobId);
    if (!workOrderId || !jobId) {
      sendApiError(res, 'Mã phiếu công việc hoặc mã công việc không hợp lệ', 400);
      return;
    }

    const { error, value } = addJobPartSchema.validate(req.body, { abortEarly: false });
    if (error) {
      sendApiError(res, error.details.map((d) => d.message).join('; '), 400);
      return;
    }

    const { userId } = extractRequestUser(req);
    const createdPart = await workOrderService.addPartToJob(workOrderId, jobId, value, userId || undefined);
    sendApiSuccess(res, createdPart, 'Khai báo phụ tùng vào công việc thành công', 201);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi thêm phụ tùng vào công việc');
  }
};

/**
 * PATCH /api/work-orders/:id/jobs/:jobId/parts/:partId
 * UC-36: Cập nhật thông tin phụ tùng trong Job (số lượng dự kiến, đơn giá...)
 */
export const updateJobPart = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const jobId = Number(req.params.jobId);
    const partId = Number(req.params.partId);
    if (Number.isNaN(workOrderId) || Number.isNaN(jobId) || Number.isNaN(partId)) {
      sendApiError(res, 'Tham số đường dẫn không hợp lệ', 400);
      return;
    }

    const { error, value } = updateJobPartSchema.validate(req.body, { abortEarly: false });
    if (error) {
      sendApiError(res, error.details.map((d) => d.message).join('; '), 400);
      return;
    }

    const updatedPart = await workOrderService.updateJobPart(workOrderId, jobId, partId, value);
    sendApiSuccess(res, updatedPart, 'Cập nhật thông tin phụ tùng thành công');
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi cập nhật phụ tùng');
  }
};

/**
 * DELETE /api/work-orders/:id/jobs/:jobId/parts/:partId
 * UC-36: Xóa phụ tùng khỏi Job
 */
export const removePartFromJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const jobId = Number(req.params.jobId);
    const partId = Number(req.params.partId);
    if (Number.isNaN(workOrderId) || Number.isNaN(jobId) || Number.isNaN(partId)) {
      sendApiError(res, 'Tham số đường dẫn không hợp lệ', 400);
      return;
    }

    const result = await workOrderService.removePartFromJob(workOrderId, jobId, partId);
    sendApiSuccess(res, null, result.message);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi xóa phụ tùng');
  }
};

/**
 * POST /api/work-orders/:id/start-work
 * Bắt đầu thi công phiếu công việc sau khi báo giá đã được duyệt
 */
export const startWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const { userId, userRoles } = extractRequestUser(req);
    const userRole = userRoles[0] || 'SA';

    if (Number.isNaN(workOrderId)) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    if (!userId) {
      sendApiError(res, 'Không xác định được danh tính người thực hiện', 401);
      return;
    }

    const result = await workOrderService.startWork(workOrderId, userId, userRole);
    sendApiSuccess(res, result, `Đã kích hoạt bắt đầu thi công phiếu công việc ${result.wo_number} thành công`);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi bắt đầu thi công công việc');
  }
};

/**
 * POST /api/work-orders/:id/services/:serviceId/start
 * Bắt đầu thi công cho MỘT hạng mục dịch vụ cụ thể
 */
export const startService = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = Number(req.params.id);
    const serviceId = Number(req.params.serviceId);
    const { userId, userRoles } = extractRequestUser(req);
    const userRole = userRoles[0] || 'SA';

    if (Number.isNaN(workOrderId) || Number.isNaN(serviceId)) {
      sendApiError(res, 'Mã phiếu công việc hoặc mã hạng mục không hợp lệ', 400);
      return;
    }
    if (!userId) {
      sendApiError(res, 'Không xác định được danh tính người thực hiện', 401);
      return;
    }

    const result = await workOrderService.startService(workOrderId, serviceId, userId, userRole);
    sendApiSuccess(res, result, `Đã kích hoạt bắt đầu thi công hạng mục "${result.name}" thành công`);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi bắt đầu thi công hạng mục');
  }
};

/**
 * PATCH /api/work-orders/:id/services/:serviceId/status
 * Cập nhật trạng thái hạng mục dịch vụ
 */
export const updateServiceStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.body;
    if (!['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
      sendApiError(res, 'Trạng thái hạng mục không hợp lệ (PENDING, IN_PROGRESS, COMPLETED)', 400);
      return;
    }
    const updated = await workOrderService.updateServiceStatus(Number(req.params.id), Number(req.params.serviceId), status);
    sendApiSuccess(res, updated, 'Cập nhật trạng thái hạng mục thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi cập nhật trạng thái hạng mục'), 400);
  }
};

/**
 * PATCH /api/work-orders/:id/jobs/:jobId/status
 * Cập nhật trạng thái công việc
 */
export const updateJobStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, partsUsage } = req.body;
    if (!['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'REWORK', 'PASSED'].includes(status)) {
      sendApiError(res, 'Trạng thái công việc không hợp lệ', 400);
      return;
    }
    const updated = await workOrderService.updateJobStatus(Number(req.params.id), Number(req.params.jobId), status, partsUsage);
    sendApiSuccess(res, updated, 'Cập nhật trạng thái công việc thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrorMessage(error, 'Lỗi khi cập nhật trạng thái công việc'), 400);
  }
};

/**
 * POST /api/work-orders/:id/cancel-release
 * Bàn giao xuất trả xe khi khách từ chối dịch vụ hoặc hủy lệnh
 */
export const cancelAndReleaseWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { userId } = extractRequestUser(req);
    const { releaseNotes, diagnosticFee, mileage, fuelLevel } = req.body;
    const data = await workOrderService.cancelAndReleaseWorkOrder(workOrderId, userId, {
      releaseNotes,
      diagnosticFee: diagnosticFee !== undefined ? Number(diagnosticFee) : undefined,
      mileage: mileage !== undefined ? Number(mileage) : undefined,
      fuelLevel,
    });
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi bàn giao xuất trả xe');
  }
};

/**
 * POST /api/work-orders/:id/handover
 * Bàn giao xe chuẩn sau khi hoàn tất sửa chữa và thanh toán
 */
export const completeHandover = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { userId } = extractRequestUser(req);
    const {
      returnMileage,
      returnFuel,
      oldPartsAction,
      carWashCompleted,
      belongingsReturned,
      notes,
      customerSignature,
      warrantyTerms,
    } = req.body;

    const data = await workOrderService.completeHandover(workOrderId, userId, {
      returnMileage: returnMileage !== undefined && returnMileage !== '' ? Number(returnMileage) : undefined,
      returnFuel,
      oldPartsAction,
      carWashCompleted,
      belongingsReturned,
      notes,
      customerSignature,
      warrantyTerms,
    });
    sendApiSuccess(res, data, data.message);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi hoàn tất bàn giao xe');
  }
};

/**
 * GET /api/work-orders/:id/handover-pdf
 * Tải file PDF Biên bản bàn giao & nghiệm thu xe
 */
export const getHandoverPdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { buffer, filename } = await workOrderService.getHandoverPdf(workOrderId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi tạo file PDF biên bản bàn giao xe');
  }
};

/**
 * POST /api/work-orders/:id/close
 * Đóng hồ sơ phiếu công việc thủ công (RELEASED → CLOSED)
 */
export const closeWorkOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { error: validationError, value } = closeWorkOrderSchema.validate(req.body ?? {});
    if (validationError) {
      sendApiError(res, validationError.details[0]?.message || 'Dữ liệu không hợp lệ', 400);
      return;
    }
    const { userId } = extractRequestUser(req);
    const data = await workOrderService.closeWorkOrder(workOrderId, userId, value.notes ?? undefined);
    sendApiSuccess(res, data, 'Đã đóng hồ sơ phiếu công việc');
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi đóng hồ sơ phiếu công việc');
  }
};

/**
 * GET /api/work-orders/my-history
 * Lịch sử sửa chữa của khách hàng
 */
export const getMyRepairHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { vehicleId, from, to, page, limit } = req.query;
    const { userId } = extractRequestUser(req);
    const data = await workOrderService.getMyRepairHistory(userId, {
      vehicleId: vehicleId ? Number(vehicleId) : undefined,
      from: from ? new Date(String(from)) : undefined,
      to: to ? new Date(`${String(to)}T23:59:59`) : undefined,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
    sendApiSuccess(res, data, 'Lấy lịch sử sửa chữa thành công');
  } catch (error: unknown) {
    handleCaughtHttpError(res, error, 'Lỗi khi lấy lịch sử sửa chữa', 500);
  }
};

/**
 * GET /api/work-orders/my-history/:id
 */
export const getMyRepairHistoryDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const workOrderId = parsePositiveId(req.params.id);
    if (!workOrderId) {
      sendApiError(res, 'Mã phiếu công việc không hợp lệ', 400);
      return;
    }
    const { userId } = extractRequestUser(req);
    const data = await workOrderService.getMyRepairHistoryDetail(workOrderId, userId);
    sendApiSuccess(res, data, 'Lấy chi tiết lịch sử sửa chữa thành công');
  } catch (error: unknown) {
    const errObj = error as { statusCode?: number; message?: string } | null;
    sendApiError(res, errObj?.message || 'Không tìm thấy hồ sơ', errObj?.statusCode || 404);
  }
};
