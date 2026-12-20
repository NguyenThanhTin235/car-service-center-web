import * as crypto from 'crypto';
import prisma from '../utils/prisma';
import { PaymentMethod, PaymentStatus, Prisma, AuditAction, WorkOrder, WorkOrderStatus } from '@prisma/client';
import { notificationService } from './notification.service';
import { auditLogService } from './audit-log.service';
import { recordExternalCall } from '../monitoring/collectors/integration.collector';
import { buildPaymentSuccessEmail } from '../utils/invoice-email.templates';
import { isOriginAllowed } from '../utils/cors.util';
import { createHttpError, INVOICE_WORK_ORDER_INCLUDE } from '../utils/http-response.util';
import {
  initSepayOneTimePaymentFields,
  verifySepayIpnSecretKey,
  extractInvoiceNumberFromContent,
} from '../utils/sepay.util';

export interface RecordManualPaymentInput {
  paymentMethod: 'CASH';
  amount: number;
  tenderedAmount?: number;
  transactionRef?: string;
}

export class PaymentService {
  /**
   * Sinh mã tham chiếu giao dịch nội bộ
   */
  private generateTxnRef(invoiceNumber: string): string {
    const cleanNum = invoiceNumber.replace(/[^A-Za-z0-9]/g, '');
    const rand = crypto.randomInt(1000, 10000);
    return `PAY-${cleanNum}-${Date.now().toString().slice(-4)}${rand}`;
  }

  private assertPaymentAccess(
    customerId: number | null | undefined,
    userId?: number,
    userRoles?: string[],
    message = 'Bạn không có quyền truy cập giao dịch thanh toán này.'
  ): void {
    const staffRoles = ['ADMIN', 'SYSTEM_ADMIN', 'MANAGER', 'SERVICE_MANAGER', 'DESK STAFF', 'FRONT_DESK', 'SA', 'ADVISOR'];
    const isCustomerOnly =
      Boolean(userRoles?.includes('CUSTOMER')) &&
      !userRoles?.some((r) => staffRoles.includes(r));
    if (isCustomerOnly && customerId !== userId) {
      throw createHttpError(message, 403);
    }
  }

  private validateRedirectUrl(url: string | undefined, fieldName: string): string | undefined {
    if (!url) return undefined;
    const trimmed = url.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (['http:', 'https:'].includes(parsed.protocol) && isOriginAllowed(parsed.origin)) {
        return trimmed;
      }
    } catch {
      // fall through to 400 error
    }
    throw createHttpError(`${fieldName} không hợp lệ hoặc không thuộc domain được phép.`, 400);
  }

  /**
   * Hoàn tất hoặc ghi nhận thanh toán từng phần trong 1 transaction duy nhất (BR-INV-05, QĐ-FDS06, AC-28.1)
   * - Nếu remainingDue === 0: Payment -> SUCCESS, Invoice -> PAID, WorkOrder -> FINANCIAL_CLEARED (mở khóa xuất xưởng).
   * - Nếu remainingDue > 0: Payment -> SUCCESS, Invoice -> PARTIALLY_PAID, giữ nguyên WorkOrder (khóa xuất xưởng).
   */
  async finalizePayment(
    tx: Prisma.TransactionClient,
    params: {
      invoice: {
        id: number;
        invoice_number: string;
        amount_due: unknown;
        status?: string;
      };
      paymentId: number;
      paymentMethod: PaymentMethod;
      amount: number;
      tenderedAmount?: number | null;
      transactionRef?: string | null;
      paymentPayload?: Prisma.InputJsonValue | null;
      receivedById?: number | null;
    }
  ) {
    const paidAt = new Date();
    const invoice = params.invoice;
    const currentDue = Math.round(Number(invoice.amount_due));
    const paidNow = Math.round(Number(params.amount));
    const remainingDue = Math.max(0, currentDue - paidNow);
    const isFullyPaid = remainingDue === 0;
    const nextInvoiceStatus = isFullyPaid ? 'PAID' : 'PARTIALLY_PAID';
    const prevStatus = invoice.status || 'ISSUED';

    // 1. Cập nhật Payment sang SUCCESS
    const updatedPayment = await tx.payment.update({
      where: { id: params.paymentId },
      data: {
        status: PaymentStatus.SUCCESS,
        paid_at: paidAt,
        amount: paidNow,
        tendered_amount: params.tenderedAmount ?? paidNow,
        transaction_ref: params.transactionRef || undefined,
        payment_payload: params.paymentPayload || undefined,
        received_by_id: params.receivedById || undefined,
      },
    });

    // 2. Cập nhật Invoice sang PAID hoặc PARTIALLY_PAID
    const updatedInvoice = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: nextInvoiceStatus,
        amount_due: remainingDue,
        paid_at: isFullyPaid ? paidAt : null,
      },
      include: {
        work_order: {
          include: {
            customer: true,
            vehicle: true,
            advisor: true,
          },
        },
      },
    });

    // 3. Kích hoạt Financial Gate CHỈ KHI thanh toán đủ 100% (remainingDue === 0)
    let updatedWorkOrder: WorkOrder | null = null;
    if (isFullyPaid && updatedInvoice.work_order.status === WorkOrderStatus.BILLING_REQUESTED) {
      updatedWorkOrder = await tx.workOrder.update({
        where: { id: updatedInvoice.work_order_id },
        data: {
          status: WorkOrderStatus.FINANCIAL_CLEARED,
        },
      });

      // Audit Log cho Work Order
      await auditLogService.record(tx, {
        userId: params.receivedById || updatedInvoice.work_order.advisor_id,
        module: 'WORK_ORDER',
        action: AuditAction.STATUS_CHANGE,
        entityType: 'WORK_ORDER',
        entityId: updatedInvoice.work_order_id,
        entityKey: updatedInvoice.work_order.wo_number,
        summary: `Work Order ${updatedInvoice.work_order.wo_number} hoàn tất quyết toán tài chính`,
        beforeData: { status: WorkOrderStatus.BILLING_REQUESTED },
        afterData: { status: WorkOrderStatus.FINANCIAL_CLEARED, triggeredBy: 'PAYMENT_SUCCESS' },
      });
    }

    // 4. Audit Log cho Invoice
    await auditLogService.record(tx, {
      userId: params.receivedById || updatedInvoice.work_order.advisor_id,
      module: 'BILLING_PAYMENT',
      action: AuditAction.STATUS_CHANGE,
      entityType: 'INVOICE',
      entityId: invoice.id,
      entityKey: invoice.invoice_number,
      summary: isFullyPaid
        ? `Thanh toán hoàn tất hóa đơn ${invoice.invoice_number}`
        : `Thanh toán từng phần hóa đơn ${invoice.invoice_number} (thu ${paidNow.toLocaleString('vi-VN')} đ, còn nợ ${remainingDue.toLocaleString('vi-VN')} đ)`,
      beforeData: { status: prevStatus, amountDue: currentDue },
      afterData: {
        status: nextInvoiceStatus,
        amountDue: remainingDue,
        paidAmountNow: paidNow,
        paymentId: updatedPayment.id,
        paidAt: isFullyPaid ? paidAt : null,
      },
    });

    if (isFullyPaid) {
      // 5. Gửi thông báo cho Cố vấn dịch vụ (SA): Xe sẵn sàng để bàn giao
      if (updatedInvoice.work_order.advisor_id) {
        notificationService
          .sendInApp({
            userId: updatedInvoice.work_order.advisor_id,
            type: 'VEHICLE_READY',
            eventKey: 'VEHICLE_READY_HANDOVER',
            title: `Xe ${updatedInvoice.work_order.vehicle.license_plate} đã quyết toán tài chính 100%`,
            message: `Hóa đơn ${updatedInvoice.invoice_number} đã được thanh toán thành công. Xe sẵn sàng để thực hiện bàn giao cho khách hàng.`,
            entityType: 'WORK_ORDER',
            entityId: updatedInvoice.work_order_id,
            variables: {
              customerName: updatedInvoice.work_order.customer?.full_name || '',
              licensePlate: updatedInvoice.work_order.vehicle.license_plate,
              workOrderCode: updatedInvoice.work_order.wo_number || updatedInvoice.invoice_number,
            },
          })
          .catch((err: unknown) =>
            console.warn('[Payment Advisor InApp Error]', err instanceof Error ? err.message : String(err))
          );
      }

      // 6. Gửi thông báo In-App + Socket.IO + email xác nhận thanh toán cho Khách hàng
      const emailData = updatedInvoice.work_order.customer?.email
        ? buildPaymentSuccessEmail({
            customerName: updatedInvoice.work_order.customer.full_name,
            invoiceNumber: updatedInvoice.invoice_number,
            licensePlate: updatedInvoice.work_order.vehicle.license_plate,
            vehicleName: `${updatedInvoice.work_order.vehicle.make} ${updatedInvoice.work_order.vehicle.model}`,
            totalAmount: paidNow,
            amountDue: 0,
            paidAt,
            paymentMethod:
              params.paymentMethod === 'CASH'
                ? 'Tiền mặt'
                : 'Chuyển khoản trực tuyến',
          })
        : undefined;

      notificationService
        .notifyAndEmail({
          userId: updatedInvoice.work_order.customer_id,
          type: 'PAYMENT_SUCCESS',
          eventKey: 'PAYMENT_SUCCESS',
          title: `Thanh toán thành công hóa đơn ${updatedInvoice.invoice_number}`,
          message: `Quý khách đã thanh toán ${paidNow.toLocaleString('vi-VN')} đ. Xe của Quý khách đã sẵn sàng để nhận lại!`,
          entityType: 'INVOICE',
          entityId: updatedInvoice.id,
          email: updatedInvoice.work_order.customer?.email || undefined,
          subject: emailData?.subject,
          html: emailData?.html,
          variables: {
            customerName: updatedInvoice.work_order.customer?.full_name || '',
            licensePlate: updatedInvoice.work_order.vehicle.license_plate,
            workOrderCode: updatedInvoice.work_order.wo_number || updatedInvoice.invoice_number,
            totalAmount: `${paidNow.toLocaleString('vi-VN')} đ`,
          },
        })
        .catch((err: unknown) =>
          console.warn('[Payment Customer Notification Error]', err instanceof Error ? err.message : String(err))
        );

      // 7. Gửi thông báo real-time tới quầy thu ngân (DESK STAFF)
      notificationService
        .sendInAppToRoles(['DESK STAFF'], {
          type: 'PAYMENT_SUCCESS',
          title: `Thanh toán thành công hóa đơn ${updatedInvoice.invoice_number}`,
          message: `Hóa đơn ${updatedInvoice.invoice_number} (xe ${updatedInvoice.work_order.vehicle.license_plate}) đã thanh toán ${paidNow.toLocaleString('vi-VN')} đ.`,
          entityType: 'INVOICE',
          entityId: updatedInvoice.id,
        })
        .catch((err: unknown) =>
          console.warn('[Payment Roles InApp Error]', err instanceof Error ? err.message : String(err))
        );
    } else {
      // Thanh toán từng phần: thông báo ghi nhận đợt thu & số dư còn nợ (chưa mở khóa xuất xưởng)
      notificationService
        .sendInApp({
          userId: updatedInvoice.work_order.customer_id,
          type: 'PAYMENT_SUCCESS',
          title: `Đã ghi nhận thanh toán một phần hóa đơn ${updatedInvoice.invoice_number}`,
          message: `Quý khách đã thanh toán ${paidNow.toLocaleString('vi-VN')} đ. Số dư còn lại: ${remainingDue.toLocaleString('vi-VN')} đ.`,
          entityType: 'INVOICE',
          entityId: updatedInvoice.id,
        })
        .catch((err: unknown) =>
          console.warn('[Partial Payment Customer InApp Error]', err instanceof Error ? err.message : String(err))
        );

      notificationService
        .sendInAppToRoles(['DESK STAFF'], {
          type: 'PAYMENT_SUCCESS',
          title: `Thu tiền từng phần hóa đơn ${updatedInvoice.invoice_number}`,
          message: `Đã thu ${paidNow.toLocaleString('vi-VN')} đ cho xe ${updatedInvoice.work_order.vehicle.license_plate}. Còn nợ ${remainingDue.toLocaleString('vi-VN')} đ.`,
          entityType: 'INVOICE',
          entityId: updatedInvoice.id,
        })
        .catch((err: unknown) =>
          console.warn('[Partial Payment Roles InApp Error]', err instanceof Error ? err.message : String(err))
        );
    }

    return {
      payment: updatedPayment,
      invoice: updatedInvoice,
      workOrder: updatedWorkOrder,
    };
  }

  /**
   * Ghi nhận thanh toán thủ công: Tiền mặt tại quầy — hỗ trợ thanh toán đủ hoặc từng phần (UC-28, AC-28.1)
   */
  async recordManualPayment(invoiceId: number, userId: number, data: RecordManualPaymentInput) {
    return await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findUnique({
        where: { id: invoiceId },
        include: INVOICE_WORK_ORDER_INCLUDE,
      });

      if (!invoice) throw createHttpError('Không tìm thấy hóa đơn', 404);

      if (invoice.status !== 'ISSUED' && invoice.status !== 'PARTIALLY_PAID') {
        throw createHttpError(
          `Hóa đơn đang ở trạng thái ${invoice.status}. Chỉ có thể ghi nhận thanh toán khi hóa đơn đã Phát hành (ISSUED) hoặc Đang thanh toán dở dang (PARTIALLY_PAID).`,
          422
        );
      }

      const amountDue = Math.round(Number(invoice.amount_due));
      const payAmount = Math.round(Number(data.amount));

      if (!Number.isFinite(payAmount) || payAmount <= 0) {
        throw createHttpError('Số tiền thanh toán phải lớn hơn 0.', 422);
      }

      // Quy tắc QĐ-FDS06 & AC-28.1: Cho phép thanh toán từng phần (0 < payAmount <= amountDue)
      if (payAmount > amountDue) {
        throw createHttpError(
          `Số tiền thanh toán không được vượt quá số tiền còn phải trả (${amountDue.toLocaleString('vi-VN')} đ).`,
          422
        );
      }

      const tendered = data.tenderedAmount !== undefined ? Math.round(Number(data.tenderedAmount)) : payAmount;
      if (data.paymentMethod === 'CASH' && tendered < payAmount) {
        throw createHttpError(
          `Số tiền khách đưa (${tendered.toLocaleString('vi-VN')} đ) không được nhỏ hơn số tiền thanh toán (${payAmount.toLocaleString('vi-VN')} đ).`,
          422
        );
      }

      const changeAmount = Math.max(0, tendered - payAmount);
      const txnRef = data.transactionRef?.trim() || this.generateTxnRef(invoice.invoice_number);

      // Tạo bản ghi Payment
      const payment = await tx.payment.create({
        data: {
          invoice_id: invoiceId,
          payment_method: data.paymentMethod as PaymentMethod,
          amount: payAmount,
          tendered_amount: tendered,
          transaction_ref: txnRef,
          gateway_provider: 'MANUAL',
          status: PaymentStatus.PENDING,
          received_by_id: userId,
        },
      });

      // Hoàn tất đợt thanh toán tài chính (tất toán hoặc từng phần)
      const result = await this.finalizePayment(tx, {
        invoice,
        paymentId: payment.id,
        paymentMethod: data.paymentMethod as PaymentMethod,
        amount: payAmount,
        tenderedAmount: tendered,
        transactionRef: txnRef,
        receivedById: userId,
      });

      const isFullyPaid = result.invoice.status === 'PAID';
      return {
        paymentId: result.payment.id,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        paymentMethod: data.paymentMethod,
        amount: payAmount,
        amountDue: Number(result.invoice.amount_due),
        tenderedAmount: tendered,
        changeAmount,
        transactionRef: txnRef,
        paidAt: result.payment.paid_at,
        invoiceStatus: result.invoice.status,
        workOrderStatus: result.workOrder ? result.workOrder.status : invoice.work_order.status,
        message: isFullyPaid
          ? 'Ghi nhận thanh toán thành công và đã hoàn tất tài chính.'
          : `Đã ghi nhận thanh toán từng phần (${payAmount.toLocaleString('vi-VN')} đ). Còn nợ ${Number(result.invoice.amount_due).toLocaleString('vi-VN')} đ.`,
      };
    });
  }

  /**
   * Tra cứu trạng thái giao dịch thanh toán (hỗ trợ Polling và tự động kiểm tra hết hạn)
   */
  async getPaymentStatus(paymentId: number, userId?: number, userRoles?: string[]) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        invoice: {
          include: {
            work_order: {
              select: { id: true, wo_number: true, status: true, customer_id: true },
            },
          },
        },
      },
    });

    if (!payment) {
      throw createHttpError('Không tìm thấy giao dịch thanh toán', 404);
    }

    this.assertPaymentAccess(payment.invoice.work_order.customer_id, userId, userRoles);

    const workOrderSummary = {
      id: payment.invoice.work_order.id,
      wo_number: payment.invoice.work_order.wo_number,
      status: payment.invoice.work_order.status,
    };

    // Kiểm tra timeout nếu payment vẫn đang PENDING
    if (payment.status === PaymentStatus.PENDING && payment.expires_at) {
      if (new Date() > payment.expires_at) {
        const updated = await prisma.payment.update({
          where: { id: paymentId },
          data: {
            status: PaymentStatus.FAILED,
            failure_reason: 'Giao dịch hết thời gian chờ thanh toán (Timeout 15 phút)',
          },
        });
        return {
          id: updated.id,
          status: updated.status,
          amount: Number(updated.amount),
          failureReason: updated.failure_reason,
          paidAt: updated.paid_at,
          expiresAt: updated.expires_at,
          invoice: {
            id: payment.invoice.id,
            invoiceNumber: payment.invoice.invoice_number,
            status: payment.invoice.status,
            amountDue: Number(payment.invoice.amount_due),
          },
          workOrder: workOrderSummary,
        };
      }
    }

    return {
      id: payment.id,
      status: payment.status,
      amount: Number(payment.amount),
      failureReason: payment.failure_reason,
      paidAt: payment.paid_at,
      expiresAt: payment.expires_at,
      invoice: {
        id: payment.invoice.id,
        invoiceNumber: payment.invoice.invoice_number,
        status: payment.invoice.status,
        amountDue: Number(payment.invoice.amount_due),
      },
      workOrder: workOrderSummary,
    };
  }

  /**
   * Hủy giao dịch thanh toán đang ở trạng thái PENDING để chuyển phương thức khác (UC-28)
   */
  async cancelPendingPayment(paymentId: number, userId: number, reason?: string, userRoles?: string[]) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        invoice: {
          include: {
            work_order: { select: { customer_id: true } },
          },
        },
      },
    });

    if (!payment) {
      throw createHttpError('Không tìm thấy giao dịch thanh toán', 404);
    }

    this.assertPaymentAccess(
      payment.invoice?.work_order?.customer_id,
      userId,
      userRoles,
      'Bạn không có quyền hủy giao dịch thanh toán này.'
    );

    if (payment.status !== PaymentStatus.PENDING) {
      throw createHttpError(
        `Giao dịch đang ở trạng thái ${payment.status}. Chỉ có thể hủy giao dịch đang Chờ thanh toán (PENDING).`,
        422
      );
    }

    const updated = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.FAILED,
        failure_reason: reason?.trim() || 'Nhân viên quầy hủy để chuyển phương thức khác',
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      failureReason: updated.failure_reason,
      message: 'Đã hủy giao dịch thanh toán đang chờ.',
    };
  }

  /**
   * Giả lập thanh toán QR thành công (chỉ dùng cho môi trường Test / Dev)
   */
  async simulateQrSuccess(paymentId: number, userId: number, userRoles?: string[]) {
    if (process.env.NODE_ENV === 'production' || process.env.SEPAY_ENV === 'production') {
      throw createHttpError('Tính năng giả lập thanh toán bị vô hiệu hóa trên môi trường production', 403);
    }
    return await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: {
          invoice: {
            include: {
              work_order: {
                include: { customer: true, vehicle: true, advisor: true },
              },
            },
          },
        },
      });

      if (!payment) {
        throw createHttpError('Không tìm thấy giao dịch thanh toán', 404);
      }

      this.assertPaymentAccess(
        payment.invoice?.work_order?.customer_id,
        userId,
        userRoles,
        'Bạn không có quyền giả lập thanh toán cho giao dịch này.'
      );

      if (payment.status === PaymentStatus.SUCCESS) {
        return {
          paymentId: payment.id,
          invoiceId: payment.invoice_id,
          status: 'SUCCESS',
          message: 'Giao dịch đã được thanh toán trước đó.',
        };
      }

      const mockPayload = {
        vnp_ResponseCode: '00',
        vnp_TransactionStatus: '00',
        vnp_TransactionNo: `SIMULATED_${Date.now()}`,
        simulated: true,
      };

      const result = await this.finalizePayment(tx, {
        invoice: payment.invoice,
        paymentId: payment.id,
        paymentMethod: PaymentMethod.QR_TRANSFER,
        amount: Math.round(Number(payment.amount)),
        transactionRef: payment.transaction_ref,
        paymentPayload: mockPayload,
        receivedById: userId,
      });

      return {
        paymentId: result.payment.id,
        invoiceId: result.invoice.id,
        invoiceNumber: result.invoice.invoice_number,
        status: result.payment.status,
        amount: Number(result.payment.amount),
        workOrderStatus: result.workOrder ? result.workOrder.status : payment.invoice.work_order.status,
        message: 'Giả lập thanh toán trực tuyến thành công!',
      };
    });
  }

  /**
   * Tạo phiên thanh toán SePay (VietQR / Napas) cho hóa đơn
   */
  async createSepayPayment(
    invoiceId: number,
    userId: number,
    userRoles?: string[],
    returnUrl?: string,
    cancelUrl?: string,
    requestedAmount?: number
  ) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: INVOICE_WORK_ORDER_INCLUDE,
    });

    if (!invoice) throw createHttpError('Hóa đơn không tồn tại.', 404);

    // Kiểm tra quyền hạn nếu là CUSTOMER
    const isCustomer = userRoles?.includes('CUSTOMER');
    if (isCustomer && invoice.work_order.customer_id !== userId) {
      throw createHttpError('Bạn không có quyền thanh toán hóa đơn này.', 403);
    }

    if (invoice.status === 'PAID') throw createHttpError('Hóa đơn đã được thanh toán hoàn tất.', 400);

    if (invoice.status === 'CANCELLED') {
      throw createHttpError('Hóa đơn đã bị hủy, không thể thanh toán.', 422);
    }

    const amountDue = Math.round(Number(invoice.amount_due));
    if (amountDue <= 0) {
      throw createHttpError('Số tiền cần thanh toán phải lớn hơn 0.', 400);
    }

    let payAmount = amountDue;
    if (requestedAmount !== undefined && requestedAmount !== null) {
      const parsed = Math.round(Number(requestedAmount));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw createHttpError('Số tiền thanh toán phải là số dương hợp lệ.', 400);
      }
      if (parsed > amountDue) {
        throw createHttpError(
          `Số tiền thanh toán (${parsed.toLocaleString('vi-VN')} đ) không được vượt quá số nợ còn lại (${amountDue.toLocaleString('vi-VN')} đ).`,
          400
        );
      }
      payAmount = parsed;
    }

    const safeReturnUrl = this.validateRedirectUrl(returnUrl, 'returnUrl');
    const safeCancelUrl = this.validateRedirectUrl(cancelUrl, 'cancelUrl');

    // Đánh dấu FAILED các giao dịch PENDING trước đó của hóa đơn này
    await prisma.payment.updateMany({
      where: {
        invoice_id: invoiceId,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.FAILED,
        failure_reason: 'Khởi tạo phiên thanh toán SePay mới',
      },
    });

    // Tạo mã đơn hàng duy nhất cho SePay
    const orderInvoiceNumber = `${invoice.invoice_number}-${Date.now().toString().slice(-4)}`;

    const { checkoutUrl, fields } = initSepayOneTimePaymentFields({
      order_invoice_number: orderInvoiceNumber,
      order_amount: payAmount,
      order_description: `Thanh toan HD ${invoice.invoice_number}`,
      success_url: safeReturnUrl,
      cancel_url: safeCancelUrl,
      customer_id: String(invoice.work_order.customer_id),
    });

    const payment = await prisma.payment.create({
      data: {
        invoice_id: invoice.id,
        amount: payAmount,
        payment_method: PaymentMethod.QR_TRANSFER,
        status: PaymentStatus.PENDING,
        transaction_ref: orderInvoiceNumber,
        payment_url: checkoutUrl,
        expires_at: new Date(Date.now() + 15 * 60 * 1000), // 15 phút
      },
    });

    const bankCode = process.env.SEPAY_BANK_CODE || 'MB';
    const bankName = process.env.SEPAY_BANK_NAME || 'MBBank';
    const bankAccountNo = process.env.SEPAY_BANK_ACCOUNT_NO || '0379888888';
    const bankAccountName = process.env.SEPAY_BANK_ACCOUNT_NAME || 'CAR SERVICE CENTER';
    const transferContent = invoice.invoice_number;
    const qrCodeUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(bankAccountNo)}&bank=${encodeURIComponent(bankCode)}&amount=${payAmount}&des=${encodeURIComponent(transferContent)}&template=compact`;

    return {
      paymentId: payment.id,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      amount: payAmount,
      amountDue,
      checkoutUrl,
      fields,
      expiresAt: payment.expires_at,
      bankInfo: {
        bankCode,
        bankName,
        accountNumber: bankAccountNo,
        accountName: bankAccountName,
        transferContent,
        amount: payAmount,
        qrCodeUrl,
      },
    };
  }

  /**
   * Phương thức chung xử lý quyết toán hóa đơn khi nhận thông báo thanh toán từ SePay
   */
  private async processPaymentSettlement(params: {
    orderInvoiceNumber: string;
    paidAmount: number;
    transactionId: string;
    rawPayload: Record<string, unknown>;
  }) {
    const { orderInvoiceNumber, paidAmount, transactionId, rawPayload } = params;

    // Tìm payment theo transaction_ref trước, hoặc tìm theo invoice_number
    let payment = await prisma.payment.findUnique({
      where: { transaction_ref: orderInvoiceNumber },
      include: {
        invoice: {
          include: {
            work_order: {
              include: { customer: true, vehicle: true, advisor: true },
            },
          },
        },
      },
    });

    if (!payment) {
      // 1. Chuẩn hóa mã hóa đơn: Tạo các biến thể có/không có dấu gạch nối
      const variants = new Set<string>();
      variants.add(orderInvoiceNumber);
      variants.add(orderInvoiceNumber.replace(/[^A-Za-z0-9]/g, ''));

      // Nếu ngân hàng gửi dạng không dấu gạch: INV2026113163 -> tạo biến thể INV-202611-3163
      const rawDigitsMatch = orderInvoiceNumber.match(/^INV(\d{6})(\d{3,4})$/i);
      if (rawDigitsMatch) {
        variants.add(`INV-${rawDigitsMatch[1]}-${rawDigitsMatch[2]}`);
      }

      // Nếu có suffix 4 số ngẫu nhiên: INV-202611-3163-1234 -> tạo biến thể INV-202611-3163
      const suffixMatch = orderInvoiceNumber.match(/^(INV-\d+-\d+)-\d+$/i);
      if (suffixMatch) {
        variants.add(suffixMatch[1]);
      }

      // Thử tìm theo danh sách các biến thể
      let invoice = await prisma.invoice.findFirst({
        where: {
          invoice_number: { in: Array.from(variants) },
        },
        include: {
          work_order: {
            include: { customer: true, vehicle: true, advisor: true },
          },
          payments: {
            where: { status: PaymentStatus.PENDING },
            orderBy: { id: 'desc' },
          },
        },
      });

      // Nếu vẫn chưa thấy, tìm trong các hóa đơn chưa quyết toán bằng chuỗi chuẩn hóa chỉ gồm chữ và số
      if (!invoice) {
        const cleanTarget = orderInvoiceNumber.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        const pendingInvoices = await prisma.invoice.findMany({
          where: { status: { in: ['ISSUED', 'PARTIALLY_PAID'] } },
          include: {
            work_order: {
              include: { customer: true, vehicle: true, advisor: true },
            },
            payments: {
              where: { status: PaymentStatus.PENDING },
              orderBy: { id: 'desc' },
            },
          },
        });

        invoice =
          pendingInvoices.find(
            (inv) => inv.invoice_number.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === cleanTarget
          ) || null;
      }

      if (!invoice) {
        // Hỗ trợ nút "Gửi thử" của SePay khi truyền mã giao dịch mẫu/test
        const isTestCode =
          orderInvoiceNumber.toUpperCase().includes('TEST') ||
          orderInvoiceNumber === '0' ||
          rawPayload?.id === 1 ||
          rawPayload?.is_test === true;

        if (isTestCode) {
          return {
            success: true,
            message: `Xác nhận webhook test từ SePay thành công (mã thử nghiệm: ${orderInvoiceNumber})`,
          };
        }

        throw createHttpError(`Không tìm thấy hóa đơn tương ứng với mã: ${orderInvoiceNumber}`, 404);
      }

      if (invoice.payments && invoice.payments.length > 0) {
        payment = {
          ...invoice.payments[0],
          invoice,
        };
      } else {
        // Tạo payment mới nếu chưa có bản ghi pending (ví dụ khách quét mã VietQR tĩnh chuyển thẳng)
        const newPayment = await prisma.payment.create({
          data: {
            invoice_id: invoice.id,
            amount: paidAmount > 0 ? paidAmount : Math.round(Number(invoice.amount_due)),
            payment_method: PaymentMethod.QR_TRANSFER,
            status: PaymentStatus.PENDING,
            transaction_ref: orderInvoiceNumber,
          },
        });
        payment = {
          ...newPayment,
          invoice,
        };
      }
    }

    // Idempotency: Nếu đã SUCCESS thì trả về thành công ngay lập tức
    if (payment.status === PaymentStatus.SUCCESS || payment.invoice.status === 'PAID') {
      return {
        success: true,
        message: 'Hóa đơn đã được quyết toán thành công trước đó.',
        paymentId: payment.id,
        invoiceId: payment.invoice.id,
        invoiceNumber: payment.invoice.invoice_number,
      };
    }

    if (
      payment.invoice.status &&
      payment.invoice.status !== 'ISSUED' &&
      payment.invoice.status !== 'PARTIALLY_PAID'
    ) {
      throw createHttpError(`Hóa đơn ở trạng thái ${payment.invoice.status} không thể quyết toán.`, 422);
    }

    const expectedDue = Math.round(Number(payment.invoice.amount_due));
    const paymentAmount = Math.round(Number(payment.amount));
    const expectedAmount =
      paymentAmount > 0 && expectedDue > 0 ? Math.min(paymentAmount, expectedDue) : expectedDue;
    if (paidAmount > 0 && expectedAmount > 0 && paidAmount < expectedAmount) {
      throw createHttpError(
        `Số tiền thanh toán (${paidAmount}) nhỏ hơn số tiền cần thanh toán (${expectedAmount}).`,
        422
      );
    }

    const finalAmount = paidAmount > 0 ? paidAmount : Math.round(Number(payment.amount));

    return await prisma.$transaction(async (tx) => {
      if (typeof tx.payment?.findUnique === 'function') {
        const currentPayment = await tx.payment.findUnique({
          where: { id: payment.id },
          include: { invoice: true },
        });
        if (currentPayment?.status === PaymentStatus.SUCCESS || currentPayment?.invoice?.status === 'PAID') {
          return {
            success: true,
            message: 'Hóa đơn đã được quyết toán thành công trước đó.',
            paymentId: currentPayment.id,
            invoiceId: currentPayment.invoice.id,
            invoiceNumber: currentPayment.invoice.invoice_number,
          };
        }
      }

      const result = await this.finalizePayment(tx, {
        invoice: payment.invoice,
        paymentId: payment.id,
        paymentMethod: PaymentMethod.QR_TRANSFER,
        amount: finalAmount,
        transactionRef: transactionId,
        paymentPayload: rawPayload as Prisma.InputJsonValue,
      });

      return {
        success: true,
        paymentId: result.payment.id,
        invoiceId: result.invoice.id,
        invoiceNumber: result.invoice.invoice_number,
        message: 'Thanh toán SePay thành công. Hóa đơn đã được quyết toán!',
      };
    });
  }

  /**
   * Xử lý IPN / Webhook từ SePay (Hỗ trợ cả SePay Payment Gateway và SePay Bank Hub Webhook)
   */
  async handleSepayIpn(
    payload: {
      transferType?: string;
      transferAmount?: number;
      content?: string;
      description?: string;
      referenceCode?: string;
      code?: string;
      id?: string | number;
      order?: { order_invoice_number?: string; order_amount?: string | number; order_status?: string };
      transaction?: { transaction_id?: string };
      [key: string]: unknown;
    },
    secretKeyHeader?: string | string[],
    authHeader?: string | string[]
  ) {
    const start = Date.now();
    if (!verifySepayIpnSecretKey(secretKeyHeader, authHeader)) {
      recordExternalCall('sepay', false, Date.now() - start, 'INVALID_IPN_SECRET');
      throw createHttpError('Unauthorized: Khóa xác thực X-Secret-Key hoặc API Key không hợp lệ.', 401);
    }
    recordExternalCall('sepay', true, Date.now() - start);

    // 1. Kiểm tra nếu là payload từ SePay Bank Hub Webhook (my.sepay.vn Webhook chuyển khoản ngân hàng)
    const isBankHub =
      payload &&
      (payload.transferType !== undefined ||
        payload.transferAmount !== undefined ||
        payload.gateway !== undefined);

    if (isBankHub) {
      if (payload.transferType && payload.transferType !== 'in') {
        return {
          success: true,
          message: `Bỏ qua giao dịch tiền ra (transferType: ${payload.transferType})`,
        };
      }

      // Trích xuất mã hóa đơn từ payload.code hoặc từ regex nội dung ck (content)
      const extractedCode = payload.code || extractInvoiceNumberFromContent(payload.content);
      if (!extractedCode) {
        return {
          success: true,
          message: `Bỏ qua giao dịch: Không tìm thấy mã hóa đơn (INV-...) trong nội dung "${payload.content}"`,
        };
      }

      const orderInvoiceNumber = extractedCode;
      const paidAmount = Math.round(Number(payload.transferAmount || 0));
      const transactionId = String(payload.referenceCode || payload.id || `SEPAY_${Date.now()}`);

      return await this.processPaymentSettlement({
        orderInvoiceNumber,
        paidAmount,
        transactionId,
        rawPayload: payload,
      });
    }

    // 2. Xử lý payload từ SePay Payment Gateway Checkout (sepay-pg)
    const notificationType = payload?.notification_type;
    const orderStatus = payload?.order?.order_status;

    if (notificationType !== 'ORDER_PAID' && orderStatus !== 'CAPTURED') {
      return {
        success: true,
        message: `Bỏ qua thông báo không phải thanh toán thành công (type: ${notificationType})`,
      };
    }

    const orderInvoiceNumber = payload?.order?.order_invoice_number;
    if (!orderInvoiceNumber) {
      throw createHttpError('Dữ liệu IPN thiếu order_invoice_number.', 400);
    }

    const paidAmount = Math.round(Number(payload?.order?.order_amount || 0));
    const transactionId = payload?.transaction?.transaction_id || orderInvoiceNumber;

    return await this.processPaymentSettlement({
      orderInvoiceNumber,
      paidAmount,
      transactionId,
      rawPayload: payload,
    });
  }

  /**
   * Tra cứu trạng thái thanh toán hiện tại của hóa đơn
   */
  async getInvoicePaymentStatus(invoiceId: number, userId?: number, userRoles?: string[]) {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        work_order: true,
        payments: {
          orderBy: { id: 'desc' },
          take: 1,
        },
      },
    });

    if (!invoice) {
      throw createHttpError('Hóa đơn không tồn tại.', 404);
    }

    const isCustomer = userRoles?.includes('CUSTOMER');
    if (isCustomer && userId && invoice.work_order?.customer_id !== userId) {
      throw createHttpError('Bạn không có quyền xem thông tin hóa đơn này.', 403);
    }

    const latestPayment = invoice.payments[0] || null;

    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      status: invoice.status,
      amountDue: Number(invoice.amount_due),
      totalAmount: Number(invoice.total_amount),
      isPaid: invoice.status === 'PAID',
      workOrderStatus: invoice.work_order?.status || null,
      payment: latestPayment
        ? {
            id: latestPayment.id,
            status: latestPayment.status,
            amount: Number(latestPayment.amount),
            paymentMethod: latestPayment.payment_method,
            transactionRef: latestPayment.transaction_ref,
            paidAt: latestPayment.paid_at,
          }
        : null,
    };
  }
}

export const paymentService = new PaymentService();

