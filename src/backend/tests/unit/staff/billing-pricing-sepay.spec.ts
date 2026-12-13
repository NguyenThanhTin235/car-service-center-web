import { describe, it, expect, beforeEach } from 'vitest';
import { calculatePricingTotals, PricingLineItemInput } from '../../../src/utils/pricing-calculator.util';
import { signSepayFields, initSepayOneTimePaymentFields, getSepayCheckoutUrl, getSepayConfig, verifySepayIpnSecretKey, extractInvoiceNumberFromContent } from '../../../src/utils/sepay.util';
import * as crypto from 'crypto';

// ============================================================================
// Merged from: tests/unit/billing/pricing-calculator.spec.ts
// ============================================================================
describe('Pricing Calculator (Zero-Tax Policy & Fixed Labour Price)', () => {
  it("[AT-UT-479][UC-37] TH-01: Tính giá cơ bản không chiết khấu, không thuế", () => {
    const lines: PricingLineItemInput[] = [
      {
        lineType: 'LABOUR',
        description: 'Tiền công bảo dưỡng',
        quantity: 1,
        unitPrice: 200000, // Cố định
      },
      {
        lineType: 'PART',
        description: 'Lọc nhớt chính hãng',
        quantity: 1,
        unitPrice: 150000,
      },
      {
        lineType: 'PART',
        description: 'Dầu động cơ 4L',
        quantity: 4,
        unitPrice: 120000,
      },
    ];

    const result = calculatePricingTotals({ lines });

    expect(result.subtotal).toBe(200000 + 150000 + 4 * 120000); // 830,000
    expect(result.discountAmount).toBe(0);
    expect(result.taxRate).toBe(0);
    expect(result.taxAmount).toBe(0);
    expect(result.grandTotal).toBe(830000);
    expect(result.breakdown.totalLabour).toBe(200000);
    expect(result.breakdown.totalParts).toBe(630000);
  });

  it("[AT-UT-480][UC-37] TH-02: Chiết khấu tiền mặt cố định và chặn âm", () => {
    const lines: PricingLineItemInput[] = [
      {
        lineType: 'LABOUR',
        description: 'Tiền công sửa chữa',
        quantity: 1,
        unitPrice: 500000,
      },
    ];

    // Chiết khấu 100k
    const res1 = calculatePricingTotals({ lines, discountAmount: 100000 });
    expect(res1.subtotal).toBe(500000);
    expect(res1.discountAmount).toBe(100000);
    expect(res1.grandTotal).toBe(400000);

    // Chiết khấu vượt quá Subtotal -> phải bị chặn tại Subtotal, GrandTotal = 0
    const res2 = calculatePricingTotals({ lines, discountAmount: 700000 });
    expect(res2.subtotal).toBe(500000);
    expect(res2.discountAmount).toBe(500000);
    expect(res2.grandTotal).toBe(0);
  });

  it("[AT-UT-481][UC-37] TH-03: Chiết khấu phần trăm làm tròn nguyên VND", () => {
    const lines: PricingLineItemInput[] = [
      {
        lineType: 'PACKAGE',
        description: 'Gói chăm sóc xe chuyên sâu',
        quantity: 1,
        unitPrice: 1250000,
      },
    ];

    // Giảm 15% của 1,250,000 = 187,500
    const result = calculatePricingTotals({ lines, discountPercent: 15 });
    expect(result.subtotal).toBe(1250000);
    expect(result.discountAmount).toBe(187500);
    expect(result.grandTotal).toBe(1250000 - 187500);
    expect(result.taxAmount).toBe(0);
  });

  it("[AT-UT-482][UC-37] TH-04: Chiết khấu theo hạng thành viên Member Tier", () => {
    const lines: PricingLineItemInput[] = [
      {
        lineType: 'LABOUR',
        description: 'Tiền công đồng sơn',
        quantity: 1,
        unitPrice: 1000000,
      },
      {
        lineType: 'PART',
        description: 'Sơn lót & Vật tư',
        quantity: 1,
        unitPrice: 2000000,
      },
    ];

    // SILVER: Giảm 5% tiền công = 50,000
    const resSilver = calculatePricingTotals({ lines, memberTier: 'SILVER' });
    expect(resSilver.discountAmount).toBe(50000);
    expect(resSilver.grandTotal).toBe(3000000 - 50000);

    // GOLD: Giảm 10% tiền công = 100,000
    const resGold = calculatePricingTotals({ lines, memberTier: 'GOLD' });
    expect(resGold.discountAmount).toBe(100000);
    expect(resGold.grandTotal).toBe(3000000 - 100000);

    // VIP: Giảm 15% tiền công (150,000) + 5% phụ tùng (100,000) = 250,000
    const resVip = calculatePricingTotals({ lines, memberTier: 'VIP' });
    expect(resVip.discountAmount).toBe(250000);
    expect(resVip.grandTotal).toBe(3000000 - 250000);
  });

  it("[AT-UT-483][UC-37] TH-05: Hàng bảo hành / quà tặng đơn giá 0 đ", () => {
    const lines: PricingLineItemInput[] = [
      {
        lineType: 'PART',
        description: 'Bảo hành thay còi xe',
        quantity: 1,
        unitPrice: 0,
      },
      {
        lineType: 'LABOUR',
        description: 'Công kiểm tra bảo hành',
        quantity: 1,
        unitPrice: 0,
      },
    ];

    const result = calculatePricingTotals({ lines });
    expect(result.subtotal).toBe(0);
    expect(result.discountAmount).toBe(0);
    expect(result.grandTotal).toBe(0);
  });

  it("[AT-UT-484][UC-37] TH-06: Bất biến tài chính (Zero-Tax Invariant)", () => {
    const lines: PricingLineItemInput[] = [
      { lineType: 'PACKAGE', description: 'Gói định kỳ', quantity: 1, unitPrice: 850000 },
      { lineType: 'FEE', description: 'Phí cứu hộ', quantity: 1, unitPrice: 300000 },
    ];

    const result = calculatePricingTotals({ lines, discountPercent: 10 });
    // Bất biến: GrandTotal + DiscountAmount === Subtotal
    expect(result.grandTotal + result.discountAmount).toBe(result.subtotal);
    // Bất biến: Tax luôn bằng 0
    expect(result.taxAmount).toBe(0);
    expect(result.taxRate).toBe(0);
  });
});

// ============================================================================
// Merged from: tests/unit/billing/sepay-util.spec.ts
// ============================================================================
describe('Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY)', () => {
  const secretKey = 'test_secret_key_12345';
  const merchantId = 'TEST_MERCHANT_01';

  beforeEach(() => {
    process.env.SEPAY_ENV = 'sandbox';
    process.env.SEPAY_MERCHANT_ID = merchantId;
    process.env.SEPAY_SECRET_KEY = secretKey;
    process.env.SEPAY_API_KEY = 'test_api_key_bank_hub_67890';
    process.env.SEPAY_CHECKOUT_VERSION = 'v1';
    delete process.env.SEPAY_BYPASS_WEBHOOK_AUTH;
  });

  it("[AT-UT-485][UC-28] SEPAY-01: getSepayCheckoutUrl() trả về URL sandbox hoặc production chính xác", () => {
    expect(getSepayCheckoutUrl({ env: 'sandbox', checkout_version: 'v1' })).toBe(
      'https://pay-sandbox.sepay.vn/v1/checkout/init'
    );
    expect(getSepayCheckoutUrl({ env: 'production', checkout_version: 'v1' })).toBe(
      'https://pay.sepay.vn/v1/checkout/init'
    );
  });

  it("[AT-UT-486][UC-28] SEPAY-02: signSepayFields() tạo chữ ký HMAC-SHA256 Base64 đúng thứ tự canonical", () => {
    const fields = {
      merchant: merchantId,
      operation: 'PURCHASE',
      payment_method: 'BANK_TRANSFER',
      order_amount: 1425000,
      currency: 'VND',
      order_invoice_number: 'INV-202611-001',
      order_description: 'Thanh toan hoa don INV-202611-001',
      success_url: 'http://localhost:3000/customer/invoices?status=success',
      cancel_url: 'http://localhost:3000/customer/invoices?status=cancel',
    };

    const signature = signSepayFields(fields, secretKey);
    expect(typeof signature).toBe('string');
    expect(signature.length).toBeGreaterThan(20);

    // Kiểm tra tính lại thủ công
    const canonicalOrder = [
      'merchant',
      'env',
      'operation',
      'payment_method',
      'order_amount',
      'currency',
      'order_invoice_number',
      'order_description',
      'customer_id',
      'agreement_id',
      'agreement_name',
      'agreement_type',
      'agreement_payment_frequency',
      'agreement_amount_per_payment',
      'success_url',
      'error_url',
      'cancel_url',
      'order_id',
    ];

    const signedParts: string[] = [];
    for (const key of canonicalOrder) {
      if ((fields as any)[key] !== undefined) {
        signedParts.push(`${key}=${(fields as any)[key]}`);
      }
    }
    const expectedHmac = crypto.createHmac('sha256', secretKey).update(signedParts.join(',')).digest('base64');
    expect(signature).toBe(expectedHmac);
  });

  it("[AT-UT-487][UC-28] SEPAY-03: initSepayOneTimePaymentFields() chuẩn bị đầy đủ trường và URL checkout", () => {
    const result = initSepayOneTimePaymentFields({
      order_invoice_number: 'INV-202611-001',
      order_amount: 1425000,
      order_description: 'Thanh toan don hang',
    });

    expect(result.checkoutUrl).toBe('https://pay-sandbox.sepay.vn/v1/checkout/init');
    expect(result.fields.merchant).toBe(merchantId);
    expect(result.fields.operation).toBe('PURCHASE');
    expect(result.fields.order_amount).toBe(1425000);
    expect(result.fields.order_invoice_number).toBe('INV-202611-001');
    expect(result.fields.currency).toBe('VND');
    expect(result.fields.signature).toBeDefined();
  });

  it("[AT-UT-488][UC-28] SEPAY-04: verifySepayIpnSecretKey() xác thực đúng khi header khớp secret key hoặc Authorization Apikey", () => {
    expect(verifySepayIpnSecretKey(secretKey)).toBe(true);
    expect(verifySepayIpnSecretKey('wrong_secret_key')).toBe(false);
    expect(verifySepayIpnSecretKey(undefined)).toBe(false);
    expect(verifySepayIpnSecretKey('')).toBe(false);

    // SePay Bank Hub Authorization header
    expect(verifySepayIpnSecretKey(undefined, 'Apikey test_api_key_bank_hub_67890')).toBe(true);
    expect(verifySepayIpnSecretKey(undefined, 'Bearer test_api_key_bank_hub_67890')).toBe(true);
    expect(verifySepayIpnSecretKey(undefined, 'Apikey wrong_api_key')).toBe(false);
  });

  it("[AT-UT-489][UC-28] SEPAY-05: extractInvoiceNumberFromContent() trích xuất chính xác mã INV", () => {
    expect(extractInvoiceNumberFromContent('Thanh toan INV-202611-0001 tien sua xe')).toBe('INV-202611-0001');
    expect(extractInvoiceNumberFromContent('CK INV-202611-002')).toBe('INV-202611-002');
    expect(extractInvoiceNumberFromContent('MBVCB.17250106494.723870.INVQR5K02.CT')).toBe('INVQR5K02');
    expect(extractInvoiceNumberFromContent('No invoice here')).toBeNull();
    expect(extractInvoiceNumberFromContent('')).toBeNull();
    expect(extractInvoiceNumberFromContent(undefined)).toBeNull();
  });

  it("[AT-UT-490][UC-28] SEPAY-06: getSepayConfig() throws in production when SEPAY_SECRET_KEY is missing and blocks webhook bypass", () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origSecret = process.env.SEPAY_SECRET_KEY;
    const origBypass = process.env.SEPAY_BYPASS_WEBHOOK_AUTH;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.SEPAY_SECRET_KEY;
      expect(() => getSepayConfig()).toThrow(/SEPAY_SECRET_KEY/);

      process.env.SEPAY_SECRET_KEY = 'prod_secret_123';
      process.env.SEPAY_BYPASS_WEBHOOK_AUTH = 'true';
      expect(verifySepayIpnSecretKey(undefined, undefined)).toBe(false);
    } finally {
      process.env.NODE_ENV = origNodeEnv;
      process.env.SEPAY_SECRET_KEY = origSecret;
      if (origBypass === undefined) delete process.env.SEPAY_BYPASS_WEBHOOK_AUTH;
      else process.env.SEPAY_BYPASS_WEBHOOK_AUTH = origBypass;
    }
  });
});
