import api from '@/lib/axios';

export interface ManualPaymentPayload {
  paymentMethod: 'CASH';
  amount: number;
  tenderedAmount?: number;
  transactionRef?: string;
}

export interface ManualPaymentResponse {
  paymentId: number;
  invoiceId: number;
  invoiceNumber: string;
  paymentMethod: string;
  amount: number;
  tenderedAmount: number;
  changeAmount: number;
  transactionRef: string;
  paidAt: string;
  invoiceStatus: string;
  workOrderStatus: string;
  message: string;
}

export interface PaymentStatusResponse {
  id: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  amount: number;
  failureReason?: string | null;
  paidAt?: string | null;
  expiresAt?: string | null;
  invoice: {
    id: number;
    invoiceNumber: string;
    status: string;
    amountDue: number;
  };
  workOrder: {
    id: number;
    woNumber: string;
    status: string;
  };
}

/**
 * Ghi nhận thanh toán thủ công (Tiền mặt)
 */
export async function recordManualPayment(invoiceId: number, payload: ManualPaymentPayload) {
  const res = await api.post<{
    success: boolean;
    data: ManualPaymentResponse;
    message: string;
  }>(`/api/invoices/${invoiceId}/payments`, payload);
  return res.data.data;
}

/**
 * Giả lập thanh toán QR thành công (chỉ cho dev / test)
 */
export async function simulateQrSuccess(paymentId: number) {
  const res = await api.post<{
    success: boolean;
    data: Record<string, unknown>;
    message: string;
  }>(`/api/payments/${paymentId}/simulate-success`);
  return res.data;
}

export interface SepayPaymentResponse {
  paymentId: number;
  invoiceId: number;
  invoiceNumber: string;
  amount: number;
  amountDue?: number;
  checkoutUrl: string;
  fields: Record<string, string | number | boolean>;
  expiresAt?: string;
  bankInfo?: {
    bankCode: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    transferContent: string;
    amount: number;
    qrCodeUrl: string;
  };
}

/**
 * Khởi tạo phiên thanh toán SePay (VietQR / Napas) cho hóa đơn
 */
export async function createSepayPayment(invoiceId: number, amount?: number) {
  const res = await api.post<{
    success: boolean;
    data: SepayPaymentResponse;
    message: string;
  }>(`/api/invoices/${invoiceId}/payments/sepay`, amount !== undefined ? { amount } : undefined);
  return res.data.data;
}

/**
 * Tra cứu trạng thái thanh toán hóa đơn
 */
export async function getInvoicePaymentStatus(invoiceId: number) {
  const res = await api.get<{
    success: boolean;
    data: {
      invoiceId: number;
      invoiceNumber: string;
      status: string;
      amountDue: number;
      isPaid: boolean;
      payment?: {
        id: number;
        status: string;
        amount: number;
        paymentMethod: string;
        transactionRef?: string;
        paidAt?: string;
      } | null;
    };
  }>(`/api/invoices/${invoiceId}/payments/status`);
  return res.data.data;
}

