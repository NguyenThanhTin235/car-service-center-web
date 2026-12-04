import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDashboardPathByRole } from '../../src/utils/roleRedirect.ts';
import {
  getInventoryItemAvailable,
  getPartEffectiveAvailable,
} from '../../src/utils/stockAvailability.ts';

describe('Internal Portal Pure Seams — Unit Tests', () => {
  describe('getDashboardPathByRole', () => {
    it('routes ADMIN, MANAGER, DESK STAFF, and SA to their internal workspaces', () => {
      assert.equal(getDashboardPathByRole(['ADMIN']), '/admin');
      assert.equal(getDashboardPathByRole(['MANAGER']), '/dashboard');
      assert.equal(getDashboardPathByRole(['DESK STAFF']), '/staff');
      assert.equal(getDashboardPathByRole(['SA']), '/advisor');
    });

    it('never routes to /home and falls back to /login for unknown or empty roles', () => {
      assert.equal(getDashboardPathByRole([]), '/login');
      assert.equal(getDashboardPathByRole(['CUSTOMER']), '/login');
      assert.equal(getDashboardPathByRole(['UNKNOWN_ROLE']), '/login');
    });
  });

  describe('stockAvailability (available = onHand - reserved)', () => {
    it('returns available = 0 when onHand is fully reserved by other work orders', () => {
      assert.equal(getInventoryItemAvailable({ onHand: 3, reserved: 3 }), 0);
      assert.equal(getInventoryItemAvailable({ onHand: 3, reserved: 2, available: 1 }), 1);
      assert.equal(getInventoryItemAvailable({ onHand: 0, reserved: 0 }), 0);
    });

    it('flags shortage for PLANNED part when available <= 0 or planned > available, but avoids false warning when RESERVED covers itself', () => {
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
