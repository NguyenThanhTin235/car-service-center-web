import { Request, Response } from 'express';
import { JobTypeService } from '../services/job-type.service';

const svc = new JobTypeService();

// UC-63: Lấy danh sách loại công việc
export const getJobTypes = async (req: Request, res: Response) => {
  try {
    const { search, page, limit, all, isActive } = req.query;
    const isAll = all === 'true' || limit === 'all' || limit === '0';
    const limitNum = isAll ? undefined : (limit ? parseInt(limit as string) : 10);
    const isActiveFilter = isActive !== undefined ? isActive === 'true' : undefined;
    const result = await svc.getJobTypes(
      search as string,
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

// UC-62: Tạo loại công việc
export const createJobType = async (req: Request, res: Response) => {
  try {
    const data = await svc.createJobType(req.body);
    res.status(201).json({ status: 'success', message: 'Tạo loại công việc thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    res.status(400).json({ status: 'error', message: msg });
  }
};

// UC-64: Cập nhật loại công việc
export const updateJobType = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data = await svc.updateJobType(parseInt(id as string), req.body);
    res.json({ status: 'success', message: 'Cập nhật loại công việc thành công', data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-65: Toggle active/inactive
export const toggleJobType = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await svc.toggleJobType(parseInt(id as string));
    res.json({ status: 'success', message: result.isActive ? 'Kích hoạt thành công' : 'Vô hiệu hóa thành công', data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};

// UC-69: Xóa loại công việc (hard delete nếu không có ràng buộc)
export const deleteJobType = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await svc.deleteJobType(parseInt(id as string));
    res.json({ status: 'success', message: 'Xóa loại công việc thành công' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    const statusCode = msg.includes('Không tìm thấy') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: msg });
  }
};
