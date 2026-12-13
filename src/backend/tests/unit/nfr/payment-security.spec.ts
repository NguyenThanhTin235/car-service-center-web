import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentStatus } from '@prisma/client';
import prisma from '../../../src/utils/prisma';
import { PaymentService } from '../../../src/services/payment.service';

describe('PaymentService Security & Integrity Guards', () => {
  let paymentService: PaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    paymentService = new PaymentService();
  });

  it("[AT-UT-381][NFR-SYS] rejects SePay IPN underpayment (paidAmount < invoice.amount_due) with 422", async () => {
    vi.spyOn(prisma.payment, 'findUnique').mockResolvedValue({
      id: 10,
      status: PaymentStatus.PENDING,
      amount: 500000,
      invoice: {
        id: 20,
        invoice_number: 'INV-202612-0001',
        status: 'ISSUED',
        amount_due: 500000,
        work_order: { customer_id: 1 },
      },
    } as any);

    await expect(
      (paymentService as any).processPaymentSettlement({
        orderInvoiceNumber: 'INV-202612-0001',
        paidAmount: 1000,
        transactionId: 'TXN-UNDERPAY',
        rawPayload: {},
      })
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it("[AT-UT-382][NFR-SYS] rejects SePay IPN settlement for DRAFT invoices with 422", async () => {
    vi.spyOn(prisma.payment, 'findUnique').mockResolvedValue({
      id: 11,
      status: PaymentStatus.PENDING,
      amount: 500000,
      invoice: {
        id: 21,
        invoice_number: 'INV-202612-0002',
        status: 'DRAFT',
        amount_due: 500000,
        work_order: { customer_id: 1 },
      },
    } as any);

    await expect(
      (paymentService as any).processPaymentSettlement({
        orderInvoiceNumber: 'INV-202612-0002',
        paidAmount: 500000,
        transactionId: 'TXN-DRAFT',
        rawPayload: {},
      })
    ).rejects.toMatchObject({ statusCode: 422 });
  });

  it("[AT-UT-383][NFR-SYS] blocks IDOR when a CUSTOMER accesses or cancels another customer payment (403)", async () => {
    vi.spyOn(prisma.payment, 'findUnique').mockResolvedValue({
      id: 12,
      status: PaymentStatus.PENDING,
      amount: 200000,
      invoice: {
        id: 22,
        invoice_number: 'INV-202612-0003',
        status: 'ISSUED',
        amount_due: 200000,
        work_order: { id: 30, wo_number: 'WO-1', status: 'BILLING_REQUESTED', customer_id: 999 },
      },
    } as any);

    await expect(
      paymentService.getPaymentStatus(12, 123, ['CUSTOMER'])
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      paymentService.cancelPendingPayment(12, 123, 'test', ['CUSTOMER'])
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("[AT-UT-384][NFR-SYS] rejects unallowed external returnUrl in createSepayPayment with 400", async () => {
    vi.spyOn(prisma.invoice, 'findUnique').mockResolvedValue({
      id: 23,
      invoice_number: 'INV-202612-0004',
      status: 'ISSUED',
      amount_due: 300000,
      work_order: { customer_id: 123, customer: {}, vehicle: {}, advisor: {} },
    } as any);

    await expect(
      paymentService.createSepayPayment(23, 123, ['CUSTOMER'], 'https://evil.example/phish')
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
