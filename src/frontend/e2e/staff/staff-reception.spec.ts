import { test, expect } from '@playwright/test';

// ============================================================================
// Merged from: e2e/staff-overview-dashboard.spec.ts
// ============================================================================
{
const CURRENT_STAFF = {
  id: 4,
  email: 'staff@autocare.vn',
  fullName: 'Lễ Tân Lan',
  roles: ['DESK_STAFF'],
};

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const MOCK_INTAKE_RECORDS = [
  {
    id: 201,
    customer_id: 1,
    vehicle_id: 10,
    intake_type: 'WALK_IN',
    status: 'QUEUED',
    arrived_at: new Date().toISOString(),
    notes: 'Bảo dưỡng cấp 40.000 km',
    customer: { id: 1, full_name: 'Phạm Hoàng Nam', phone: '0918222333', email: 'nam@gmail.com' },
    vehicle: { id: 10, license_plate: '51K-888.99', make: 'Mazda', model: 'CX-5', color: 'Xanh', vehicle_size: 'MEDIUM' },
    created_by: { id: 4, full_name: 'Lễ Tân Lan' },
    services: [{ id: 1, service: { id: 1, name: 'Thay nhớt động cơ' } }],
  },
  {
    id: 202,
    customer_id: 2,
    vehicle_id: 11,
    intake_type: 'TOW_IN',
    status: 'CONVERTED',
    arrived_at: new Date().toISOString(),
    tow_company: 'Cứu hộ 115 HCM',
    notes: 'Xe chết máy giữa đường',
    customer: { id: 2, full_name: 'Trần Minh Quân', phone: '0909333444', email: 'quan@gmail.com' },
    vehicle: { id: 11, license_plate: '30E-456.78', make: 'Hyundai', model: 'Tucson', color: 'Trắng', vehicle_size: 'MEDIUM' },
    created_by: { id: 4, full_name: 'Lễ Tân Lan' },
    services: [],
  },
];

test.describe('Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          meta: { pagination: { total: 0, count: 0, totalPages: 1, currentPage: 1, perPage: 10 } },
        }),
      });
    });

    await page.route('**/api/appointments**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 301,
              customer_id: 3,
              vehicle_id: 12,
              scheduled_date: new Date().toISOString().substring(0, 10),
              scheduled_time: '09:30',
              scheduled_time_str: '09:30',
              status: 'CONFIRMED',
              customer: { id: 3, full_name: 'Lê Minh Tuấn', phone: '0909111222' },
              vehicle: { id: 12, license_plate: '30H-123.45', make: 'Toyota', model: 'Camry' },
            },
          ],
          pagination: { page: 1, limit: 50, total: 1 },
        }),
      });
    });

    await page.route('**/api/invoices/billing-queue**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            tab: 'PENDING',
            summary: {
              pendingCount: 2,
              draftCount: 1,
              issuedCount: 1,
              paidTodayCount: 4,
              paidTodayRevenue: 12500000,
            },
            records: [],
          },
          meta: { pagination: { total: 0, count: 0, totalPages: 1, currentPage: 1, perPage: 10 } },
        }),
      });
    });

    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-staff-jwt-token');
    }, CURRENT_STAFF);
  });

  test('E2E-STF-OVR-01: /staff hiển thị Bento Grid, Wave Chart, lọc Live Queue và điều hướng tới /staff/intake', async ({
    page,
  }) => {
    await page.route('**/api/intake**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: MOCK_INTAKE_RECORDS,
          meta: { pagination: { total: 2, count: 2, totalPages: 1, currentPage: 1, perPage: 10 } },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff', { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('staff-bento-grid')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('staff-wave-chart')).toBeVisible();
    await expect(page.getByTestId('staff-live-queue-table')).toBeVisible();
    await expect(page.locator('text=51K-888.99').first()).toBeVisible();
    await expect(page.locator('text=30E-456.78').first()).toBeVisible();

    const searchInput = page.locator('input[placeholder="Lọc nhanh biển số, tên KH..."]');
    await searchInput.fill('51K-888');
    await expect(page.locator('text=51K-888.99').first()).toBeVisible();
    await expect(page.locator('text=30E-456.78')).toHaveCount(0);

    // Click Chi tiết opens IntakeDetailModal without navigating away from /staff
    await page.getByRole('button', { name: /Chi tiết/i }).first().click();
    await expect(page.locator('h2:has-text("Chi tiết phiếu tiếp nhận")')).toBeVisible();
    await expect(page).toHaveURL(/\/staff$/);
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(page.locator('h2:has-text("Chi tiết phiếu tiếp nhận")')).toHaveCount(0);

    await page.click('a:has-text("Tiếp nhận xe mới")');
    await expect(page).toHaveURL(/\/staff\/intake/);
    await expect(page.locator('button:has-text("+ Tiếp nhận khách vãng lai")')).toBeVisible({ timeout: 15000 });
  });

  test('E2E-STF-OVR-02: /staff hiển thị banner lỗi và nút Thử lại khi API lỗi 500, phục hồi khi Retry', async ({
    page,
  }) => {
    let intakeCalls = 0;
    await page.route('**/api/intake**', async (route) => {
      intakeCalls += 1;
      if (intakeCalls === 1) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Internal Server Error' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [MOCK_INTAKE_RECORDS[0]],
          meta: { pagination: { total: 1, count: 1, totalPages: 1, currentPage: 1, perPage: 10 } },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Không thể đồng bộ dữ liệu quầy dịch vụ')).toBeVisible({ timeout: 20000 });
    const retryBtn = page.getByRole('button', { name: 'Thử lại' });
    await expect(retryBtn).toBeVisible();

    await retryBtn.click();
    await expect(page.locator('text=51K-888.99').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Không thể đồng bộ dữ liệu quầy dịch vụ')).toHaveCount(0);
    expect(intakeCalls).toBeGreaterThanOrEqual(2);
  });

  test('E2E-STF-DASH-01: /staff/dashboard render sạch không lỗi hydration, đổi filter scope và pass 4 viewports', async ({
    page,
  }) => {
    const hydrationErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().toLowerCase().includes('hydration')) {
        hydrationErrors.push(msg.text());
      }
    });

    const capturedParams: Array<{ period: string | null; scope: string | null }> = [];

    await page.route('**/api/dashboard/staff**', async (route) => {
      const url = new URL(route.request().url());
      const period = url.searchParams.get('period');
      const scope = url.searchParams.get('scope');
      capturedParams.push({ period, scope });

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            portal: 'staff',
            period: { key: period || '7days', startDate: '2026-11-01', endDate: '2026-11-14' },
            kpis: [
              { key: 'activeJobsCount', label: 'Hạng mục đang làm', value: 6, prevValue: 4, format: 'number' },
              { key: 'completedTodayCount', label: 'Hoàn thành hôm nay', value: 12, prevValue: 9, format: 'number' },
              { key: 'appointmentsToday', label: 'Lịch hẹn hôm nay', value: 8, prevValue: 7, format: 'number' },
              { key: 'intakeQueueCount', label: 'Xe chờ tiếp nhận', value: 5, prevValue: 3, format: 'number' },
            ],
            charts: {
              jobStatus: [
                { category: 'Đang làm', count: 6 },
                { category: 'Hoàn thành', count: 12 },
              ],
            },
            actionableList: [
              {
                id: 1,
                name: 'Thay má phanh trước',
                woNumber: 'WO-2026-501',
                vehiclePlate: '51G-999.88',
                status: 'IN_PROGRESS',
                estimatedHours: 1.5,
              },
            ],
          },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/dashboard', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Tiến độ thực thi nhiệm vụ kỹ thuật qua các khâu')).toBeVisible({
      timeout: 20000,
    });
    await expect(page.locator('text=Mật độ xe theo khung giờ ca trực')).toBeVisible();
    await expect(page.locator('text=Thay má phanh trước').first()).toBeVisible();
    await expect(page.locator('th:has-text("Mã lệnh (WO)")')).toBeVisible();
    await expect(page.locator('th:has-text("Biển số xe")')).toBeVisible();
    await expect(page.locator('th:has-text("Thao tác")')).toHaveCount(0);
    await expect(page.locator('text=WO-2026-501').first()).toBeVisible();
    await expect(page.locator('text=51G-999.88').first()).toBeVisible();

    await expect(page.getByRole('button', { name: /Việc của tôi/i })).toHaveCount(0);
    await expect(page.locator('text=Toàn bộ chuyền xưởng').first()).toBeVisible();
    expect(capturedParams.some((p) => p.scope === 'workshop')).toBe(true);

    expect(hydrationErrors).toEqual([]);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBe(false);
    }
  });
});
}

// ============================================================================
// Merged from: e2e/staff-appointments.spec.ts
// ============================================================================
{
const CURRENT_STAFF = {
  id: 4,
  email: 'staff@autocare.vn',
  fullName: 'Lễ Tân Lan',
  roles: ['DESK_STAFF'],
};

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const todayIso = new Date().toISOString().substring(0, 10);

const MOCK_APPOINTMENTS = [
  {
    id: 401,
    customer_id: 1,
    vehicle_id: 10,
    scheduled_date: todayIso,
    scheduled_time: '09:00',
    scheduled_time_str: '09:00',
    status: 'CONFIRMED',
    notes: 'Kiểm tra hệ thống phanh',
    customer: { id: 1, full_name: 'Nguyễn Minh Quân', phone: '0909111222' },
    vehicle: { id: 10, license_plate: '30H-123.45', make: 'Toyota', model: 'Camry' },
    services: [{ id: 1, name: 'Bảo dưỡng phanh' }],
  },
  {
    id: 402,
    customer_id: 2,
    vehicle_id: 11,
    scheduled_date: todayIso,
    scheduled_time: '14:00',
    scheduled_time_str: '14:00',
    status: 'REQUESTED',
    notes: 'Thay nhớt 5.000 km',
    customer: { id: 2, full_name: 'Trần Thị Bích', phone: '0912345678' },
    vehicle: { id: 11, license_plate: '51G-777.88', make: 'Mazda', model: 'CX-5' },
    services: [{ id: 2, name: 'Thay nhớt' }],
  },
];

test.describe('Desk-Staff Portal E2E: Appointments (/staff/appointments)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [],
          pagination: { totalRecords: 0, totalPages: 1, currentPage: 1, limit: 50 },
        }),
      });
    });

    await page.route('**/api/customers**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: [
            {
              id: 1,
              fullName: 'Nguyễn Minh Quân',
              phone: '0909111222',
              vehicles: [{ id: 10, licensePlate: '30H-123.45', make: 'Toyota', model: 'Camry', color: 'Đen' }],
            },
          ],
        }),
      });
    });

    await page.route('**/api/services**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [{ id: 1, name: 'Bảo dưỡng phanh', base_price: 500000 }],
        }),
      });
    });

    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-staff-jwt-token');
    }, CURRENT_STAFF);
  });

  test('E2E-STF-APT-01: Chuyển view Ngày/Tuần/Tháng, lọc nhanh, mở & validate CreateAppointmentModal', async ({
    page,
  }) => {
    await page.route('**/api/appointments**', async (route) => {
      const url = new URL(route.request().url());
      const q = (url.searchParams.get('search') || '').trim().toLowerCase();
      const filtered = q
        ? MOCK_APPOINTMENTS.filter(
            (a) =>
              a.vehicle.license_plate.toLowerCase().includes(q) ||
              a.customer.full_name.toLowerCase().includes(q) ||
              a.customer.phone.includes(q)
          )
        : MOCK_APPOINTMENTS;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: filtered,
          pagination: { page: 1, limit: 50, total: filtered.length },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/appointments', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('button:has-text("+ Thêm lịch hẹn mới")').first()).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=30H-123.45').first()).toBeVisible();
    await expect(page.locator('text=51G-777.88').first()).toBeVisible();

    // Switch Day / Week / Month views
    await page.getByRole('button', { name: 'Tuần', exact: true }).click();
    await expect(page.locator('text=30H-123.45').first()).toBeVisible();

    await page.getByRole('button', { name: 'Tháng', exact: true }).click();
    await page.getByRole('button', { name: 'Ngày', exact: true }).click();

    // Search filter
    const searchInput = page.locator(
      'input[placeholder="Lọc nhanh tên khách hàng, số điện thoại hoặc biển số xe..."]'
    );
    await searchInput.fill('30H-123');
    await expect(page.locator('text=30H-123.45').first()).toBeVisible();
    await expect(page.locator('text=51G-777.88')).toHaveCount(0);
    await searchInput.fill('');

    // Open CreateAppointmentModal and verify 3-step wizard (identical UI to customer-web profile booking)
    await page.locator('button:has-text("+ Thêm lịch hẹn mới")').first().click();
    await expect(page.locator('h2:has-text("Đặt lịch hẹn mới")')).toBeVisible();
    await expect(page.getByText('Chọn xe', { exact: true })).toBeVisible();
    await expect(page.locator('text=Dịch vụ & Mô tả')).toBeVisible();
    await expect(page.locator('text=Ngày & Giờ')).toBeVisible();

    await page.getByRole('button', { name: /Tiếp tục/i }).click();
    await expect(page.locator('text=Vui lòng chọn khách hàng.')).toBeVisible();

    await page.locator('input[list="customers-list"]').fill('Nguyễn Minh Quân - 0909111222');
    await page.locator('text=30H-123.45').last().click();
    await page.getByRole('button', { name: /Tiếp tục/i }).click();

    await expect(page.locator('text=Dịch vụ yêu cầu & Mô tả tình trạng')).toBeVisible();
    await page.getByRole('button', { name: /Tiếp tục/i }).click();
    await expect(page.locator('text=Vui lòng chọn dịch vụ hoặc mô tả tình trạng xe.')).toBeVisible();

    await page.locator('h4:has-text("Bảo dưỡng phanh")').click();
    await page.getByRole('button', { name: /Tiếp tục/i }).click();

    await expect(page.locator('text=Chọn ngày & khung giờ tiếp nhận')).toBeVisible();
    await expect(page.locator('text=Buổi sáng (07:30 - 11:30)')).toBeVisible();
    await expect(page.locator('text=Buổi chiều (13:30 - 17:30)')).toBeVisible();
    await expect(page.locator('text=Tóm tắt phiếu đặt hẹn:')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xác nhận đặt lịch' })).toBeVisible();

    // Select a future date (tomorrow) & time slot and submit to verify success toast
    await page.route('**/api/appointments', async (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { id: 999 } }),
        });
      }
      return route.fallback();
    });

    const tomorrow = new Date(Date.now() + 86400000);
    if (tomorrow.getMonth() !== new Date().getMonth()) {
      await page.locator('button:has-text("›")').click();
    }
    await page.locator('.grid-cols-7 button').filter({ hasText: new RegExp(`^${tomorrow.getDate()}$`) }).click();
    await page.getByRole('button', { name: '09:00', exact: true }).click();
    await page.getByRole('button', { name: 'Xác nhận đặt lịch' }).click();

    await expect(page.locator('text=Đặt lịch hẹn thành công!')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h2:has-text("Đặt lịch hẹn mới")')).toHaveCount(0);
  });

  test('E2E-STF-APT-02: Error banner Retry khi API 500, Empty state và audit 4 viewports', async ({
    page,
  }) => {
    let calls = 0;
    await page.route('**/api/appointments**', async (route) => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Database unavailable' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [],
          pagination: { page: 1, limit: 50, total: 0 },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/appointments', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Không thể tải lịch hẹn:')).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Thử lại' }).click();

    await expect(page.locator('text=Chưa có lịch hẹn nào trong khoảng thời gian này.')).toBeVisible({
      timeout: 10000,
    });
    expect(calls).toBeGreaterThanOrEqual(2);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBe(false);
    }
  });

  test('E2E-STF-APT-03: Thêm nhanh phương tiện ở Bước 1 khi khách hàng chưa có xe', async ({ page }) => {
    await page.route('**/api/customers**', async (route) => {
      if (route.request().method() === 'POST' && route.request().url().includes('/vehicles')) {
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Thêm phương tiện thành công',
            data: {
              id: 77,
              licensePlate: '51A-999.88',
              make: 'Honda',
              model: 'Civic',
              color: 'Trắng',
              vehicleSize: 'MEDIUM',
            },
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: [
            {
              id: 2,
              fullName: 'Trần Thị Bích',
              phone: '0912345678',
              vehicles: [],
            },
          ],
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/appointments', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('button:has-text("+ Thêm lịch hẹn mới")').first()).toBeVisible({ timeout: 20000 });

    await page.locator('button:has-text("+ Thêm lịch hẹn mới")').first().click();
    await expect(page.locator('h2:has-text("Đặt lịch hẹn mới")')).toBeVisible();

    await page.locator('input[list="customers-list"]').fill('Trần Thị Bích - 0912345678');
    await expect(page.locator('text=Chưa có phương tiện trong hồ sơ')).toBeVisible();

    await page.getByRole('button', { name: '+ Thêm phương tiện' }).click();
    await expect(page.locator('h3:has-text("Thêm phương tiện mới")')).toBeVisible();

    await page.locator('input[placeholder="VD: 51A-123.45"]').fill('51A-999.88');
    await page.locator('input[placeholder="VD: Toyota"]').fill('Honda');
    await page.locator('input[placeholder="VD: Camry"]').fill('Civic');
    await page.locator('input[placeholder="VD: Đen"]').fill('Trắng');
    await page.getByRole('button', { name: 'Lưu phương tiện' }).click();

    await expect(page.locator('text=Thêm phương tiện mới thành công!')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h3:has-text("Thêm phương tiện mới")')).toHaveCount(0);
    await expect(page.locator('text=51A-999.88').first()).toBeVisible();
    await expect(page.locator('text=Honda Civic').first()).toBeVisible();
    await expect(page.locator('text=Đang chọn').first()).toBeVisible();
  });
});
}

// ============================================================================
// Merged from: e2e/staff-customers.spec.ts
// ============================================================================
{
const CURRENT_STAFF = {
  id: 4,
  email: 'staff@autocare.vn',
  fullName: 'Lễ Tân Lan',
  roles: ['DESK_STAFF'],
};

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const MOCK_ACTIVE_CUSTOMERS = [
  {
    id: 1,
    fullName: 'Lê Thị Hoa',
    phone: '0909123456',
    email: 'hoa@example.com',
    address: 'Quận 1, TP.HCM',
    isActive: true,
    vehicles: [
      { id: 10, licensePlate: '51H-888.99', make: 'Toyota', model: 'Vios', color: 'Trắng', vehicleSize: 'SMALL' },
    ],
    stats: { totalVisits: 4, totalSpent: 8500000, lastVisitDate: '2026-11-10T00:00:00Z', lastService: 'Bảo dưỡng định kỳ' },
  },
];

const MOCK_DELETED_CUSTOMERS = [
  {
    id: 2,
    fullName: 'Ngô Văn Cũ',
    phone: '0911222333',
    email: '',
    address: 'Thủ Đức',
    isActive: false,
    vehicles: [],
    stats: { totalVisits: 0, totalSpent: 0, lastVisitDate: null, lastService: null },
  },
];

test.describe('Desk-Staff Portal E2E: Customers (/staff/customers)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: [] }),
      });
    });

    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-staff-jwt-token');
    }, CURRENT_STAFF);
  });

  test('E2E-STF-CUS-01: Hiển thị khách hàng, chuyển tab, và inline validation CustomerFormModal (validators.ts)', async ({
    page,
  }) => {
    await page.route('**/api/customers**', async (route) => {
      const url = new URL(route.request().url());
      const status = url.searchParams.get('status') || 'active';
      const data = status === 'deleted' ? MOCK_DELETED_CUSTOMERS : MOCK_ACTIVE_CUSTOMERS;

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data,
          pagination: { totalRecords: data.length, totalPages: 1, currentPage: 1, limit: 5 },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/customers', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Lê Thị Hoa').first()).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=51H-888.99').first()).toBeVisible();

    // Switch tab to Deleted and back to Active
    await page.getByRole('button', { name: /Đã vô hiệu hóa/i }).click();
    await expect(page.locator('text=Ngô Văn Cũ').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Đang hoạt động/i }).click();
    await expect(page.locator('text=Lê Thị Hoa').first()).toBeVisible({ timeout: 10000 });

    // Open CustomerFormModal & verify validators.ts rules
    await page.locator('button:has-text("+ Thêm mới")').first().click();
    await expect(page.locator('text=Thêm mới Khách hàng & Phương tiện')).toBeVisible();

    // Empty submit validates name & phone, while empty optional email passes without email error
    await page.getByRole('button', { name: 'Lưu khách hàng & Phương tiện' }).click();
    await expect(page.locator('text=Họ và tên khách hàng không được để trống')).toBeVisible();
    await expect(page.locator('text=Số điện thoại không được để trống')).toBeVisible();
    await expect(page.locator('text=Email không được để trống')).toHaveCount(0);

    // Entering malformed email + invalid license plate displays inline errors (first vehicle row is pre-rendered)
    await page.locator('input[placeholder="Nguyễn Văn A"]').fill('Nguyễn Văn An');
    await page.locator('input[placeholder="0912345678"]').fill('0909888777');
    await page.locator('input[placeholder="khachhang@example.com"]').fill('bad-email');
    await page.locator('input[placeholder="51H-123.45"]').first().fill('BAD_PLATE');

    await page.getByRole('button', { name: 'Lưu khách hàng & Phương tiện' }).click();
    await expect(page.locator('text=Định dạng email không hợp lệ.')).toBeVisible();
    await expect(
      page.locator('text=Biển số xe không đúng định dạng (VD: 51K-888.99 hoặc 30A-12345)')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Hủy bỏ' }).click();
  });

  test('E2E-STF-CUS-02: Error banner Retry khi API 500, Empty state + CTA và audit 4 viewports', async ({
    page,
  }) => {
    let calls = 0;
    await page.route('**/api/customers**', async (route) => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: 'Không thể kết nối máy chủ khách hàng' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: [],
          pagination: { totalRecords: 0, totalPages: 1, currentPage: 1, limit: 5 },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/customers', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Không thể kết nối máy chủ khách hàng')).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Thử lại' }).click();

    await expect(page.locator('text=Chưa có hồ sơ khách hàng nào trong danh sách')).toBeVisible({
      timeout: 10000,
    });
    expect(calls).toBeGreaterThanOrEqual(2);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBe(false);
    }
  });

  test('E2E-STF-CUS-03: CustomerDetailModal hiển thị Lịch sử dịch vụ tại xưởng & Retry khi lỗi', async ({
    page,
  }) => {
    await page.route('**/api/customers?*', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: MOCK_ACTIVE_CUSTOMERS,
          pagination: { totalRecords: 1, totalPages: 1, currentPage: 1, limit: 5 },
        }),
      });
    });

    let shouldFailHistory = true;
    let historyCalls = 0;
    await page.route('**/api/customers/1/service-history', async (route) => {
      historyCalls += 1;
      if (shouldFailHistory) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: 'Lỗi tải lịch sử dịch vụ' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: {
            summary: { totalOrders: 2, totalVisits: 1, totalSpent: 4500000 },
            records: [
              {
                id: 501,
                woNumber: 'WO-2026-011',
                status: 'CLOSED',
                orderType: 'STANDARD',
                createdAt: '2026-11-10T08:00:00Z',
                closedAt: '2026-11-10T16:00:00Z',
                mileage: 45200,
                vehicle: { id: 10, licensePlate: '51H-888.99', make: 'Toyota', model: 'Vios', year: 2023 },
                advisor: { id: 4, fullName: 'Lễ Tân Lan' },
                services: [
                  { id: 1, name: 'Bảo dưỡng 40.000 km', status: 'COMPLETED' },
                  { id: 2, name: 'Thay dầu động cơ', status: 'COMPLETED' },
                ],
                invoice: {
                  id: 88,
                  invoiceNumber: 'INV-2026-088',
                  status: 'PAID',
                  totalAmount: 4500000,
                  paidAt: '2026-11-10T16:00:00Z',
                },
              },
              {
                id: 500,
                woNumber: 'WO-2026-005',
                status: 'IN_PROGRESS',
                orderType: 'WARRANTY',
                createdAt: '2026-11-12T09:00:00Z',
                closedAt: null,
                mileage: null,
                vehicle: { id: 10, licensePlate: '51H-888.99', make: 'Toyota', model: 'Vios', year: 2023 },
                advisor: null,
                services: [{ id: 3, name: 'Kiểm tra hệ thống lạnh', status: 'IN_PROGRESS' }],
                invoice: null,
              },
            ],
          },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff/customers', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Lê Thị Hoa').first()).toBeVisible({ timeout: 20000 });
    await page.locator('button[title="Xem hồ sơ"]').first().click();

    await expect(page.locator('text=Hồ sơ chi tiết Khách hàng')).toBeVisible();
    await expect(page.getByTestId('service-history-error')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Lỗi tải lịch sử dịch vụ')).toBeVisible();

    shouldFailHistory = false;
    await page.getByTestId('service-history-error').getByRole('button', { name: 'Thử lại' }).click();

    await expect(page.getByTestId('service-history-list')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('service-history-item-WO-2026-011')).toBeVisible();
    await expect(page.getByTestId('service-history-item-WO-2026-005')).toBeVisible();
    await expect(page.locator('text=Bảo dưỡng 40.000 km')).toBeVisible();
    await expect(page.locator('text=45.200 km')).toBeVisible();
    await expect(page.locator('a[href="/staff/billing/88"]')).toContainText('INV-2026-088');
    await expect(page.locator('text=Bảo hành')).toBeVisible();
    expect(historyCalls).toBeGreaterThanOrEqual(2);

    // Click "Xem chi tiết phiếu" to open ReadOnlyROModal (shared with /staff/intake)
    await page.route('**/api/work-orders/501', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: 501,
            wo_number: 'WO-2026-011',
            status: 'CLOSED',
            source_type: 'WALK_IN',
            order_type: 'STANDARD',
            created_at: '2026-11-10T08:00:00Z',
            customer: { id: 1, full_name: 'Lê Thị Hoa', phone: '0909123456', email: 'hoa@example.com' },
            vehicle: { id: 10, license_plate: '51H-888.99', make: 'Toyota', model: 'Vios', color: 'Trắng', vehicle_size: 'SMALL' },
            advisor: { id: 4, full_name: 'Lễ Tân Lan', phone: '0901111222' },
            check_in: { mileage: 45200 },
            services: [
              {
                id: 1,
                name: 'Bảo dưỡng 40.000 km',
                pricing_type: 'FIXED',
                status: 'COMPLETED',
                jobs: [{ id: 11, name: 'Kiểm tra tổng quát', status: 'COMPLETED', parts: [] }],
              },
            ],
            quotations: [],
            invoices: [{ id: 88, invoice_number: 'INV-2026-088', status: 'PAID', total_amount: 4500000 }],
          },
        }),
      });
    });

    await page.getByTestId('view-wo-detail-WO-2026-011').click();
    await expect(page.locator('text=Chi tiết Lệnh sửa chữa:')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=ODO: 45.200 km')).toBeVisible();
    await expect(page.locator('text=Bay 4')).toHaveCount(0);
    await page.locator('button:has(span:text-is("close"))').last().click();

    await page.getByRole('button', { name: 'Đóng hồ sơ' }).click();
  });
});
}
