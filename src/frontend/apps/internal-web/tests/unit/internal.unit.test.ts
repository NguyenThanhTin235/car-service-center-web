import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDashboardPathByRole } from '../../src/utils/roleRedirect.ts';
import { getInventoryItemAvailable, getPartEffectiveAvailable } from '../../src/utils/stockAvailability.ts';
import { parsePercentInput, parseVndMoneyInput } from '../../src/lib/utils/number-input.ts';
import { formatDisplayNotes } from '../../src/lib/utils/notes.ts';
import { validateEmail, validateLicensePlate, validatePhone, validatePrice } from '../../src/lib/utils/validators.ts';

// ============================================================================
// Merged from: apps/internal-web/tests/unit/internal-logic.test.ts
// ============================================================================
{
describe('Internal Portal Pure Seams — Unit Tests', () => {
  describe('getDashboardPathByRole', () => {
    it("[AT-FE-INT-001][UC-03] routes ADMIN, MANAGER, DESK STAFF, and SA to their internal workspaces", () => {
      assert.equal(getDashboardPathByRole(['ADMIN']), '/admin');
      assert.equal(getDashboardPathByRole(['MANAGER']), '/dashboard');
      assert.equal(getDashboardPathByRole(['DESK STAFF']), '/staff');
      assert.equal(getDashboardPathByRole(['SA']), '/advisor');
    });

    it("[AT-FE-INT-002][UC-03] never routes to /home and falls back to /login for unknown or empty roles", () => {
      assert.equal(getDashboardPathByRole([]), '/login');
      assert.equal(getDashboardPathByRole(['CUSTOMER']), '/login');
      assert.equal(getDashboardPathByRole(['UNKNOWN_ROLE']), '/login');
    });
  });

  describe('stockAvailability (available = onHand - reserved)', () => {
    it("[AT-FE-INT-003][UC-50] returns available = 0 when onHand is fully reserved by other work orders", () => {
      assert.equal(getInventoryItemAvailable({ onHand: 3, reserved: 3 }), 0);
      assert.equal(getInventoryItemAvailable({ onHand: 3, reserved: 2, available: 1 }), 1);
      assert.equal(getInventoryItemAvailable({ onHand: 0, reserved: 0 }), 0);
    });

    it("[AT-FE-INT-004][UC-50] flags shortage for PLANNED part when available <= 0 or planned > available, but avoids false warning when RESERVED covers itself", () => {
      // Hết khả dụng do phiếu khác giữ chỗ
      const plannedShort = getPartEffectiveAvailable({
        status: 'PLANNED',
        planned_quantity: 1,
        item: { on_hand: 2, reserved: 2, available: 0 },
      });
      assert.equal(plannedShort.effectiveAvailable, 0);
      assert.equal(plannedShort.isShortage, true);

      // Phiếu hiện tại đã giữ chỗ 1 cái cho chính nó (on_hand = 1, reserved = 1, available = 0)
      const selfReserved = getPartEffectiveAvailable({
        status: 'RESERVED',
        planned_quantity: 1,
        item: { on_hand: 1, reserved: 1, available: 0 },
      });
      assert.equal(selfReserved.effectiveAvailable, 1);
      assert.equal(selfReserved.isShortage, false);

      // Đã xuất kho / hoàn tất không báo thiếu
      const issued = getPartEffectiveAvailable({
        status: 'ISSUED',
        planned_quantity: 1,
        item: { on_hand: 0, reserved: 0, available: 0 },
      });
      assert.equal(issued.isShortage, false);
    });
  });
});
}

// ============================================================================
// Merged from: apps/internal-web/tests/unit/billing-input.test.ts
// ============================================================================
{
describe('TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation', () => {
  it("[AT-FE-INT-005][UC-27] TC-BIL-14: Nhận diện đúng số tiền có dấu chấm phân tách nghìn hoặc hậu tố đ", () => {
    assert.equal(parseVndMoneyInput('1600000'), 1600000);
    assert.equal(parseVndMoneyInput('1.600.000'), 1600000);
    assert.equal(parseVndMoneyInput('1.600.000đ'), 1600000);
    assert.equal(parseVndMoneyInput('1,600,000 VNĐ'), 1600000);
    assert.equal(parseVndMoneyInput(''), null);
    assert.equal(Number.isNaN(parseVndMoneyInput('abc')), true);
  });

  it("[AT-FE-INT-006][UC-27] TC-BIL-15: Nhận diện đúng phần trăm âm, lớn hơn 100%, hoặc kèm ký tự %", () => {
    assert.equal(parsePercentInput('-5'), -5);
    assert.equal(parsePercentInput('-5%'), -5);
    assert.equal(parsePercentInput('105'), 105);
    assert.equal(parsePercentInput('105%'), 105);
    assert.equal(parsePercentInput('12,5%'), 12.5);
    assert.equal(parsePercentInput(''), null);
    assert.equal(Number.isNaN(parsePercentInput('invalid%')), true);
  });

  it("[AT-FE-INT-007][UC-28] TC-BIL-20: Nhận diện đúng số tiền khách đưa khi nhỏ hơn số tiền cần thanh toán", () => {
    const amountDue = 1400000;
    const tendered = parseVndMoneyInput('1.000.000đ');
    assert.equal(tendered, 1000000);
    assert.equal(tendered! < amountDue, true);
  });
});
}

// ============================================================================
// UC-82/83, UC-39/62, UC-07/22, UC-22/66, UC-02/66: Frontend validation seams
// ============================================================================
describe('Internal Portal Business Validation — Unit Tests', () => {
  it("[AT-FE-INT-008][UC-82,UC-83] strips warranty metadata, extracts and deduplicates incident notes, and preserves plain notes", () => {
    const formatted = [
      '[ĐẶT LỊCH BẢO HÀNH]',
      '[TIẾP NHẬN BẢO HÀNH - 12 tháng]',
      'Hạng mục bảo hành yêu cầu: Điều hòa',
      'Phiếu dịch vụ gốc: WO-100',
      'Minh chứng hiện trạng: ảnh-1.jpg',
      'Hiện tượng sự cố thực tế: Điều hòa không mát',
      'Hiện tượng sự cố thực tế: Điều hòa không mát',
    ].join('\n');

    assert.equal(formatDisplayNotes(formatted), 'Điều hòa không mát');
    assert.equal(formatDisplayNotes('  Khách mô tả tiếng kêu lạ  '), 'Khách mô tả tiếng kêu lạ');
  });

  it("[AT-FE-INT-009][UC-63,UC-65] validates positive VND prices in thousand-dong increments", () => {
    assert.equal(validatePrice('150000'), null);
    assert.match(validatePrice('-1000') ?? '', /không được là số âm/);
    assert.match(validatePrice('0') ?? '', /phải lớn hơn 0/);
    assert.match(validatePrice('1500.5') ?? '', /số nguyên/);
    assert.match(validatePrice('1500232') ?? '', /đơn vị nghìn đồng/);
    assert.match(validatePrice('abc') ?? '', /chữ số/);
  });

  it("[AT-FE-INT-010][UC-07,UC-22] validates Vietnamese license plate formats and required values", () => {
    assert.equal(validateLicensePlate('51K-888.99'), null);
    assert.equal(validateLicensePlate('30A-12345'), null);
    assert.equal(validateLicensePlate('51k-888.99'), null);
    assert.match(validateLicensePlate('51-ABC') ?? '', /không đúng định dạng/);
    assert.match(validateLicensePlate('') ?? '', /không được để trống/);
  });

  it("[AT-FE-INT-011][UC-02,UC-22] validates Vietnamese mobile numbers and normalizes separators", () => {
    assert.equal(validatePhone('0901234567', true), null);
    assert.equal(validatePhone('+84901234567', true), null);
    assert.equal(validatePhone('090 123.4567', true), null);
    assert.match(validatePhone('0101234567', true) ?? '', /không hợp lệ/);
    assert.match(validatePhone('090123456', true) ?? '', /không hợp lệ/);
  });

  it("[AT-FE-INT-012][UC-02,UC-22] validates required and optional email values", () => {
    assert.equal(validateEmail('customer@example.com'), null);
    assert.equal(validateEmail('', 'Email', false), null);
    assert.match(validateEmail('invalid-email') ?? '', /không hợp lệ/);
    assert.match(validateEmail('') ?? '', /không được để trống/);
  });
});
