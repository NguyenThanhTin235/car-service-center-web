import { IntakeType, WorkOrderSourceType, FuelLevel, WoCloseType, MovementType, ReferenceType, AuditAction } from '@prisma/client';
import { auditLogService } from './audit-log.service';
import {
  isValidWorkOrderTransition,
  WO_AUTO_CLOSE_ON_HANDOVER,
  CUSTOMER_HISTORY_STATUSES,
} from '../constants/work-order-status.constant';
import prisma from '../utils/prisma';
import { WorkOrderRepository } from '../repositories/work-order.repository';
import { IntakeRepository } from '../repositories/intake.repository';
import { notificationService } from './notification.service';
import { inventoryService } from './inventory.service';
import { generateHandoverPdfBuffer } from '../utils/pdf-handover.util';
import { getFrontendBaseUrl } from '../utils/cors.util';
import {
  attachWarrantyContextToRecords,
  parseWarrantyItemKey,
  parseWarrantyMetadataFromNotes,
} from '../utils/warranty-metadata.util';

const workOrderRepo = new WorkOrderRepository();
const intakeRepo = new IntakeRepository();

/**
 * Map IntakeType → WorkOrderSourceType
 */
function mapIntakeToSourceType(intakeType: IntakeType): WorkOrderSourceType {
  const mapping: Record<IntakeType, WorkOrderSourceType> = {
    WALK_IN: 'WALK_IN',
    TOW_IN: 'TOW_IN',
    APPOINTMENT: 'APPOINTMENT',
    WARRANTY: 'WARRANTY',
  };
  return mapping[intakeType];
}

export class WorkOrderService {
  /**
   * Tạo Work Order từ một IntakeRecord
   *
   * Business Rules:
   * 1. IntakeRecord phải tồn tại
   * 2. IntakeRecord.status phải = QUEUED
   * 3. Xe không được có Work Order đang mở (status ≠ CLOSED/CANCELLED)
   * 4. Tự động sinh wo_number theo ngày (WO-YYMMDD-XXX)
   * 5. Sau khi tạo WO, chuyển IntakeRecord.status → CONVERTED
   */
  async createWorkOrder(intakeRecordId: number, advisorId: number) {
    return prisma.$transaction(async (tx) => {
      // 1. Tìm IntakeRecord
      const intake = await tx.intakeRecord.findUnique({
        where: { id: intakeRecordId },
        include: {
          customer: { select: { id: true } },
          vehicle: { select: { id: true } },
          services: { include: { service: true } },
        },
      });

      if (!intake) {
        throw new Error('Không tìm thấy phiếu tiếp nhận.');
      }

      // 2. Kiểm tra trạng thái intake
      if (intake.status !== 'QUEUED') {
        throw new Error(
          `Phiếu tiếp nhận không ở trạng thái chờ xử lý. Trạng thái hiện tại: ${intake.status}`
        );
      }

      // 3. Kiểm tra thông tin bắt buộc
      if (!intake.customer_id || !intake.vehicle_id) {
        throw new Error(
          'Phiếu tiếp nhận thiếu thông tin khách hàng hoặc phương tiện. Không thể tạo phiếu công việc.'
        );
      }

      // 4. Kiểm tra xe chưa có WO đang mở
      const activeWo = await workOrderRepo.findActiveByVehicleId(intake.vehicle_id, tx);
      if (activeWo) {
        throw new Error(
          `Xe này đang có phiếu công việc đang xử lý (${activeWo.wo_number} - ${activeWo.status}). Vui lòng đóng phiếu cũ trước.`
        );
      }

      // 5. Sinh mã WO
      const woNumber = await workOrderRepo.generateWoNumber(tx);

      // 6. Xác định source_type và appointment_id
      const sourceType = mapIntakeToSourceType(intake.intake_type);

      // Tìm appointment_id nếu intake có nguồn từ lịch hẹn (bao gồm lịch hẹn bảo hành)
      const warrantyMeta =
        intake.intake_type === 'WARRANTY'
          ? parseWarrantyMetadataFromNotes(intake.notes)
          : { parentWoRef: null, warrantyItemKeys: [], symptoms: null, appointmentId: null };

      let appointmentId: number | null = warrantyMeta.appointmentId ?? null;
      if (
        !appointmentId &&
        (intake.intake_type === 'APPOINTMENT' || intake.intake_type === 'WARRANTY') &&
        (tx as any).appointment?.findFirst
      ) {
        const appointment = await tx.appointment.findFirst({
          where: {
            customer_id: intake.customer_id,
            vehicle_id: intake.vehicle_id,
            status: 'ARRIVED',
            work_order: null,
          },
          orderBy: { updated_at: 'desc' },
          select: { id: true },
        });
        appointmentId = appointment?.id ?? null;
      }

      // UC-84: Kế thừa thông tin bảo hành từ IntakeRecord
      let parentWorkOrderId: number | null = null;
      let warrantyReason: string | null = warrantyMeta.symptoms;
      const claimApprovedById: number | null = null;

      if (intake.intake_type === 'WARRANTY') {
        if (warrantyMeta.parentWoRef) {
          const rawRef = warrantyMeta.parentWoRef;
          const foundWo = await tx.workOrder.findFirst({
            where: {
              OR: [
                { wo_number: rawRef },
                !isNaN(Number(rawRef)) ? { id: Number(rawRef) } : {},
              ],
            },
            select: { id: true },
          });
          if (foundWo) {
            parentWorkOrderId = foundWo.id;
          }
        }

        if (!parentWorkOrderId && warrantyMeta.warrantyItemKeys.length > 0) {
          parentWorkOrderId = await this.inferParentWoIdFromWarrantyKeys(
            tx,
            warrantyMeta.warrantyItemKeys
          );
        }

        if (!parentWorkOrderId) {
          const lastCompletedWo = await tx.workOrder.findFirst({
            where: {
              vehicle_id: intake.vehicle_id,
              status: { in: ['RELEASED', 'CLOSED'] },
            },
            orderBy: { closed_at: 'desc' },
            select: { id: true },
          });
          if (lastCompletedWo) {
            parentWorkOrderId = lastCompletedWo.id;
          }
        }
      }

      // 7. Tạo Work Order
      const workOrder = await workOrderRepo.createInTransaction(tx, {
        wo_number: woNumber,
        customer_id: intake.customer_id,
        vehicle_id: intake.vehicle_id,
        advisor_id: advisorId,
        source_type: sourceType,
        order_type: intake.intake_type === 'WARRANTY' ? 'WARRANTY' : 'NORMAL',
        parent_work_order_id: parentWorkOrderId,
        warranty_reason: warrantyReason || (intake.intake_type === 'WARRANTY' ? intake.notes : null),
        claim_approved_by_id: claimApprovedById,
        intake_record_id: intakeRecordId,
        appointment_id: appointmentId,
        status: 'DRAFT',
        created_by_id: advisorId,
      });

      // 7.4. Liên kết các dịch vụ/phụ tùng bảo hành đã chọn từ phiếu gốc sang Phiếu công việc mới (TC-WAR-16)
      let nextSortOrder = 0;
      if (intake.intake_type === 'WARRANTY' && warrantyMeta.warrantyItemKeys.length > 0) {
        nextSortOrder = await this.linkWarrantyItemsToWorkOrder(
          tx,
          workOrder.id,
          advisorId,
          warrantyMeta.warrantyItemKeys,
          parentWorkOrderId
        );
      }

      // 7.5. Copy dịch vụ yêu cầu từ Intake -> WoService (Snapshot warranty)
      if (intake.services && intake.services.length > 0) {
        const servicesData = intake.services
          .filter((is) => Boolean(is.service))
          .map((is, idx) => ({
            work_order_id: workOrder.id,
            service_id: is.service!.id,
            name: is.service!.name,
            pricing_type: is.service!.pricing_type,
            status: 'PENDING' as const,
            sort_order: nextSortOrder + idx + 1,
            warranty_months: is.service!.warranty_months ?? 0,
          }));
        if (servicesData.length > 0) {
          await tx.woService.createMany({ data: servicesData });
        }
      }

      // 8. Cập nhật IntakeRecord → CONVERTED
      await tx.intakeRecord.update({
        where: { id: intakeRecordId },
        data: { status: 'CONVERTED' },
      });

      await auditLogService.record(tx, {
        userId: advisorId,
        module: 'WORK_ORDER',
        action: AuditAction.CREATE,
        entityType: 'WORK_ORDER',
        entityId: workOrder.id,
        entityKey: workOrder.wo_number,
        summary: `Tạo phiếu công việc ${workOrder.wo_number} (${workOrder.order_type})`,
        afterData: {
          woNumber: workOrder.wo_number,
          orderType: workOrder.order_type,
          sourceType,
          intakeRecordId,
          status: 'DRAFT',
        },
      });

      return workOrder;
    });
  }

  private async inferParentWoIdFromWarrantyKeys(
    tx: any,
    keys: string[]
  ): Promise<number | null> {
    const svcIds: number[] = [];
    const partIds: number[] = [];
    for (const k of keys) {
      const parsed = parseWarrantyItemKey(k);
      if (!parsed.id) continue;
      if (parsed.type === 'SERVICE') svcIds.push(parsed.id);
      else if (parsed.type === 'PART') partIds.push(parsed.id);
      else {
        svcIds.push(parsed.id);
        partIds.push(parsed.id);
      }
    }

    if (svcIds.length > 0 && tx.woService?.findMany) {
      const svcs = await tx.woService.findMany({
        where: { id: { in: svcIds } },
        select: { work_order_id: true },
        take: 1,
      });
      if (svcs?.[0]?.work_order_id) return svcs[0].work_order_id;
    }

    if (partIds.length > 0 && tx.jobPart?.findMany) {
      const parts = await tx.jobPart.findMany({
        where: { id: { in: partIds } },
        select: { job: { select: { wo_service: { select: { work_order_id: true } } } } },
        take: 1,
      });
      if (parts?.[0]?.job?.wo_service?.work_order_id) {
        return parts[0].job.wo_service.work_order_id;
      }
    }

    return null;
  }

  private async linkWarrantyItemsToWorkOrder(
    tx: any,
    workOrderId: number,
    advisorId: number,
    warrantyItemKeys: string[],
    parentWorkOrderId: number | null
  ): Promise<number> {
    if (!tx.woService?.create || !tx.job?.create) {
      return 0;
    }

    const serviceIds = new Set<number>();
    const partIds = new Set<number>();
    for (const k of warrantyItemKeys) {
      const parsed = parseWarrantyItemKey(k);
      if (!parsed.id) continue;
      if (parsed.type === 'SERVICE') serviceIds.add(parsed.id);
      else if (parsed.type === 'PART') partIds.add(parsed.id);
      else {
        serviceIds.add(parsed.id);
        partIds.add(parsed.id);
      }
    }

    const srcServices: any[] =
      serviceIds.size > 0 && tx.woService?.findMany
        ? await tx.woService.findMany({
            where: {
              id: { in: Array.from(serviceIds) },
              ...(parentWorkOrderId ? { work_order_id: parentWorkOrderId } : {}),
            },
            include: {
              service: true,
              jobs: {
                include: { labours: true },
                orderBy: { id: 'asc' },
              },
            },
          })
        : [];

    const srcParts: any[] =
      partIds.size > 0 && tx.jobPart?.findMany
        ? await tx.jobPart.findMany({
            where: {
              id: { in: Array.from(partIds) },
              ...(parentWorkOrderId
                ? { job: { wo_service: { work_order_id: parentWorkOrderId } } }
                : {}),
            },
            include: {
              item: true,
              job: {
                include: {
                  labours: true,
                  wo_service: {
                    include: { service: true },
                  },
                },
              },
            },
          })
        : [];

    let sortOrder = 0;
    const createdServiceByParentSvcId = new Map<number, any>();
    const createdJobByParentJobId = new Map<number, any>();

    const ensureTargetWoService = async (srcSvc: any) => {
      if (createdServiceByParentSvcId.has(srcSvc.id)) {
        return createdServiceByParentSvcId.get(srcSvc.id);
      }
      sortOrder += 1;
      const createdSvc = await tx.woService.create({
        data: {
          work_order_id: workOrderId,
          service_id: srcSvc.service_id ?? null,
          name: srcSvc.name,
          pricing_type: srcSvc.pricing_type,
          status: 'PENDING',
          sort_order: sortOrder,
          // Hạng mục bảo hành 0đ không tự sinh thêm thời hạn bảo hành mới (Phương án A)
          warranty_months: 0,
        },
      });
      createdServiceByParentSvcId.set(srcSvc.id, createdSvc);
      return createdSvc;
    };

    const ensureTargetWarrantyJob = async (
      targetWoServiceId: number,
      srcJob: any,
      fallbackName: string
    ) => {
      if (srcJob && createdJobByParentJobId.has(srcJob.id)) {
        return createdJobByParentJobId.get(srcJob.id);
      }
      const createdJob = await tx.job.create({
        data: {
          wo_service_id: targetWoServiceId,
          job_type_id: srcJob?.job_type_id ?? null,
          job_template_id: srcJob?.job_template_id ?? null,
          name: srcJob?.name || fallbackName,
          description: srcJob?.description ?? null,
          estimated_hours: srcJob?.estimated_hours ?? null,
          status: 'PLANNED',
          is_warranty: true,
          original_job_id: srcJob?.id ?? null,
          created_by_id: advisorId,
        },
      });

      if (srcJob?.labours?.length > 0 && tx.jobLabour?.create) {
        for (const lab of srcJob.labours) {
          if (!lab.job_type_id) continue;
          await tx.jobLabour.create({
            data: {
              job_id: createdJob.id,
              job_type_id: lab.job_type_id,
              description: lab.description || createdJob.name,
              employee_id: null,
              estimated_hours: lab.estimated_hours ?? srcJob.estimated_hours ?? null,
              price: 0,
            },
          });
        }
      }

      if (srcJob) {
        createdJobByParentJobId.set(srcJob.id, createdJob);
      }
      return createdJob;
    };

    // 1. Tạo các dịch vụ bảo hành được chọn (SERVICE-{id})
    for (const srcSvc of srcServices) {
      const targetSvc = await ensureTargetWoService(srcSvc);
      if (srcSvc.jobs && srcSvc.jobs.length > 0) {
        for (const srcJob of srcSvc.jobs) {
          await ensureTargetWarrantyJob(targetSvc.id, srcJob, `Bảo hành: ${srcSvc.name}`);
        }
      } else {
        await ensureTargetWarrantyJob(targetSvc.id, null, `Bảo hành: ${srcSvc.name}`);
      }
    }

    // 2. Tạo các phụ tùng bảo hành được chọn (PART-{id}) gắn vào WoService & Job tương ứng
    for (const srcPart of srcParts) {
      const parentSvc = srcPart.job?.wo_service;
      if (!parentSvc) continue;
      const targetSvc = await ensureTargetWoService(parentSvc);
      const targetJob = await ensureTargetWarrantyJob(
        targetSvc.id,
        srcPart.job,
        `Bảo hành phụ tùng: ${parentSvc.name}`
      );

      if (tx.jobPart?.create) {
        const usedQty =
          srcPart.status === 'USED' && Number(srcPart.issued_quantity) > 0
            ? Math.max(
                1,
                Number(srcPart.issued_quantity) - (Number(srcPart.returned_quantity) || 0)
              )
            : Number(srcPart.planned_quantity) || 1;

        await tx.jobPart.create({
          data: {
            job_id: targetJob.id,
            item_id: srcPart.item_id,
            status: 'PLANNED',
            is_warranty: true,
            planned_quantity: usedQty,
            issued_quantity: 0,
            returned_quantity: 0,
            unit_price: 0,
            // Phụ tùng bảo hành 0đ không tự sinh thêm thời hạn bảo hành mới (Phương án A)
            warranty_months: 0,
          },
        });
      }
    }

    return sortOrder;
  }

  /**
   * Lấy danh sách hàng đợi tiếp nhận cho Advisor
   */
  async getIntakeQueueForAdvisor(filters: {
    status?: any;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const result = await intakeRepo.findAll({
      status: filters.status,
      search: filters.search,
      page: filters.page || 1,
      limit: filters.limit || 50,
    });
    const enrichedData = await attachWarrantyContextToRecords(
      prisma,
      result.data,
      (r: any) => r.intake_type === 'WARRANTY'
    );
    return {
      ...result,
      data: enrichedData,
    };
  }

  /**
   * Lấy danh sách Work Order
   */
  async getWorkOrders(filters: {
    status?: any;
    advisorId?: number;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    return workOrderRepo.findAll(filters);
  }

  /**
   * Gắn thông tin reserved và available (= on_hand - reserved) vào danh sách JobPart.item
   */
  private async attachStockAvailability(parts: any[]): Promise<void> {
    if (!Array.isArray(parts) || parts.length === 0) return;
    const itemIds = parts
      .map((p) => Number(p?.item_id ?? p?.item?.id))
      .filter((id) => Number.isFinite(id) && id > 0);
    if (itemIds.length === 0) return;

    const reservedMap = await inventoryService.getReservedQuantityMap(itemIds);
    for (const part of parts) {
      if (part?.item) {
        const itemId = Number(part.item.id ?? part.item_id);
        const onHand = Number(part.item.on_hand ?? 0);
        const reserved = reservedMap.get(itemId) || 0;
        part.item.reserved = reserved;
        part.item.available = Math.max(0, Number((onHand - reserved).toFixed(2)));
      }
    }
  }

  /**
   * Lấy chi tiết Work Order
   */
  async getWorkOrderById(id: number) {
    const wo = await workOrderRepo.findById(id);
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    const allParts: any[] = [];
    for (const svc of (wo as any).services || []) {
      for (const job of svc.jobs || []) {
        for (const part of job.parts || []) {
          allParts.push(part);
        }
      }
    }
    await this.attachStockAvailability(allParts);

    return wo;
  }

  /**
   * Cập nhật thông tin phiếu công việc (Ghi chú)
   */
  async updateWorkOrder(id: number, data: { notes?: string }) {
    const wo = await prisma.workOrder.findUnique({ where: { id } });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    if (wo.intake_record_id && data.notes !== undefined) {
      await prisma.intakeRecord.update({
        where: { id: wo.intake_record_id },
        data: { notes: data.notes }
      });
    }

    return prisma.workOrder.findUnique({
      where: { id },
      include: {
        intake_record: true,
        check_in: true
      }
    });
  }

  // ==========================================
  // UC-31: Thêm hạng mục dịch vụ vào Work Order
  // ==========================================

  /**
   * Thêm một dịch vụ từ danh mục (Service) vào Work Order
   *
   * Business Rules:
   * 1. WO phải tồn tại và đang mở (status ≠ CLOSED, CANCELLED, RELEASED)
   * 2. Service phải tồn tại và active
   * 3. Không được thêm trùng lặp cùng service_id trong WO
   * 4. Tự động copy name, pricing_type từ Service
   * 5. sort_order = max hiện tại + 1
   */
  async addService(workOrderId: number, serviceId: number) {
    // 1. Kiểm tra WO tồn tại
    const wo = await prisma.workOrder.findUnique({ where: { id: workOrderId } });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    // 2. Kiểm tra WO đang mở
    const closedStatuses = ['CLOSED', 'CANCELLED', 'RELEASED'];
    if (closedStatuses.includes(wo.status)) {
      throw new Error(`Phiếu công việc đã ${wo.status === 'CLOSED' ? 'đóng' : wo.status === 'CANCELLED' ? 'hủy' : 'giao xe'}. Không thể thêm dịch vụ.`);
    }

    // 3. Kiểm tra Service tồn tại và active
    const template = await prisma.service.findUnique({
      where: { id: serviceId },
    });
    if (!template) throw new Error('Không tìm thấy dịch vụ trong danh mục.');
    if (!template.is_active) throw new Error('Dịch vụ này đã bị vô hiệu hóa.');

    // 4. Kiểm tra trùng lặp
    const existing = await prisma.woService.findFirst({
      where: {
        work_order_id: workOrderId,
        service_id: serviceId,
      },
    });
    if (existing) throw new Error(`Dịch vụ "${template.name}" đã có trong phiếu công việc.`);

    // 5. Tính sort_order mới
    const maxSort = await prisma.woService.aggregate({
      where: { work_order_id: workOrderId },
      _max: { sort_order: true },
    });
    const nextSortOrder = (maxSort._max.sort_order ?? 0) + 1;

    // 6. Tạo WoService (Snapshot warranty từ Service catalog)
    const woService = await prisma.woService.create({
      data: {
        work_order_id: workOrderId,
        service_id: serviceId,
        name: template.name,
        pricing_type: template.pricing_type,
        status: 'PENDING',
        sort_order: nextSortOrder,
        warranty_months: template.warranty_months ?? 0,
      },
      include: {
        service: {
          select: {
            id: true,
            name: true,
            category_id: true,
            pricing_type: true,
            fixed_price: true,
            category: { select: { id: true, name: true } },
          },
        },
      },
    });

    return woService;
  }

  // ==========================================
  // UC-32: Xóa hạng mục dịch vụ khỏi Work Order
  // ==========================================

  /**
   * Xóa một dịch vụ khỏi Work Order
   *
   * Business Rules:
   * 1. WO phải tồn tại và đang mở
   * 2. WoService phải tồn tại và thuộc về WO này
   * 3. Không xóa nếu WoService đã có Job, Inspection hoặc QuotationLine liên kết
   */
  async removeService(workOrderId: number, woServiceId: number) {
    // 1. Kiểm tra WO tồn tại
    const wo = await prisma.workOrder.findUnique({ where: { id: workOrderId } });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    // 2. Kiểm tra WO đang mở
    const closedStatuses = ['CLOSED', 'CANCELLED', 'RELEASED'];
    if (closedStatuses.includes(wo.status)) {
      throw new Error(`Phiếu công việc đã ${wo.status === 'CLOSED' ? 'đóng' : wo.status === 'CANCELLED' ? 'hủy' : 'giao xe'}. Không thể xóa dịch vụ.`);
    }

    // 3. Kiểm tra WoService tồn tại và thuộc WO
    const woService = await prisma.woService.findUnique({
      where: { id: woServiceId },
      include: {
        jobs: {
          include: {
            labours: true,
            findings: true,
          },
        },
        inspections: { select: { id: true }, take: 1 },
        quotation_lines: { select: { id: true }, take: 1 },
      },
    });

    if (!woService) throw new Error('Không tìm thấy hạng mục dịch vụ.');
    if (woService.work_order_id !== workOrderId) {
      throw new Error('Hạng mục dịch vụ không thuộc phiếu công việc này.');
    }

    // 3b. Khóa xóa khi báo giá đã được khách hàng phê duyệt hoặc dịch vụ đang thi công
    const approvedQuotation = await prisma.quotation.findFirst({
      where: { work_order_id: workOrderId, status: 'APPROVED' },
      select: { id: true },
    });
    const isApprovedOrExecutingWO = [
      'APPROVED',
      'IN_PROGRESS',
      'BILLING_REQUESTED',
      'FINANCIAL_CLEARED',
    ].includes(wo.status);
    const isServiceExecuting =
      woService.status === 'IN_PROGRESS' ||
      woService.jobs.some((j) => j.status === 'IN_PROGRESS');

    if (approvedQuotation || isApprovedOrExecutingWO || isServiceExecuting) {
      throw new Error(
        'Không thể xóa dịch vụ khi báo giá đã được phê duyệt hoặc dịch vụ đang thực hiện.'
      );
    }

    // 4. Kiểm tra ràng buộc con: Cho phép xóa nếu chưa có việc hoặc việc chưa phân công
    const assignedJobs = woService.jobs.filter(
      (j) =>
        j.status !== 'PLANNED' ||
        (j.labours && j.labours.some((l) => l.employee_id !== null))
    );
    if (assignedJobs.length > 0) {
      const jobNames = assignedJobs.map((j) => j.name).join(', ');
      throw new Error(`Không thể xóa dịch vụ "${woService.name}" vì có công việc (${jobNames}) đã được phân công hoặc đang thực hiện.`);
    }

    if (woService.quotation_lines.length > 0) {
      throw new Error(`Không thể xóa dịch vụ "${woService.name}" vì đã có dòng báo giá (Quotation) liên kết.`);
    }

    // Thu thập các vết lỗi (Finding) trên bảng kiểm tra xe liên kết với hạng mục này để xóa đồng bộ
    const findingIdsToDelete: number[] = [];

    // 1. Lấy từ các job_findings của các job thuộc hạng mục
    for (const job of woService.jobs) {
      if (job.findings) {
        for (const jf of job.findings) {
          if (!findingIdsToDelete.includes(jf.finding_id)) {
            findingIdsToDelete.push(jf.finding_id);
          }
        }
      }
    }

    // 2. Tìm vết lỗi trên sơ đồ xe có tên và vị trí khớp với hạng mục (sinh tự động)
    const woInspection = await prisma.inspection.findFirst({
      where: { work_order_id: workOrderId },
      include: { findings: true },
    });

    if (woInspection && woInspection.findings.length > 0) {
      const markerLabels: Record<string, string> = {
        DENT: 'Móp méo',
        SCRATCH: 'Trầy xước',
        DAMAGE: 'Hư hỏng bể vỡ',
        RUST: 'Rỉ sét',
        MISSING: 'Thiếu phụ tùng',
      };

      for (const f of woInspection.findings) {
        const mLabel = markerLabels[f.marker_type || ''] || f.marker_type || '';
        const exactAutoName = `Khắc phục lỗi: ${mLabel} tại ${f.part_name || 'bộ phận xe'}`;
        const isMatched =
          woService.name.trim().toLowerCase() === exactAutoName.trim().toLowerCase() ||
          (f.part_name &&
            mLabel &&
            woService.name.toLowerCase().includes(f.part_name.toLowerCase()) &&
            woService.name.toLowerCase().includes(mLabel.toLowerCase()));

        if (isMatched && !findingIdsToDelete.includes(f.id)) {
          findingIdsToDelete.push(f.id);
        }
      }
    }

    return await prisma.$transaction(async (tx) => {
      // Dọn dẹp các job chưa phân công (nếu có) trước khi xóa WoService
      for (const job of woService.jobs) {
        await tx.jobFinding.deleteMany({ where: { job_id: job.id } });
        await tx.jobLabour.deleteMany({ where: { job_id: job.id } });
        await tx.jobPart.deleteMany({ where: { job_id: job.id } });
        await tx.job.delete({ where: { id: job.id } });
      }

      // Xóa WoService
      await tx.woService.delete({ where: { id: woServiceId } });

      // Xóa các bản ghi trên bảng kiểm tra xe (findings) liên quan đến hạng mục này
      for (const fid of findingIdsToDelete) {
        // Kiểm tra xem finding có còn liên kết với job nào thuộc hạng mục khác không
        const otherJobLinks = await tx.jobFinding.count({
          where: {
            finding_id: fid,
          },
        });
        if (otherJobLinks === 0) {
          await tx.finding.delete({
            where: { id: fid },
          });
        }
      }

      return {
        deleted: true,
        serviceName: woService.name,
        deletedFindingsCount: findingIdsToDelete.length,
      };
    });
  }

  /**
   * Cập nhật thông tin hạng mục dịch vụ (WoService)
   * Chỉ cho phép sửa khi chưa có việc hoặc việc chưa phân công
   */
  async updateService(workOrderId: number, woServiceId: number, data: { name?: string; pricing_type?: any }) {
    const wo = await prisma.workOrder.findUnique({ where: { id: workOrderId } });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    const closedStatuses = ['CLOSED', 'CANCELLED', 'RELEASED'];
    if (closedStatuses.includes(wo.status)) {
      throw new Error(`Phiếu công việc đã kết thúc. Không thể sửa dịch vụ.`);
    }

    const woService = await prisma.woService.findUnique({
      where: { id: woServiceId },
      include: { jobs: { include: { labours: true } } },
    });

    if (!woService || woService.work_order_id !== workOrderId) {
      throw new Error('Không tìm thấy hạng mục dịch vụ trên phiếu.');
    }

    const assignedJobs = woService.jobs.filter(
      (j) =>
        j.status !== 'PLANNED' ||
        (j.labours && j.labours.some((l) => l.employee_id !== null))
    );
    if (assignedJobs.length > 0) {
      throw new Error(`Không thể sửa dịch vụ "${woService.name}" vì đã có công việc được phân công hoặc đang thực hiện.`);
    }

    const updated = await prisma.woService.update({
      where: { id: woServiceId },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.pricing_type && { pricing_type: data.pricing_type }),
      },
    });

    return updated;
  }

  /**
   * Tạo nhanh Hạng mục sửa chữa & Công việc con từ 1 vết lỗi (Finding)
   */
  async createServiceFromFinding(workOrderId: number, findingId: number, advisorUserId: number) {
    const finding = await prisma.finding.findUnique({
      where: { id: findingId },
      include: {
        inspection: true,
        job_findings: true,
      },
    });

    if (!finding) throw new Error('Không tìm thấy vết lỗi kiểm tra xe.');
    if (finding.inspection.work_order_id !== workOrderId) {
      throw new Error('Vết lỗi không thuộc về phiếu công việc này.');
    }

    const markerLabel =
      finding.marker_type === 'DENT'
        ? 'Móp méo'
        : finding.marker_type === 'SCRATCH'
        ? 'Trầy xước'
        : finding.marker_type === 'DAMAGE'
        ? 'Hư hỏng bể vỡ'
        : finding.marker_type === 'RUST'
        ? 'Rỉ sét'
        : finding.marker_type === 'MISSING'
        ? 'Thiếu phụ tùng'
        : finding.marker_type || 'Lỗi kỹ thuật';

    const serviceName = `Khắc phục lỗi: ${markerLabel} tại ${finding.part_name || 'bộ phận xe'}`;

    return await prisma.$transaction(async (tx) => {
      // 1. Tính sort_order
      const maxSort = await tx.woService.aggregate({
        where: { work_order_id: workOrderId },
        _max: { sort_order: true },
      });
      const nextSortOrder = (maxSort._max.sort_order ?? 0) + 1;

      // 2. Tạo WoService
      const woService = await tx.woService.create({
        data: {
          work_order_id: workOrderId,
          name: serviceName,
          pricing_type: 'LABOUR_PARTS',
          status: 'PENDING',
          sort_order: nextSortOrder,
        },
      });

      // 3. Lấy default job type
      const defaultJobType = await tx.jobType.findFirst();

      // 4. Tạo Job con xử lý lỗi này
      const newJob = await tx.job.create({
        data: {
          wo_service_id: woService.id,
          job_type_id: defaultJobType?.id,
          name: `Xử lý ${markerLabel.toLowerCase()} ${finding.part_name || ''}`.trim(),
          description:
            finding.description ||
            `Tiến hành kiểm tra và khắc phục ${markerLabel} tại ${finding.part_name || ''}`,
          estimated_hours: 1.0,
          status: 'PLANNED',
          created_by_id: advisorUserId,
        },
      });

      // 5. Tạo JobLabour
      if (defaultJobType) {
        await tx.jobLabour.create({
          data: {
            job_id: newJob.id,
            job_type_id: defaultJobType.id,
            estimated_hours: 1.0,
            price: 150000,
          },
        });
      }

      // 6. Liên kết JobFinding & Đổi status finding
      await tx.jobFinding.create({
        data: {
          job_id: newJob.id,
          finding_id: finding.id,
        },
      });

      await tx.finding.update({
        where: { id: finding.id },
        data: { status: 'LINKED_TO_JOB' },
      });

      return {
        service: woService,
        job: newJob,
      };
    });
  }

  /**
   * Tạo công việc thủ công (Dispatch Job) cho Work Order
   */
  async createManualJob(
    workOrderId: number,
    advisorUserId: number,
    data: {
      finding_id?: number | null;
      finding_ids?: number[];
      wo_service_id?: number | null;
      new_service_name?: string | null;
      name: string;
      job_type_id?: number | null;
      technician_id?: number | null;
      description?: string | null;
      estimated_hours?: number | null;
      is_warranty?: boolean;
      original_job_id?: number | null;
      labours?: Array<{
        task_name?: string;
        employee_id?: number | null;
        start_time?: string | null;
        end_time?: string | null;
        estimated_hours?: number | null;
        price?: number | null;
        job_type_id?: number | null;
      }>;
      parts?: Array<{
        item_id: number;
        quantity: number;
        unit_price?: number;
        is_warranty?: boolean;
      }>;
    }
  ) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: { services: true },
    });

    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    const closedStatuses = ['CLOSED', 'CANCELLED', 'RELEASED'];
    if (closedStatuses.includes(wo.status)) {
      throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể thêm công việc.`);
    }

    const approvedWoStatuses = [
      'APPROVED',
      'IN_PROGRESS',
      'BILLING_REQUESTED',
      'FINANCIAL_CLEARED',
    ];
    const approvedQuotation =
      typeof (prisma as any).quotation?.findFirst === 'function'
        ? await prisma.quotation.findFirst({
            where: { work_order_id: workOrderId, status: 'APPROVED' },
            select: { id: true },
          })
        : null;
    if (approvedWoStatuses.includes(wo.status) || approvedQuotation) {
      throw new Error('Không thể thêm công việc hoặc nhân công khi báo giá đã được phê duyệt.');
    }

    if (!data.name || !data.name.trim()) {
      throw new Error('Tên công việc không được để trống.');
    }

    if (data.technician_id) {
      const tech = await prisma.employee.findUnique({
        where: { id: data.technician_id },
        select: { id: true, position: true, is_active: true, full_name: true },
      });
      if (!tech || tech.position !== 'TECHNICIAN') {
        throw new Error('Nhân viên được phân công phải là kỹ thuật viên (TECHNICIAN).');
      }
      if (!tech.is_active) {
        throw new Error(`Kỹ thuật viên "${tech.full_name}" đang ở trạng thái ngừng hoạt động, không thể phân công công việc.`);
      }
    }

    const createdResult = await prisma.$transaction(async (tx) => {
      // 1. Xác định hoặc tạo WoService
      let targetServiceId = data.wo_service_id;

      if (targetServiceId) {
        const existSvc = await tx.woService.findFirst({
          where: { id: targetServiceId, work_order_id: workOrderId },
        });
        if (!existSvc) {
          targetServiceId = undefined;
        }
      }

      if (!targetServiceId) {
        // Tìm tên dịch vụ phù hợp
        let serviceName = data.new_service_name?.trim();

        if (!serviceName && data.finding_id) {
          const finding = await tx.finding.findUnique({ where: { id: data.finding_id } });
          if (finding) {
            const markerLabel =
              finding.marker_type === 'DENT'
                ? 'Móp méo'
                : finding.marker_type === 'SCRATCH'
                ? 'Trầy xước'
                : finding.marker_type === 'DAMAGE'
                ? 'Hư hỏng bể vỡ'
                : finding.marker_type === 'RUST'
                ? 'Rỉ sét'
                : finding.marker_type === 'MISSING'
                ? 'Thiếu phụ tùng'
                : finding.marker_type || 'Lỗi kỹ thuật';
            serviceName = `Khắc phục lỗi: ${markerLabel} tại ${finding.part_name || 'bộ phận xe'}`;
          }
        }

        if (!serviceName) {
          serviceName = 'Hạng mục sửa chữa & khắc phục kỹ thuật';
        }

        // Kiểm tra xem dịch vụ này đã có sẵn trong WO chưa để tái sử dụng
        const existingService = await tx.woService.findFirst({
          where: { work_order_id: workOrderId, name: serviceName },
        });

        if (existingService) {
          targetServiceId = existingService.id;
        } else {
          const maxSort = await tx.woService.aggregate({
            where: { work_order_id: workOrderId },
            _max: { sort_order: true },
          });
          const nextSortOrder = (maxSort._max.sort_order ?? 0) + 1;

          const createdService = await tx.woService.create({
            data: {
              work_order_id: workOrderId,
              name: serviceName,
              pricing_type: 'LABOUR_PARTS',
              status: 'PENDING',
              sort_order: nextSortOrder,
            },
          });
          targetServiceId = createdService.id;
        }
      }

      // 2. Lấy default job type nếu chưa có
      let finalJobTypeId = data.job_type_id;
      if (!finalJobTypeId) {
        const defaultJobType = await tx.jobType.findFirst();
        finalJobTypeId = defaultJobType?.id;
      }

      // 2b. Validate giờ công và đơn giá nhân công phải > 0
      if (
        data.estimated_hours !== undefined &&
        data.estimated_hours !== null &&
        (!Number.isFinite(Number(data.estimated_hours)) || Number(data.estimated_hours) <= 0)
      ) {
        throw new Error('Số giờ công và đơn giá nhân công phải lớn hơn 0');
      }
      if (data.labours && data.labours.length > 0) {
        for (const lab of data.labours) {
          if (
            !Number.isFinite(Number(lab.estimated_hours)) ||
            Number(lab.estimated_hours) <= 0 ||
            !Number.isFinite(Number(lab.price)) ||
            Number(lab.price) <= 0
          ) {
            throw new Error('Số giờ công và đơn giá nhân công phải lớn hơn 0');
          }
        }
      }

      // 3. Tính tổng giờ ước tính
      let totalEstHours = data.estimated_hours ? Number(data.estimated_hours) : 0;
      if (!totalEstHours && data.labours && data.labours.length > 0) {
        totalEstHours = data.labours.reduce((sum, l) => sum + (Number(l.estimated_hours) || 0), 0);
      }
      if (!totalEstHours) totalEstHours = 1.0;

      // 4. Tạo Job
      const newJob = await tx.job.create({
        data: {
          wo_service_id: targetServiceId,
          job_type_id: finalJobTypeId,
          name: data.name.trim(),
          description: data.description?.trim() || null,
          estimated_hours: totalEstHours,
          status: 'PLANNED',
          is_warranty: data.is_warranty ?? false,
          original_job_id: data.original_job_id ?? null,
          created_by_id: advisorUserId,
        },
      });

      // 5. Gắn Finding (job_findings)
      const findingIdsToLink: number[] = [];
      if (data.finding_id) findingIdsToLink.push(data.finding_id);
      if (data.finding_ids && Array.isArray(data.finding_ids)) {
        data.finding_ids.forEach((id) => {
          if (!findingIdsToLink.includes(id)) findingIdsToLink.push(id);
        });
      }

      for (const fid of findingIdsToLink) {
        const f = await tx.finding.findUnique({ where: { id: fid } });
        if (f) {
          await tx.jobFinding.upsert({
            where: {
              job_id_finding_id: {
                job_id: newJob.id,
                finding_id: fid,
              },
            },
            create: {
              job_id: newJob.id,
              finding_id: fid,
            },
            update: {},
          });

          await tx.finding.update({
            where: { id: fid },
            data: { status: 'LINKED_TO_JOB' },
          });
        }
      }

      // 6. Gắn Labour lines
      if (data.labours && data.labours.length > 0) {
        for (const lab of data.labours) {
          await tx.jobLabour.create({
            data: {
              job_id: newJob.id,
              job_type_id: lab.job_type_id || finalJobTypeId || 1,
              description: lab.task_name || data.name,
              employee_id: lab.employee_id || data.technician_id || null,
              estimated_hours: Number(lab.estimated_hours),
              price: Number(lab.price),
            },
          });
        }
      } else if (data.technician_id || finalJobTypeId) {
        // Tạo 1 dòng labour mặc định để gắn kỹ thuật viên
        await tx.jobLabour.create({
          data: {
            job_id: newJob.id,
            job_type_id: finalJobTypeId || 1,
            description: data.name,
            employee_id: data.technician_id || null,
            estimated_hours: totalEstHours,
            price: 150000,
          },
        });
      }

      // 7. Gắn Part lines (Snapshot warranty từ InventoryItem)
      if (data.parts && data.parts.length > 0) {
        for (const p of data.parts) {
          if (p.item_id) {
            const itemObj = await tx.inventoryItem.findUnique({
              where: { id: p.item_id },
              select: { warranty_months: true },
            });
            await tx.jobPart.create({
              data: {
                job_id: newJob.id,
                item_id: p.item_id,
                planned_quantity: Number(p.quantity) || 1,
                unit_price: Number(p.unit_price) || 0,
                status: 'PLANNED',
                is_warranty: p.is_warranty ?? false,
                warranty_months: itemObj?.warranty_months ?? 0,
              },
            });
          }
        }
      }

      const fullJob = await tx.job.findUnique({
        where: { id: newJob.id },
        include: {
          job_type: true,
          labours: { include: { employee: true } },
          parts: { include: { item: true } },
          findings: { include: { finding: true } },
        },
      });

      await this.syncServiceStatusFromJobs(tx, targetServiceId);

      return {
        service_id: targetServiceId,
        job: fullJob,
      };
    });

    const techUserIds = new Set<number>();
    for (const lab of createdResult.job?.labours || []) {
      if (lab.employee?.user_id) {
        techUserIds.add(lab.employee.user_id);
      }
    }
    for (const techUserId of techUserIds) {
      notificationService
        .sendInApp({
          userId: techUserId,
          type: 'TASK_ASSIGNED',
          title: `Phân công công việc mới: ${data.name.trim()}`,
          message: `Bạn vừa được phân công công việc "${data.name.trim()}" trong phiếu ${wo.wo_number}.`,
          entityType: 'WORK_ORDER',
          entityId: workOrderId,
        })
        .catch((err) => console.error('Failed to notify technician on job created:', err));
    }

    return createdResult;
  }

  /**
   * Cập nhật công việc thủ công khi chưa phân công (status === 'PLANNED')
   */
  async updateManualJob(
    workOrderId: number,
    jobId: number,
    advisorUserId: number,
    data: {
      name?: string;
      job_type_id?: number | null;
      technician_id?: number | null;
      description?: string | null;
      estimated_hours?: number | null;
      price?: number | null;
      is_warranty?: boolean;
    }
  ) {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        wo_service: true,
        labours: true,
      },
    });

    if (!job) throw new Error('Không tìm thấy công việc.');
    if (job.wo_service.work_order_id !== workOrderId) {
      throw new Error('Công việc không thuộc phiếu công việc này.');
    }

    if (
      (data.estimated_hours !== undefined &&
        (!Number.isFinite(Number(data.estimated_hours)) || Number(data.estimated_hours) <= 0)) ||
      (data.price !== undefined &&
        (!Number.isFinite(Number(data.price)) || Number(data.price) <= 0))
    ) {
      throw new Error('Số giờ công và đơn giá nhân công phải lớn hơn 0');
    }

    // Chỉ có thể sửa khi chưa phân công (status === 'PLANNED') hoặc khi làm lại (status === 'REWORK')
    if (job.status !== 'PLANNED' && job.status !== 'REWORK') {
      throw new Error(
        `Không thể chỉnh sửa công việc đã ở trạng thái ${job.status}. Chỉ có thể sửa khi chưa phân công hoặc cần làm lại (Rework).`
      );
    }

    if (job.status === 'PLANNED') {
      const wo =
        typeof (prisma as any).workOrder?.findUnique === 'function'
          ? await prisma.workOrder.findUnique({
              where: { id: workOrderId },
              select: { status: true },
            })
          : null;
      const approvedQuotation =
        typeof (prisma as any).quotation?.findFirst === 'function'
          ? await prisma.quotation.findFirst({
              where: { work_order_id: workOrderId, status: 'APPROVED' },
              select: { id: true },
            })
          : null;
      const approvedWoStatuses = [
        'APPROVED',
        'IN_PROGRESS',
        'BILLING_REQUESTED',
        'FINANCIAL_CLEARED',
        'RELEASED',
        'CLOSED',
      ];
      if ((wo && approvedWoStatuses.includes(wo.status)) || approvedQuotation) {
        throw new Error('Không thể chỉnh sửa công việc và nhân công khi báo giá đã được phê duyệt.');
      }
    }

    if (data.technician_id) {
      const tech = await prisma.employee.findUnique({
        where: { id: data.technician_id },
        select: { id: true, position: true, is_active: true, full_name: true },
      });
      if (!tech || tech.position !== 'TECHNICIAN') {
        throw new Error('Nhân viên được phân công phải là kỹ thuật viên (TECHNICIAN).');
      }
      if (!tech.is_active) {
        throw new Error(`Kỹ thuật viên "${tech.full_name}" đang ở trạng thái ngừng hoạt động, không thể phân công công việc.`);
      }
    }

    const prevEmployeeId = job.labours[0]?.employee_id ?? null;

    const fullUpdatedJob = await prisma.$transaction(async (tx) => {
      // 1. Cập nhật Job
      const updatedJob = await tx.job.update({
        where: { id: jobId },
        data: {
          name: data.name !== undefined ? data.name.trim() : undefined,
          job_type_id: data.job_type_id !== undefined ? data.job_type_id : undefined,
          description: data.description !== undefined ? data.description?.trim() || null : undefined,
          estimated_hours:
            data.estimated_hours !== undefined ? Number(data.estimated_hours) || 1.0 : undefined,
          is_warranty: data.is_warranty !== undefined ? data.is_warranty : undefined,
        },
        include: {
          job_type: true,
          labours: {
            include: { employee: true },
          },
        },
      });

      // 2. Cập nhật hoặc tạo Labour line nếu có thay đổi kỹ thuật viên hoặc thông tin
      const estHours =
        data.estimated_hours !== undefined
          ? Number(data.estimated_hours) || 1.0
          : Number(job.estimated_hours) || 1.0;
      const jTypeId = data.job_type_id !== undefined ? data.job_type_id : job.job_type_id;

      if (job.labours.length > 0) {
        await tx.jobLabour.update({
          where: { id: job.labours[0].id },
          data: {
            employee_id:
              data.technician_id !== undefined ? data.technician_id : job.labours[0].employee_id,
            job_type_id: jTypeId || undefined,
            estimated_hours: estHours,
            price: data.price !== undefined ? Number(data.price) : undefined,
            description: data.name?.trim() || job.name,
          },
        });
      } else if (data.technician_id || jTypeId) {
        await tx.jobLabour.create({
          data: {
            job_id: jobId,
            employee_id: data.technician_id || null,
            description: data.name?.trim() || job.name,
            job_type_id: jTypeId || 1,
            estimated_hours: estHours,
            price: data.price !== undefined ? Number(data.price) : 150000,
          },
        });
      }

      const fullUpdatedJob = await tx.job.findUnique({
        where: { id: jobId },
        include: {
          job_type: true,
          labours: { include: { employee: true } },
          findings: { include: { finding: true } },
        },
      });

      return fullUpdatedJob;
    });

    if (data.technician_id && data.technician_id !== prevEmployeeId) {
      const assignedLab = fullUpdatedJob?.labours?.find((l) => l.employee_id === data.technician_id);
      const techUserId = assignedLab?.employee?.user_id;
      if (techUserId) {
        notificationService
          .sendInApp({
            userId: techUserId,
            type: 'TASK_ASSIGNED',
            title: `Phân công công việc: ${fullUpdatedJob?.name || job.name}`,
            message: `Bạn vừa được phân công thực hiện công việc "${fullUpdatedJob?.name || job.name}".`,
            entityType: 'WORK_ORDER',
            entityId: workOrderId,
          })
          .catch((err) => console.error('Failed to notify technician on job updated:', err));
      }
    }

    return fullUpdatedJob;
  }

  /**
   * Xóa công việc khi chưa phân công
   */
  async deleteJob(workOrderId: number, jobId: number, advisorUserId: number) {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        wo_service: {
          include: {
            work_order: {
              include: {
                quotations: {
                  where: { status: 'APPROVED' },
                },
              },
            },
          },
        },
        labours: true,
        findings: true,
        quotation_lines: {
          include: {
            quotation: true,
          },
        },
      },
    });

    if (!job) throw new Error('Không tìm thấy công việc.');
    if (job.wo_service.work_order_id !== workOrderId) {
      throw new Error('Công việc không thuộc phiếu công việc này.');
    }

    const wo = job.wo_service.work_order;
    const approvedWoStatuses = [
      'APPROVED',
      'IN_PROGRESS',
      'BILLING_REQUESTED',
      'FINANCIAL_CLEARED',
      'RELEASED',
      'CLOSED',
    ];
    const hasApprovedQuotation = wo.quotations && wo.quotations.length > 0;
    const isJobInApprovedQuotation = job.quotation_lines?.some(
      (ql: any) => ql.quotation?.status === 'APPROVED'
    );

    if (approvedWoStatuses.includes(wo.status) || hasApprovedQuotation || isJobInApprovedQuotation) {
      throw new Error(
        'Không thể xóa công việc khi báo giá đã được khách hàng phê duyệt. Mọi điều chỉnh công việc sau khi duyệt cần thông qua quy trình Báo giá bổ sung.'
      );
    }

    // Cho phép xóa công việc khi còn ở trạng thái lập kế hoạch (PLANNED)
    if (job.status !== 'PLANNED') {
      throw new Error(`Không thể xóa công việc đang ở trạng thái ${job.status}.`);
    }

    return await prisma.$transaction(async (tx) => {
      // 1. Phục hồi trạng thái các vết lỗi (Finding) nếu có
      if (job.findings && job.findings.length > 0) {
        for (const jf of job.findings) {
          const otherLinks = await tx.jobFinding.count({
            where: {
              finding_id: jf.finding_id,
              job_id: { not: jobId },
            },
          });
          if (otherLinks === 0) {
            await tx.finding.update({
              where: { id: jf.finding_id },
              data: { status: 'NEW' },
            });
          }
        }
        await tx.jobFinding.deleteMany({
          where: { job_id: jobId },
        });
      }

      // 2. Xóa các bản ghi phụ thuộc
      await tx.jobLabour.deleteMany({ where: { job_id: jobId } });
      await tx.jobPart.deleteMany({ where: { job_id: jobId } });

      // 3. Xóa chính job
      await tx.job.delete({ where: { id: jobId } });

      // Đồng bộ trạng thái của WoService cha
      await this.syncServiceStatusFromJobs(tx, job.wo_service_id);

      return { success: true, message: `Đã xóa công việc "${job.name}"` };
    });
  }

  /**
   * Cập nhật thứ tự các công việc trong một hạng mục dịch vụ
   */
  async reorderJobs(workOrderId: number, serviceId: number, jobIds: number[]) {
    const service = await prisma.woService.findUnique({
      where: { id: serviceId },
      include: { jobs: true },
    });

    if (!service) throw new Error('Không tìm thấy hạng mục dịch vụ.');
    if (service.work_order_id !== workOrderId) {
      throw new Error('Hạng mục không thuộc phiếu sửa chữa này.');
    }

    return await prisma.$transaction(async (tx) => {
      const baseTime = new Date('2026-01-01T08:00:00.000Z').getTime();
      for (let i = 0; i < jobIds.length; i++) {
        await tx.job.update({
          where: { id: jobIds[i] },
          data: {
            created_at: new Date(baseTime + i * 1000),
          },
        });
      }
      return { success: true };
    });
  }

  // ==========================================
  // UC-15: Theo dõi tiến độ sửa chữa (Customer Tracking)
  // ==========================================

  /**
   * Lấy danh sách phiếu công việc của khách hàng
   */
  async getMyTrackingOrders(userId: number) {
    const workOrders = await prisma.workOrder.findMany({
      where: {
        customer_id: userId,
        status: {
          notIn: CUSTOMER_HISTORY_STATUSES,
        },
      },
      include: {
        customer: { select: { id: true, full_name: true, phone: true, email: true } },
        vehicle: { select: { id: true, license_plate: true, make: true, model: true, year: true, color: true, vehicle_size: true } },
        advisor: { select: { id: true, full_name: true, phone: true } },
        check_in: true,
        services: {
          include: {
            service: { select: { id: true, name: true, category: { select: { name: true } } } },
            jobs: {
              include: {
                labours: {
                  include: {
                    employee: {
                      include: {
                        skills: { include: { skill: true } }
                      }
                    }
                  }
                }
              }
            },
            qc_records: {
              orderBy: { created_at: 'desc' },
              include: {
                inspector: { select: { id: true, full_name: true } },
                items: {
                  include: {
                    rework_jobs: { select: { id: true, description: true } },
                  },
                },
              },
            },
          },
          orderBy: { sort_order: 'asc' },
        },
        inspections: {
          include: {
            findings: {
              where: { is_visible_to_customer: true },
              orderBy: { created_at: 'asc' },
            },
          },
        },
        invoices: {
          where: { status: { in: ['ISSUED', 'PAID'] } },
          orderBy: { created_at: 'desc' },
          take: 1,
          select: {
            id: true,
            invoice_number: true,
            status: true,
            total_amount: true,
            amount_due: true,
            issued_at: true,
          },
        },
        quotations: {
          orderBy: { created_at: 'desc' },
          include: {
            lines: { orderBy: { sort_order: 'asc' } },
            created_by: { select: { id: true, full_name: true } },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return workOrders.map((wo) => this.mapToTrackingDto(wo));
  }

  /**
   * Lấy chi tiết một phiếu công việc của khách hàng (kèm kiểm tra bảo mật)
   */
  async getMyTrackingOrderDetail(id: number, userId: number) {
    const wo = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, full_name: true, phone: true, email: true } },
        vehicle: { select: { id: true, license_plate: true, make: true, model: true, year: true, color: true, vehicle_size: true } },
        advisor: { select: { id: true, full_name: true, phone: true } },
        check_in: true,
        services: {
          include: {
            service: { select: { id: true, name: true, category: { select: { name: true } } } },
            jobs: {
              include: {
                labours: {
                  include: {
                    employee: {
                      include: {
                        skills: { include: { skill: true } }
                      }
                    }
                  }
                }
              }
            },
            qc_records: {
              orderBy: { created_at: 'desc' },
              include: {
                inspector: { select: { id: true, full_name: true } },
                items: {
                  include: {
                    rework_jobs: { select: { id: true, description: true } },
                  },
                },
              },
            },
          },
          orderBy: { sort_order: 'asc' },
        },
        inspections: {
          include: {
            findings: {
              where: { is_visible_to_customer: true },
              orderBy: { created_at: 'asc' },
            },
          },
        },
        invoices: {
          where: { status: { in: ['ISSUED', 'PAID'] } },
          orderBy: { created_at: 'desc' },
          take: 1,
          select: {
            id: true,
            invoice_number: true,
            status: true,
            total_amount: true,
            amount_due: true,
            issued_at: true,
          },
        },
        quotations: {
          orderBy: { created_at: 'desc' },
          include: {
            lines: { orderBy: { sort_order: 'asc' } },
            created_by: { select: { id: true, full_name: true } },
          },
        },
        release: true,
      },
    });

    if (!wo) {
      throw new Error('Không tìm thấy phiếu công việc');
    }

    if (wo.customer_id !== userId) {
      const err: any = new Error('Bạn không có quyền truy cập phiếu công việc này');
      err.statusCode = 403;
      throw err;
    }

    return this.mapToTrackingDto(wo);
  }

  /**
   * Map dữ liệu Work Order sang DTO Theo dõi tiến độ cho khách hàng
   * với 4 giai đoạn kỹ thuật tổng quát
   */
  private mapToTrackingDto(wo: any) {
    const status = wo.status;

    // 1. Tổng hợp biên bản KCS kiểm định chất lượng xuất xưởng cho khách hàng
    // Lấy biên bản QC mới nhất của từng dịch vụ (tránh lặp do đánh giá nhiều lần / rework)
    const qcItemsMap = new Map<string, { id: number; itemName: string; serviceNames: Set<string>; result: string; notes?: string }>();
    let latestQcInspector = '';
    let latestQcTime = '';

    for (const s of (wo.services || [])) {
      const latestQcr = s.qc_records?.[0];
      if (!latestQcr) continue;

      if (!latestQcInspector && latestQcr.inspector?.full_name) {
        latestQcInspector = latestQcr.inspector.full_name;
        latestQcTime = latestQcr.created_at
          ? new Date(latestQcr.created_at).toLocaleDateString('vi-VN') +
            ' ' +
            new Date(latestQcr.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '';
      }

      for (const it of (latestQcr.items || [])) {
        // Gom nhóm các tiêu chuẩn an toàn trùng tên để không hiển thị lặp lại trên biên bản xuất xưởng của xe
        const rawNote = it.notes || it.rework_jobs?.[0]?.description || '';
        const itemNote = rawNote.split(/\s*\(Sửa lại:/i)[0].trim() || undefined;
        const key = it.item_name.trim().toLowerCase();
        if (qcItemsMap.has(key)) {
          const existing = qcItemsMap.get(key)!;
          existing.serviceNames.add(s.name);
          // Nếu có bất kỳ dịch vụ nào chưa đạt tiêu chí này thì giữ kết quả FAIL
          if (it.result === 'FAIL') {
            existing.result = 'FAIL';
          }
          if (itemNote && !existing.notes) {
            existing.notes = itemNote;
          }
        } else {
          qcItemsMap.set(key, {
            id: it.id,
            itemName: it.item_name,
            serviceNames: new Set([s.name]),
            result: it.result,
            notes: itemNote,
          });
        }
      }
    }

    const qcItemsDetail = Array.from(qcItemsMap.values()).map((item) => ({
      id: item.id,
      itemName: item.itemName,
      serviceName: Array.from(item.serviceNames).join(', '),
      result: item.result,
      notes: item.notes,
    }));

    const totalQcItems = qcItemsDetail.length;
    const passedQcItems = qcItemsDetail.filter((i) => i.result === 'PASS').length;
    const failedQcItems = qcItemsDetail.filter((i) => i.result === 'FAIL').length;
    const isQcPassed = totalQcItems > 0 && failedQcItems === 0;

    // 2. Tính toán tiến trình và giai đoạn kỹ thuật
    let currentStep = 1;
    let progressPercent = 25;

    const totalServices = wo.services?.length || 0;
    const completedServices = wo.services?.filter((s: any) => s.status === 'COMPLETED').length || 0;

    if (['RELEASED', 'CLOSED'].includes(status)) {
      currentStep = 4;
      progressPercent = 100;
    } else if (status === 'FINANCIAL_CLEARED') {
      currentStep = 4;
      progressPercent = 100;
    } else if (status === 'BILLING_REQUESTED') {
      currentStep = 4;
      progressPercent = 90;
    } else if (status === 'IN_PROGRESS') {
      if (totalServices > 0 && completedServices === totalServices) {
        if (isQcPassed) {
          // Toàn bộ dịch vụ đã hoàn thành và 100% tiêu chí KCS đã đạt chuẩn xuất xưởng
          currentStep = 4;
          progressPercent = 95;
        } else {
          // Các dịch vụ thi công đã xong, đang trong giai đoạn kiểm định KCS
          currentStep = 3;
          progressPercent = 85;
        }
      } else {
        currentStep = 2;
        const serviceRatio = totalServices > 0 ? (completedServices / totalServices) : 0.5;
        progressPercent = Math.round(30 + serviceRatio * 45);
      }
    } else if (status === 'APPROVED') {
      currentStep = 2;
      progressPercent = 30;
    } else {
      currentStep = 1;
      progressPercent = wo.check_in?.confirmed_at ? 25 : 15;
    }

    const steps = [
      {
        stepIndex: 1,
        title: 'Tiếp nhận & Kiểm tra',
        status: currentStep > 1 ? 'COMPLETED' : (currentStep === 1 ? 'IN_PROGRESS' : 'PENDING'),
        time: wo.check_in?.confirmed_at 
          ? new Date(wo.check_in.confirmed_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : (wo.created_at ? new Date(wo.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : undefined),
        description: wo.check_in 
          ? `Đã hoàn tất tiếp nhận phương tiện, ODO ghi nhận ${Number(wo.check_in.mileage).toLocaleString()} km và kiểm tra hiện trạng ban đầu.`
          : 'Đang tiếp nhận và kiểm tra hiện trạng xe.',
      },
      {
        stepIndex: 2,
        title: 'Đang thực hiện dịch vụ',
        status: currentStep > 2 ? 'COMPLETED' : (currentStep === 2 ? 'IN_PROGRESS' : 'PENDING'),
        time: currentStep > 2 ? 'Hoàn thành' : (currentStep === 2 ? 'Đang triển khai' : 'Dự kiến'),
        description: totalServices > 0 
          ? `Đã tiến hành thực hiện ${totalServices} hạng mục dịch vụ yêu cầu (${completedServices}/${totalServices} hạng mục đã hoàn thành).`
          : 'Kỹ thuật viên đang thực hiện các dịch vụ theo phiếu công việc.',
      },
      {
        stepIndex: 3,
        title: 'Kiểm định chất lượng (KCS)',
        status: (isQcPassed || currentStep > 3) ? 'COMPLETED' : (currentStep === 3 ? 'IN_PROGRESS' : 'PENDING'),
        time: isQcPassed 
          ? (latestQcTime || 'Đã đạt chuẩn') 
          : (currentStep >= 3 ? 'Đang kiểm định' : 'Chờ thực hiện'),
        description: isQcPassed 
          ? `Đã hoàn tất kiểm định chất lượng xuất xưởng, phương tiện đạt ${passedQcItems}/${totalQcItems} tiêu chuẩn an toàn kỹ thuật.`
          : 'Kiểm tra chất lượng và nghiệm thu kỹ thuật theo tiêu chuẩn an toàn của trung tâm.',
      },
      {
        stepIndex: 4,
        title: ['RELEASED', 'CLOSED'].includes(status)
          ? 'Đã bàn giao xe hoàn tất'
          : status === 'FINANCIAL_CLEARED'
          ? 'Sẵn sàng bàn giao xe'
          : status === 'BILLING_REQUESTED'
          ? 'Chờ thanh toán nhận xe'
          : 'Hoàn tất & Bàn giao xe',
        status: ['RELEASED', 'CLOSED', 'FINANCIAL_CLEARED'].includes(status)
          ? 'COMPLETED'
          : currentStep === 4
          ? 'IN_PROGRESS'
          : 'PENDING',
        time: ['RELEASED', 'CLOSED'].includes(status)
          ? 'Đã bàn giao'
          : status === 'FINANCIAL_CLEARED'
          ? 'Đã thanh toán'
          : '',
        description: ['RELEASED', 'CLOSED'].includes(status)
          ? 'Phương tiện đã hoàn thiện toàn bộ dịch vụ và được bàn giao cho quý khách.'
          : status === 'FINANCIAL_CLEARED'
          ? 'Quý khách đã thanh toán thành công 100%. Cố vấn dịch vụ đang chuẩn bị xe tại sảnh tiếp nhận để bàn giao cho Quý khách.'
          : status === 'BILLING_REQUESTED'
          ? 'Phương tiện đã đạt chuẩn kiểm định an toàn KCS 100%. Quý khách vui lòng thanh toán hóa đơn để hoàn tất thủ tục nhận xe.'
          : 'Bàn giao xe và nghiệm thu hoàn tất tại sảnh tiếp nhận.',
      },
    ];

    let assignedMechanic = null;
    for (const s of (wo.services || [])) {
      for (const j of (s.jobs || [])) {
        for (const l of (j.labours || [])) {
          if (l.employee) {
            assignedMechanic = {
              id: l.employee.id,
              fullName: l.employee.full_name,
              position: l.employee.position,
              skills: (l.employee.skills || []).map((sk: any) => sk.skill?.name).filter(Boolean),
            };
            break;
          }
        }
        if (assignedMechanic) break;
      }
      if (assignedMechanic) break;
    }

    const publicFindings = [];
    for (const insp of (wo.inspections || [])) {
      for (const f of (insp.findings || [])) {
        if (f.is_visible_to_customer) {
          publicFindings.push({
            id: f.id,
            description: f.description,
            severity: f.severity,
            recommendation: f.recommendation,
            evidenceUrls: f.evidence_urls,
            partName: f.part_name,
            createdAt: f.created_at,
          });
        }
      }
    }
    return {
      id: wo.id,
      woNumber: wo.wo_number,
      qcReport: {
        hasQc: totalQcItems > 0,
        isPassed: isQcPassed || ['BILLING_REQUESTED', 'FINANCIAL_CLEARED', 'RELEASED', 'CLOSED'].includes(status),
        totalItems: totalQcItems,
        passedItems: passedQcItems,
        failedItems: failedQcItems,
        inspectorName: latestQcInspector || wo.advisor?.full_name || 'Kỹ thuật viên KCS',
        inspectedAt: latestQcTime,
        items: qcItemsDetail,
      },
      status: wo.status,
      createdAt: wo.created_at,
      updatedAt: wo.updated_at,
      vehicle: {
        id: wo.vehicle.id,
        licensePlate: wo.vehicle.license_plate,
        make: wo.vehicle.make,
        model: wo.vehicle.model,
        year: wo.vehicle.year,
        color: wo.vehicle.color,
        vehicleSize: wo.vehicle.vehicle_size,
        mileage: wo.check_in?.mileage,
      },
      advisor: {
        id: wo.advisor.id,
        fullName: wo.advisor.full_name,
        phone: wo.advisor.phone,
      },
      mechanic: assignedMechanic,
      services: (wo.services || []).map((s: any) => {
        let derivedStatus = s.status;
        const jobs = s.jobs || [];
        if (jobs.length > 0) {
          const hasRework = jobs.some(
            (j: any) => j.status === 'REWORK' || (j.is_rework && j.status !== 'PASSED' && j.status !== 'COMPLETED')
          );
          const allPassed = jobs.every((j: any) => j.status === 'PASSED');
          if (hasRework) {
            derivedStatus = 'REWORK';
          } else if (allPassed) {
            derivedStatus = 'PASSED';
          } else if (jobs.every((j: any) => j.status === 'COMPLETED' || j.status === 'PASSED')) {
            derivedStatus = 'COMPLETED';
          } else if (jobs.some((j: any) => j.status === 'IN_PROGRESS' || j.status === 'COMPLETED')) {
            derivedStatus = 'IN_PROGRESS';
          } else {
            derivedStatus = 'PENDING';
          }
        }
        return {
          id: s.id,
          name: s.name,
          status: derivedStatus,
          pricingType: s.pricing_type,
          categoryName: s.service?.category?.name || 'Dịch vụ kỹ thuật',
        };
      }),
      findings: publicFindings,
      checkIn: wo.check_in ? {
        id: wo.check_in.id,
        mileage: wo.check_in.mileage,
        fuelLevel: wo.check_in.fuel_level,
        complaint: wo.check_in.complaint,
        belongings: wo.check_in.belongings,
        exteriorCondition: wo.check_in.exterior_condition,
        status: wo.check_in.status,
        confirmedAt: wo.check_in.confirmed_at,
        evidenceUrls: wo.check_in.evidence_urls,
        createdAt: wo.check_in.created_at,
      } : null,
      steps,
      currentStep,
      progressPercent,
      activeQuotation: (() => {
        const latest = wo.quotations && wo.quotations.length > 0 ? wo.quotations[0] : null;
        if (!latest) return null;
        const vMatch = latest.quotation_number.match(/-V(\d+)$/i);
        const seqMatch = latest.quotation_number.match(/-(\d+)$/);
        const version = vMatch ? parseInt(vMatch[1], 10) : (seqMatch ? parseInt(seqMatch[1], 10) : 1);
        return {
          id: latest.id,
          quotationNumber: latest.quotation_number,
          quotationType: latest.quotation_type,
          version,
          status: latest.status,
          subtotal: Number(latest.subtotal),
          discountAmount: Number(latest.discount_amount),
          taxRate: Number(latest.tax_rate),
          taxAmount: Number(latest.tax_amount),
          grandTotal: Number(latest.grand_total),
          rejectReason: latest.reject_reason,
          rejectDetails: (() => {
            if (!latest.reject_reason) return null;
            try {
              const p = JSON.parse(latest.reject_reason);
              if (p && typeof p === 'object' && p.type) return p;
              return { type: 'REVISE', reason: latest.reject_reason };
            } catch {
              return { type: 'REVISE', reason: latest.reject_reason };
            }
          })(),
          sentAt: latest.sent_at,
          approvedAt: latest.approved_at,
          createdAt: latest.created_at,
          lines: (latest.lines || []).map((l: any) => ({
            id: l.id,
            lineType: l.line_type,
            description: l.description,
            quantity: Number(l.quantity),
            unitPrice: Number(l.snapshot_unit_price),
            amount: Number(l.amount),
            sortOrder: l.sort_order,
          })),
        };
      })(),
      quotations: (wo.quotations || []).map((q: any) => {
        const vMatch = q.quotation_number.match(/-V(\d+)$/i);
        const seqMatch = q.quotation_number.match(/-(\d+)$/);
        const version = vMatch ? parseInt(vMatch[1], 10) : (seqMatch ? parseInt(seqMatch[1], 10) : 1);
        return {
          id: q.id,
          quotationNumber: q.quotation_number,
          quotationType: q.quotation_type,
          version,
          status: q.status,
          subtotal: Number(q.subtotal),
          discountAmount: Number(q.discount_amount),
          taxRate: Number(q.tax_rate),
          taxAmount: Number(q.tax_amount),
          grandTotal: Number(q.grand_total),
          rejectReason: q.reject_reason,
          rejectDetails: (() => {
            if (!q.reject_reason) return null;
            try {
              const p = JSON.parse(q.reject_reason);
              if (p && typeof p === 'object' && p.type) return p;
              return { type: 'REVISE', reason: q.reject_reason };
            } catch {
              return { type: 'REVISE', reason: q.reject_reason };
            }
          })(),
          sentAt: q.sent_at,
          approvedAt: q.approved_at,
          createdAt: q.created_at,
          lines: (q.lines || []).map((l: any) => ({
            id: l.id,
            lineType: l.line_type,
            description: l.description,
            quantity: Number(l.quantity),
            unitPrice: Number(l.snapshot_unit_price),
            amount: Number(l.amount),
            sortOrder: l.sort_order,
          })),
        };
      }),
      cumulativeSummary: (() => {
        const approvedQuotes = (wo.quotations || []).filter((q: any) => q.status === 'APPROVED');
        const approvedSubtotal = approvedQuotes.reduce((acc: number, q: any) => acc + Number(q.subtotal), 0);
        const approvedDiscount = approvedQuotes.reduce((acc: number, q: any) => acc + Number(q.discount_amount), 0);
        const approvedGrandTotal = approvedQuotes.reduce((acc: number, q: any) => acc + Number(q.grand_total), 0);
        return {
          totalApprovedGrandTotal: approvedGrandTotal,
          totalApprovedSubtotal: approvedSubtotal,
          totalApprovedDiscount: approvedDiscount,
          approvedCount: approvedQuotes.length,
        };
      })(),
      release: wo.release ? {
        id: wo.release.id,
        releaseNotes: wo.release.release_notes,
        releasedAt: wo.release.released_at,
      } : null,
      invoice: wo.invoices?.[0] ? {
        id: wo.invoices[0].id,
        invoiceNumber: wo.invoices[0].invoice_number,
        status: wo.invoices[0].status,
        totalAmount: Number(wo.invoices[0].total_amount),
        amountDue: Number(wo.invoices[0].amount_due),
        issuedAt: wo.invoices[0].issued_at,
      } : null,
    };
  }

  /**
   * UC-36: Lấy danh sách phụ tùng trong Work Order
   */
  async getWorkOrderParts(workOrderId: number) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: { id: true, status: true },
    });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

    const parts = await prisma.jobPart.findMany({
      where: {
        job: {
          wo_service: {
            work_order_id: workOrderId,
          },
        },
      },
      include: {
        job: {
          select: {
            id: true,
            name: true,
            status: true,
            wo_service: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        item: {
          select: {
            id: true,
            sku: true,
            selling_price: true,
            on_hand: true,
            part_category: {
              select: {
                id: true,
                code: true,
                name: true,
                item_type: true,
                uom: { select: { id: true, name: true } },
              },
            },
            brand: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { id: 'asc' },
    });

    // Tự động đồng bộ trạng thái phụ tùng theo từng giai đoạn trạng thái của công việc
    for (const part of parts) {
      if (part.status === 'RETURNED') continue;

      const jStatus = part.job?.status;
      let targetStatus = part.status;
      let targetIssued = Number(part.issued_quantity);

      if (jStatus === 'COMPLETED' || jStatus === 'PASSED') {
        targetStatus = 'USED';
        targetIssued =
          part.status === 'USED' && Number(part.issued_quantity) > 0
            ? Number(part.issued_quantity)
            : Number(part.planned_quantity);
      } else if (jStatus === 'IN_PROGRESS' || jStatus === 'REWORK') {
        if (part.status !== 'USED') {
          targetStatus = 'ISSUED';
          targetIssued = Number(part.planned_quantity);
        }
      } else if (jStatus === 'PLANNED') {
        if (part.status === 'ISSUED' || part.status === 'USED') {
          const isApproved = ['APPROVED', 'IN_PROGRESS', 'BILLING_REQUESTED', 'COMPLETED', 'CLOSED'].includes(wo.status);
          targetStatus = isApproved ? 'RESERVED' : 'PLANNED';
          targetIssued = 0;
        }
      }

      if (targetStatus !== part.status || targetIssued !== Number(part.issued_quantity)) {
        await prisma.jobPart.update({
          where: { id: part.id },
          data: {
            status: targetStatus as any,
            issued_quantity: targetIssued,
          },
        });
        part.status = targetStatus as any;
        (part as any).issued_quantity = targetIssued;
      }
    }

    await this.attachStockAvailability(parts);
    return parts;
  }

  /**
   * UC-36: Khai báo thêm phụ tùng vào một Job
   */
  async addPartToJob(workOrderId: number, jobId: number, data: {
    item_id: number;
    planned_quantity: number;
    unit_price?: number;
    is_warranty?: boolean;
  }, userId?: number) {
    // 1. Kiểm tra Work Order
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: { id: true, wo_number: true, advisor_id: true, status: true },
    });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
      throw new Error(`Phiếu công việc đang ở trạng thái ${wo.status}, không thể thêm phụ tùng.`);
    }

    // 2. Kiểm tra Job thuộc Work Order
    const job = await prisma.job.findFirst({
      where: {
        id: jobId,
        wo_service: {
          work_order_id: workOrderId,
        },
      },
      select: { id: true, name: true, status: true, is_warranty: true },
    });
    if (!job) throw new Error('Công việc không tồn tại hoặc không thuộc phiếu công việc này.');

    // 3. Kiểm tra Inventory Item
    const item = await prisma.inventoryItem.findUnique({
      where: { id: data.item_id },
      include: {
        part_category: { include: { uom: true } },
        brand: true,
      },
    });
    if (!item) throw new Error('Phụ tùng / vật tư không tồn tại trong kho.');
    if (!item.is_active) throw new Error('Mặt hàng này hiện đang ngưng hoạt động trong kho.');
    if (item.part_category && !item.part_category.is_active) {
      throw new Error('Danh mục của mặt hàng này hiện đang ngừng hoạt động.');
    }

    const unitPrice = data.unit_price !== undefined ? data.unit_price : Number(item.selling_price);

    // 4. Xác định trạng thái ban đầu của phụ tùng theo trạng thái hiện tại của Job
    let initialPartStatus: 'PLANNED' | 'RESERVED' | 'ISSUED' | 'USED' = 'PLANNED';
    let initialIssuedQty = 0;
    const currentJobStatus = (job as any).status;
    if (currentJobStatus === 'COMPLETED' || currentJobStatus === 'PASSED') {
      initialPartStatus = 'USED';
      initialIssuedQty = Number(data.planned_quantity);
    } else if (currentJobStatus === 'IN_PROGRESS' || currentJobStatus === 'REWORK') {
      initialPartStatus = 'ISSUED';
      initialIssuedQty = Number(data.planned_quantity);
    } else if (['APPROVED', 'IN_PROGRESS', 'BILLING_REQUESTED', 'COMPLETED'].includes(wo.status)) {
      initialPartStatus = 'RESERVED';
    }

    // Tạo JobPart record (Snapshot warranty từ InventoryItem, thừa hưởng is_warranty từ Job nếu không chỉ định)
    const isPartWarranty = data.is_warranty !== undefined ? data.is_warranty : Boolean(job.is_warranty);
    const jobPart = await prisma.jobPart.create({
      data: {
        job_id: jobId,
        item_id: data.item_id,
        planned_quantity: data.planned_quantity,
        issued_quantity: initialIssuedQty,
        unit_price: unitPrice,
        status: initialPartStatus,
        is_warranty: isPartWarranty,
        warranty_months: item.warranty_months ?? 0,
      },
      include: {
        job: {
          select: {
            id: true,
            name: true,
            wo_service: { select: { id: true, name: true } },
          },
        },
        item: {
          select: {
            id: true,
            sku: true,
            selling_price: true,
            on_hand: true,
            part_category: {
              select: {
                id: true,
                code: true,
                name: true,
                item_type: true,
                uom: { select: { id: true, name: true } },
              },
            },
            brand: { select: { id: true, name: true } },
          },
        },
      },
    });

    // 5. Ghi nhận bút toán Xuất kho (ISSUE) vào Thẻ kho (Stock Movement) & trừ tồn kho chỉ khi đã thực xuất (Job đang thi công/hoàn thành)
    if (initialIssuedQty > 0) {
      const newOnHand = Math.max(0, item.on_hand - initialIssuedQty);
      await prisma.inventoryItem.update({
        where: { id: item.id },
        data: { on_hand: newOnHand },
      });

      await prisma.stockMovement.create({
        data: {
          item_id: item.id,
          movement_type: MovementType.ISSUE,
          reference_type: ReferenceType.JOB,
          reference_id: jobId,
          job_id: jobId,
          job_part_id: jobPart.id,
          quantity: -initialIssuedQty,
          unit_cost: item.average_cost,
          balance_after: newOnHand,
          notes: `Xuất phụ tùng cho công việc [${job.name}] · Lệnh sửa chữa #${wo.wo_number}`,
          created_by_id: userId || wo.advisor_id || 1,
        },
      });

      if (newOnHand <= (item.reorder_level ?? 0)) {
        notificationService
          .sendInAppToRoles(['MANAGER'], {
            type: 'LOW_STOCK_ALERT',
            title: `Cảnh báo tồn kho thấp (${item.sku})`,
            message: `Phụ tùng ${item.sku} chỉ còn ${newOnHand} trong kho (mức tối thiểu: ${item.reorder_level ?? 0}).`,
            entityType: 'INVENTORY',
            entityId: item.id,
          })
          .catch((err) => console.error('Failed to send low stock alert:', err));
      }
    }

    return jobPart;
  }

  /**
   * UC-36: Cập nhật thông tin phụ tùng trong Job
   */
  async updateJobPart(workOrderId: number, jobId: number, partId: number, data: {
    planned_quantity?: number;
    unit_price?: number;
    status?: any;
    is_warranty?: boolean;
  }) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: { id: true, status: true },
    });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
      throw new Error(`Phiếu công việc đang ở trạng thái ${wo.status}, không thể cập nhật phụ tùng.`);
    }

    const jobPart = await prisma.jobPart.findFirst({
      where: {
        id: partId,
        job_id: jobId,
        job: {
          wo_service: {
            work_order_id: workOrderId,
          },
        },
      },
    });
    if (!jobPart) throw new Error('Không tìm thấy phụ tùng trong công việc này.');

    const updated = await prisma.jobPart.update({
      where: { id: partId },
      data: {
        ...(data.planned_quantity !== undefined && { planned_quantity: data.planned_quantity }),
        ...(data.unit_price !== undefined && { unit_price: data.unit_price }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.is_warranty !== undefined && { is_warranty: data.is_warranty }),
      },
      include: {
        job: {
          select: {
            id: true,
            name: true,
            wo_service: { select: { id: true, name: true } },
          },
        },
        item: {
          select: {
            id: true,
            sku: true,
            selling_price: true,
            on_hand: true,
            part_category: {
              select: {
                id: true,
                code: true,
                name: true,
                item_type: true,
                uom: { select: { id: true, name: true } },
              },
            },
            brand: { select: { id: true, name: true } },
          },
        },
      },
    });

    return updated;
  }

  /**
   * UC-36: Xóa phụ tùng khỏi Job
   */
  async removePartFromJob(workOrderId: number, jobId: number, partId: number) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: { id: true, status: true },
    });
    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
      throw new Error(`Phiếu công việc đang ở trạng thái ${wo.status}, không thể xóa phụ tùng.`);
    }

    const jobPart = await prisma.jobPart.findFirst({
      where: {
        id: partId,
        job_id: jobId,
        job: {
          wo_service: {
            work_order_id: workOrderId,
          },
        },
      },
    });
    if (!jobPart) throw new Error('Không tìm thấy phụ tùng cần xóa.');

    if (Number(jobPart.issued_quantity) > 0) {
      throw new Error('Phụ tùng này đã được xuất kho thi công, không thể xóa trực tiếp. Vui lòng thực hiện nhập trả kho trước.');
    }

    await prisma.jobPart.delete({
      where: { id: partId },
    });

    return { success: true, message: 'Đã xóa phụ tùng khỏi công việc thành công' };
  }

  /**
   * Bắt đầu công việc (Start Work Order execution)
   * Kích hoạt: WorkOrder APPROVED -> IN_PROGRESS, WoService PENDING -> IN_PROGRESS
   * Điều kiện: Work Order phải ở trạng thái APPROVED (đã duyệt báo giá)
   */
  async startWork(workOrderId: number, userId: number, userRole: string) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          quotations: {
            where: { status: 'APPROVED' },
          },
          services: {
            include: {
              jobs: {
                include: {
                  labours: true,
                },
              },
            },
          },
          vehicle: true,
          customer: true,
          advisor: true,
        },
      });

      if (!wo) {
        throw new Error('Không tìm thấy phiếu công việc.');
      }

      if (wo.status === 'IN_PROGRESS') {
        throw new Error('Phiếu công việc này đã bắt đầu thi công.');
      }

      if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể bắt đầu công việc.`);
      }

      if (wo.status !== 'APPROVED') {
        throw new Error(
          `Phiếu công việc chưa được phê duyệt báo giá. Trạng thái hiện tại: ${wo.status}. Vui lòng hoàn thành duyệt báo giá trước khi bắt đầu thi công.`
        );
      }

      if (!wo.quotations || wo.quotations.length === 0) {
        throw new Error('Không tìm thấy báo giá đã phê duyệt cho phiếu công việc này.');
      }

      const serviceIds = (wo.services || []).map((s) => s.id);
      const allJobParts =
        serviceIds.length > 0 && (tx as any).jobPart
          ? await (tx as any).jobPart.findMany({
              where: {
                job: {
                  wo_service_id: { in: serviceIds },
                },
              },
              include: {
                item: {
                  include: {
                    part_category: true,
                  },
                },
              },
            })
          : [];

      // Chỉ cho phép bắt đầu công việc khi đủ phụ tùng trong kho
      this.ensureSufficientPartsStock(allJobParts);

      // 1. Chuyển Work Order sang IN_PROGRESS
      const updatedWo = await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          status: 'IN_PROGRESS',
        },
        include: {
          customer: true,
          vehicle: true,
          advisor: true,
          services: {
            include: {
              jobs: true,
            },
          },
        },
      });

      // 2. Chuyển tất cả WoService đang PENDING sang IN_PROGRESS
      await tx.woService.updateMany({
        where: {
          work_order_id: workOrderId,
          status: 'PENDING',
        },
        data: {
          status: 'IN_PROGRESS',
        },
      });

      // 3. Chuyển tất cả Job thuộc các WoService của Work Order đang PLANNED sang IN_PROGRESS
      if (serviceIds.length > 0) {
        await tx.job.updateMany({
          where: {
            wo_service_id: { in: serviceIds },
            status: 'PLANNED',
          },
          data: {
            status: 'IN_PROGRESS',
          },
        });

        // Xuất kho phụ tùng cho tất cả các công việc bắt đầu thi công
        if ((tx as any).jobPart) {
          for (const p of allJobParts) {
            if (p.status !== 'USED' && p.status !== 'ISSUED') {
              await this.issueJobPartWithStock(
                tx,
                p,
                `Lệnh sửa chữa #${wo.wo_number}`,
                wo.wo_number,
                userId || wo.advisor_id || 1
              );
            }
          }
        }
      }

      // 4. Gửi email thông báo cho khách hàng
      if (wo.customer?.email) {
        const trackingLink = `${getFrontendBaseUrl()}/customer/tracking`;
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #1e40af; padding: 24px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: bold;">CAR SERVICE CENTER</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Thông Báo Bắt Đầu Thi Công Dịch Vụ</p>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <p>Kính gửi Quý khách <b>${wo.customer?.full_name || 'Khách hàng'}</b>,</p>
              <p>Phiếu công việc <b>${wo.wo_number}</b> cho xe <b>${wo.vehicle.license_plate}</b> (${wo.vehicle.make} ${wo.vehicle.model}) đã chính thức <b>bắt đầu thi công</b> tại xưởng dịch vụ.</p>
              
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 6px 0; color: #1e40af; font-weight: bold;">Trạng thái: Đang thực hiện (In Progress)</p>
                <p style="margin: 0; font-size: 13px; color: #475569;">Cố vấn phụ trách: <b>${wo.advisor?.full_name || 'Tổ kỹ thuật'}</b></p>
              </div>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${trackingLink}" style="display: inline-block; background-color: #1e40af; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: bold;">
                  🔍 Xem Tiến Độ Trực Tuyến
                </a>
              </div>
            </div>
            <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
              Hotline hỗ trợ: 1900 6868 | Email: cskh@carservice.vn<br/>
              Hệ thống Dịch vụ & Chăm sóc Kỹ thuật Ô tô Toàn diện
            </div>
          </div>
        `;

        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'WORK_ORDER_STARTED',
            title: `Xe ${wo.vehicle.license_plate} đã bắt đầu thi công`,
            message: `Phiếu công việc ${wo.wo_number} cho xe ${wo.vehicle.license_plate} đã chính thức bắt đầu thi công tại xưởng.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
            email: wo.customer.email,
            subject: `[Car Service Center] Xe ${wo.vehicle.license_plate} đã bắt đầu thi công dịch vụ`,
            html: emailHtml,
          })
          .catch((err: any) => console.warn('[StartWork Notification Error]', err?.message));
      } else {
        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'WORK_ORDER_STARTED',
            title: `Xe ${wo.vehicle.license_plate} đã bắt đầu thi công`,
            message: `Phiếu công việc ${wo.wo_number} cho xe ${wo.vehicle.license_plate} đã chính thức bắt đầu thi công tại xưởng.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
          })
          .catch((err: any) => console.warn('[StartWork Notification Error]', err?.message));
      }

      return updatedWo;
    });
  }

  /**
   * Cập nhật trạng thái hạng mục dịch vụ (WoService)
   * Trạng thái: PENDING | IN_PROGRESS | COMPLETED
   */
  /**
   * Bắt đầu thi công cho MỘT hạng mục dịch vụ cụ thể (WoService)
   * Kích hoạt:
   * - Nếu WorkOrder đang APPROVED -> tự động chuyển sang IN_PROGRESS và gửi email thông báo khách hàng
   * - WoService được chọn chuyển sang IN_PROGRESS
   * - Các Job thuộc WoService này có status PLANNED chuyển sang IN_PROGRESS
   * - Các WoService khác trong WorkOrder vẫn giữ nguyên trạng thái PENDING
   */
  async startService(workOrderId: number, woServiceId: number, userId: number, userRole: string) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          customer: true,
          vehicle: true,
          advisor: true,
          quotations: { where: { status: 'APPROVED' } },
        },
      });

      if (!wo) throw new Error('Không tìm thấy phiếu công việc.');

      if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể bắt đầu công việc.`);
      }

      if (wo.status !== 'APPROVED' && wo.status !== 'IN_PROGRESS') {
        throw new Error(
          `Phiếu công việc phải ở trạng thái APPROVED hoặc IN_PROGRESS để bắt đầu hạng mục. Trạng thái hiện tại: ${wo.status}.`
        );
      }

      const woService = await tx.woService.findUnique({
        where: { id: woServiceId },
        include: { jobs: true },
      });

      if (!woService || woService.work_order_id !== workOrderId) {
        throw new Error('Không tìm thấy hạng mục dịch vụ trên phiếu công việc này.');
      }

      if (woService.status === 'IN_PROGRESS') {
        throw new Error(`Hạng mục "${woService.name}" đã đang trong quá trình thực hiện.`);
      }

      if (woService.status === 'COMPLETED') {
        throw new Error(`Hạng mục "${woService.name}" đã hoàn thành.`);
      }

      // 1. Nếu WorkOrder chưa IN_PROGRESS (đang APPROVED) -> Chuyển sang IN_PROGRESS
      let transitionedWoToInProgress = false;
      if (wo.status === 'APPROVED') {
        await tx.workOrder.update({
          where: { id: workOrderId },
          data: { status: 'IN_PROGRESS' },
        });
        transitionedWoToInProgress = true;
      }

      // 2. Chuyển WoService này sang IN_PROGRESS
      const updatedService = await tx.woService.update({
        where: { id: woServiceId },
        data: { status: 'IN_PROGRESS' },
        include: {
          jobs: {
            include: {
              job_type: true,
              labours: { include: { employee: true } },
            },
          },
        },
      });

      // 3. Chuyển tất cả Job thuộc WoService này đang PLANNED sang IN_PROGRESS
      await tx.job.updateMany({
        where: {
          wo_service_id: woServiceId,
          status: 'PLANNED',
        },
        data: {
          status: 'IN_PROGRESS',
        },
      });

      // 4. Nếu WorkOrder lần đầu chuyển sang IN_PROGRESS, gửi email thông báo khách hàng
      if (transitionedWoToInProgress && wo.customer?.email) {
        const trackingLink = `${getFrontendBaseUrl()}/customer/tracking`;
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #1e40af; padding: 24px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: bold;">CAR SERVICE CENTER</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Thông Báo Bắt Đầu Thi Công Dịch Vụ</p>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <p>Kính gửi Quý khách <b>${wo.customer?.full_name || 'Khách hàng'}</b>,</p>
              <p>Phiếu công việc <b>${wo.wo_number}</b> cho xe <b>${wo.vehicle.license_plate}</b> (${wo.vehicle.make} ${wo.vehicle.model}) đã chính thức <b>bắt đầu thi công</b> hạng mục: <b>${woService.name}</b>.</p>
              
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 6px 0; color: #1e40af; font-weight: bold;">Trạng thái: Đang thực hiện (In Progress)</p>
                <p style="margin: 0; font-size: 13px; color: #475569;">Cố vấn phụ trách: <b>${wo.advisor?.full_name || 'Tổ kỹ thuật'}</b></p>
              </div>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${trackingLink}" style="display: inline-block; background-color: #1e40af; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: bold;">
                  🔍 Xem Tiến Độ Trực Tuyến
                </a>
              </div>
            </div>
            <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
              Hotline hỗ trợ: 1900 6868 | Email: cskh@carservice.vn<br/>
              Hệ thống Dịch vụ & Chăm sóc Kỹ thuật Ô tô Toàn diện
            </div>
          </div>
        `;

        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'SERVICE_ITEM_STARTED',
            title: `Xe ${wo.vehicle.license_plate} bắt đầu hạng mục ${woService.name}`,
            message: `Phiếu công việc ${wo.wo_number} đã bắt đầu thi công hạng mục: ${woService.name}.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
            email: wo.customer.email,
            subject: `[Car Service Center] Xe ${wo.vehicle.license_plate} đã bắt đầu thi công hạng mục ${woService.name}`,
            html: emailHtml,
          })
          .catch((err: any) => console.warn('[StartService Notification Error]', err?.message));
      } else if (transitionedWoToInProgress) {
        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'SERVICE_ITEM_STARTED',
            title: `Xe ${wo.vehicle.license_plate} bắt đầu hạng mục ${woService.name}`,
            message: `Phiếu công việc ${wo.wo_number} đã bắt đầu thi công hạng mục: ${woService.name}.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
          })
          .catch((err: any) => console.warn('[StartService Notification Error]', err?.message));
      }

      return updatedService;
    });
  }

  /**
   * Cập nhật trạng thái hạng mục dịch vụ (WoService)
   * Trạng thái: PENDING | IN_PROGRESS | COMPLETED
   */
  async updateServiceStatus(
    workOrderId: number,
    woServiceId: number,
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  ) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({ where: { id: workOrderId } });
      if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
      if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể thay đổi.`);
      }
      if (wo.status !== 'IN_PROGRESS' && wo.status !== 'APPROVED') {
        throw new Error('Chỉ có thể thay đổi trạng thái hạng mục khi phiếu công việc đã duyệt báo giá (APPROVED) hoặc đang thi công (IN_PROGRESS).');
      }

      // Nếu WorkOrder đang APPROVED và chuyển hạng mục sang IN_PROGRESS -> WorkOrder thành IN_PROGRESS
      if (wo.status === 'APPROVED' && status === 'IN_PROGRESS') {
        await tx.workOrder.update({
          where: { id: workOrderId },
          data: { status: 'IN_PROGRESS' },
        });
      }

      const woService = await tx.woService.findUnique({
        where: { id: woServiceId },
        include: { jobs: true },
      });

      if (!woService || woService.work_order_id !== workOrderId) {
        throw new Error('Không tìm thấy hạng mục dịch vụ trên phiếu.');
      }

      // Cập nhật trạng thái WoService
      const updatedService = await tx.woService.update({
        where: { id: woServiceId },
        data: { status },
      });

      // Nếu chuyển sang IN_PROGRESS, chuyển các job PLANNED sang IN_PROGRESS
      if (status === 'IN_PROGRESS') {
        await tx.job.updateMany({
          where: {
            wo_service_id: woServiceId,
            status: 'PLANNED',
          },
          data: { status: 'IN_PROGRESS' },
        });
      } else if (status === 'COMPLETED') {
        // Nếu hoàn thành dịch vụ, đánh dấu tất cả các job chưa xong thành COMPLETED
        await tx.job.updateMany({
          where: {
            wo_service_id: woServiceId,
            status: { notIn: ['COMPLETED', 'PASSED'] },
          },
          data: { status: 'COMPLETED' },
        });
      }

      return updatedService;
    });
  }

  /**
   * Đồng bộ trạng thái của WoService dựa hoàn toàn vào các job con:
   * - Nếu không có job con hoặc tất cả job con là PLANNED -> PENDING
   * - Nếu tất cả job con đều COMPLETED hoặc PASSED -> COMPLETED
   * - Ngược lại (có ít nhất 1 job IN_PROGRESS, COMPLETED, REWORK... và còn job chưa xong) -> IN_PROGRESS
   */
  async syncServiceStatusFromJobs(tx: any, woServiceId: number) {
    const jobs = await tx.job.findMany({
      where: { wo_service_id: woServiceId },
      select: { status: true },
    });

    let newStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' = 'PENDING';

    if (jobs.length === 0) {
      newStatus = 'PENDING';
    } else {
      const allPlanned = jobs.every((j: any) => j.status === 'PLANNED');
      const allDone = jobs.every((j: any) => j.status === 'COMPLETED' || j.status === 'PASSED');

      if (allDone) {
        newStatus = 'COMPLETED';
      } else if (allPlanned) {
        newStatus = 'PENDING';
      } else {
        newStatus = 'IN_PROGRESS';
      }
    }

    return await tx.woService.update({
      where: { id: woServiceId },
      data: { status: newStatus },
    });
  }

  /**
   * Trừ tồn kho on_hand, ghi StockMovement(ISSUE) và gửi cảnh báo tồn kho thấp nếu chạm ngưỡng.
   */
  private async deductStockOnIssue(
    tx: any,
    part: any,
    qtyToIssue: number,
    jobLabel: string,
    woNumber: string,
    userId: number
  ) {
    if (qtyToIssue <= 0 || !tx.inventoryItem) return;
    const invItem =
      part.item ??
      (await tx.inventoryItem.findUnique({
        where: { id: part.item_id },
      }));

    if (!invItem) return;

    const newOnHand = Math.max(0, Number(invItem.on_hand) - qtyToIssue);
    await tx.inventoryItem.update({
      where: { id: invItem.id },
      data: { on_hand: newOnHand },
    });
    invItem.on_hand = newOnHand;

    if (tx.stockMovement) {
      await tx.stockMovement.create({
        data: {
          item_id: invItem.id,
          movement_type: MovementType.ISSUE,
          reference_type: ReferenceType.JOB,
          reference_id: part.job_id,
          job_id: part.job_id,
          job_part_id: part.id,
          quantity: -qtyToIssue,
          unit_cost: invItem.average_cost ?? 0,
          balance_after: newOnHand,
          notes: `Xuất phụ tùng cho công việc [${jobLabel}] · Lệnh sửa chữa #${woNumber}`,
          created_by_id: userId,
        },
      });
    }

    const reorderLevel = Number(invItem.reorder_level ?? 0);
    if (newOnHand <= reorderLevel) {
      notificationService
        .sendInAppToRoles(['MANAGER'], {
          type: 'LOW_STOCK_ALERT',
          title: `Cảnh báo tồn kho thấp (${invItem.sku})`,
          message: `Phụ tùng ${invItem.sku} chỉ còn ${newOnHand} trong kho (mức tối thiểu: ${reorderLevel}).`,
          entityType: 'INVENTORY',
          entityId: invItem.id,
        })
        .catch((err) => console.error('Failed to send low stock alert:', err));
    }
  }

  /**
   * Xuất kho 1 dòng JobPart: cập nhật status = ISSUED, trừ on_hand và ghi StockMovement(ISSUE)
   */
  private async issueJobPartWithStock(
    tx: any,
    part: any,
    jobLabel: string,
    woNumber: string,
    userId: number
  ) {
    const qtyToIssue = Number(part.planned_quantity) || 0;
    await tx.jobPart.update({
      where: { id: part.id },
      data: {
        status: 'ISSUED',
        issued_quantity: part.planned_quantity,
      },
    });

    await this.deductStockOnIssue(tx, part, qtyToIssue, jobLabel, woNumber, userId);
  }

  /**
   * Đồng bộ trạng thái và số lượng xuất kho của phụ tùng theo từng giai đoạn trạng thái của công việc:
   * - COMPLETED / PASSED: Phụ tùng đã lắp ráp trên xe (USED), issued_quantity = planned_quantity
   * - IN_PROGRESS / REWORK: Phụ tùng đã xuất kho giao cho KTV (ISSUED), issued_quantity = planned_quantity
   * - PLANNED: Nếu WO đã duyệt báo giá thì Giữ chỗ (RESERVED), ngược lại Đã lên kế hoạch (PLANNED), issued_quantity = 0
   */
  async syncJobPartsStatusFromJob(
    tx: any,
    jobId: number,
    jobStatus: string,
    woStatus?: string,
    meta?: {
      jobName?: string;
      woNumber?: string;
      userId?: number;
      customerId?: number;
      woId?: number;
      partsUsage?: Array<{ jobPartId: number; usedQuantity: number }>;
    }
  ) {
    const parts = await tx.jobPart.findMany({
      where: { job_id: jobId },
      include: { item: { include: { part_category: true } } },
    });
    if (parts.length === 0) return;

    const returnedSummary: Array<{ name: string; returnedQty: number; reductionAmount: number }> = [];

    for (const part of parts) {
      if (jobStatus === 'COMPLETED' || jobStatus === 'PASSED') {
        if (part.status === 'RETURNED') continue;

        const alreadyReturned =
          part.status === 'USED' ? Number(part.returned_quantity) || 0 : 0;
        const baseIssued =
          Number(part.issued_quantity) > 0
            ? Number(part.issued_quantity)
            : Number(part.planned_quantity) || 0;
        const availableQty = Math.max(
          0,
          Number((baseIssued - alreadyReturned).toFixed(2))
        );
        const usageOverride = meta?.partsUsage?.find((u) => u.jobPartId === part.id);
        const usedQty =
          usageOverride !== undefined ? Number(usageOverride.usedQuantity) : availableQty;

        if (!Number.isFinite(usedQty) || usedQty < 0 || usedQty > availableQty) {
          throw new Error(
            `Số lượng thực dùng không hợp lệ (phải từ 0 đến ${availableQty}).`
          );
        }

        const returnedQty = Math.max(0, Number((availableQty - usedQty).toFixed(2)));
        const totalReturned = Number((alreadyReturned + returnedQty).toFixed(2));
        const wasIssued =
          part.status === 'ISSUED' ||
          part.status === 'USED' ||
          Number(part.issued_quantity) > 0;

        if (usedQty === 0) {
          await tx.jobPart.update({
            where: { id: part.id },
            data: {
              status: 'RETURNED',
              issued_quantity: 0,
              returned_quantity: totalReturned,
            },
          });
        } else {
          // Giữ nguyên planned_quantity và bản ghi JobPart gốc để QuotationLine/Invoice đối soát chuẩn:
          // số lượng thực dùng = issued_quantity - returned_quantity
          await tx.jobPart.update({
            where: { id: part.id },
            data: {
              status: 'USED',
              issued_quantity: baseIssued,
              returned_quantity: totalReturned,
            },
          });

          // Nếu nhảy thẳng PLANNED/RESERVED -> COMPLETED (chưa từng xuất kho trước đó), phải trừ on_hand theo usedQty
          if (!wasIssued) {
            await this.deductStockOnIssue(
              tx,
              part,
              usedQty,
              meta?.jobName || `Job #${jobId}`,
              meta?.woNumber || '',
              meta?.userId || 1
            );
          }
        }

        if (returnedQty > 0 && wasIssued && tx.inventoryItem) {
          const invItem =
            part.item ??
            (await tx.inventoryItem.findUnique({ where: { id: part.item_id } }));
          if (invItem) {
            const newOnHand = Number(invItem.on_hand) + returnedQty;
            await tx.inventoryItem.update({
              where: { id: invItem.id },
              data: { on_hand: newOnHand },
            });
            const sourceIssue = tx.stockMovement && typeof tx.stockMovement.findFirst === 'function'
              ? await tx.stockMovement.findFirst({
                  where: { job_part_id: part.id, movement_type: MovementType.ISSUE },
                  orderBy: { id: 'desc' },
                  select: { id: true, unit_cost: true },
                })
              : null;
            if (tx.stockMovement) {
              await tx.stockMovement.create({
                data: {
                  item_id: invItem.id,
                  movement_type: MovementType.RETURN,
                  reference_type: ReferenceType.JOB,
                  reference_id: jobId,
                  ...(sourceIssue ? { source_movement_id: sourceIssue.id } : {}),
                  job_id: jobId,
                  job_part_id: part.id,
                  quantity: returnedQty,
                  unit_cost: sourceIssue?.unit_cost ?? invItem.average_cost ?? 0,
                  balance_after: newOnHand,
                  notes: `Hoàn trả vật tư thừa khi hoàn thành công việc [${meta?.jobName || `Job #${jobId}`}] · Lệnh sửa chữa #${meta?.woNumber || ''}`,
                  created_by_id: meta?.userId || 1,
                },
              });
            }
          }
        }
        if (returnedQty > 0) {
          const partLabel =
            part.item?.part_category?.name || part.item?.sku || `Phụ tùng #${part.item_id}`;
          returnedSummary.push({
            name: partLabel,
            returnedQty,
            reductionAmount: Math.round(returnedQty * (Number(part.unit_price) || 0)),
          });
        }
      } else if (jobStatus === 'IN_PROGRESS' || jobStatus === 'REWORK') {
        if (part.status !== 'USED' && part.status !== 'ISSUED') {
          await this.issueJobPartWithStock(
            tx,
            part,
            meta?.jobName || `Job #${jobId}`,
            meta?.woNumber || '',
            meta?.userId || 1
          );
        }
      } else if (jobStatus === 'PLANNED') {
        const isApprovedOrLater = ['APPROVED', 'IN_PROGRESS', 'BILLING_REQUESTED', 'COMPLETED', 'CLOSED'].includes(
          woStatus || ''
        );
        await tx.jobPart.update({
          where: { id: part.id },
          data: {
            status: isApprovedOrLater ? 'RESERVED' : 'PLANNED',
            issued_quantity: 0,
          },
        });
      }
    }

    if (returnedSummary.length > 0 && meta?.customerId && tx.notification) {
      const totalReduction = returnedSummary.reduce((sum, item) => sum + item.reductionAmount, 0);
      const partNames = returnedSummary.map((r) => `${r.name} (SL hoàn: ${r.returnedQty})`).join(', ');
      const reductionText =
        totalReduction > 0
          ? ` Chi phí hóa đơn thực tế sẽ được giảm trừ ${totalReduction.toLocaleString('vi-VN')} đ so với báo giá ban đầu.`
          : ' Chi phí hóa đơn thực tế sẽ được điều chỉnh giảm tương ứng.';
      await tx.notification.create({
        data: {
          user_id: meta.customerId,
          notification_type: 'GENERAL',
          title: 'Hoàn trả phụ tùng thừa về kho',
          message: `Công việc "${meta.jobName || `Job #${jobId}`}" (${meta.woNumber || ''}) đã hoàn tất và hoàn kho: ${partNames}.${reductionText}`,
          entity_type: meta.woId ? 'WORK_ORDER' : null,
          entity_id: meta.woId ?? null,
        },
      });
    }
  }

  /**
   * Kiểm tra tồn kho đủ trước khi bắt đầu công việc (IN_PROGRESS) hoặc hoàn thành thẳng từ PLANNED (COMPLETED)
   */
  private ensureSufficientPartsStock(
    jobParts: Array<{
      id?: number;
      item_id: number;
      status: string;
      planned_quantity: any;
      item?: {
        sku?: string;
        on_hand: number;
        part_category?: { name?: string } | null;
      } | null;
    }>,
    partsUsage?: Array<{ jobPartId: number; usedQuantity: number }>
  ) {
    const neededByItem = new Map<
      number,
      { name: string; onHand: number; needed: number }
    >();

    for (const part of jobParts) {
      if (part.status === 'ISSUED' || part.status === 'USED' || part.status === 'RETURNED') continue;
      if (!part.item) continue;

      const override = part.id !== undefined ? partsUsage?.find((u) => u.jobPartId === part.id) : undefined;
      const qty = override !== undefined
        ? Number(override.usedQuantity) || 0
        : Number(part.planned_quantity) || 0;
      if (qty <= 0) continue;

      const existing = neededByItem.get(part.item_id);
      const itemName = part.item.part_category?.name || part.item.sku || `#${part.item_id}`;
      if (existing) {
        existing.needed += qty;
      } else {
        neededByItem.set(part.item_id, {
          name: itemName,
          onHand: Number(part.item.on_hand) || 0,
          needed: qty,
        });
      }
    }

    const shortages: string[] = [];
    for (const entry of neededByItem.values()) {
      if (entry.needed > entry.onHand) {
        shortages.push(`${entry.name} (Tồn: ${entry.onHand}, Cần: ${entry.needed})`);
      }
    }

    if (shortages.length > 0) {
      throw new Error(
        `Không thể bắt đầu công việc vì thiếu phụ tùng trong kho: ${shortages.join('; ')}. Cần thông báo bộ phận kho nhập thêm hàng trước khi thi công.`
      );
    }
  }

  /**
   * Cập nhật trạng thái công việc (Job)
   * Trạng thái: PLANNED | IN_PROGRESS | COMPLETED | REWORK | PASSED
   */
  async updateJobStatus(
    workOrderId: number,
    jobId: number,
    status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'REWORK' | 'PASSED',
    partsUsage?: Array<{ jobPartId: number; usedQuantity: number }>
  ) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: { customer: true, vehicle: true, advisor: true }
      });
      if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
      if (['CLOSED', 'CANCELLED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể thay đổi.`);
      }
      if (wo.status !== 'IN_PROGRESS' && wo.status !== 'APPROVED') {
        throw new Error('Chỉ có thể thay đổi trạng thái công việc khi phiếu công việc đã duyệt báo giá (APPROVED) hoặc đang thi công (IN_PROGRESS).');
      }

      // Nếu WorkOrder đang APPROVED và job chuyển sang IN_PROGRESS / COMPLETED -> WorkOrder thành IN_PROGRESS
      let transitionedWo = false;
      if (wo.status === 'APPROVED' && (status === 'IN_PROGRESS' || status === 'COMPLETED')) {
        await tx.workOrder.update({
          where: { id: workOrderId },
          data: { status: 'IN_PROGRESS' },
        });
        transitionedWo = true;
      }

      const job = await tx.job.findUnique({
        where: { id: jobId },
        include: { wo_service: true },
      });

      if (!job || job.wo_service.work_order_id !== workOrderId) {
        throw new Error('Không tìm thấy công việc trên phiếu.');
      }

      const allowedNextStatuses: Record<string, string[]> = {
        PLANNED: ['PLANNED', 'IN_PROGRESS', 'COMPLETED'],
        IN_PROGRESS: ['IN_PROGRESS', 'COMPLETED'],
        COMPLETED: ['COMPLETED', 'REWORK', 'PASSED'],
        REWORK: ['REWORK', 'IN_PROGRESS', 'COMPLETED'],
        PASSED: ['PASSED'],
      };
      const allowed = allowedNextStatuses[job.status] || [job.status];
      if (!allowed.includes(status)) {
        throw new Error(
          `Không thể chuyển trạng thái công việc từ "${job.status}" sang "${status}".`
        );
      }

      if ((status === 'IN_PROGRESS' || status === 'COMPLETED') && (tx as any).jobPart) {
        const jobParts = await (tx as any).jobPart.findMany({
          where: { job_id: jobId },
          include: {
            item: {
              include: {
                part_category: true,
              },
            },
          },
        });
        this.ensureSufficientPartsStock(
          jobParts,
          status === 'COMPLETED' ? partsUsage : undefined
        );
      }

      const updatedJob = await tx.job.update({
        where: { id: jobId },
        data: { status },
        include: {
          job_type: true,
          labours: { include: { employee: true } },
        },
      });

      // Đồng bộ trạng thái của WoService cha dựa hoàn toàn vào các job con
      await this.syncServiceStatusFromJobs(tx, job.wo_service_id);

      // Đồng bộ trạng thái phụ tùng thuộc Job này theo từng giai đoạn trạng thái công việc
      await this.syncJobPartsStatusFromJob(tx, jobId, status, wo.status, {
        jobName: job.name,
        woNumber: wo.wo_number,
        userId: wo.advisor_id || 1,
        customerId: wo.customer_id,
        woId: wo.id,
        partsUsage,
      });

      // Nếu lần đầu WorkOrder chuyển sang IN_PROGRESS, gửi email thông báo khách hàng
      if (transitionedWo && wo.customer?.email) {
        const trackingLink = `${getFrontendBaseUrl()}/customer/tracking`;
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #1e40af; padding: 24px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: bold;">CAR SERVICE CENTER</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Thông Báo Bắt Đầu Thi Công Dịch Vụ</p>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <p>Kính gửi Quý khách <b>${wo.customer?.full_name || 'Khách hàng'}</b>,</p>
              <p>Phiếu công việc <b>${wo.wo_number}</b> cho xe <b>${wo.vehicle.license_plate}</b> (${wo.vehicle.make} ${wo.vehicle.model}) đã chính thức <b>bắt đầu thi công</b> tại xưởng dịch vụ.</p>
              
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 6px 0; color: #1e40af; font-weight: bold;">Trạng thái: Đang thực hiện (In Progress)</p>
                <p style="margin: 0; font-size: 13px; color: #475569;">Cố vấn phụ trách: <b>${wo.advisor?.full_name || 'Tổ kỹ thuật'}</b></p>
              </div>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${trackingLink}" style="display: inline-block; background-color: #1e40af; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: bold;">
                  🔍 Xem Tiến Độ Trực Tuyến
                </a>
              </div>
            </div>
            <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
              Hotline hỗ trợ: 1900 6868 | Email: cskh@carservice.vn<br/>
              Hệ thống Dịch vụ & Chăm sóc Kỹ thuật Ô tô Toàn diện
            </div>
          </div>
        `;

        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'WORK_ORDER_STARTED',
            title: `Xe ${wo.vehicle.license_plate} đã bắt đầu thi công`,
            message: `Phiếu công việc ${wo.wo_number} cho xe ${wo.vehicle.license_plate} đã chính thức bắt đầu thi công tại xưởng.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
            email: wo.customer.email,
            subject: `[Car Service Center] Xe ${wo.vehicle.license_plate} đã bắt đầu thi công dịch vụ`,
            html: emailHtml,
          })
          .catch((err: any) => console.warn('[StartWork Notification Error]', err?.message));
      } else if (transitionedWo) {
        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'WORK_ORDER_STARTED',
            title: `Xe ${wo.vehicle.license_plate} đã bắt đầu thi công`,
            message: `Phiếu công việc ${wo.wo_number} cho xe ${wo.vehicle.license_plate} đã chính thức bắt đầu thi công tại xưởng.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
          })
          .catch((err: any) => console.warn('[StartWork Notification Error]', err?.message));
      }

      return updatedJob;
    });
  }

  /**
   * Bàn giao xuất trả xe khi khách từ chối dịch vụ hoặc hủy lệnh
   * Giải phóng phụ tùng (nếu có giữ chỗ), tạo bản ghi VehicleRelease, cập nhật WorkOrder sang RELEASED
   */
  async cancelAndReleaseWorkOrder(
    workOrderId: number,
    userId: number,
    data: {
      releaseNotes?: string;
      diagnosticFee?: number;
      mileage?: number;
      fuelLevel?: FuelLevel;
    }
  ) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          check_in: true,
          vehicle: true,
          customer: true,
          advisor: true,
          release: true,
          services: {
            include: {
              jobs: {
                include: {
                  parts: true,
                },
              },
            },
          },
        },
      });

      if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
      if (['CLOSED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể thực hiện xuất trả xe.`);
      }

      if (
        wo.check_in?.mileage !== null &&
        wo.check_in?.mileage !== undefined &&
        data.mileage !== undefined &&
        Number(data.mileage) < Number(wo.check_in.mileage)
      ) {
        throw new Error(
          `Số ODO xuất xưởng (${data.mileage} km) không được nhỏ hơn ODO tiếp nhận (${wo.check_in.mileage} km).`
        );
      }

      // 1. Giải phóng toàn bộ phụ tùng giữ chỗ / kế hoạch / đã xuất chưa sử dụng về trạng thái Đã hoàn trả kho (RETURNED)
      for (const svc of wo.services) {
        for (const job of svc.jobs) {
          for (const part of job.parts) {
            if (part.status === 'RESERVED' || part.status === 'PLANNED') {
              await tx.jobPart.update({
                where: { id: part.id },
                data: { status: 'RETURNED', issued_quantity: 0 },
              });
            } else if (part.status === 'ISSUED') {
              const qtyToReturn = Number(part.issued_quantity) || Number(part.planned_quantity) || 0;
              if (qtyToReturn > 0 && tx.inventoryItem) {
                const invItem = await tx.inventoryItem.findUnique({ where: { id: part.item_id } });
                if (invItem) {
                  const newOnHand = Number(invItem.on_hand) + qtyToReturn;
                  await tx.inventoryItem.update({
                    where: { id: invItem.id },
                    data: { on_hand: newOnHand },
                  });
                  const sourceIssue = tx.stockMovement && typeof tx.stockMovement.findFirst === 'function'
                    ? await tx.stockMovement.findFirst({
                        where: { job_part_id: part.id, movement_type: MovementType.ISSUE },
                        orderBy: { id: 'desc' },
                        select: { id: true, unit_cost: true },
                      })
                    : null;
                  if (tx.stockMovement) {
                    await tx.stockMovement.create({
                      data: {
                        item_id: invItem.id,
                        movement_type: MovementType.RETURN,
                        reference_type: ReferenceType.JOB,
                        reference_id: job.id,
                        ...(sourceIssue ? { source_movement_id: sourceIssue.id } : {}),
                        job_id: job.id,
                        job_part_id: part.id,
                        quantity: qtyToReturn,
                        unit_cost: sourceIssue?.unit_cost ?? invItem.average_cost ?? 0,
                        balance_after: newOnHand,
                        notes: `Hoàn trả kho do khách hủy dịch vụ · Lệnh sửa chữa #${wo.wo_number}`,
                        created_by_id: userId,
                      },
                    });
                  }
                }
              }
              await tx.jobPart.update({
                where: { id: part.id },
                data: { status: 'RETURNED', issued_quantity: 0 },
              });
            }
          }
        }
      }

      // 2. Định dạng ghi chú bàn giao
      let notes = data.releaseNotes?.trim() || 'Xuất trả xe cho khách hàng (Khách không làm dịch vụ / từ chối báo giá).';
      if (data.diagnosticFee && data.diagnosticFee > 0) {
        notes += ` [Phí kiểm tra/chẩn đoán: ${data.diagnosticFee.toLocaleString('vi-VN')} đ]`;
      }
      if (data.mileage) {
        notes += ` [ODO lúc trả: ${data.mileage.toLocaleString('vi-VN')} km]`;
      }
      if (data.fuelLevel) {
        notes += ` [Mức xăng lúc trả: ${data.fuelLevel}]`;
      }

      const releaseOdo = data.mileage ? Number(data.mileage) : (wo.check_in?.mileage || null);

      const releaseRecord = await tx.vehicleRelease.upsert({
        where: { work_order_id: workOrderId },
        update: {
          release_notes: notes,
          odometer_at_release: releaseOdo,
          released_by_id: userId,
          released_at: new Date(),
        },
        create: {
          work_order_id: workOrderId,
          release_notes: notes,
          odometer_at_release: releaseOdo,
          released_by_id: userId,
          released_at: new Date(),
        },
      });

      // 3. Cập nhật trạng thái WorkOrder sang RELEASED
      const updatedWo = await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          status: 'RELEASED',
        },
        include: {
          customer: true,
          vehicle: true,
          advisor: true,
          release: true,
        },
      });

      await auditLogService.record(tx, {
        userId,
        module: 'WORK_ORDER',
        action: AuditAction.STATUS_CHANGE,
        entityType: 'WORK_ORDER',
        entityId: workOrderId,
        entityKey: wo.wo_number,
        summary: `Xuất trả xe (hủy dịch vụ) cho ${wo.wo_number}`,
        beforeData: { status: wo.status },
        afterData: { status: 'RELEASED', cancelRelease: true, odometer: releaseOdo },
      });

      // 4. Gửi email xác nhận bàn giao nhận lại xe nếu khách hàng có email
      if (wo.customer?.email) {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #0f766e; padding: 24px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: bold;">CAR SERVICE CENTER</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Xác Nhận Bàn Giao & Xuất Trả Phương Tiện</p>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <p>Kính gửi Quý khách <b>${wo.customer?.full_name || 'Khách hàng'}</b>,</p>
              <p>Trung tâm dịch vụ xin thông báo phương tiện <b>${wo.vehicle.license_plate}</b> (${wo.vehicle.make} ${wo.vehicle.model}) theo phiếu <b>${wo.wo_number}</b> đã hoàn tất thủ tục bàn giao và nhận lại xe.</p>
              
              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 6px 0; color: #15803d; font-weight: bold;">Trạng thái: Đã bàn giao xe (Released)</p>
                <p style="margin: 0 0 4px 0; font-size: 13px; color: #334155;"><b>Biên bản ghi chú:</b> ${notes}</p>
                <p style="margin: 0; font-size: 13px; color: #64748b;">Thời gian bàn giao: ${new Date().toLocaleString('vi-VN')}</p>
              </div>

              <p style="font-size: 13px; color: #64748b;">Chân thành cảm ơn Quý khách đã ghé thăm trung tâm. Hẹn gặp lại Quý khách trong những dịp chăm sóc xe sắp tới!</p>
            </div>
            <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
              Hotline hỗ trợ: 1900 6868 | Email: cskh@carservice.vn
            </div>
          </div>
        `;

        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'VEHICLE_HANDOVER',
            eventKey: 'VEHICLE_READY_HANDOVER',
            title: `Biên bản xuất trả xe ${wo.vehicle.license_plate}`,
            message: `Phương tiện ${wo.vehicle.license_plate} theo phiếu ${wo.wo_number} đã hoàn tất thủ tục bàn giao và xuất trả xe.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
            email: wo.customer.email,
            subject: `[Car Service Center] Biên bản xuất trả xe ${wo.vehicle.license_plate}`,
            html: emailHtml,
            variables: {
              customerName: wo.customer?.full_name || '',
              licensePlate: wo.vehicle.license_plate,
              workOrderCode: wo.wo_number,
            },
          })
          .catch((err: any) => console.warn('[ReleaseVehicle Notification Error]', err?.message));
      } else {
        notificationService
          .notifyAndEmail({
            userId: wo.customer_id,
            type: 'VEHICLE_HANDOVER',
            eventKey: 'VEHICLE_READY_HANDOVER',
            title: `Biên bản xuất trả xe ${wo.vehicle.license_plate}`,
            message: `Phương tiện ${wo.vehicle.license_plate} theo phiếu ${wo.wo_number} đã hoàn tất thủ tục bàn giao và xuất trả xe.`,
            entityType: 'WORK_ORDER',
            entityId: wo.id,
            variables: {
              customerName: wo.customer?.full_name || '',
              licensePlate: wo.vehicle.license_plate,
              workOrderCode: wo.wo_number,
            },
          })
          .catch((err: any) => console.warn('[ReleaseVehicle Notification Error]', err?.message));
      }

      return {
        success: true,
        message: 'Đã hoàn tất xuất trả xe thành công',
        autoClosedWorkOrder: await this.tryAutoClose(tx, workOrderId, userId, null),
        workOrder: updatedWo,
        release: releaseRecord,
      };
    });
  }

  /**
   * Bàn giao xe chuẩn sau khi hoàn thành sửa chữa và thanh toán
   */
  async completeHandover(
    workOrderId: number,
    userId: number,
    data: {
      returnMileage?: number;
      returnFuel?: FuelLevel;
      oldPartsAction?: string;
      carWashCompleted?: boolean;
      belongingsReturned?: boolean;
      notes?: string;
      customerSignature?: string;
      warrantyTerms?: string;
    }
  ) {
    return await prisma.$transaction(async (tx) => {
      const wo = await tx.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          check_in: true,
          vehicle: true,
          customer: true,
          advisor: true,
          release: true,
          invoices: {
            include: { payments: true }
          },
          services: {
            include: {
              jobs: true,
            }
          }
        },
      });

      if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
      if (['CLOSED', 'RELEASED'].includes(wo.status)) {
        throw new Error(`Phiếu công việc đã ở trạng thái ${wo.status}, không thể thực hiện bàn giao lại.`);
      }

      // Financial Gate: Xe phải ở trạng thái FINANCIAL_CLEARED
      if (wo.status !== 'FINANCIAL_CLEARED') {
        throw new Error('Phương tiện chưa hoàn tất quyết toán tài chính (Financial Clearance). Vui lòng hoàn tất thanh toán hóa đơn trước khi bàn giao xe.');
      }

      // Check ODO
      if (
        wo.check_in?.mileage !== null &&
        wo.check_in?.mileage !== undefined &&
        data.returnMileage !== undefined &&
        Number(data.returnMileage) < Number(wo.check_in.mileage)
      ) {
        throw new Error(`Số ODO xuất xưởng (${data.returnMileage} km) không được nhỏ hơn ODO tiếp nhận (${wo.check_in.mileage} km).`);
      }

      const returnMileageVal = data.returnMileage ? Number(data.returnMileage) : (wo.check_in?.mileage || null);

      const structuredNotes = JSON.stringify({
        returnMileage: returnMileageVal,
        returnFuel: data.returnFuel || wo.check_in?.fuel_level || 'HALF',
        oldPartsAction: data.oldPartsAction || 'RETURNED_TO_CUSTOMER',
        carWashCompleted: data.carWashCompleted !== false,
        belongingsReturned: data.belongingsReturned !== false,
        notes: data.notes?.trim() || '',
        customerSignature: data.customerSignature || null,
        warrantyTerms: data.warrantyTerms || 'Bảo hành 06 tháng theo chính sách từng hạng mục dịch vụ và phụ tùng chính hãng.',
        summary: `Bàn giao xe thành công sau sửa chữa. ODO: ${returnMileageVal || 'N/A'} km. Xăng: ${data.returnFuel || 'N/A'}. ${data.notes?.trim() ? `Ghi chú: ${data.notes.trim()}` : ''}`
      });

      const releaseRecord = await tx.vehicleRelease.upsert({
        where: { work_order_id: workOrderId },
        update: {
          release_notes: structuredNotes,
          odometer_at_release: returnMileageVal,
          released_by_id: userId,
          released_at: new Date(),
          confirmed_by_customer_id: wo.customer_id,
          confirmed_at: new Date(),
        },
        create: {
          work_order_id: workOrderId,
          release_notes: structuredNotes,
          odometer_at_release: returnMileageVal,
          released_by_id: userId,
          released_at: new Date(),
          confirmed_by_customer_id: wo.customer_id,
          confirmed_at: new Date(),
        },
      });

      // Cập nhật trạng thái WorkOrder sang RELEASED
      const updatedWo = await tx.workOrder.update({
        where: { id: workOrderId },
        data: {
          status: 'RELEASED',
        },
        include: {
          customer: true,
          vehicle: true,
          advisor: true,
          release: {
            include: {
              released_by: { select: { id: true, full_name: true } }
            }
          },
        },
      });

      await auditLogService.record(tx, {
        userId,
        module: 'WORK_ORDER',
        action: AuditAction.STATUS_CHANGE,
        entityType: 'VEHICLE_RELEASE',
        entityId: workOrderId,
        entityKey: wo.wo_number,
        summary: `Bàn giao xuất xưởng xe ${wo.vehicle.license_plate} (${wo.wo_number})`,
        beforeData: { status: wo.status },
        afterData: { status: 'RELEASED', odometerAtRelease: returnMileageVal },
      });

      // Gửi thông báo In-App + Socket.IO và email xác nhận kèm nội dung nghiệm thu bàn giao xe
      const emailHtml = wo.customer?.email
        ? `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background-color: #047857; padding: 24px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: bold;">CAR SERVICE CENTER</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Biên Bản Nghiệm Thu & Bàn Giao Phương Tiện</p>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <p>Kính gửi Quý khách <b>${wo.customer?.full_name || 'Khách hàng'}</b>,</p>
              <p>Phương tiện <b>${wo.vehicle.license_plate}</b> (${wo.vehicle.make} ${wo.vehicle.model}) theo phiếu <b>#${wo.wo_number}</b> đã hoàn tất thủ tục bàn giao và xuất xưởng thành công.</p>
              
              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 6px 0; color: #15803d; font-weight: bold;">Trạng thái: Bàn giao thành công (RELEASED)</p>
                <p style="margin: 0 0 4px 0; font-size: 13px; color: #334155;"><b>ODO xuất xưởng:</b> ${data.returnMileage ? Number(data.returnMileage).toLocaleString('vi-VN') + ' km' : 'Ghi nhận theo xe'}</p>
                <p style="margin: 0 0 4px 0; font-size: 13px; color: #334155;"><b>Mức xăng:</b> ${data.returnFuel || 'Theo hiện trạng bàn giao'}</p>
                <p style="margin: 0 0 4px 0; font-size: 13px; color: #334155;"><b>Phụ tùng cũ thay ra:</b> ${data.oldPartsAction === 'DISPOSED_BY_GARAGE' ? 'Gửi xưởng tiêu hủy an toàn' : 'Đã bàn giao lại cho khách mang về'}</p>
                <p style="margin: 0; font-size: 13px; color: #64748b;">Thời gian bàn giao: ${new Date().toLocaleString('vi-VN')}</p>
              </div>

              <p style="font-size: 13px; color: #64748b;">Quý khách có thể xem và tải Biên bản bàn giao điện tử (PDF) bất kỳ lúc nào trên ứng dụng hoặc cổng thông tin khách hàng.</p>
            </div>
            <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
              Hotline hỗ trợ: 1900 8888 | Cảm ơn Quý khách đã đồng hành cùng trung tâm!
            </div>
          </div>
        `
        : undefined;

      notificationService
        .notifyAndEmail({
          userId: wo.customer_id,
          type: 'VEHICLE_HANDOVER',
          eventKey: 'VEHICLE_READY_HANDOVER',
          title: `Bàn giao xe ${wo.vehicle.license_plate} thành công`,
          message: `Phương tiện ${wo.vehicle.license_plate} (${wo.vehicle.make} ${wo.vehicle.model}) đã hoàn tất bàn giao xuất xưởng. Chân thành cảm ơn Quý khách!`,
          entityType: 'WORK_ORDER',
          entityId: wo.id,
          email: wo.customer?.email || undefined,
          subject: `[Car Service Center] Biên bản bàn giao xuất xưởng xe ${wo.vehicle.license_plate}`,
          html: emailHtml,
          variables: {
            customerName: wo.customer?.full_name || '',
            licensePlate: wo.vehicle.license_plate,
            workOrderCode: wo.wo_number,
          },
        })
        .catch((err: any) => console.warn('[ReleaseVehicle Notification Error]', err?.message));

      // Tự động đóng hồ sơ sau khi bàn giao thành công (nếu bật cấu hình)
      const finalWo = await this.tryAutoClose(tx, workOrderId, userId, updatedWo);

      return {
        success: true,
        message: 'Đã hoàn tất bàn giao phương tiện thành công',
        workOrder: finalWo,
        release: releaseRecord,
      };
    });
  }

  // ==========================================
  // ĐÓNG HỒ SƠ PHIẾU CÔNG VIỆC (CLOSURE GATE)
  // ==========================================

  /**
   * Kiểm tra điều kiện & đóng hồ sơ trong transaction.
   * Business Rules:
   * 1. WO phải ở trạng thái RELEASED và có VehicleRelease
   * 2. Không còn Job IN_PROGRESS / REWORK
   * 3. Không còn phụ tùng đang giữ chỗ (RESERVED)
   * 4. Nếu có hóa đơn hợp lệ (không CANCELLED): tất cả phải PAID (nhánh cancel-release không có hóa đơn → bỏ qua)
   */
  async closeWorkOrderInTx(
    tx: any,
    workOrderId: number,
    userId: number,
    closeType: WoCloseType,
    notes?: string
  ) {
    const wo = await tx.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        release: true,
        vehicle: true,
        invoices: { select: { status: true } },
        services: { include: { jobs: { include: { parts: { select: { status: true } } } } } },
      },
    });

    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    if (!isValidWorkOrderTransition(wo.status, 'CLOSED')) {
      throw new Error(`Chỉ có thể đóng hồ sơ khi xe đã bàn giao (RELEASED). Trạng thái hiện tại: ${wo.status}.`);
    }
    if (!wo.release) throw new Error('Phiếu công việc chưa có biên bản bàn giao xe.');

    const jobs = wo.services.flatMap((s: any) => s.jobs);
    const runningJobs = jobs.filter((j: any) => ['IN_PROGRESS', 'REWORK'].includes(j.status));
    if (runningJobs.length > 0) {
      throw new Error(`Còn ${runningJobs.length} công việc đang thực hiện. Không thể đóng hồ sơ.`);
    }
    const reservedParts = jobs.flatMap((j: any) => j.parts).filter((p: any) => p.status === 'RESERVED');
    if (reservedParts.length > 0) {
      throw new Error(`Còn ${reservedParts.length} phụ tùng đang giữ chỗ. Vui lòng giải phóng trước khi đóng hồ sơ.`);
    }

    const validInvoices = wo.invoices.filter((i: any) => i.status !== 'CANCELLED');
    if (validInvoices.some((i: any) => i.status !== 'PAID')) {
      throw new Error('Hóa đơn chưa được thanh toán đầy đủ. Không thể đóng hồ sơ.');
    }

    const closed = await tx.workOrder.update({
      where: { id: workOrderId },
      data: {
        status: 'CLOSED',
        closed_at: new Date(),
        closed_by_id: userId,
        close_type: closeType,
        close_notes: notes?.trim() || null,
      },
      include: {
        customer: true,
        vehicle: true,
        advisor: true,
        closed_by: { select: { id: true, full_name: true } },
        release: { include: { released_by: { select: { id: true, full_name: true } } } },
      },
    });

    await tx.notification.create({
      data: {
        user_id: wo.customer_id,
        notification_type: 'GENERAL',
        title: `Hồ sơ ${wo.wo_number} đã được đóng`,
        message: `Hồ sơ sửa chữa xe ${wo.vehicle.license_plate} đã hoàn tất và được lưu vào Lịch sử sửa chữa.`,
        entity_type: 'WORK_ORDER',
        entity_id: workOrderId,
      },
    });

    await auditLogService.record(tx, {
      userId,
      module: 'WORK_ORDER',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'WORK_ORDER',
      entityId: workOrderId,
      entityKey: wo.wo_number,
      summary: `Đóng hồ sơ Work Order ${wo.wo_number} (${closeType})`,
      beforeData: { status: wo.status },
      afterData: { status: 'CLOSED', closeType },
    });

    return closed;
  }

  /**
   * Đóng hồ sơ thủ công (SA / ADMIN)
   */
  async closeWorkOrder(workOrderId: number, userId: number, notes?: string) {
    return prisma.$transaction((tx) =>
      this.closeWorkOrderInTx(tx, workOrderId, userId, 'MANUAL', notes)
    );
  }

  /**
   * Thử tự động đóng hồ sơ sau bàn giao. Gate thất bại → giữ RELEASED, không rollback bàn giao.
   */
  private async tryAutoClose(tx: any, workOrderId: number, userId: number, fallback: any) {
    if (!WO_AUTO_CLOSE_ON_HANDOVER) return fallback;
    try {
      // Gate chỉ ném lỗi nghiệp vụ trước khi ghi DB → transaction bàn giao không bị ảnh hưởng
      return await this.closeWorkOrderInTx(tx, workOrderId, userId, 'AUTO', 'Tự động đóng sau bàn giao xe');
    } catch (err: any) {
      console.warn(`[AutoClose WO ${workOrderId}] Bỏ qua: ${err?.message}`);
      return fallback;
    }
  }

  // ==========================================
  // LỊCH SỬ SỬA CHỮA DÀNH CHO KHÁCH HÀNG
  // ==========================================

  async getMyRepairHistory(
    userId: number,
    filters: { vehicleId?: number; from?: Date; to?: Date; page?: number; limit?: number }
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 10));
    const dateFilter =
      filters.from || filters.to
        ? { updated_at: { ...(filters.from && { gte: filters.from }), ...(filters.to && { lte: filters.to }) } }
        : {};

    const where: any = {
      customer_id: userId,
      status: { in: CUSTOMER_HISTORY_STATUSES },
      ...(filters.vehicleId && { vehicle_id: filters.vehicleId }),
      ...dateFilter,
    };

    const [items, total] = await Promise.all([
      prisma.workOrder.findMany({
        where,
        orderBy: [{ closed_at: 'desc' }, { updated_at: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          vehicle: { select: { id: true, license_plate: true, make: true, model: true, year: true, color: true } },
          advisor: { select: { id: true, full_name: true } },
          check_in: { select: { mileage: true, complaint: true } },
          release: { select: { released_at: true, release_notes: true } },
          services: { select: { id: true, name: true, status: true }, orderBy: { sort_order: 'asc' } },
          invoices: {
            where: { status: { not: 'CANCELLED' } },
            orderBy: { created_at: 'desc' },
            take: 1,
            select: { id: true, invoice_number: true, status: true, total_amount: true },
          },
        },
      }),
      prisma.workOrder.count({ where }),
    ]);

    return {
      items: items.map((wo) => {
        let releaseInfo: any = {};
        try {
          releaseInfo = wo.release?.release_notes ? JSON.parse(wo.release.release_notes) : {};
        } catch {
          releaseInfo = {};
        }

        let cleanComplaint: string | null = null;
        if (wo.check_in?.complaint) {
          try {
            const parsed = JSON.parse(wo.check_in.complaint);
            if (typeof parsed === 'object' && parsed !== null) {
              const parts: string[] = [];
              if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
                const validTags = parsed.tags.filter((t: any) => typeof t === 'string' && t.trim().length > 0);
                if (validTags.length > 0) parts.push(validTags.join(', '));
              }
              if (typeof parsed.notes === 'string' && parsed.notes.trim()) {
                parts.push(parsed.notes.trim());
              }
              cleanComplaint = parts.join(' - ') || null;
            } else {
              cleanComplaint = String(parsed).trim() || null;
            }
          } catch {
            cleanComplaint = wo.check_in.complaint;
          }
        }

        return {
          id: wo.id,
          woNumber: wo.wo_number,
          status: wo.status,
          createdAt: wo.created_at,
          closedAt: wo.closed_at,
          releasedAt: wo.release?.released_at ?? null,
          vehicle: wo.vehicle,
          advisor: wo.advisor,
          complaint: cleanComplaint,
          mileageIn: wo.check_in?.mileage ?? null,
          mileageOut: releaseInfo.returnMileage ?? null,
          warrantyTerms: releaseInfo.warrantyTerms ?? null,
          services: wo.services,
          invoice: wo.invoices[0] ?? null,
          hasHandoverPdf: !!wo.release && wo.status !== 'CANCELLED',
        };
      }),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getMyRepairHistoryDetail(id: number, userId: number) {
    const wo = await prisma.workOrder.findFirst({
      where: { id, customer_id: userId, status: { in: CUSTOMER_HISTORY_STATUSES } },
      select: { id: true },
    });
    if (!wo) throw new Error('Không tìm thấy hồ sơ sửa chữa.');
    return this.getMyTrackingOrderDetail(id, userId);
  }

  /**
   * Xuất file PDF Biên bản nghiệm thu & bàn giao xe
   */
  async getHandoverPdf(workOrderId: number) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        check_in: true,
        vehicle: true,
        customer: true,
        advisor: true,
        release: true,
        services: true,
      },
    });

    if (!wo) throw new Error('Không tìm thấy phiếu công việc.');
    if (!wo.release) throw new Error('Phiếu công việc chưa có biên bản bàn giao xe.');

    let parsedNotes: any = {};
    try {
      if (wo.release.release_notes?.startsWith('{')) {
        parsedNotes = JSON.parse(wo.release.release_notes);
      } else {
        parsedNotes = { notes: wo.release.release_notes };
      }
    } catch {
      parsedNotes = { notes: wo.release.release_notes };
    }

    const pdfBuffer = await generateHandoverPdfBuffer({
      woNumber: wo.wo_number,
      releaseDate: wo.release.released_at,
      customerName: wo.customer.full_name,
      customerPhone: wo.customer.phone || undefined,
      customerEmail: wo.customer.email || undefined,
      licensePlate: wo.vehicle.license_plate,
      vehicleName: `${wo.vehicle.make} ${wo.vehicle.model}`,
      color: wo.vehicle.color || undefined,
      checkinMileage: wo.check_in?.mileage || undefined,
      releaseMileage: parsedNotes.returnMileage || wo.check_in?.mileage || undefined,
      checkinFuel: wo.check_in?.fuel_level || undefined,
      releaseFuel: parsedNotes.returnFuel || wo.check_in?.fuel_level || undefined,
      belongingsReturned: parsedNotes.belongingsReturned,
      carWashCompleted: parsedNotes.carWashCompleted,
      oldPartsAction: parsedNotes.oldPartsAction,
      advisorName: wo.advisor?.full_name || undefined,
      notes: parsedNotes.notes,
      completedServices: wo.services.map((s) => ({
        name: s.name,
        status: s.status,
      })),
      warrantyNotes: parsedNotes.warrantyTerms,
      customerSignature: parsedNotes.customerSignature,
    });

    return {
      buffer: pdfBuffer,
      filename: `Bien_Ban_Ban_Giao_${wo.wo_number}.pdf`,
    };
  }

}
