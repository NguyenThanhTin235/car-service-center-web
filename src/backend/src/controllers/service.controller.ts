import { Request, Response } from 'express';
import { ServiceService } from '../services/service.service';

const svc = new ServiceService();

// UC-59: Lấy danh sách + UC-59 categories dropdown
export const getServices = async (req: Request, res: Response) => {
  try {
    const { search, categoryId, page, limit, all, isActive } = req.query;
    const isAll = all === 'true' || limit === 'all' || limit === '0';
    const limitNum = isAll ? undefined : (limit ? parseInt(limit as string) : 10);
    const isActiveFilter = isActive !== undefined ? isActive === 'true' : undefined;
    const result = await svc.getServices(
      search as string,
      categoryId ? parseInt(categoryId as string) : undefined,
      page ? parseInt(page as string) : 1,
      limitNum,
      isAll,
      isActiveFilter
    );
    res.json({ status: 'success', ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ status: 'error', message: msg });
  }
};

export const getCategories = async (_req: Request, res: Response) => {
  try {
    const data = await svc.getCategories();
    res.json({ status: 'success', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(500).json({ status: 'error', message: msg });
  }
};

// UC-58: Tạo danh mục dịch vụ
export const createService = async (req: Request, res: Response) => {
  try {
    const data = await svc.createService(req.body);
    res.status(201).json({ status: 'success', message: 'Tạo danh mục dịch vụ thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(400).json({ status: 'error', message: msg });
  }
};

// UC-60: Cập nhật danh mục dịch vụ
export const updateService = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = await svc.updateService(parseInt(id as string), req.body);
    res.json({ status: 'success', message: 'Cập nhật danh mục dịch vụ thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-61: Toggle active/inactive
export const toggleService = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await svc.toggleService(parseInt(id as string));
    res.json({ status: 'success', message: result.isActive ? 'Kích hoạt thành công' : 'Vô hiệu hóa thành công', data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-61b: Xóa dịch vụ
export const deleteService = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await svc.deleteService(parseInt(id as string));
    res.json({
      success: true,
      status: 'success',
      message: result.message,
      data: result.data,
      deleted: result.deleted,
      isDeactivated: result.isDeactivated,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      status: 'error',
      message: msg,
      error: { code: 'DELETE_SERVICE_ERROR', details: msg },
    });
  }
};
