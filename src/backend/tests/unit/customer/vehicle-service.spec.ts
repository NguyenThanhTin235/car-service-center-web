import { describe, it, expect, vi, beforeEach } from 'vitest';

const prismaMock = vi.hoisted(() => {
  const mock: any = {
    vehicle: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    workOrder: {
      findFirst: vi.fn(),
      count: vi.fn(),
    },
    appointment: {
      count: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    appointmentService: {
      deleteMany: vi.fn(),
    },
    intakeRecord: {
      count: vi.fn(),
    },
  };
  mock.$transaction = vi.fn(async (cb: (tx: any) => Promise<any>) => cb(mock));
  return mock;
});

const notificationMock = vi.hoisted(() => ({
  sendInApp: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../../src/utils/prisma', () => ({
  default: prismaMock,
}));

vi.mock('../../../src/services/notification.service', () => ({
  notificationService: notificationMock,
}));

import { VehicleService } from '../../../src/services/vehicle.service';

describe('VehicleService — createVehicle notification', () => {
  const service = new VehicleService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("[AT-UT-279][UC-07] creates vehicle and sends in-app notification to the customer", async () => {
    prismaMock.vehicle.findUnique.mockResolvedValue(null);
    prismaMock.vehicle.create.mockResolvedValue({
      id: 42,
      customer_id: 10,
      license_plate: '51A-999.99',
      make: 'Honda',
      model: 'CR-V',
      year: 2023,
      color: 'Trắng',
      vehicle_size: 'LARGE',
      status: 'ACTIVE',
      created_at: new Date('2026-11-26T14:00:00Z'),
    });

    const result = await service.createVehicle(10, {
      licensePlate: '51A-999.99',
      make: 'Honda',
      model: 'CR-V',
      year: 2023,
      color: 'Trắng',
      vehicleSize: 'LARGE',
    });

    expect(result.id).toBe(42);
    expect(result.licensePlate).toBe('51A-999.99');
    expect(notificationMock.sendInApp).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 10,
        type: 'SYSTEM_ALERT',
        entityType: 'VEHICLE',
        entityId: 42,
      })
    );
  });

  it("[AT-UT-280][UC-10] hard-deletes vehicle when it has no work orders/intakes and all appointments are CANCELLED", async () => {
    prismaMock.vehicle.findUnique.mockResolvedValue({ id: 42, customer_id: 10, status: 'ACTIVE' });
    prismaMock.workOrder.findFirst.mockResolvedValue(null);
    prismaMock.appointment.count.mockResolvedValue(0);
    prismaMock.intakeRecord.count.mockResolvedValue(0);
    prismaMock.workOrder.count.mockResolvedValue(0);
    prismaMock.appointment.findMany.mockResolvedValue([{ id: 7 }, { id: 8 }]);
    prismaMock.appointmentService.deleteMany.mockResolvedValue({ count: 2 });
    prismaMock.appointment.deleteMany.mockResolvedValue({ count: 2 });
    prismaMock.vehicle.delete.mockResolvedValue({ id: 42 });

    const res = await service.deleteVehicle(42, 10);

    expect(res).toEqual({ deleted: true, deactivated: false, message: 'Xóa xe thành công.' });
    expect(prismaMock.appointment.count).toHaveBeenCalledWith({
      where: { vehicle_id: 42, status: { not: 'CANCELLED' } },
    });
    expect(prismaMock.appointmentService.deleteMany).toHaveBeenCalledWith({
      where: { appointment_id: { in: [7, 8] } },
    });
    expect(prismaMock.appointment.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: [7, 8] } },
    });
    expect(prismaMock.vehicle.delete).toHaveBeenCalledWith({ where: { id: 42 } });
    expect(prismaMock.vehicle.update).not.toHaveBeenCalled();
  });

  it("[AT-UT-281][UC-10] soft-deactivates vehicle when it has at least one non-cancelled appointment", async () => {
    prismaMock.vehicle.findUnique.mockResolvedValue({ id: 42, customer_id: 10, status: 'ACTIVE' });
    prismaMock.workOrder.findFirst.mockResolvedValue(null);
    prismaMock.appointment.count.mockResolvedValue(1);
    prismaMock.intakeRecord.count.mockResolvedValue(0);
    prismaMock.workOrder.count.mockResolvedValue(0);
    prismaMock.vehicle.update.mockResolvedValue({ id: 42, status: 'INACTIVE' });

    const res = await service.deleteVehicle(42, 10);

    expect(res.deleted).toBe(false);
    expect(res.deactivated).toBe(true);
    expect(prismaMock.vehicle.update).toHaveBeenCalledWith({
      where: { id: 42 },
      data: { status: 'INACTIVE' },
    });
    expect(prismaMock.vehicle.delete).not.toHaveBeenCalled();
  });
});
