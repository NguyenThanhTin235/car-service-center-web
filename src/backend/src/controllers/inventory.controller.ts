import { Request, Response } from 'express';
import { inventoryService } from '../services/inventory.service';
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  createGoodsReceiptSchema,
  cancelGoodsReceiptSchema,
  createSupplierSchema,
  updateSupplierSchema,
  createPartCategorySchema,
  updatePartCategorySchema,
} from '../dtos/inventory.dto';
import { extractRequestUser } from '../utils/http-response.util';

type CategoryItemType = Parameters<typeof inventoryService.getCategories>[1];
type ReceiptFilters = NonNullable<Parameters<typeof inventoryService.getReceipts>[2]>;

async function runInventoryHandler<T>(
  res: Response,
  fn: () => Promise<T>,
  successStatus = 200,
  errorStatus = 400
): Promise<void> {
  try {
    const data = await fn();
    res.status(successStatus).json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi xử lý kho';
    res.status(errorStatus).json({ success: false, message });
  }
}

// ==========================================
// PART CATEGORIES
// ==========================================
export const getCategories = (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const search = req.query.search as string;
  const itemType = req.query.itemType as CategoryItemType;
  return runInventoryHandler(res, () => inventoryService.getCategories(search, itemType, page, limit));
};

export const getCategoryById = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.getCategoryById(parseInt(req.params.id as string, 10)), 200, 404);

export const createCategory = (req: Request, res: Response) => {
  const { error, value } = createPartCategorySchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.createCategory(value), 201);
};

export const updateCategory = (req: Request, res: Response) => {
  const { error, value } = updatePartCategorySchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.updateCategory(parseInt(req.params.id as string, 10), value));
};

export const toggleCategory = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.toggleCategory(parseInt(req.params.id as string, 10)));

export const deleteCategory = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.deleteCategory(parseInt(req.params.id as string, 10)));

export const getBrands = (_req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.getBrands());

export const getUoms = (_req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.getUoms());

// ==========================================
// INVENTORY ITEMS (Variants)
// ==========================================
export const getItems = (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const search = req.query.search as string;
  const itemType = req.query.itemType as CategoryItemType;
  const partCategoryId = parseInt(req.query.partCategoryId as string, 10) || undefined;
  const brandId = parseInt(req.query.brandId as string, 10) || undefined;
  const stockStatus = req.query.stockStatus as string | undefined;
  const activeOnly = req.query.activeOnly === 'true';
  return runInventoryHandler(res, () =>
    inventoryService.getItems(search, itemType, page, limit, partCategoryId, brandId, stockStatus, activeOnly)
  );
};

export const getItemById = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.getItemById(parseInt(req.params.id as string, 10)), 200, 404);

export const createItem = (req: Request, res: Response) => {
  const { error, value } = createInventoryItemSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.createItem(value), 201);
};

export const updateItem = (req: Request, res: Response) => {
  const { error, value } = updateInventoryItemSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.updateItem(parseInt(req.params.id as string, 10), value));
};

export const toggleItem = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.toggleItem(parseInt(req.params.id as string, 10)));

export const deleteItem = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.deleteItem(parseInt(req.params.id as string, 10)));

export const getItemMovements = (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 15;
  return runInventoryHandler(res, () => inventoryService.getItemMovements(id, page, limit));
};

export const getReceipts = (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const filters: ReceiptFilters = {
    search: req.query.search as string | undefined,
    supplierId: req.query.supplierId ? parseInt(req.query.supplierId as string, 10) : undefined,
    receiptType: req.query.receiptType as ReceiptFilters['receiptType'],
    status: req.query.status as ReceiptFilters['status'],
    fromDate: req.query.fromDate as string | undefined,
    toDate: req.query.toDate as string | undefined,
  };
  return runInventoryHandler(res, () => inventoryService.getReceipts(page, limit, filters));
};

export const getReceiptById = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.getReceiptById(parseInt(req.params.id as string, 10)), 200, 404);

export const createReceipt = (req: Request, res: Response) => {
  const { error, value } = createGoodsReceiptSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const { userId } = extractRequestUser(req);
  return runInventoryHandler(res, () => inventoryService.createReceipt(value, userId || 1), 201);
};

export const postDraftReceipt = (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  const { userId } = extractRequestUser(req);
  return runInventoryHandler(res, () => inventoryService.postDraftReceipt(id, userId || 1));
};

export const cancelReceipt = (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  const { error, value } = cancelGoodsReceiptSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  const { userId } = extractRequestUser(req);
  return runInventoryHandler(res, () => inventoryService.cancelReceipt(id, value.cancelReason, userId || 1));
};

export const getSuppliers = (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const includeInactive = req.query.includeInactive === 'true';
  return runInventoryHandler(res, () => inventoryService.getSuppliers(search, includeInactive));
};

export const createSupplier = (req: Request, res: Response) => {
  const { error, value } = createSupplierSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.createSupplier(value), 201);
};

export const updateSupplier = (req: Request, res: Response) => {
  const { error, value } = updateSupplierSchema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  return runInventoryHandler(res, () => inventoryService.updateSupplier(parseInt(req.params.id as string, 10), value));
};

export const toggleSupplier = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.toggleSupplier(parseInt(req.params.id as string, 10)));

export const deleteSupplier = (req: Request, res: Response) =>
  runInventoryHandler(res, () => inventoryService.deleteSupplier(parseInt(req.params.id as string, 10)));
