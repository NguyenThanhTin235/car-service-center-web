import { AuditAction, AuditStatus, Prisma, AppointmentStatus } from '@prisma/client';
import { notificationService } from './notification.service';
import { auditLogService } from './audit-log.service';
import { WarrantyService } from './warranty.service';
import { bookingConfigService } from './booking-config.service';
import { 
  renderAppointmentCreatedTemplate, 
  renderAppointmentRescheduledTemplate, 
  renderAppointmentCancelledTemplate,
  renderAppointmentConfirmedTemplate
} from '../utils/appointment-email.templates';
import {
  attachWarrantyContextToRecords,
  normalizeWarrantyItemKey,
  parseWarrantyMetadataFromNotes,
} from '../utils/warranty-metadata.util';

import prisma from '../utils/prisma';

const warrantyService = new WarrantyService();

export interface CreateAppointmentDto {
  customer_id: number;
  vehicle_id: number;
  scheduled_date: Date | string;
  scheduled_time: string;
  notes?: string;
  service_ids?: number[];
  is_warranty?: boolean;
  warranty_item_ids?: Array<number | string>;
  symptoms_description?: string;
  evidence_urls?: string[];
}

export interface UpdateAppointmentDto {
  scheduled_date?: Date | string;
  scheduled_time?: string;
  notes?: string;
}

export class AppointmentService {
  /**
   * Lấy danh sách lịch hẹn
   */
  async getAppointments(
    searchQuery?: string, 
    page: number = 1, 
    limit: number = 50,
    startDate?: string,
    endDate?: string,
    status?: string,
    customerId?: number
  ) {
    let whereClause: Prisma.AppointmentWhereInput = {};

    if (customerId) {
      whereClause.customer_id = customerId;
    }

    if (searchQuery) {
      whereClause = {
        ...whereClause,
        OR: [
          { customer: { full_name: { contains: searchQuery } } },
          { customer: { phone: { contains: searchQuery } } },
          { vehicle: { license_plate: { contains: searchQuery } } },
        ],
      };
    }

    if (startDate || endDate) {
      whereClause.scheduled_date = {};
      if (startDate) {
        const rawStart = typeof startDate === 'string' ? startDate.substring(0, 10) : new Date(startDate).toISOString().substring(0, 10);
        whereClause.scheduled_date.gte = new Date(`${rawStart}T00:00:00.000Z`);
      }
      if (endDate) {
        const rawEnd = typeof endDate === 'string' ? endDate.substring(0, 10) : new Date(endDate).toISOString().substring(0, 10);
        whereClause.scheduled_date.lte = new Date(`${rawEnd}T23:59:59.999Z`);
      }
    }

    if (status) {
      if (status.includes(',')) {
        whereClause.status = { in: status.split(',').map((s) => s.trim() as AppointmentStatus) };
      } else {
        whereClause.status = status as AppointmentStatus;
      }
    }

    const skip = (page - 1) * limit;

    const [totalRecords, appointments] = await Promise.all([
      prisma.appointment.count({ where: whereClause }),
      prisma.appointment.findMany({
        where: whereClause,
        skip,
        take: limit,
        include: {
          customer: { select: { id: true, full_name: true, phone: true } },
          vehicle: { select: { id: true, license_plate: true, make: true, model: true } },
          services: {
            include: {
              service: { select: { id: true, name: true, pricing_type: true } }
            }
          }
        },
        orderBy: [
          { scheduled_date: 'asc' },
          { scheduled_time: 'asc' }
        ],
      }),
    ]);

    // Parse data to frontend friendly format
    const mapped = appointments.map((apt) => ({
      ...apt,
      // Provide an easy string for scheduled_time (originally stored as DateTime @db.Time)
      // Node.js Prisma returns time as a Date object set to 1970-01-01
      scheduled_time_str: apt.scheduled_time.toISOString().substring(11, 16),
      services: apt.services.map((s) => s.service)
    }));

    const data = await attachWarrantyContextToRecords(
      prisma,
      mapped,
      (apt) => Boolean(apt.is_warranty)
    );

    return {
      data,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
        currentPage: page,
        limit,
      },
    };
  }

  /**
   * Lấy chi tiết lịch hẹn
   */
  async getAppointmentById(id: number, customerId?: number) {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        customer: true,
        vehicle: true,
        services: {
          include: {
            service: true
          }
        },
        created_by: { select: { id: true, full_name: true } }
      },
    });

    if (!appointment) throw new Error('Không tìm thấy lịch hẹn');
    if (customerId && appointment.customer_id !== customerId) {
      throw new Error('Bạn không có quyền xem lịch hẹn này');
    }

    const formatted = {
      ...appointment,
      scheduled_time_str: appointment.scheduled_time.toISOString().substring(11, 16),
      services: appointment.services.map((s) => s.service)
    };
    const [enriched] = await attachWarrantyContextToRecords(
      prisma,
      [formatted],
      (apt) => Boolean(apt.is_warranty)
    );
    return enriched;
  }

  /**
   * Tạo lịch hẹn mới (UC-17)
   */
  async createAppointment(data: CreateAppointmentDto, createdById?: number, isStaff: boolean = false) {
    // Validate customer and vehicle exist
    const customer = await prisma.user.findUnique({ where: { id: data.customer_id } });
    if (!customer) throw new Error('Khách hàng không tồn tại');

    const vehicle = await prisma.vehicle.findUnique({ where: { id: data.vehicle_id } });
    if (!vehicle) throw new Error('Phương tiện không tồn tại');
    if (vehicle.customer_id !== data.customer_id) throw new Error('Phương tiện không thuộc về khách hàng này');

    const bookingConfig = await bookingConfigService.getConfig();

    // Normalize date to YYYY-MM-DD first to avoid timezone boundary issues
    const rawDateStr = typeof data.scheduled_date === 'string'
      ? data.scheduled_date.substring(0, 10)
      : new Date(data.scheduled_date).toISOString().substring(0, 10);

    bookingConfigService.validateDateAgainstConfig(rawDateStr, bookingConfig, {
      isStaff,
      actionVerb: 'đặt',
    });

    const startOfDay = new Date(`${rawDateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${rawDateStr}T23:59:59.999Z`);

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        vehicle_id: data.vehicle_id,
        scheduled_date: {
          gte: startOfDay,
          lte: endOfDay
        },
        status: {
          in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED']
        }
      }
    });

    if (existingAppointment) {
      throw new Error('Xe này đã có lịch hẹn trong ngày được chọn. Vui lòng chọn ngày khác.');
    }

    // Convert time string "HH:mm" to Date object for Prisma @db.Time
    const { hour, minute, normalized: normalizedTime } = bookingConfigService.validateTimeAgainstConfig(
      data.scheduled_time,
      bookingConfig
    );

    const timeDate = new Date(Date.UTC(1970, 0, 1, hour, minute, 0));

    const scheduledDateTime = new Date(
      `${rawDateStr}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`
    );
    const now = new Date();
    if (scheduledDateTime < now) {
      throw new Error('Không thể đặt lịch hẹn trong quá khứ.');
    }
    if (
      bookingConfig.minLeadMinutes > 0 &&
      scheduledDateTime.getTime() < now.getTime() + bookingConfig.minLeadMinutes * 60_000
    ) {
      throw new Error(
        `Vui lòng đặt lịch trước thời điểm hiện tại ít nhất ${bookingConfig.minLeadMinutes} phút.`
      );
    }

    if (bookingConfig.maxBookingsPerSlot > 0 && typeof prisma.appointment?.count === 'function') {
      const slotCount = await prisma.appointment.count({
        where: {
          scheduled_date: { gte: startOfDay, lte: endOfDay },
          scheduled_time: timeDate,
          status: { in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED'] },
        },
      });
      if (slotCount >= bookingConfig.maxBookingsPerSlot) {
        throw new Error(
          `Khung giờ ${normalizedTime} ngày ${rawDateStr} đã đầy lịch hẹn (tối đa ${bookingConfig.maxBookingsPerSlot} xe). Vui lòng chọn khung giờ khác.`
        );
      }
    }

    const scheduledDateObj = new Date(`${rawDateStr}T00:00:00.000Z`);

    // UC-82: Kiểm tra lịch hẹn bảo hành
    let normalizedWarrantyKeys: string[] = [];
    let warrantyParentWoRef: string | null = null;
    if (data.is_warranty) {
      if (!data.warranty_item_ids || data.warranty_item_ids.length === 0) {
        throw new Error('Vui lòng chọn ít nhất một hạng mục dịch vụ hoặc phụ tùng còn bảo hành.');
      }
      if (!data.symptoms_description || !data.symptoms_description.trim()) {
        throw new Error('Vui lòng nhập mô tả chi tiết hiện tượng sự cố.');
      }

      // Tiền điều kiện UC-82: Phương tiện phải có ít nhất 1 hạng mục dịch vụ/phụ tùng còn hạn bảo hành
      const eligibility = await warrantyService.checkVehicleWarrantyEligibility({ vehicleId: data.vehicle_id });
      if (!eligibility.hasHistory || eligibility.summary.validItems === 0) {
        throw new Error('Phương tiện không có hạng mục nào còn trong thời hạn bảo hành để đặt lịch.');
      }
      if (Array.isArray(eligibility.items) && eligibility.items.length > 0) {
        const validItems = eligibility.items.filter((i) => i.status === 'VALID');
        const eligibleIds = new Set(validItems.map((i) => String(i.id)));
        const compositeEligibleIds = new Set(
          validItems.flatMap((i) => (i.type ? [`${i.type}-${i.id}`] : [`SERVICE-${i.id}`, `PART-${i.id}`]))
        );
        const hasInvalidSelection = data.warranty_item_ids.some((rawId) => {
          const idStr = String(rawId).trim();
          const upperIdStr = idStr.toUpperCase();
          return !eligibleIds.has(idStr) && !compositeEligibleIds.has(upperIdStr);
        });
        if (hasInvalidSelection) {
          throw new Error('Một hoặc nhiều hạng mục đã chọn đã hết hạn bảo hành hoặc không thuộc phương tiện này.');
        }

        const matchedItems = data.warranty_item_ids
          .map((rawId) => {
            const idStr = String(rawId).trim();
            const upperIdStr = idStr.toUpperCase();
            return validItems.find((i) => {
              const composite = i.type ? `${i.type}-${i.id}`.toUpperCase() : '';
              return composite === upperIdStr || String(i.id) === idStr;
            });
          })
          .filter((item): item is NonNullable<typeof item> => Boolean(item));

        normalizedWarrantyKeys = data.warranty_item_ids.map((rawId, idx) => {
          const matched = matchedItems[idx];
          if (matched?.type) return `${matched.type}-${matched.id}`;
          return normalizeWarrantyItemKey(rawId);
        });

        const itemWithWo = matchedItems.find((i) => i.woNumber || i.workOrderId);
        if (itemWithWo) {
          warrantyParentWoRef = itemWithWo.woNumber || String(itemWithWo.workOrderId);
        }
      } else {
        normalizedWarrantyKeys = data.warranty_item_ids.map(normalizeWarrantyItemKey);
      }
    }

    let finalNotes = data.notes || '';
    if (data.is_warranty) {
      const warrantyKeysToSave =
        normalizedWarrantyKeys.length > 0
          ? normalizedWarrantyKeys
          : (data.warranty_item_ids || []).map(normalizeWarrantyItemKey);
      const warrantyLines = [
        `[ĐẶT LỊCH BẢO HÀNH]`,
        warrantyParentWoRef ? `Phiếu dịch vụ gốc: #${warrantyParentWoRef}` : null,
        `Hiện tượng sự cố: ${data.symptoms_description?.trim()}`,
        `Hạng mục bảo hành yêu cầu: ${warrantyKeysToSave.join(', ')}`,
        data.evidence_urls && data.evidence_urls.length > 0 ? `Minh chứng hiện trường: ${data.evidence_urls.join('; ')}` : null,
      ].filter(Boolean).join('\n');
      finalNotes = finalNotes ? `${finalNotes}\n\n${warrantyLines}` : warrantyLines;
    }

    return prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.create({
        data: {
          customer_id: data.customer_id,
          vehicle_id: data.vehicle_id,
          scheduled_date: scheduledDateObj,
          scheduled_time: timeDate,
          notes: finalNotes || null,
          is_warranty: Boolean(data.is_warranty),
          status: 'REQUESTED',
          created_by_id: createdById,
        },
      });

      // Create appointment services if provided
      let registeredServices: string[] = [];
      if (data.service_ids && data.service_ids.length > 0) {
        const serviceData = data.service_ids.map(serviceId => ({
          appointment_id: appointment.id,
          service_id: serviceId
        }));

        await tx.appointmentService.createMany({
          data: serviceData
        });

        const serviceEntities = await tx.service.findMany({
          where: { id: { in: data.service_ids } },
          select: { name: true }
        });
        registeredServices = serviceEntities.map(s => s.name);
      }

      // Gửi thông báo & email xác nhận đặt lịch (UC-11 & UC-17 & UC-82)
      const customerForEmail = await tx.user.findUnique({ where: { id: appointment.customer_id } });
      const dateStr = new Date(appointment.scheduled_date).toLocaleDateString('vi-VN');
      const timeStr = data.scheduled_time;
      const vehicleInfo = `${vehicle.make} ${vehicle.model}`;

      const html = customerForEmail?.email
        ? renderAppointmentCreatedTemplate({
            customerName: customerForEmail.full_name,
            licensePlate: vehicle.license_plate,
            vehicleModel: vehicleInfo,
            scheduledDate: dateStr,
            scheduledTime: timeStr,
            services: registeredServices,
            notes: data.notes,
          })
        : undefined;

      const emailSubject = data.is_warranty
        ? `[Car Service Center] Xác nhận đặt lịch bảo hành ngày ${dateStr}`
        : `[Car Service Center] Xác nhận đặt lịch hẹn ngày ${dateStr}`;

      notificationService
        .notifyAndEmail({
          userId: appointment.customer_id,
          type: 'APPOINTMENT_CONFIRMED',
          eventKey: 'BOOKING_CREATED',
          title: `Đặt lịch hẹn thành công ngày ${dateStr}`,
          message: `Lịch hẹn cho xe ${vehicle.license_plate} lúc ${timeStr} ngày ${dateStr} đã được tiếp nhận.`,
          entityType: 'APPOINTMENT',
          entityId: appointment.id,
          email: customerForEmail?.email || undefined,
          subject: emailSubject,
          html,
          variables: {
            customerName: customer.full_name,
            licensePlate: vehicle.license_plate,
            vehicleModel: vehicleInfo,
            appointmentDate: dateStr,
            appointmentTime: timeStr,
            servicesSummary: registeredServices.join('||'),
          },
        })
        .catch(err => console.error('Failed to send appointment created notification:', err));

      if (!createdById || createdById === data.customer_id) {
        notificationService
          .sendInAppToRoles(['DESK STAFF'], {
            type: 'GENERAL',
            title: `Lịch hẹn mới từ khách hàng (${vehicle.license_plate})`,
            message: `Khách hàng ${customer.full_name} vừa đặt lịch hẹn cho xe ${vehicle.license_plate} lúc ${timeStr} ngày ${dateStr}.`,
            entityType: 'APPOINTMENT',
            entityId: appointment.id,
          })
          .catch(err => console.error('Failed to notify staff on appointment created:', err));
      }

      await auditLogService.record(tx, {
        userId: createdById ?? data.customer_id,
        module: 'APPOINTMENT_INTAKE',
        action: AuditAction.CREATE,
        entityType: 'APPOINTMENT',
        entityId: appointment.id,
        entityKey: vehicle.license_plate,
        summary: `Đặt lịch hẹn #${appointment.id} cho xe ${vehicle.license_plate} (${dateStr} ${timeStr})`,
        afterData: { id: appointment.id, vehiclePlate: vehicle.license_plate, date: dateStr, time: timeStr },
      });

      return appointment;
    });
  }

  /**
   * Dời lịch hẹn (UC-19)
   */
  async updateAppointment(id: number, data: UpdateAppointmentDto, customerId?: number, isStaff: boolean = false) {
    const appointment = await prisma.appointment.findUnique({ 
      where: { id },
      include: {
        vehicle: true
      }
    });
    if (!appointment) throw new Error('Không tìm thấy lịch hẹn');

    if (customerId && appointment.customer_id !== customerId) {
      throw new Error('Bạn không có quyền chỉnh sửa lịch hẹn này');
    }

    if (appointment.status === 'ARRIVED') {
      throw new Error('Không thể dời lịch hẹn khi khách đã mang xe đến xưởng');
    }

    if (appointment.status === 'CANCELLED') {
      throw new Error('Không thể dời lịch hẹn đã bị hủy trước đó');
    }

    // Khách hàng không được phép tự ý dời lịch khi đã được xác nhận (phải liên hệ hotline)
    if (!isStaff) {
      if (appointment.status === 'CONFIRMED') {
        throw new Error('Lịch hẹn đã được xác nhận, không thể dời ngày/giờ. Vui lòng liên hệ hotline trung tâm để được hỗ trợ.');
      }

      if (appointment.status !== 'REQUESTED' && appointment.status !== 'RESCHEDULED') {
        throw new Error(`Không thể dời lịch hẹn đang ở trạng thái ${appointment.status}`);
      }
    }

    const oldDateStr = new Date(appointment.scheduled_date).toLocaleDateString('vi-VN');
    const oldTimeStr = appointment.scheduled_time.toISOString().substring(11, 16);

    const updateData: { notes?: string | null; scheduled_date?: Date; scheduled_time?: Date } = {
      notes: data.notes !== undefined ? data.notes : undefined,
    };

    let hasTimeOrDateChanged = false;

    if (data.scheduled_date || data.scheduled_time) {
      // Giữ nguyên trạng thái trước đó khi dời lịch (vd: CONFIRMED vẫn là CONFIRMED, REQUESTED vẫn là REQUESTED)
      hasTimeOrDateChanged = true;
      const bookingConfig = await bookingConfigService.getConfig();

      const effectiveDateStr = data.scheduled_date
        ? typeof data.scheduled_date === 'string'
          ? data.scheduled_date.substring(0, 10)
          : new Date(data.scheduled_date).toISOString().substring(0, 10)
        : new Date(appointment.scheduled_date).toISOString().substring(0, 10);

      if (data.scheduled_date) {
        bookingConfigService.validateDateAgainstConfig(effectiveDateStr, bookingConfig, {
          isStaff,
          actionVerb: 'dời',
        });

        const reqDate = new Date(`${effectiveDateStr}T00:00:00.000Z`);
        // Validate duplicate for reschedule
        const startOfDay = new Date(reqDate);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(reqDate);
        endOfDay.setUTCHours(23, 59, 59, 999);
        
        const existingAppointment = await prisma.appointment.findFirst({
          where: {
            vehicle_id: appointment.vehicle_id,
            id: { not: id }, // ignore self
            scheduled_date: {
              gte: startOfDay,
              lte: endOfDay
            },
            status: {
              in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED']
            }
          }
        });

        if (existingAppointment) {
          throw new Error('Xe này đã có lịch hẹn khác trong ngày được chọn. Vui lòng chọn ngày khác.');
        }

        updateData.scheduled_date = reqDate;
      }

      if (data.scheduled_time) {
        const { hour, minute, normalized } = bookingConfigService.validateTimeAgainstConfig(
          data.scheduled_time,
          bookingConfig
        );

        const timeDate = new Date(Date.UTC(1970, 0, 1, hour, minute, 0));

        if (bookingConfig.maxBookingsPerSlot > 0 && typeof prisma.appointment?.count === 'function') {
          const startOfDay = new Date(`${effectiveDateStr}T00:00:00.000Z`);
          const endOfDay = new Date(`${effectiveDateStr}T23:59:59.999Z`);
          const slotCount = await prisma.appointment.count({
            where: {
              id: { not: id },
              scheduled_date: { gte: startOfDay, lte: endOfDay },
              scheduled_time: timeDate,
              status: { in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED'] },
            },
          });
          if (slotCount >= bookingConfig.maxBookingsPerSlot) {
            throw new Error(
              `Khung giờ ${normalized} ngày ${effectiveDateStr} đã đầy lịch hẹn (tối đa ${bookingConfig.maxBookingsPerSlot} xe). Vui lòng chọn khung giờ khác.`
            );
          }
        }

        updateData.scheduled_time = timeDate;
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: updateData,
      include: {
        customer: { select: { full_name: true, email: true } },
        vehicle: { select: { license_plate: true, make: true, model: true } }
      }
    });

    // Gửi thông báo & email dời lịch (UC-13 & UC-19) nếu có thay đổi ngày hoặc giờ
    if (hasTimeOrDateChanged) {
      const newDateStr = new Date(updated.scheduled_date).toLocaleDateString('vi-VN');
      const newTimeStr = updated.scheduled_time.toISOString().substring(11, 16);
      const vehicleInfo = updated.vehicle ? `${updated.vehicle.make} ${updated.vehicle.model}` : undefined;

      const html = updated.customer?.email
        ? renderAppointmentRescheduledTemplate({
            customerName: updated.customer.full_name,
            licensePlate: updated.vehicle?.license_plate,
            vehicleModel: vehicleInfo,
            scheduledDate: newDateStr,
            scheduledTime: newTimeStr,
            oldScheduledDate: oldDateStr,
            oldScheduledTime: oldTimeStr,
            notes: data.notes || appointment.notes || undefined,
          })
        : undefined;

      notificationService
        .notifyAndEmail({
          userId: updated.customer_id,
          type: 'APPOINTMENT_RESCHEDULED',
          eventKey: 'BOOKING_CONFIRMED',
          title: `Lịch hẹn đã được dời sang ngày ${newDateStr}`,
          message: `Lịch hẹn${updated.vehicle?.license_plate ? ` xe ${updated.vehicle.license_plate}` : ''} đã được cập nhật sang ${newTimeStr} ngày ${newDateStr}.`,
          entityType: 'APPOINTMENT',
          entityId: updated.id,
          email: updated.customer?.email || undefined,
          subject: `[Car Service Center] Thông báo dời lịch hẹn sang ngày ${newDateStr}`,
          html,
          variables: {
            customerName: updated.customer?.full_name || '',
            licensePlate: updated.vehicle?.license_plate || '',
            vehicleModel: updated.vehicle ? `${updated.vehicle.make} ${updated.vehicle.model}`.trim() : '',
            appointmentDate: newDateStr,
            appointmentTime: newTimeStr,
          },
        })
        .catch(err => console.error('Failed to send appointment rescheduled notification:', err));

      if (!isStaff) {
        notificationService
          .sendInAppToRoles(['DESK STAFF'], {
            type: 'APPOINTMENT_RESCHEDULED',
            title: `Khách hàng dời lịch hẹn (${updated.vehicle?.license_plate || `#${updated.id}`})`,
            message: `Khách hàng ${updated.customer?.full_name || ''} đã dời lịch hẹn sang ${newTimeStr} ngày ${newDateStr}.`,
            entityType: 'APPOINTMENT',
            entityId: updated.id,
          })
          .catch(err => console.error('Failed to notify desk staff on appointment rescheduled:', err));
      }
    }

    await auditLogService.recordSafe({
      module: 'APPOINTMENT_INTAKE',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      entityKey: updated.vehicle?.license_plate,
      status: AuditStatus.SUCCESS,
      summary: `Dời lịch hẹn #${updated.id} (${updated.vehicle?.license_plate || ''})`,
      afterData: {
        status: 'RESCHEDULED',
        scheduledDate: updated.scheduled_date,
        scheduledTime: updated.scheduled_time,
      },
    });

    return updated;
  }

  /**
   * Xác nhận lịch hẹn (Lễ tân gọi điện xác nhận)
   */
  async confirmAppointment(id: number) {
    const appointment = await prisma.appointment.findUnique({ where: { id } });
    if (!appointment) throw new Error('Không tìm thấy lịch hẹn');

    if (appointment.status !== 'REQUESTED' && appointment.status !== 'RESCHEDULED') {
      throw new Error(`Chỉ có thể xác nhận lịch hẹn ở trạng thái REQUESTED hoặc RESCHEDULED. Trạng thái hiện tại: ${appointment.status}`);
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { status: 'CONFIRMED' },
      include: {
        customer: { select: { full_name: true, email: true, phone: true } },
        vehicle: { select: { license_plate: true, make: true, model: true } },
        services: {
          include: {
            service: { select: { name: true } }
          }
        }
      }
    });

    const dateStr = new Date(updated.scheduled_date).toLocaleDateString('vi-VN');
    const timeStr = updated.scheduled_time.toISOString().substring(11, 16);
    const vehicleModel = `${updated.vehicle.make} ${updated.vehicle.model}`.trim();
    const services = updated.services.map((s) => s.service.name);

    const confirmHtml = updated.customer?.email
      ? renderAppointmentConfirmedTemplate({
          customerName: updated.customer.full_name,
          licensePlate: updated.vehicle.license_plate,
          vehicleModel,
          scheduledDate: dateStr,
          scheduledTime: timeStr,
          services,
          notes: updated.notes || undefined,
        })
      : undefined;

    notificationService
      .notifyAndEmail({
        userId: updated.customer_id,
        type: 'APPOINTMENT_CONFIRMED',
        eventKey: 'BOOKING_CONFIRMED',
        title: `Lịch hẹn ngày ${dateStr} đã được xác nhận`,
        message: `Lịch hẹn cho xe ${updated.vehicle.license_plate} lúc ${timeStr} ngày ${dateStr} đã được xác nhận thành công.`,
        entityType: 'APPOINTMENT',
        entityId: updated.id,
        email: updated.customer?.email || undefined,
        subject: `[Car Service Center] Xác nhận lịch hẹn thành công - Ngày ${dateStr}`,
        html: confirmHtml,
        variables: {
          customerName: updated.customer?.full_name || '',
          licensePlate: updated.vehicle?.license_plate || '',
          vehicleModel,
          appointmentDate: dateStr,
          appointmentTime: timeStr,
          servicesSummary: services.join('||'),
        },
      })
      .catch(err => console.error('Failed to send appointment confirmed notification:', err));

    await auditLogService.recordSafe({
      module: 'APPOINTMENT_INTAKE',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      entityKey: updated.vehicle?.license_plate,
      status: AuditStatus.SUCCESS,
      summary: `Xác nhận lịch hẹn #${updated.id} (${updated.vehicle?.license_plate || ''})`,
      beforeData: { status: 'REQUESTED' },
      afterData: { status: 'CONFIRMED' },
    });

    return updated;
  }

  /**
   * Hủy lịch hẹn (UC-20)
   */
  async cancelAppointment(id: number, cancelReason: string, customerId?: number, isStaff: boolean = false) {
    const appointment = await prisma.appointment.findUnique({ 
      where: { id },
      include: {
        vehicle: true
      }
    });
    if (!appointment) throw new Error('Không tìm thấy lịch hẹn');

    if (customerId && appointment.customer_id !== customerId) {
      throw new Error('Bạn không có quyền hủy lịch hẹn này');
    }

    if (appointment.status === 'ARRIVED') {
      throw new Error('Không thể hủy lịch hẹn khi khách đã mang xe đến xưởng');
    }
    if (appointment.status === 'CANCELLED') {
      throw new Error('Lịch hẹn đã bị hủy trước đó');
    }

    // Khách hàng không được phép tự hủy khi lịch hẹn đã xác nhận (phải liên hệ hotline)
    if (!isStaff && appointment.status === 'CONFIRMED') {
      throw new Error('Lịch hẹn đã được xác nhận, không thể hủy. Vui lòng liên hệ hotline trung tâm để được hỗ trợ.');
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { 
        status: 'CANCELLED',
        cancel_reason: cancelReason
      },
      include: {
        customer: { select: { full_name: true, email: true } },
        vehicle: { select: { license_plate: true, make: true, model: true } }
      }
    });

    // Gửi thông báo & email hủy lịch hẹn (UC-14 & UC-20)
    const cancelDateStr = new Date(updated.scheduled_date).toLocaleDateString('vi-VN');
    const cancelTimeStr = updated.scheduled_time.toISOString().substring(11, 16);
    const cancelVehicleInfo = updated.vehicle ? `${updated.vehicle.make} ${updated.vehicle.model}` : undefined;

    const cancelHtml = updated.customer?.email
      ? renderAppointmentCancelledTemplate({
          customerName: updated.customer.full_name,
          licensePlate: updated.vehicle?.license_plate,
          vehicleModel: cancelVehicleInfo,
          scheduledDate: cancelDateStr,
          scheduledTime: cancelTimeStr,
          cancelReason: cancelReason,
        })
      : undefined;

    notificationService
      .notifyAndEmail({
        userId: updated.customer_id,
        type: 'APPOINTMENT_CANCELLED',
        eventKey: 'BOOKING_CANCELLED',
        title: `Lịch hẹn ngày ${cancelDateStr} đã bị hủy`,
        message: `Lịch hẹn${updated.vehicle?.license_plate ? ` xe ${updated.vehicle.license_plate}` : ''} lúc ${cancelTimeStr} ngày ${cancelDateStr} đã bị hủy. Lý do: ${cancelReason}`,
        entityType: 'APPOINTMENT',
        entityId: updated.id,
        email: updated.customer?.email || undefined,
        subject: `[Car Service Center] Thông báo hủy lịch hẹn ngày ${cancelDateStr}`,
        html: cancelHtml,
        variables: {
          customerName: updated.customer?.full_name || '',
          licensePlate: updated.vehicle?.license_plate || '',
          vehicleModel: cancelVehicleInfo,
          appointmentDate: cancelDateStr,
          appointmentTime: cancelTimeStr,
        },
      })
      .catch(err => console.error('Failed to send appointment cancelled notification:', err));

    if (!isStaff) {
      notificationService
        .sendInAppToRoles(['DESK STAFF'], {
          type: 'APPOINTMENT_CANCELLED',
          title: `Khách hàng hủy lịch hẹn (${updated.vehicle?.license_plate || `#${updated.id}`})`,
          message: `Lịch hẹn lúc ${cancelTimeStr} ngày ${cancelDateStr} đã bị khách hàng hủy. Lý do: ${cancelReason}`,
          entityType: 'APPOINTMENT',
          entityId: updated.id,
        })
        .catch(err => console.error('Failed to notify staff on appointment cancelled:', err));
    }

    await auditLogService.recordSafe({
      module: 'APPOINTMENT_INTAKE',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      entityKey: updated.vehicle?.license_plate,
      status: AuditStatus.SUCCESS,
      summary: `Hủy lịch hẹn #${updated.id} (${updated.vehicle?.license_plate || ''})`,
      afterData: { status: 'CANCELLED', cancelReason },
    });

    return updated;
  }

  /**
   * Đánh dấu lịch hẹn đã đến (Tiếp nhận xe) – UC-21 Luồng chính & UC-83 Tiếp nhận bảo hành từ lịch hẹn
   * Chuyển Appointment → ARRIVED + Tạo IntakeRecord → QUEUED trong cùng transaction
   */
  async arriveAppointment(
    id: number,
    createdById?: number,
    arrivalData?: {
      parentWorkOrderId?: number;
      symptoms?: string;
      evidenceUrls?: string[];
      warrantyItemIds?: Array<string | number>;
    }
  ) {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, full_name: true } },
        vehicle: { select: { id: true, license_plate: true } },
      },
    });
    if (!appointment) throw new Error('Không tìm thấy lịch hẹn');

    if (appointment.status !== 'CONFIRMED' && appointment.status !== 'RESCHEDULED') {
      throw new Error(`Chỉ có thể tiếp nhận xe từ lịch hẹn đã được xác nhận (CONFIRMED) hoặc đã dời lịch (RESCHEDULED). Trạng thái hiện tại: ${appointment.status}`);
    }

    // Kiểm tra xe đã có trong hàng đợi chưa
    const existingIntake = await prisma.intakeRecord.findFirst({
      where: { vehicle_id: appointment.vehicle_id, status: 'QUEUED' },
    });
    if (existingIntake) {
      throw new Error('Xe này đang trong hàng đợi tiếp nhận. Không thể tạo phiếu trùng.');
    }

    const isWarrantyApt = Boolean(appointment.is_warranty);
    const intakeType = isWarrantyApt ? 'WARRANTY' : 'APPOINTMENT';

    const result = await prisma.$transaction(async (tx) => {
      // Cập nhật trạng thái lịch hẹn → ARRIVED
      const updatedAppointment = await tx.appointment.update({
        where: { id },
        data: { status: 'ARRIVED' },
        include: {
          customer: { select: { id: true, full_name: true, phone: true } },
          vehicle: { select: { id: true, license_plate: true, make: true, model: true } },
          services: { include: { service: { select: { id: true, name: true } } } },
        },
      });

      let intakeNotes = appointment.notes || '';
      if (isWarrantyApt) {
        const aptMeta = parseWarrantyMetadataFromNotes(appointment.notes);
        let resolvedParentWoRef: string | null = null;

        if (arrivalData?.parentWorkOrderId) {
          let parentWo: { wo_number?: string } | null = null;
          if (typeof (tx as unknown as { workOrder?: typeof tx.workOrder })?.workOrder?.findUnique === 'function') {
            parentWo = await tx.workOrder.findUnique({
              where: { id: Number(arrivalData.parentWorkOrderId) },
              select: { wo_number: true },
            });
          }
          resolvedParentWoRef = parentWo?.wo_number || String(arrivalData.parentWorkOrderId);
        } else if (aptMeta.parentWoRef) {
          resolvedParentWoRef = aptMeta.parentWoRef;
        } else if (aptMeta.warrantyItemKeys.length > 0) {
          const [enrichedApt] = await attachWarrantyContextToRecords(
            tx,
            [{ notes: appointment.notes, is_warranty: true }],
            () => true
          );
          resolvedParentWoRef =
            enrichedApt?.warranty_context?.parentWoNumber ||
            (enrichedApt?.warranty_context?.parentWorkOrderId
              ? String(enrichedApt.warranty_context.parentWorkOrderId)
              : null);
        }

        const effectiveWarrantyKeys =
          arrivalData?.warrantyItemIds && arrivalData.warrantyItemIds.length > 0
            ? arrivalData.warrantyItemIds.map(normalizeWarrantyItemKey)
            : aptMeta.warrantyItemKeys;

        const hasParentLineInNotes = Boolean(aptMeta.parentWoRef);
        const hasItemsLineInNotes = aptMeta.warrantyItemKeys.length > 0;
        const shouldOverrideItems =
          Boolean(arrivalData?.warrantyItemIds && arrivalData.warrantyItemIds.length > 0) ||
          (!hasItemsLineInNotes && effectiveWarrantyKeys.length > 0);

        const extraWarrantyLines = [
          `[TIẾP NHẬN BẢO HÀNH TỪ LỊCH HẸN #${appointment.id}]`,
          resolvedParentWoRef && (!hasParentLineInNotes || arrivalData?.parentWorkOrderId)
            ? `Phiếu dịch vụ gốc: #${resolvedParentWoRef}`
            : null,
          shouldOverrideItems && effectiveWarrantyKeys.length > 0
            ? `Hạng mục bảo hành yêu cầu: ${effectiveWarrantyKeys.join(', ')}`
            : null,
          arrivalData?.symptoms ? `Hiện tượng sự cố thực tế: ${arrivalData.symptoms.trim()}` : null,
        ].filter(Boolean).join('\n');
        intakeNotes = intakeNotes ? `${intakeNotes}\n\n${extraWarrantyLines}` : extraWarrantyLines;
      }

      // Tạo IntakeRecord → QUEUED
      const intakeRecord = await tx.intakeRecord.create({
        data: {
          customer_id: appointment.customer_id,
          vehicle_id: appointment.vehicle_id,
          intake_type: intakeType,
          status: 'QUEUED',
          arrived_at: new Date(),
          notes: intakeNotes || null,
          created_by_id: createdById || appointment.customer_id,
        },
        include: {
          customer: { select: { id: true, full_name: true, phone: true } },
          vehicle: { select: { id: true, license_plate: true, make: true, model: true } },
          created_by: { select: { id: true, full_name: true } },
          services: { include: { service: true } },
        },
      });

      // Copy services từ Appointment sang IntakeRecord
      let finalIntake = intakeRecord as typeof intakeRecord | null;
      if (updatedAppointment.services && updatedAppointment.services.length > 0) {
        await tx.intakeService.createMany({
          data: updatedAppointment.services.map((svc) => ({
            intake_id: intakeRecord.id,
            service_id: svc.service_id,
          })),
        });
        
        // Cần fetch lại để include services cho chuẩn, hoặc mutate object
        finalIntake = await tx.intakeRecord.findUnique({
          where: { id: intakeRecord.id },
          include: {
            customer: { select: { id: true, full_name: true, phone: true } },
            vehicle: { select: { id: true, license_plate: true, make: true, model: true } },
            created_by: { select: { id: true, full_name: true } },
            services: { include: { service: true } },
          }
        });
      }

      const [enrichedIntake] = await attachWarrantyContextToRecords(
        tx,
        finalIntake ? [finalIntake] : [],
        (rec) => rec?.intake_type === 'WARRANTY'
      );

      return { appointment: updatedAppointment, intakeRecord: enrichedIntake };
    });

    const plate = appointment.vehicle?.license_plate || '';
    const customerName = appointment.customer?.full_name || '';
    notificationService
      .sendInAppToRoles(['SA'], {
        type: 'CHECKIN_READY',
        title: `Xe mới check-in chờ tiếp nhận (${plate})`,
        message: `Xe ${plate} của khách hàng ${customerName} đã check-in từ lịch hẹn và đang chờ cố vấn dịch vụ xử lý.`,
        entityType: 'INTAKE',
        entityId: result.intakeRecord?.id ?? id,
      })
      .catch(err => console.error('Failed to notify SA on appointment arrival:', err));

    return result;
  }
}
