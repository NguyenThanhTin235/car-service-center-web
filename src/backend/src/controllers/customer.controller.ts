import { Request, Response } from 'express';
import { CustomerService } from '../services/customer.service';

const customerService = new CustomerService();

function sendCustomerError(res: Response, error: unknown, fallback: string, statusCode = 400): void {
  const message = error instanceof Error && error.message ? error.message : fallback;
  res.status(statusCode).json({ status: 'error', message });
}

export const getCustomers = async (req: Request, res: Response) => {
  try {
    const { search, page, limit, status } = req.query;
    const pageNumber = page ? parseInt(page as string, 10) : 1;
    const limitNumber = limit ? parseInt(limit as string, 10) : 10;
    const statusParam = (status as 'active' | 'deleted' | 'all') || 'active';

    const result = await customerService.getCustomers(search as string, pageNumber, limitNumber, statusParam);
    res.json({ status: 'success', data: result.data, pagination: result.pagination });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi server khi tải danh sách khách hàng', 500);
  }
};

export const createCustomer = async (req: Request, res: Response) => {
  try {
    const newCustomer = await customerService.createCustomer(req.body);
    res.status(201).json({ status: 'success', message: 'Tạo hồ sơ khách hàng thành công', data: newCustomer });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi tạo khách hàng');
  }
};

export const updateCustomer = async (req: Request, res: Response) => {
  try {
    const updatedCustomer = await customerService.updateCustomer(Number(req.params.id), req.body);
    res.json({ status: 'success', message: 'Cập nhật hồ sơ thành công', data: updatedCustomer });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi cập nhật khách hàng');
  }
};

export const deleteCustomer = async (req: Request, res: Response) => {
  try {
    await customerService.softDeleteCustomer(Number(req.params.id));
    res.json({ status: 'success', message: 'Xóa hồ sơ khách hàng thành công' });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi xóa khách hàng');
  }
};

export const restoreCustomer = async (req: Request, res: Response) => {
  try {
    await customerService.restoreCustomer(Number(req.params.id));
    res.json({ status: 'success', message: 'Khôi phục hồ sơ khách hàng thành công' });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi khôi phục khách hàng');
  }
};

export const hardDeleteCustomer = async (req: Request, res: Response) => {
  try {
    await customerService.hardDeleteCustomer(Number(req.params.id));
    res.json({ status: 'success', message: 'Xóa vĩnh viễn hồ sơ khách hàng thành công' });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi xóa vĩnh viễn khách hàng');
  }
};

export const getCustomerServiceHistory = async (req: Request, res: Response) => {
  try {
    const history = await customerService.getCustomerServiceHistory(Number(req.params.id));
    res.json({ status: 'success', data: history });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi lấy lịch sử dịch vụ của khách hàng');
  }
};

export const addCustomerVehicle = async (req: Request, res: Response) => {
  try {
    const vehicle = await customerService.addVehicleToCustomer(Number(req.params.id), req.body);
    res.status(201).json({ status: 'success', message: 'Thêm phương tiện thành công', data: vehicle });
  } catch (error: unknown) {
    sendCustomerError(res, error, 'Lỗi khi thêm phương tiện cho khách hàng');
  }
};
