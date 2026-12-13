import { Request, Response } from 'express';
import { AppointmentService } from '../services/appointment.service';
import { createAppointmentSchema, updateAppointmentSchema, cancelAppointmentSchema } from '../dtos/appointment.dto';
import { sendApiError, sendApiSuccess } from '../utils/http-response.util';

const appointmentService = new AppointmentService();

const STAFF_PORTAL_ROLES = [
  'ADMIN',
  'MANAGER',
  'DESK STAFF',
  'DESK_STAFF',
  'SA',
  'STAFF',
  'SERVICE_ADVISOR',
  'TECHNICIAN',
];

function resolvePortalRoleContext(req: Request) {
  const referer = req.headers.referer || '';
  const origin = req.headers.origin || '';
  const isInternalPortal = referer.includes(':3001') || referer.includes('/staff') || origin.includes(':3001');
  const userRoles = (req.user?.roles || []).map((r: string) => r.toUpperCase());
  const isCustomerRole = userRoles.includes('CUSTOMER');
  const hasStaffRole = userRoles.some((r: string) => STAFF_PORTAL_ROLES.includes(r));
  return { userRoles, isCustomerRole, isStaff: hasStaffRole || isInternalPortal };
}

function getErrMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export const getAppointments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, startDate, endDate, status, page, limit } = req.query;
    const pageNumber = page ? parseInt(page as string, 10) : 1;
    const limitNumber = limit ? parseInt(limit as string, 10) : 50;
    const isCustomer = req.user?.roles?.some((r: string) => r.toUpperCase() === 'CUSTOMER');

    let customerId: number | undefined;
    if (isCustomer) {
      customerId = req.user?.id;
    } else if (req.query.customer_id) {
      customerId = parseInt(req.query.customer_id as string, 10);
    }

    const result = await appointmentService.getAppointments(
      search as string,
      pageNumber,
      limitNumber,
      startDate as string,
      endDate as string,
      status as string,
      customerId
    );
    res.json({ status: 'success', data: result.data, pagination: result.pagination });
  } catch (error: unknown) {
    res.status(500).json({ status: 'error', message: getErrMessage(error, 'Lỗi khi tải danh sách lịch hẹn') });
  }
};

export const getAppointmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const isCustomer = req.user?.roles?.some((r: string) => r.toUpperCase() === 'CUSTOMER');
    const appointment = await appointmentService.getAppointmentById(
      Number(req.params.id),
      isCustomer ? req.user?.id : undefined
    );
    res.json({ status: 'success', data: appointment });
  } catch (error: unknown) {
    res.status(404).json({ status: 'error', message: getErrMessage(error, 'Không tìm thấy lịch hẹn') });
  }
};

export const createAppointment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = createAppointmentSchema.validate(req.body);
    if (error) {
      res.status(400).json({ status: 'error', message: error.details[0].message });
      return;
    }

    if (!value.customer_id && req.user?.id) value.customer_id = req.user.id;
    const { isCustomerRole, isStaff } = resolvePortalRoleContext(req);
    if (isCustomerRole && req.user?.id) value.customer_id = req.user.id;
    if (!value.customer_id) {
      res.status(400).json({ status: 'error', message: 'Vui lòng chọn khách hàng' });
      return;
    }

    const newAppointment = await appointmentService.createAppointment(
      value,
      req.user?.id || 1,
      isStaff && !isCustomerRole
    );
    res.status(201).json({ status: 'success', message: 'Tạo lịch hẹn thành công', data: newAppointment });
  } catch (error: unknown) {
    res.status(400).json({ status: 'error', message: getErrMessage(error, 'Lỗi khi tạo lịch hẹn') });
  }
};

export const updateAppointment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = updateAppointmentSchema.validate(req.body);
    if (error) {
      res.status(400).json({ status: 'error', message: error.details[0].message });
      return;
    }
    const { isStaff } = resolvePortalRoleContext(req);
    const updatedAppointment = await appointmentService.updateAppointment(
      Number(req.params.id),
      value,
      !isStaff ? req.user?.id : undefined,
      isStaff
    );
    res.json({ status: 'success', message: 'Cập nhật lịch hẹn thành công', data: updatedAppointment });
  } catch (error: unknown) {
    res.status(400).json({ status: 'error', message: getErrMessage(error, 'Lỗi khi cập nhật lịch hẹn') });
  }
};

export const confirmAppointment = async (req: Request, res: Response): Promise<void> => {
  try {
    const confirmedAppointment = await appointmentService.confirmAppointment(Number(req.params.id));
    res.json({ status: 'success', message: 'Xác nhận lịch hẹn thành công', data: confirmedAppointment });
  } catch (error: unknown) {
    res.status(400).json({ status: 'error', message: getErrMessage(error, 'Lỗi khi xác nhận lịch hẹn') });
  }
};

export const cancelAppointment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = cancelAppointmentSchema.validate(req.body);
    if (error) {
      res.status(400).json({ status: 'error', message: error.details[0].message });
      return;
    }
    const { isStaff } = resolvePortalRoleContext(req);
    const cancelledAppointment = await appointmentService.cancelAppointment(
      Number(req.params.id),
      value.cancel_reason,
      !isStaff ? req.user?.id : undefined,
      isStaff
    );
    res.json({ status: 'success', message: 'Hủy lịch hẹn thành công', data: cancelledAppointment });
  } catch (error: unknown) {
    res.status(400).json({ status: 'error', message: getErrMessage(error, 'Lỗi khi hủy lịch hẹn') });
  }
};

export const arriveAppointment = async (req: Request, res: Response): Promise<void> => {
  try {
    const arrivalData = {
      parentWorkOrderId: req.body?.parentWorkOrderId ?? req.body?.parent_work_order_id,
      symptoms: req.body?.symptoms,
      evidenceUrls: req.body?.evidenceUrls ?? req.body?.evidence_urls,
      warrantyItemIds: req.body?.warrantyItemIds ?? req.body?.warranty_item_ids,
    };
    const result = await appointmentService.arriveAppointment(Number(req.params.id), req.user?.id, arrivalData);
    sendApiSuccess(res, result, 'Tiếp nhận xe thành công');
  } catch (error: unknown) {
    sendApiError(res, getErrMessage(error, 'Lỗi khi tiếp nhận xe'), 400);
  }
};
