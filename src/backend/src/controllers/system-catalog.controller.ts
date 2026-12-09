import { Request, Response } from 'express';
import { SystemCatalogService } from '../services/system-catalog.service';
import { bookingConfigService } from '../services/booking-config.service';

const svc = new SystemCatalogService();

export const getBookingConfig = async (_req: Request, res: Response) => {
  try {
    const config = await bookingConfigService.getConfig();
    res.status(200).json({
      success: true,
      code: 200,
      message: 'Lấy cấu hình lịch hẹn thành công',
      data: config,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Không thể tải cấu hình lịch hẹn';
    res.status(500).json({
      success: false,
      code: 500,
      message: msg,
      error: { code: 'BOOKING_CONFIG_READ_ERROR' },
      timestamp: new Date().toISOString(),
    });
  }
};

export const updateBookingConfig = async (req: Request, res: Response) => {
  try {
    const data = await bookingConfigService.updateConfig(req.body || {});
    res.status(200).json({
      success: true,
      code: 200,
      message: 'Cập nhật cấu hình vận hành lịch hẹn thành công',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Cấu hình lịch hẹn không hợp lệ';
    res.status(400).json({
      success: false,
      code: 400,
      message: msg,
      error: { code: 'INVALID_BOOKING_CONFIG' },
      timestamp: new Date().toISOString(),
    });
  }
};

// UC-71: Lấy danh sách danh mục chung
export const getCatalogs = async (req: Request, res: Response) => {
  try {
    const { search, catalogType, page, limit } = req.query;
    const result = await svc.getCatalogs(
      search as string,
      catalogType as string,
      page ? parseInt(page as string) : 1,
      limit ? parseInt(limit as string) : 10
    );
    res.json({ status: 'success', ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ status: 'error', message: msg });
  }
};

// UC-70: Tạo danh mục chung
export const createCatalog = async (req: Request, res: Response) => {
  try {
    const data = await svc.createCatalog(req.body);
    res.status(201).json({ status: 'success', message: 'Tạo danh mục chung thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(400).json({ status: 'error', message: msg });
  }
};

// UC-72: Cập nhật danh mục chung
export const updateCatalog = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = await svc.updateCatalog(parseInt(id as string), req.body);
    res.json({ status: 'success', message: 'Cập nhật danh mục chung thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-73: Toggle active/inactive danh mục chung
export const toggleCatalog = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await svc.toggleCatalog(parseInt(id as string));
    res.json({ status: 'success', message: result.isActive ? 'Kích hoạt thành công' : 'Vô hiệu hóa thành công', data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-74: Xóa danh mục chung
export const deleteCatalog = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await svc.deleteCatalog(parseInt(id as string));
    res.json({ status: 'success', message: 'Xóa danh mục thành công', data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};
