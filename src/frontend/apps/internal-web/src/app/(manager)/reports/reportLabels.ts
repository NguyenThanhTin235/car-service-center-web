export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Tiền mặt',
  CARD: 'Thẻ',
  QR_TRANSFER: 'Chuyển khoản QR',
  TRANSFER: 'Chuyển khoản ngân hàng',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  SEPAY: 'Chuyển khoản VietQR',
  VIETQR: 'Chuyển khoản VietQR',
  VNPAY: 'Cổng VNPay',
  POS: 'Quẹt thẻ POS',
};

export const LINE_TYPE_LABELS: Record<string, string> = {
  PACKAGE: 'Dịch vụ trọn gói',
  LABOUR: 'Nhân công',
  PART: 'Phụ tùng',
  MATERIAL: 'Vật tư',
  FEE: 'Phụ phí',
};

export const WORK_ORDER_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bản nháp',
  IN_PLANNING: 'Lập kế hoạch',
  PENDING_APPROVAL: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  IN_PROGRESS: 'Đang sửa',
  BILLING_REQUESTED: 'Chờ thanh toán',
  FINANCIAL_CLEARED: 'Đã thanh toán',
  RELEASED: 'Đã bàn giao',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
};

export const AGE_BUCKET_LABELS: Record<string, string> = {
  '0-7d': '0–7 ngày',
  '8-30d': '8–30 ngày',
  '31d+': 'Trên 30 ngày',
  unknown: 'Chưa rõ',
};

export const REPORT_SCOPE_LABELS: Record<string, string> = {
  executive: 'Tổng quan',
  financial: 'Tài chính',
  operations: 'Điều hành xưởng',
  services: 'Dịch vụ',
  inventory: 'Tồn kho',
  workshop: 'Luồng công việc',
  workforce: 'Nhân sự',
  'quality-warranty': 'Chất lượng & bảo hành',
  quality: 'Chất lượng',
  warranty: 'Bảo hành',
};

export function formatPaymentMethod(code: string): string {
  return PAYMENT_METHOD_LABELS[code] ?? code;
}

export function formatLineType(code: string): string {
  return LINE_TYPE_LABELS[code] ?? code;
}

export function formatWorkOrderStatus(code: string): string {
  return WORK_ORDER_STATUS_LABELS[code] ?? code;
}

export function formatAgeBucket(code: string): string {
  return AGE_BUCKET_LABELS[code] ?? code;
}

export function formatReportScope(scope: string): string {
  return REPORT_SCOPE_LABELS[scope] ?? scope;
}
