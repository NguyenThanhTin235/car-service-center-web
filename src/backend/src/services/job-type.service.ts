import prisma from '../utils/prisma';
import { auditLogService } from './audit-log.service';
import { AuditAction, AuditStatus } from '@prisma/client';

export interface CreateJobTypeDto {
  name: string;
  description?: string;
}

export interface UpdateJobTypeDto {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export class JobTypeService {
  /**
   * UC-63: Lấy danh sách loại công việc
   */
  async getJobTypes(search?: string, page = 1, limit = 10, all = false, isActive?: boolean) {
    const where: { name?: { contains: string }; is_active?: boolean } = {};
    if (search) where.name = { contains: search };
    if (isActive !== undefined) where.is_active = isActive;

    const skip = all ? undefined : (page - 1) * limit;
    const take = all ? undefined : limit;

    const [totalRecords, jobTypes] = await Promise.all([
      prisma.jobType.count({ where }),
      prisma.jobType.findMany({
        where,
        skip,
        take,
        orderBy: { id: 'asc' },
      }),
    ]);

    const data = jobTypes.map((j) => ({
      id: j.id,
      name: j.name,
      description: j.description,
      isActive: j.is_active,
    }));

    return {
      data,
      pagination: {
        totalRecords,
        totalPages: all ? 1 : Math.ceil(totalRecords / (limit || 10)),
        currentPage: page,
        limit: all ? totalRecords : limit,
      },
    };
  }

  /**
   * UC-62: Tạo loại công việc
   */
  async createJobType(data: CreateJobTypeDto) {
    const existing = await prisma.jobType.findFirst({ where: { name: data.name } });
    if (existing) throw new Error('Tên loại công việc đã tồn tại.');

    const created = await prisma.jobType.create({
      data: {
        name: data.name,
        description: data.description,
      },
    });
    await auditLogService.recordSafe({
      module: 'CATALOG_SERVICE',
      action: AuditAction.CREATE,
      entityType: 'JOB_TYPE',
      entityId: created.id,
      entityKey: created.name,
      status: AuditStatus.SUCCESS,
      summary: `Tạo loại công việc "${created.name}"`,
      afterData: { id: created.id, name: created.name },
    });
    return created;
  }

  /**
   * UC-64: Cập nhật loại công việc
   */
  async updateJobType(id: number, data: UpdateJobTypeDto) {
    const existing = await prisma.jobType.findUnique({ where: { id } });
    if (!existing) throw new Error('Không tìm thấy loại công việc.');

    if (data.name && data.name !== existing.name) {
      const dup = await prisma.jobType.findFirst({ where: { name: data.name } });
      if (dup) throw new Error('Tên loại công việc đã tồn tại.');
    }

    const updated = await prisma.jobType.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        is_active: data.isActive,
      },
    });
    await auditLogService.recordSafe({
      module: 'CATALOG_SERVICE',
      action: AuditAction.UPDATE,
      entityType: 'JOB_TYPE',
      entityId: updated.id,
      entityKey: updated.name,
      status: AuditStatus.SUCCESS,
      summary: `Cập nhật loại công việc "${updated.name}"`,
      beforeData: { name: existing.name, isActive: existing.is_active },
      afterData: { name: updated.name, isActive: updated.is_active },
    });
    return updated;
  }

  /**
   * UC-65: Toggle active/inactive loại công việc
   */
  async toggleJobType(id: number) {
    const existing = await prisma.jobType.findUnique({ where: { id } });
    if (!existing) throw new Error('Không tìm thấy loại công việc.');

    await prisma.jobType.update({
      where: { id },
      data: { is_active: !existing.is_active },
    });
    await auditLogService.recordSafe({
      module: 'CATALOG_SERVICE',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'JOB_TYPE',
      entityId: id,
      entityKey: existing.name,
      status: AuditStatus.SUCCESS,
      summary: `${!existing.is_active ? 'Kích hoạt' : 'Vô hiệu hóa'} loại công việc "${existing.name}"`,
      beforeData: { isActive: existing.is_active },
      afterData: { isActive: !existing.is_active },
    });
    return { isActive: !existing.is_active };
  }

  /**
   * UC-69: Xóa loại công việc
   * - Hard delete nếu chưa có ràng buộc (templates, jobs, job_labours)
   * - Từ chối xóa nếu đã có dữ liệu liên quan
   */
  async deleteJobType(id: number) {
    const existing = await prisma.jobType.findUnique({ where: { id } });
    if (!existing) throw new Error('Không tìm thấy loại công việc.');

    const [templatesCount, jobsCount, laboursCount] = await Promise.all([
      prisma.jobTemplate.count({ where: { job_type_id: id } }),
      prisma.job.count({ where: { job_type_id: id } }),
      prisma.jobLabour.count({ where: { job_type_id: id } }),
    ]);

    const totalRefs = templatesCount + jobsCount + laboursCount;
    if (totalRefs > 0) {
      const parts: string[] = [];
      if (templatesCount > 0) parts.push(`${templatesCount} mẫu công việc`);
      if (jobsCount > 0) parts.push(`${jobsCount} công việc thực tế`);
      if (laboursCount > 0) parts.push(`${laboursCount} bản ghi nhân công`);
      throw new Error(
        `Không thể xóa loại công việc "${existing.name}" vì đang được sử dụng bởi: ${parts.join(', ')}.`
      );
    }

    await prisma.jobType.delete({ where: { id } });
    await auditLogService.recordSafe({
      module: 'CATALOG_SERVICE',
      action: AuditAction.DELETE,
      entityType: 'JOB_TYPE',
      entityId: id,
      entityKey: existing.name,
      status: AuditStatus.SUCCESS,
      summary: `Xóa loại công việc "${existing.name}"`,
      beforeData: { id, name: existing.name },
    });
    return { deleted: true };
  }
}
