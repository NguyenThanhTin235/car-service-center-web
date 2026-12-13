import Joi from 'joi';

const ITEM_TYPES = ['PART', 'CONSUMABLE', 'CHEMICAL', 'ACCESSORY'];

const viString = (label: string, max?: number) => ({
  'string.base': `${label} phải là chuỗi ký tự`,
  'string.empty': `Vui lòng nhập ${label.toLowerCase()}`,
  'any.required': `Vui lòng nhập ${label.toLowerCase()}`,
  ...(max ? { 'string.max': `${label} không được vượt quá ${max} ký tự` } : {}),
});

const viNumber = (label: string, opts?: { min?: number; max?: number; greater?: number; integer?: boolean }) => ({
  'number.base': `${label} phải là số hợp lệ`,
  'any.required': `Vui lòng nhập ${label.toLowerCase()}`,
  ...(opts?.integer ? { 'number.integer': `${label} phải là số nguyên` } : {}),
  ...(opts?.min !== undefined ? { 'number.min': `${label} không được nhỏ hơn ${opts.min}` } : {}),
  ...(opts?.max !== undefined ? { 'number.max': `${label} không được lớn hơn ${opts.max}` } : {}),
  ...(opts?.greater !== undefined ? { 'number.greater': `${label} phải lớn hơn ${opts.greater}` } : {}),
});

// PartCategory (Master)
export const createPartCategorySchema = Joi.object({
  code: Joi.string().max(50).required().messages(viString('Mã danh mục', 50)),
  name: Joi.string().max(255).required().messages(viString('Tên danh mục', 255)),
  itemType: Joi.string().valid(...ITEM_TYPES).required().messages({
    'any.only': 'Phân loại danh mục không hợp lệ',
    'any.required': 'Vui lòng chọn phân loại danh mục',
  }),
  uomId: Joi.number().required().messages(viNumber('Đơn vị tính')),
  description: Joi.string().optional().allow('', null).messages(viString('Mô tả')),
});

export const updatePartCategorySchema = Joi.object({
  code: Joi.string().max(50).optional().messages(viString('Mã danh mục', 50)),
  name: Joi.string().max(255).optional().messages(viString('Tên danh mục', 255)),
  itemType: Joi.string().valid(...ITEM_TYPES).optional().messages({
    'any.only': 'Phân loại danh mục không hợp lệ',
  }),
  uomId: Joi.number().optional().messages(viNumber('Đơn vị tính')),
  description: Joi.string().optional().allow('', null).messages(viString('Mô tả')),
  isActive: Joi.boolean().optional().messages({
    'boolean.base': 'Trạng thái hoạt động không hợp lệ',
  }),
});

// InventoryItem (Variant)
export const createInventoryItemSchema = Joi.object({
  sku: Joi.string().max(50).optional().allow('', null).messages(viString('Mã SKU', 50)),
  partCategoryId: Joi.number().required().messages(viNumber('Danh mục phụ tùng')),
  brandId: Joi.number().optional().allow(null).messages(viNumber('Thương hiệu')),
  sellingPrice: Joi.number().greater(0).required().messages(viNumber('Giá bán', { greater: 0 })),
  reorderLevel: Joi.number().integer().min(0).default(0).messages(viNumber('Mức tồn tối thiểu', { min: 0, integer: true })),
  warrantyMonths: Joi.number().integer().min(0).optional().allow(null).default(0).messages(viNumber('Thời hạn bảo hành (tháng)', { min: 0, integer: true })),
});

export const updateInventoryItemSchema = Joi.object({
  sku: Joi.string().max(50).optional().messages(viString('Mã SKU', 50)),
  partCategoryId: Joi.number().optional().messages(viNumber('Danh mục phụ tùng')),
  brandId: Joi.number().optional().allow(null).messages(viNumber('Thương hiệu')),
  sellingPrice: Joi.number().greater(0).optional().messages(viNumber('Giá bán', { greater: 0 })),
  reorderLevel: Joi.number().integer().min(0).optional().messages(viNumber('Mức tồn tối thiểu', { min: 0, integer: true })),
  warrantyMonths: Joi.number().integer().min(0).optional().allow(null).messages(viNumber('Thời hạn bảo hành (tháng)', { min: 0, integer: true })),
  isActive: Joi.boolean().optional().messages({
    'boolean.base': 'Trạng thái hoạt động không hợp lệ',
  }),
});

export const createGoodsReceiptSchema = Joi.object({
  supplierId: Joi.number().optional().allow(null).messages(viNumber('Nhà cung cấp')),
  receiptType: Joi.string().valid('PURCHASE', 'OPENING_STOCK').required().messages({
    'any.only': 'Loại phiếu nhập kho không hợp lệ',
    'any.required': 'Vui lòng chọn loại phiếu nhập kho',
  }),
  status: Joi.string().valid('DRAFT', 'POSTED').default('POSTED').messages({
    'any.only': 'Trạng thái phiếu nhập kho không hợp lệ',
  }),
  referenceNo: Joi.string().max(100).optional().allow('', null).messages(viString('Số chứng từ tham chiếu', 100)),
  receivedDate: Joi.date().iso().required().messages({
    'date.base': 'Ngày nhập kho không hợp lệ',
    'date.format': 'Ngày nhập kho phải đúng định dạng ISO',
    'any.required': 'Vui lòng chọn ngày nhập kho',
  }),
  taxRate: Joi.number().min(0).max(100).default(0).messages(viNumber('Thuế suất (%)', { min: 0, max: 100 })),
  notes: Joi.string().optional().allow('', null).messages(viString('Ghi chú')),
  items: Joi.array().items(
    Joi.object({
      itemId: Joi.number().required().messages(viNumber('Phụ tùng')),
      quantity: Joi.number().integer().greater(0).required().messages(viNumber('Số lượng nhập', { greater: 0, integer: true })),
      unitCost: Joi.number().min(0).required().messages(viNumber('Đơn giá nhập', { min: 0 })),
      discountRate: Joi.number().min(0).max(100).default(0).messages(viNumber('Chiết khấu (%)', { min: 0, max: 100 })),
      updateSellingPrice: Joi.number().min(0).optional().allow(null).messages(viNumber('Giá bán mới', { min: 0 })),
    })
  ).min(1).required().messages({
    'array.min': 'Phiếu nhập kho phải có ít nhất 1 mặt hàng',
    'any.required': 'Vui lòng thêm ít nhất 1 mặt hàng vào phiếu nhập kho',
  }),
});

export const cancelGoodsReceiptSchema = Joi.object({
  cancelReason: Joi.string().trim().min(3).max(500).required().messages({
    'string.empty': 'Vui lòng nhập lý do hủy phiếu nhập kho',
    'string.min': 'Lý do hủy phiếu phải có ít nhất 3 ký tự',
    'string.max': 'Lý do hủy phiếu không được vượt quá 500 ký tự',
    'any.required': 'Vui lòng nhập lý do hủy phiếu nhập kho',
  }),
});

export const createSupplierSchema = Joi.object({
  code: Joi.string().max(30).optional().allow('', null).messages(viString('Mã nhà cung cấp', 30)),
  name: Joi.string().max(255).required().messages(viString('Tên nhà cung cấp', 255)),
  taxCode: Joi.string().max(30).optional().allow('', null).messages(viString('Mã số thuế', 30)),
  contactPerson: Joi.string().max(150).optional().allow('', null).messages(viString('Người liên hệ', 150)),
  phone: Joi.string().max(20).optional().allow('', null).messages(viString('Số điện thoại', 20)),
  email: Joi.string().max(255).optional().allow('', null).messages(viString('Email', 255)),
  address: Joi.string().optional().allow('', null).messages(viString('Địa chỉ')),
});

export const updateSupplierSchema = Joi.object({
  code: Joi.string().max(30).optional().allow('', null).messages(viString('Mã nhà cung cấp', 30)),
  name: Joi.string().max(255).optional().messages(viString('Tên nhà cung cấp', 255)),
  taxCode: Joi.string().max(30).optional().allow('', null).messages(viString('Mã số thuế', 30)),
  contactPerson: Joi.string().max(150).optional().allow('', null).messages(viString('Người liên hệ', 150)),
  phone: Joi.string().max(20).optional().allow('', null).messages(viString('Số điện thoại', 20)),
  email: Joi.string().max(255).optional().allow('', null).messages(viString('Email', 255)),
  address: Joi.string().optional().allow('', null).messages(viString('Địa chỉ')),
  isActive: Joi.boolean().optional().messages({
    'boolean.base': 'Trạng thái hoạt động không hợp lệ',
  }),
});
