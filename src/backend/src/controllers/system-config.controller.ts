import { Request, Response } from 'express';
import { systemConfigService } from '../services/system-config.service';

export class SystemConfigController {
  async getWorkshop(_req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.getWorkshopConfig();
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải thông tin xưởng dịch vụ thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Không thể tải thông tin xưởng dịch vụ.';
      res.status(500).json({
        success: false,
        code: 500,
        message: msg,
        error: { code: 'WORKSHOP_CONFIG_READ_ERROR' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async updateWorkshop(req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.updateWorkshopConfig(req.body || {});
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Đã lưu thông tin xưởng dịch vụ thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Dữ liệu thông tin xưởng không hợp lệ.';
      res.status(400).json({
        success: false,
        code: 400,
        message: msg,
        error: { code: 'INVALID_WORKSHOP_CONFIG' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async getAppearance(_req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.getAppearanceConfig();
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải cấu hình giao diện website thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Không thể tải cấu hình giao diện website.';
      res.status(500).json({
        success: false,
        code: 500,
        message: msg,
        error: { code: 'APPEARANCE_CONFIG_READ_ERROR' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async updateAppearance(req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.updateAppearanceConfig(req.body || {});
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Đã lưu cấu hình giao diện website thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Dữ liệu giao diện website không hợp lệ.';
      res.status(400).json({
        success: false,
        code: 400,
        message: msg,
        error: { code: 'INVALID_APPEARANCE_CONFIG' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async getNotifications(_req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.getNotificationConfig();
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải cấu hình thông báo tự động thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Không thể tải cấu hình thông báo tự động.';
      res.status(500).json({
        success: false,
        code: 500,
        message: msg,
        error: { code: 'NOTIFICATION_CONFIG_READ_ERROR' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async updateNotifications(req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.updateNotificationConfig(req.body || {});
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Đã lưu cấu hình thông báo tự động thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Dữ liệu cấu hình thông báo không hợp lệ.';
      res.status(400).json({
        success: false,
        code: 400,
        message: msg,
        error: { code: 'INVALID_NOTIFICATION_CONFIG' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async getMaintenance(_req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.getMaintenanceRuntime();
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Tải cấu hình chế độ bảo trì thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Không thể tải cấu hình chế độ bảo trì.';
      res.status(500).json({
        success: false,
        code: 500,
        message: msg,
        error: { code: 'MAINTENANCE_CONFIG_READ_ERROR' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  async updateMaintenance(req: Request, res: Response): Promise<void> {
    try {
      const data = await systemConfigService.updateMaintenanceConfig(req.body || {});
      res.status(200).json({
        success: true,
        code: 200,
        message: 'Đã cập nhật cấu hình bảo trì thành công',
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Cấu hình chế độ bảo trì không hợp lệ.';
      res.status(400).json({
        success: false,
        code: 400,
        message: msg,
        error: { code: 'INVALID_MAINTENANCE_CONFIG' },
        timestamp: new Date().toISOString(),
      });
    }
  }
}

export const systemConfigController = new SystemConfigController();
