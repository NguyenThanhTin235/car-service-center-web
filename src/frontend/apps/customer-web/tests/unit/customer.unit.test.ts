import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDashboardPathByRole } from '../../src/utils/roleRedirect.ts';
import { getNotificationHref, resolveNotificationHref, getNotificationTypeLabel, getEntityTypeLabel, getNotificationIcon, formatExactDateTimeVi, formatRelativeTimeVi } from '../../src/components/notifications/notificationUtils.ts';
import { ALL_BOOKING_SLOTS, formatVnd, isBookingSlotInPast, parseComplaintData, parseComplaintText, parseSafeText } from '../../src/utils/customerHelpers.ts';
import { clearUserChatSessions, consumePendingBookingIntent, GUEST_HISTORY_KEY, GUEST_OPEN_KEY, getUserHistoryKey, getUserOpenKey, isSafeRedirectPath, parseSafeMarkdownLines, parseSseChunkBuffer, PENDING_BOOKING_INTENT_KEY, promoteGuestSessionToUser, savePendingBookingIntent, selectContextualPreamble, type StorageLike, type StoredChatMessage } from '../../src/components/chat/aiChatUtils.ts';
import { DEFAULT_BOOKING_CONFIG, findNearestAvailableDateForVehicle, formatLocalDateKey, hasVehicleAppointmentOnDate } from '@car-service-center/lib';

// ============================================================================
// Merged from: apps/customer-web/tests/unit/customer-logic.test.ts
// ============================================================================
{
function makeNotification(overrides: {
  id?: number;
  userId?: number;
  type?: string;
  title?: string;
  message?: string;
  entityType?: string | null;
  entityId?: number | null;
  isRead?: boolean;
  readAt?: string | null;
  createdAt?: string;
}) {
  return {
    id: 1,
    userId: 10,
    type: 'GENERAL',
    title: 'Thông báo test',
    message: 'Nội dung test',
    entityType: null,
    entityId: null,
    isRead: false,
    readAt: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('Customer Portal Pure Seams — Unit Tests', () => {
  describe('getDashboardPathByRole', () => {
    it("[AT-FE-CUST-001][UC-03] routes CUSTOMER role to /home", () => {
      assert.equal(getDashboardPathByRole(['CUSTOMER']), '/home');
    });

    it("[AT-FE-CUST-002][UC-03] routes internal staff roles to their respective :3001 internal portal paths", () => {
      assert.equal(getDashboardPathByRole(['ADMIN']), 'http://localhost:3001/accounts');
      assert.equal(getDashboardPathByRole(['MANAGER']), 'http://localhost:3001/inventory');
      assert.equal(getDashboardPathByRole(['DESK STAFF']), 'http://localhost:3001/staff/appointments');
      assert.equal(getDashboardPathByRole(['SA']), 'http://localhost:3001/advisor');
    });

    it("[AT-FE-CUST-003][UC-03] falls back safely on empty or unknown roles", () => {
      assert.equal(getDashboardPathByRole([]), '/login');
      assert.equal(getDashboardPathByRole(['UNKNOWN_ROLE']), '/home');
    });
  });

  describe('notificationUtils — routing & labels', () => {
    it("[AT-FE-CUST-004][UC-15] routes appointment notifications to /customer/appointments", () => {
      assert.equal(
        getNotificationHref(makeNotification({ entityType: 'APPOINTMENT', type: 'APPOINTMENT_CONFIRMED' })),
        '/customer/appointments'
      );
      assert.equal(
        resolveNotificationHref(makeNotification({ entityType: null, type: 'APPOINTMENT_REMINDER' })),
        '/customer/appointments'
      );
    });

    it("[AT-FE-CUST-005][UC-15] routes quotation, work order, check-in, QC, and vehicle notifications to tracking tab", () => {
      assert.equal(
        getNotificationHref(makeNotification({ entityType: 'QUOTATION', type: 'QUOTATION_SENT' })),
        '/customer/profile?tab=tracking'
      );
      assert.equal(
        getNotificationHref(makeNotification({ entityType: 'WORK_ORDER', type: 'WORK_ORDER_STARTED' })),
        '/customer/profile?tab=tracking'
      );
      assert.equal(
        getNotificationHref(makeNotification({ entityType: null, type: 'QC_PASSED' })),
        '/customer/profile?tab=tracking'
      );
      assert.equal(
        getNotificationHref(makeNotification({ entityType: null, type: 'VEHICLE_READY' })),
        '/customer/profile?tab=tracking'
      );
    });

    it("[AT-FE-CUST-006][UC-15] routes invoice and payment notifications to invoices tab", () => {
      assert.equal(
        getNotificationHref(makeNotification({ entityType: 'INVOICE', type: 'INVOICE_ISSUED' })),
        '/customer/profile?tab=invoices'
      );
      assert.equal(
        getNotificationHref(makeNotification({ entityType: null, type: 'PAYMENT_SUCCESS' })),
        '/customer/profile?tab=invoices'
      );
    });

    it("[AT-FE-CUST-007][UC-15] falls back to /customer/notifications for general notifications", () => {
      assert.equal(
        getNotificationHref(makeNotification({ entityType: null, type: 'GENERAL' })),
        '/customer/notifications'
      );
    });

    it("[AT-FE-CUST-008][UC-15] maps notification type and entity labels in Vietnamese with safe fallbacks", () => {
      assert.equal(getNotificationTypeLabel('quotation_sent'), 'Báo giá mới');
      assert.equal(getNotificationTypeLabel('PAYMENT_SUCCESS'), 'Thanh toán thành công');
      assert.equal(getNotificationTypeLabel('UNMAPPED_EVENT'), 'Thông báo');

      assert.equal(getEntityTypeLabel('work_order'), 'Phiếu sửa chữa');
      assert.equal(getEntityTypeLabel('INVOICE'), 'Hóa đơn');
      assert.equal(getEntityTypeLabel('CUSTOM_ENTITY'), 'CUSTOM_ENTITY');
    });

    it("[AT-FE-CUST-009][UC-15] selects semantic icons and color classes per notification type", () => {
      assert.equal(getNotificationIcon('APPOINTMENT_CANCELLED').icon, 'event_busy');
      assert.equal(getNotificationIcon('QUOTATION_REJECTED').icon, 'event_busy');
      assert.equal(getNotificationIcon('APPOINTMENT_CONFIRMED').icon, 'calendar_month');
      assert.equal(getNotificationIcon('QUOTATION_SENT').icon, 'request_quote');
      assert.equal(getNotificationIcon('INVOICE_ISSUED').icon, 'receipt_long');
      assert.equal(getNotificationIcon('PAYMENT_SUCCESS').icon, 'receipt_long');
      assert.equal(getNotificationIcon('WORK_ORDER_STARTED').icon, 'build');
    });
  });

  describe('notificationUtils — date formatting', () => {
    it("[AT-FE-CUST-010][UC-15] formats exact Vietnamese datetime as DD/MM/YYYY HH:mm and returns empty string for invalid input", () => {
      const formatted = formatExactDateTimeVi('2026-11-20T08:05:00');
      assert.match(formatted, /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
      assert.equal(formatted, '20/11/2026 08:05');
      assert.equal(formatExactDateTimeVi('not-a-date'), '');
    });

    it("[AT-FE-CUST-011][UC-15] formats relative Vietnamese durations accurately", () => {
      const now = Date.now();
      assert.equal(formatRelativeTimeVi(new Date(now - 20_000).toISOString()), 'Vừa xong');
      assert.equal(formatRelativeTimeVi(new Date(now - 5 * 60_000).toISOString()), '5 phút trước');
      assert.equal(formatRelativeTimeVi(new Date(now - 3 * 3600_000).toISOString()), '3 giờ trước');
      assert.equal(formatRelativeTimeVi(new Date(now - 2 * 86400_000).toISOString()), '2 ngày trước');
      assert.equal(formatRelativeTimeVi('invalid-date'), '');
    });
  });

  describe('customerHelpers — pure formatters, parsers & booking slots', () => {
    it("[AT-FE-CUST-012][UC-15] parses complaint JSON tags + notes and plain text safely", () => {
      assert.deepEqual(
        parseComplaintData(JSON.stringify({ tags: ['Phanh kêu', ''], notes: 'Kiểm tra gấp' })),
        { tags: ['Phanh kêu'], notes: 'Kiểm tra gấp' }
      );
      assert.deepEqual(parseComplaintData('Xe bị rung nhẹ'), { tags: [], notes: 'Xe bị rung nhẹ' });
      assert.deepEqual(parseComplaintData('{}'), { tags: [], notes: '' });
      assert.deepEqual(parseComplaintData(null), { tags: [], notes: '' });

      assert.equal(
        parseComplaintText(JSON.stringify({ tags: ['Bảo dưỡng', 'Thay nhớt'], notes: '40.000km' })),
        'Bảo dưỡng, Thay nhớt - 40.000km'
      );
      assert.equal(parseComplaintText('{}', 'Mặc định'), 'Mặc định');
    });

    it("[AT-FE-CUST-013][UC-15] extracts safe text from JSON strings, objects, arrays, and plain text", () => {
      assert.equal(parseSafeText('"Không trầy xước"'), 'Không trầy xước');
      assert.equal(parseSafeText(JSON.stringify({ notes: 'Đủ phụ kiện' })), 'Đủ phụ kiện');
      assert.equal(parseSafeText(JSON.stringify(['Camera hành trình', 'Bơm lốp'])), 'Camera hành trình, Bơm lốp');
      assert.equal(parseSafeText('', 'Bàn giao đầy đủ'), 'Bàn giao đầy đủ');
    });

    it("[AT-FE-CUST-014][UC-15] formats VND amounts with safe numeric fallbacks", () => {
      assert.equal(formatVnd(1500000), `${(1500000).toLocaleString('vi-VN')} đ`);
      assert.equal(formatVnd('250000', ' ₫'), `${(250000).toLocaleString('vi-VN')} ₫`);
      assert.equal(formatVnd(null), '0 đ');
      assert.equal(formatVnd('invalid'), '0 đ');
    });

    it("[AT-FE-CUST-015][UC-11] evaluates booking slots deterministically against reference timestamp", () => {
      assert.equal(ALL_BOOKING_SLOTS.length, 11);
      const targetDay = new Date(2026, 10, 22);
      const midMorning = new Date(2026, 10, 22, 9, 15, 0);
      assert.equal(isBookingSlotInPast(targetDay, '08:30', midMorning), true);
      assert.equal(isBookingSlotInPast(targetDay, '09:30', midMorning), false);

      const futureDay = new Date(2026, 10, 23);
      assert.equal(isBookingSlotInPast(futureDay, '08:00', midMorning), false);
    });
  });
});
}

// ============================================================================
// Merged from: apps/customer-web/tests/unit/ai-chat-logic.test.ts
// ============================================================================
{
function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    get length() {
      return map.size;
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
  };
}

describe('Customer AI Chat Pure Logic — Unit Tests', () => {
  describe('promoteGuestSessionToUser', () => {
    it("[AT-FE-CUST-016][UC-87] promotes guest messages containing user input to user scope when user history is empty", () => {
      const storage = createMemoryStorage();
      const guestMsgs: StoredChatMessage[] = [
        {
          id: 'w1',
          role: 'assistant',
          content: 'Chào Anh/Chị!',
          createdAt: '2026-11-21T10:00:00.000Z',
        },
        {
          id: 'u1',
          role: 'user',
          content: 'Xe phanh kêu két két',
          createdAt: '2026-11-21T10:01:00.000Z',
        },
      ];
      storage.setItem(GUEST_HISTORY_KEY, JSON.stringify(guestMsgs));
      storage.setItem(GUEST_OPEN_KEY, '1');

      const result = promoteGuestSessionToUser(storage, 101);

      assert.equal(result.promoted, true);
      assert.equal(result.messages.length, 2);
      assert.equal(storage.getItem(GUEST_HISTORY_KEY), null);
      assert.equal(storage.getItem(GUEST_OPEN_KEY), null);
      assert.ok(storage.getItem(getUserHistoryKey(101))?.includes('Xe phanh kêu két két'));
    });

    it("[AT-FE-CUST-017][UC-87] does not overwrite existing user history during login", () => {
      const storage = createMemoryStorage();
      storage.setItem(
        GUEST_HISTORY_KEY,
        JSON.stringify([{ id: 'u1', role: 'user', content: 'Guest msg', createdAt: '2026-11-21T10:00:00.000Z' }])
      );
      storage.setItem(
        getUserHistoryKey(101),
        JSON.stringify([{ id: 'u2', role: 'user', content: 'Existing user msg', createdAt: '2026-11-21T09:00:00.000Z' }])
      );

      const result = promoteGuestSessionToUser(storage, 101);

      assert.equal(result.promoted, false);
      assert.equal(result.messages[0].content, 'Existing user msg');
    });

    it("[AT-FE-CUST-018][UC-87] ignores guest session containing only welcome greeting without user input", () => {
      const storage = createMemoryStorage();
      storage.setItem(
        GUEST_HISTORY_KEY,
        JSON.stringify([{ id: 'w1', role: 'assistant', content: 'Welcome', createdAt: '2026-11-21T10:00:00.000Z' }])
      );

      const result = promoteGuestSessionToUser(storage, 101);
      assert.equal(result.promoted, false);
      assert.equal(result.messages.length, 0);
    });
  });

  describe('clearUserChatSessions', () => {
    it("[AT-FE-CUST-019][UC-87] wipes all user_* chat keys and pending booking intent while preserving unrelated keys", () => {
      const storage = createMemoryStorage();
      storage.setItem(getUserHistoryKey(101), '[]');
      storage.setItem(getUserOpenKey(101), '1');
      storage.setItem(getUserHistoryKey(202), '[]');
      storage.setItem(PENDING_BOOKING_INTENT_KEY, '{"notes":"test"}');
      storage.setItem('unrelated_ui_pref', 'keep-me');

      clearUserChatSessions(storage);

      assert.equal(storage.getItem(getUserHistoryKey(101)), null);
      assert.equal(storage.getItem(getUserOpenKey(101)), null);
      assert.equal(storage.getItem(getUserHistoryKey(202)), null);
      assert.equal(storage.getItem(PENDING_BOOKING_INTENT_KEY), null);
      assert.equal(storage.getItem('unrelated_ui_pref'), 'keep-me');
    });
  });

  describe('Pending Booking Intent round-trip', () => {
    it("[AT-FE-CUST-020][UC-87] saves and consumes pending booking intent exactly once", () => {
      const storage = createMemoryStorage();
      savePendingBookingIntent(storage, {
        preselectedServiceIds: [2],
        notes: 'Phanh kêu két két',
      });

      const first = consumePendingBookingIntent(storage);
      const second = consumePendingBookingIntent(storage);

      assert.deepEqual(first, {
        preselectedServiceIds: [2],
        notes: 'Phanh kêu két két',
      });
      assert.equal(second, null);
    });
  });

  describe('parseSafeMarkdownLines & isSafeRedirectPath', () => {
    it("[AT-FE-CUST-021][UC-87] parses bold segments, inline backtick spans, and bullet lists cleanly without raw backticks or HTML injection", () => {
      const parsed = parseSafeMarkdownLines('Tổng tiền: **2.750.000 ₫**\n- Giờ làm việc `08:00 – 18:00`\n\nHẹn gặp Anh/Chị');
      assert.equal(parsed.length, 4);
      assert.equal(parsed[0].kind, 'paragraph');
      assert.deepEqual(parsed[0].spans, [
        { type: 'text', value: 'Tổng tiền: ' },
        { type: 'bold', value: '2.750.000 ₫' },
      ]);
      assert.equal(parsed[1].kind, 'bullet');
      assert.deepEqual(parsed[1].spans, [
        { type: 'text', value: 'Giờ làm việc ' },
        { type: 'code', value: '08:00 – 18:00' },
      ]);
      assert.equal(parsed[2].kind, 'spacer');
      assert.equal(parsed[3].kind, 'paragraph');
    });

    it("[AT-FE-CUST-022][UC-87] permits only safe relative /customer/* redirect paths", () => {
      assert.equal(isSafeRedirectPath('/customer/profile?tab=appointments&openBooking=1'), true);
      assert.equal(isSafeRedirectPath('/customer/tracking'), true);
      assert.equal(isSafeRedirectPath('//evil.com'), false);
      assert.equal(isSafeRedirectPath('https://evil.com/phish'), false);
      assert.equal(isSafeRedirectPath('javascript:alert(1)'), false);
      assert.equal(isSafeRedirectPath('/home'), false);
    });
  });

  describe('selectContextualPreamble & parseSseChunkBuffer', () => {
    it("[AT-FE-CUST-023][UC-87] returns warm first-turn greeting and avoids repeating greeting or same line on follow-ups", () => {
      const turn0 = selectContextualPreamble({
        userMessage: 'Bảng giá thay dầu động cơ bao nhiêu?',
        turnCount: 0,
      });
      assert.ok(turn0.startsWith('Dạ'));
      assert.ok(turn0.includes('giá'));

      const turn1 = selectContextualPreamble({
        userMessage: 'Giá bảo dưỡng phanh thì sao?',
        turnCount: 1,
        lastPreamble: turn0,
      });
      assert.ok(!turn1.startsWith('Dạ,'));
      assert.notEqual(turn1, turn0);

      const turn2 = selectContextualPreamble({
        userMessage: 'Còn lọc gió điều hòa?',
        turnCount: 2,
        lastPreamble: turn1,
      });
      assert.notEqual(turn2, turn1);
    });

    it("[AT-FE-CUST-024][UC-87] parses fragmented SSE frames including multi-chunk rest buffers cleanly", () => {
      const firstPass = parseSseChunkBuffer(
        'event: ack\ndata: {"phase":"thinking"}\n\nevent: delta\ndata: {"reply":"Dạ'
      );
      assert.equal(firstPass.events.length, 1);
      assert.equal(firstPass.events[0].event, 'ack');

      const secondPass = parseSseChunkBuffer(
        `${firstPass.rest}, mình hỗ trợ"}\n\nevent: done\ndata: {"success":true}\n\n`
      );
      assert.equal(secondPass.events.length, 2);
      assert.equal(secondPass.events[0].event, 'delta');
      assert.deepEqual(secondPass.events[0].data, { reply: 'Dạ, mình hỗ trợ' });
      assert.equal(secondPass.events[1].event, 'done');
      assert.equal(secondPass.rest, '');
    });
  });
});
}

// ============================================================================
// Merged from: apps/customer-web/tests/unit/warranty-logic.test.ts
// ============================================================================
{
type WarrantyStatus = 'VALID' | 'EXPIRED';

interface WarrantyItemShape {
  id: number;
  type: 'SERVICE' | 'PART';
  name: string;
  woNumber: string;
  warrantyMonths: number;
  expirationDate: string | null;
  daysRemaining: number | null;
  status: WarrantyStatus;
  overdueDays: number;
}

function getWarrantyCompositeKey(item: Pick<WarrantyItemShape, 'type' | 'id'>): string {
  return `${item.type}-${item.id}`;
}

function deriveWarrantyStatusByMonths(completedDate: Date, warrantyMonths: number, now: Date): WarrantyStatus {
  if (warrantyMonths <= 0) return 'EXPIRED';
  const exp = new Date(completedDate);
  exp.setMonth(exp.getMonth() + warrantyMonths);
  return exp.getTime() >= now.getTime() ? 'VALID' : 'EXPIRED';
}

function filterWarrantyItems(
  items: WarrantyItemShape[],
  filter: 'ALL' | WarrantyStatus | 'SERVICE' | 'PART'
): WarrantyItemShape[] {
  if (filter === 'ALL') return items;
  if (filter === 'VALID' || filter === 'EXPIRED') {
    return items.filter((item) => item.status === filter);
  }
  return items.filter((item) => item.type === filter);
}

function summarizeWarrantyItems(items: WarrantyItemShape[]) {
  return {
    totalItems: items.length,
    validItems: items.filter((i) => i.status === 'VALID').length,
    expiredItems: items.filter((i) => i.status === 'EXPIRED').length,
  };
}

function formatExpirationDateSafe(expirationDate: string | null): string {
  if (!expirationDate) return 'Không giới hạn';
  const d = new Date(expirationDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('vi-VN');
}

describe('Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED)', () => {
  it("[AT-FE-CUST-025][UC-81] getWarrantyCompositeKey generates unique keys even when numeric IDs overlap across SERVICE and PART", () => {
    const serviceKey = getWarrantyCompositeKey({ type: 'SERVICE', id: 12 });
    const partKey = getWarrantyCompositeKey({ type: 'PART', id: 12 });

    assert.equal(serviceKey, 'SERVICE-12');
    assert.equal(partKey, 'PART-12');
    assert.notEqual(serviceKey, partKey);
  });

  it("[AT-FE-CUST-026][UC-81] deriveWarrantyStatusByMonths returns strictly VALID or EXPIRED based on months", () => {
    const completed = new Date('2026-06-01T00:00:00.000Z');
    const withinSixMonths = new Date('2026-10-15T00:00:00.000Z');
    const afterSixMonths = new Date('2026-12-05T00:00:00.000Z');

    assert.equal(deriveWarrantyStatusByMonths(completed, 6, withinSixMonths), 'VALID');
    assert.equal(deriveWarrantyStatusByMonths(completed, 6, afterSixMonths), 'EXPIRED');
    assert.equal(deriveWarrantyStatusByMonths(completed, 0, withinSixMonths), 'EXPIRED');
  });

  it("[AT-FE-CUST-027][UC-81] filterWarrantyItems & summarizeWarrantyItems keep counts consistent across tabs", () => {
    const items: WarrantyItemShape[] = [
      {
        id: 1,
        type: 'SERVICE',
        name: 'Thay dầu động cơ',
        woNumber: 'WO-001',
        warrantyMonths: 6,
        expirationDate: '2027-01-01T00:00:00.000Z',
        daysRemaining: 120,
        status: 'VALID',
        overdueDays: 0,
      },
      {
        id: 1,
        type: 'PART',
        name: 'Lọc dầu chính hãng',
        woNumber: 'WO-001',
        warrantyMonths: 12,
        expirationDate: '2027-06-01T00:00:00.000Z',
        daysRemaining: 200,
        status: 'VALID',
        overdueDays: 0,
      },
      {
        id: 2,
        type: 'PART',
        name: 'Má phanh trước',
        woNumber: 'WO-002',
        warrantyMonths: 6,
        expirationDate: null,
        daysRemaining: 0,
        status: 'EXPIRED',
        overdueDays: 45,
      },
    ];

    const summary = summarizeWarrantyItems(items);
    assert.equal(summary.totalItems, 3);
    assert.equal(summary.validItems, 2);
    assert.equal(summary.expiredItems, 1);

    assert.equal(filterWarrantyItems(items, 'ALL').length, 3);
    assert.equal(filterWarrantyItems(items, 'VALID').length, 2);
    assert.equal(filterWarrantyItems(items, 'EXPIRED').length, 1);
    assert.equal(filterWarrantyItems(items, 'SERVICE').length, 1);
    assert.equal(filterWarrantyItems(items, 'PART').length, 2);
  });

  it("[AT-FE-CUST-028][UC-81] formatExpirationDateSafe handles null and invalid dates safely", () => {
    assert.equal(formatExpirationDateSafe(null), 'Không giới hạn');
    assert.equal(formatExpirationDateSafe('not-a-date'), '—');
    assert.ok(formatExpirationDateSafe('2027-06-15T00:00:00.000Z').length > 0);
  });

  it("[AT-FE-CUST-029][UC-82] findNearestAvailableDateForVehicle skips dates where vehicle already has active booking, closed days, and holidays", () => {
    // 2026-12-12 is Saturday, 2026-12-13 is Sunday (closed), 2026-12-14 is Monday (holiday), 2026-12-15 is Tuesday (available)
    const now = new Date(2026, 11, 12, 8, 0, 0);
    const config = {
      ...DEFAULT_BOOKING_CONFIG,
      closedDates: ['2026-12-14'],
    };
    const appointments = [
      { status: 'CONFIRMED', vehicle_id: 101, scheduled_date: '2026-12-12T00:00:00.000Z' },
      { status: 'CANCELLED', vehicle_id: 101, scheduled_date: '2026-12-15T00:00:00.000Z' },
      { status: 'REQUESTED', vehicle_id: 202, scheduled_date: '2026-12-15T00:00:00.000Z' },
    ];

    assert.equal(hasVehicleAppointmentOnDate(appointments, 101, '2026-12-12'), true);
    assert.equal(hasVehicleAppointmentOnDate(appointments, 101, '2026-12-15'), false);

    const nearest = findNearestAvailableDateForVehicle({
      fromDate: new Date(2026, 11, 12),
      vehicleId: 101,
      config,
      appointments,
      now,
    });
    assert.ok(nearest);
    assert.equal(formatLocalDateKey(nearest), '2026-12-15');
  });

  it("[AT-FE-CUST-030][UC-82] findNearestAvailableDateForVehicle skips today when all slots are past minLeadMinutes and returns null if all days within maxAdvanceDays are booked", () => {
    // 2026-12-12 at 18:00 (after last slot 16:00) -> 2026-12-13 (Sun closed) -> 2026-12-14 (Mon booked for vehicle) -> 2026-12-15 (Tue free)
    const lateNow = new Date(2026, 11, 12, 18, 0, 0);
    const appointments = [
      { status: 'REQUESTED', vehicle_id: 55, scheduled_date: '2026-12-14' },
    ];
    const nearest = findNearestAvailableDateForVehicle({
      fromDate: new Date(2026, 11, 12),
      vehicleId: 55,
      config: DEFAULT_BOOKING_CONFIG,
      appointments,
      now: lateNow,
    });
    assert.ok(nearest);
    assert.equal(formatLocalDateKey(nearest), '2026-12-15');

    const exhausted = findNearestAvailableDateForVehicle({
      fromDate: new Date(2026, 11, 14),
      vehicleId: 55,
      config: { ...DEFAULT_BOOKING_CONFIG, maxAdvanceDays: 2 },
      appointments: [
        { status: 'REQUESTED', vehicle_id: 55, scheduled_date: '2026-12-14' },
        { status: 'CONFIRMED', vehicle_id: 55, scheduled_date: '2026-12-15' },
        { status: 'RESCHEDULED', vehicle_id: 55, scheduled_date: '2026-12-16' },
      ],
      now: new Date(2026, 11, 14, 8, 0, 0),
    });
    assert.equal(exhausted, null);
  });
});
}
