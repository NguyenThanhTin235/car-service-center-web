import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { Prisma, VehicleSize } from '@prisma/client';
import prisma from '../utils/prisma';

export interface CreateCustomerDto {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  vehicles?: Array<{
    id?: number;
    licensePlate: string;
    make: string;
    model: string;
    year?: number;
    color?: string;
    vehicleSize: VehicleSize | string; // Using string/enum
  }>;
}

export interface UpdateCustomerDto {
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
  vehicles?: Array<{
    id?: number;
    licensePlate: string;
    make: string;
    model: string;
    year?: number;
    color?: string;
    vehicleSize: VehicleSize | string;
  }>;
}

export class CustomerService {
  /**
   * Lấy danh sách khách hàng (tìm kiếm theo tên, sđt, biển số)
   */
  async getCustomers(searchQuery?: string, page: number = 1, limit: number = 10, status: 'active' | 'deleted' | 'all' = 'active') {
    let whereClause: Prisma.UserWhereInput = {
      roles: {
        some: {
          role: {
            name: 'CUSTOMER',
          },
        },
      },
    };

    if (status === 'active') {
      whereClause.is_active = true;
    } else if (status === 'deleted') {
      whereClause.is_active = false;
    }

    if (searchQuery) {
      whereClause = {
        ...whereClause,
        OR: [
          { full_name: { contains: searchQuery } },
          { phone: { contains: searchQuery } },
          { email: { contains: searchQuery } },
          {
            vehicles: {
              some: {
                license_plate: { contains: searchQuery },
              },
            },
          },
        ],
      };
    }

    const skip = (page - 1) * limit;

    const [totalRecords, customers] = await Promise.all([
      prisma.user.count({ where: whereClause }),
      prisma.user.findMany({
        where: whereClause,
        skip: skip,
        take: limit,
        include: {
          vehicles: true,
          work_orders: {
            orderBy: { created_at: 'desc' },
            select: {
              id: true,
              status: true,
              created_at: true,
              services: {
                orderBy: { sort_order: 'asc' },
                take: 1,
                select: { name: true },
              },
              invoices: {
                where: { status: 'PAID' },
                select: { total_amount: true },
              },
            },
          },
        },
        orderBy: {
          created_at: 'desc',
        },
      })
    ]);

    const completedStatuses = new Set(['FINANCIAL_CLEARED', 'RELEASED', 'CLOSED']);

    const data = customers.map((c) => {
      const workOrders = Array.isArray(c.work_orders) ? c.work_orders : [];
      const totalVisits = workOrders.filter((wo) => completedStatuses.has(wo.status)).length;
      const totalSpent = workOrders.reduce(
        (sum: number, wo) =>
          sum +
          (Array.isArray(wo.invoices)
            ? wo.invoices.reduce((invSum: number, inv) => invSum + Number(inv.total_amount), 0)
            : 0),
        0
      );
      const latestWo = workOrders[0] ?? null;

      return {
        id: c.id,
        fullName: c.full_name,
        phone: c.phone,
        email: c.email,
        address: c.address,
        isActive: c.is_active,
        vehicles: c.vehicles.map((v) => ({
          id: v.id,
          licensePlate: v.license_plate,
          make: v.make,
          model: v.model,
          year: v.year,
          color: v.color,
          vehicleSize: v.vehicle_size,
        })),
        stats: {
          totalVisits,
          totalSpent,
          lastVisitDate: latestWo?.created_at ?? null,
          lastService: latestWo?.services?.[0]?.name ?? null,
        },
      };
    });

    return {
      data,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
        currentPage: page,
        limit
      }
    };
  }

  /**
   * Thêm khách hàng mới
   */
  async createCustomer(data: CreateCustomerDto) {
    // 1. Kiểm tra SĐT hoặc Email đã tồn tại chưa
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: data.phone },
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
    });

    if (existingUser) {
      if (existingUser.phone === data.phone) {
        throw new Error('Số điện thoại đã tồn tại trong hệ thống.');
      }
      if (existingUser.email === data.email) {
        throw new Error('Email đã tồn tại trong hệ thống.');
      }
    }

    // Cryptographically random placeholder password for walk-in customer (must use OTP/reset-password to activate online login)
    // Replaced inline require with top-level imports
    const hashedPassword = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);

    const newUser = await prisma.$transaction(async (tx) => {
      // Create user with CUSTOMER role
      const user = await tx.user.create({
        data: {
          full_name: data.fullName,
          phone: data.phone,
          email: data.email || `${data.phone}@placeholder.com`, // Email is unique, needs fallback
          password_hash: hashedPassword,
          address: data.address,
          roles: {
            create: {
              role: {
                connect: { name: 'CUSTOMER' },
              },
            },
          },
        },
      });

      // Create vehicles
      if (data.vehicles && data.vehicles.length > 0) {
        for (const v of data.vehicles) {
          if (!v.licensePlate) continue;
          
          // Check if license plate exists
          const existingVehicle = await tx.vehicle.findUnique({
            where: { license_plate: v.licensePlate },
          });

          if (existingVehicle) {
            throw new Error(`Biển số xe ${v.licensePlate} đã tồn tại.`);
          }

          await tx.vehicle.create({
            data: {
              customer_id: user.id,
              license_plate: v.licensePlate,
              make: v.make,
              model: v.model,
              year: v.year,
              color: v.color,
              vehicle_size: (v.vehicleSize as VehicleSize) || 'MEDIUM',
            },
          });
        }
      }

      return user;
    });

    return newUser;
  }

  /**
   * Cập nhật thông tin khách hàng
   */
  async updateCustomer(id: number, data: UpdateCustomerDto) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('Không tìm thấy khách hàng.');

    // Check unique constraints if phone/email are changed
    if (data.phone && data.phone !== user.phone) {
      const existPhone = await prisma.user.findUnique({ where: { phone: data.phone } });
      if (existPhone) throw new Error('Số điện thoại đã tồn tại.');
    }
    
    if (data.email && data.email !== user.email) {
      const existEmail = await prisma.user.findUnique({ where: { email: data.email } });
      if (existEmail) throw new Error('Email đã tồn tại.');
    }

    return prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: {
          full_name: data.fullName !== undefined ? data.fullName : undefined,
          phone: data.phone !== undefined ? data.phone : undefined,
          email: (data.email !== undefined && data.email !== "") ? data.email : (data.email === "" ? `${data.phone || user.phone}@placeholder.com` : undefined),
          address: data.address !== undefined ? data.address : undefined,
        },
      });

      // Handle vehicles if provided
      if (data.vehicles) {
        // Find existing vehicles to handle deletion
        const existingVehicles = await tx.vehicle.findMany({ where: { customer_id: id } });
        const existingVehicleIds = existingVehicles.map(v => v.id);
        const incomingVehicleIds = data.vehicles.map(v => v.id).filter(vId => vId !== undefined) as number[];
        
        const vehiclesToDelete = existingVehicleIds.filter(vId => !incomingVehicleIds.includes(vId));
        if (vehiclesToDelete.length > 0) {
          // Check for dependencies
          const linkedWorkOrders = await tx.workOrder.count({ where: { vehicle_id: { in: vehiclesToDelete } } });
          const linkedAppointments = await tx.appointment.count({ where: { vehicle_id: { in: vehiclesToDelete } } });
          const linkedIntakes = await tx.intakeRecord.count({ where: { vehicle_id: { in: vehiclesToDelete } } });

          if (linkedWorkOrders > 0 || linkedAppointments > 0 || linkedIntakes > 0) {
            throw new Error('Không thể xóa phương tiện vì đã có lịch hẹn hoặc hồ sơ sửa chữa liên kết. Vui lòng không xóa xe này để đảm bảo toàn vẹn dữ liệu.');
          }

          await tx.vehicle.deleteMany({
            where: { id: { in: vehiclesToDelete } }
          });
        }

        for (const v of data.vehicles) {
          if (!v.licensePlate) continue;
          
          if (v.id) {
            // Update existing vehicle
            await tx.vehicle.update({
              where: { id: v.id },
              data: {
                make: v.make,
                model: v.model,
                color: v.color,
                // license_plate updates usually restricted, but if needed we can add it
              },
            });
          } else {
            // Check uniqueness before create
            const existingVehicle = await tx.vehicle.findUnique({
              where: { license_plate: v.licensePlate },
            });
            if (existingVehicle) {
              throw new Error(`Biển số xe ${v.licensePlate} đã tồn tại.`);
            }

            // Add new vehicle for existing customer
            await tx.vehicle.create({
              data: {
                customer_id: id,
                license_plate: v.licensePlate,
                make: v.make,
                model: v.model,
                year: v.year,
                color: v.color,
                vehicle_size: (v.vehicleSize as VehicleSize) || 'MEDIUM',
              },
            });
          }
        }
      }

      return updatedUser;
    });
  }

  /**
   * Xóa mềm khách hàng (UC-25)
   */
  async softDeleteCustomer(id: number) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('Không tìm thấy khách hàng.');
    if (!user.is_active) throw new Error('Khách hàng này đã bị xóa hoặc vô hiệu hóa từ trước.');

    // 1. Kiểm tra Work Order chưa hoàn thành
    const activeWO = await prisma.workOrder.findFirst({
      where: {
        customer_id: id,
        status: {
          notIn: ['CLOSED', 'CANCELLED']
        }
      }
    });
    if (activeWO) {
      throw new Error(`Không thể xóa do khách hàng đang có phiếu công việc chưa hoàn thành (Mã: ${activeWO.wo_number}).`);
    }

    // 2. Kiểm tra Invoice chưa thanh toán
    const pendingInvoice = await prisma.invoice.findFirst({
      where: {
        work_order: { customer_id: id },
        status: {
          in: ['DRAFT', 'ISSUED']
        }
      }
    });
    if (pendingInvoice) {
      throw new Error(`Không thể xóa do khách hàng đang có hóa đơn chưa thanh toán (Mã: ${pendingInvoice.invoice_number}).`);
    }

    // 3. Kiểm tra Appointment (Lịch hẹn) đang mở
    const activeAppointment = await prisma.appointment.findFirst({
      where: {
        customer_id: id,
        status: {
          in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'ARRIVED']
        }
      }
    });
    if (activeAppointment) {
      throw new Error('Không thể xóa do khách hàng đang có lịch hẹn chưa xử lý.');
    }

    // Nếu không vướng ràng buộc, thực hiện xóa mềm (chuyển is_active = false)
    return await prisma.user.update({
      where: { id },
      data: { is_active: false }
    });
  }

  /**
   * Khôi phục khách hàng đã xóa mềm
   */
  async restoreCustomer(id: number) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('Không tìm thấy khách hàng.');
    if (user.is_active) throw new Error('Khách hàng này đang hoạt động.');

    return await prisma.user.update({
      where: { id },
      data: { is_active: true }
    });
  }

  /**
   * Xóa vĩnh viễn khách hàng (Chỉ dành cho khách hàng chưa có bất kỳ dữ liệu liên kết nào)
   */
  async hardDeleteCustomer(id: number) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new Error('Không tìm thấy khách hàng.');

    // Xóa vĩnh viễn thì phải xóa Role của user trước, sau đó xóa Vehicle, rồi mới xóa User.
    // Dùng transaction để đảm bảo toàn vẹn.
    return await prisma.$transaction(async (tx) => {
      // Xóa xe của khách hàng
      await tx.vehicle.deleteMany({ where: { customer_id: id } });
      
      // Xóa roles của khách hàng
      await tx.userRole.deleteMany({ where: { user_id: id } });

      // Xóa user
      return await tx.user.delete({ where: { id } });
    }).catch((_error) => {
      throw new Error('Không thể xóa vĩnh viễn khách hàng vì có dữ liệu liên quan (hóa đơn, lịch hẹn...).');
    });
  }

  /**
   * Lấy lịch sử dịch vụ tại xưởng (Work Orders) của khách hàng trong 1 query duy nhất (tránh N+1)
   */
  async getCustomerServiceHistory(customerId: number) {
    if (!customerId || Number.isNaN(customerId)) {
      throw new Error('ID khách hàng không hợp lệ');
    }

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true },
    });

    if (!customer) {
      throw new Error('Không tìm thấy khách hàng');
    }

    const workOrders = await prisma.workOrder.findMany({
      where: { customer_id: customerId },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        wo_number: true,
        status: true,
        order_type: true,
        created_at: true,
        closed_at: true,
        vehicle: {
          select: {
            id: true,
            license_plate: true,
            make: true,
            model: true,
            year: true,
          },
        },
        advisor: {
          select: {
            id: true,
            full_name: true,
          },
        },
        check_in: {
          select: {
            mileage: true,
          },
        },
        services: {
          orderBy: { sort_order: 'asc' },
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        invoices: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { created_at: 'desc' },
          take: 1,
          select: {
            id: true,
            invoice_number: true,
            status: true,
            total_amount: true,
            paid_at: true,
          },
        },
      },
    });

    const completedStatuses = new Set(['FINANCIAL_CLEARED', 'RELEASED', 'CLOSED']);

    const records = workOrders.map((wo) => {
      const latestInvoice = wo.invoices[0] ?? null;
      return {
        id: wo.id,
        woNumber: wo.wo_number,
        status: wo.status,
        orderType: wo.order_type,
        createdAt: wo.created_at,
        closedAt: wo.closed_at,
        mileage: wo.check_in?.mileage ?? null,
        vehicle: wo.vehicle
          ? {
              id: wo.vehicle.id,
              licensePlate: wo.vehicle.license_plate,
              make: wo.vehicle.make,
              model: wo.vehicle.model,
              year: wo.vehicle.year,
            }
          : null,
        advisor: wo.advisor
          ? {
              id: wo.advisor.id,
              fullName: wo.advisor.full_name,
            }
          : null,
        services: wo.services.map((svc) => ({
          id: svc.id,
          name: svc.name,
          status: svc.status,
        })),
        invoice: latestInvoice
          ? {
              id: latestInvoice.id,
              invoiceNumber: latestInvoice.invoice_number,
              status: latestInvoice.status,
              totalAmount: Number(latestInvoice.total_amount),
              paidAt: latestInvoice.paid_at,
            }
          : null,
      };
    });

    const totalVisits = records.filter((r) => completedStatuses.has(r.status)).length;
    const totalSpent = records.reduce(
      (sum, r) => (r.invoice?.status === 'PAID' ? sum + r.invoice.totalAmount : sum),
      0
    );

    return {
      summary: {
        totalOrders: records.length,
        totalVisits,
        totalSpent,
      },
      records,
    };
  }

  /**
   * Thêm nhanh phương tiện cho khách hàng (dùng từ modal đặt lịch của Staff)
   */
  async addVehicleToCustomer(
    customerId: number,
    dto: {
      licensePlate: string;
      make: string;
      model: string;
      year?: number;
      color?: string;
      vehicleSize?: VehicleSize;
    }
  ) {
    if (!customerId || Number.isNaN(customerId)) {
      throw new Error('ID khách hàng không hợp lệ');
    }

    const plate = dto.licensePlate?.trim().toUpperCase();
    const make = dto.make?.trim();
    const model = dto.model?.trim();

    if (!plate || !make || !model) {
      throw new Error('Vui lòng nhập đầy đủ Biển số xe, Hãng xe và Dòng xe.');
    }

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true },
    });
    if (!customer) {
      throw new Error('Không tìm thấy khách hàng.');
    }

    const existingPlate = await prisma.vehicle.findUnique({
      where: { license_plate: plate },
    });
    if (existingPlate) {
      throw new Error(`Biển số xe ${plate} đã tồn tại trong hệ thống.`);
    }

    const created = await prisma.vehicle.create({
      data: {
        customer_id: customerId,
        license_plate: plate,
        make,
        model,
        year: dto.year ?? null,
        color: dto.color?.trim() || null,
        vehicle_size: dto.vehicleSize || 'MEDIUM',
      },
    });

    return {
      id: created.id,
      licensePlate: created.license_plate,
      make: created.make,
      model: created.model,
      year: created.year,
      color: created.color,
      vehicleSize: created.vehicle_size,
    };
  }
}

