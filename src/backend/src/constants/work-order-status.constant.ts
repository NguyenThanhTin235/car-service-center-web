import { WorkOrderStatus } from '@prisma/client';

/**
 * Ma trận chuyển đổi trạng thái hợp lệ (Allowed Work Order Transitions)
 * Ánh xạ từ trạng thái nguồn sang tập hợp các trạng thái đích được phép
 */
const ALLOWED_WORK_ORDER_TRANSITIONS: Record<WorkOrderStatus, readonly WorkOrderStatus[]> = {
  [WorkOrderStatus.DRAFT]: [
    WorkOrderStatus.IN_PLANNING,
    WorkOrderStatus.CANCELLED,
  ],
  [WorkOrderStatus.IN_PLANNING]: [
    WorkOrderStatus.PENDING_APPROVAL,
    WorkOrderStatus.RELEASED, // Xuất trả xe sớm khi khách không muốn sửa sau chẩn đoán
    WorkOrderStatus.CANCELLED,
  ],
  [WorkOrderStatus.PENDING_APPROVAL]: [
    WorkOrderStatus.APPROVED, // Khách đồng ý báo giá
    WorkOrderStatus.IN_PLANNING, // Khách từ chối: yêu cầu sửa đổi (REVISE)
    WorkOrderStatus.RELEASED, // Khách từ chối: hủy dịch vụ & xuất trả xe (CANCEL)
    WorkOrderStatus.CANCELLED,
  ],
  [WorkOrderStatus.APPROVED]: [
    WorkOrderStatus.IN_PROGRESS, // Bắt đầu thi công / xuất kho phụ tùng
  ],
  [WorkOrderStatus.IN_PROGRESS]: [
    WorkOrderStatus.IN_PROGRESS, // QC Rework loop
    WorkOrderStatus.BILLING_REQUESTED, // Tất cả Job hoàn thành & QC Pass
  ],
  [WorkOrderStatus.BILLING_REQUESTED]: [
    WorkOrderStatus.FINANCIAL_CLEARED, // Thu ngân ghi nhận thanh toán PAID
  ],
  [WorkOrderStatus.FINANCIAL_CLEARED]: [
    WorkOrderStatus.RELEASED, // Bàn giao xe cho khách hàng
  ],
  [WorkOrderStatus.RELEASED]: [
    WorkOrderStatus.CLOSED, // Đóng hồ sơ vĩnh viễn (Closure Gate)
  ],
  [WorkOrderStatus.CLOSED]: [], // Trạng thái kết thúc (Terminal state)
  [WorkOrderStatus.CANCELLED]: [], // Trạng thái kết thúc (Terminal state)
};

/**
 * Kiểm tra xem một bước chuyển trạng thái có hợp lệ về mặt cấu trúc quy trình hay không
 */
export const isValidWorkOrderTransition = (
  from: WorkOrderStatus,
  to: WorkOrderStatus
): boolean => {
  const allowed = ALLOWED_WORK_ORDER_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
};

/**
 * Tự động đóng hồ sơ ngay sau khi bàn giao xe thành công (mặc định bật)
 */
export const WO_AUTO_CLOSE_ON_HANDOVER = process.env.WO_AUTO_CLOSE_ON_HANDOVER !== 'false';

/**
 * Vị trí hiển thị WO RELEASED phía khách hàng: 'TRACKING' (mặc định) | 'HISTORY'
 */
const RELEASED_DISPLAY_IN: 'TRACKING' | 'HISTORY' =
  process.env.RELEASED_DISPLAY_IN === 'HISTORY' ? 'HISTORY' : 'TRACKING';

/**
 * Các trạng thái hiển thị ở trang "Lịch sử sửa chữa" của khách hàng.
 * Trang "Tiến độ xe" hiển thị phần bù của tập này.
 */
export const CUSTOMER_HISTORY_STATUSES: WorkOrderStatus[] = [
  WorkOrderStatus.CLOSED,
  WorkOrderStatus.CANCELLED,
  ...(RELEASED_DISPLAY_IN === 'HISTORY' ? [WorkOrderStatus.RELEASED] : []),
];
