import { test, expect } from '@playwright/test';

// ============================================================================
// Merged from: e2e/admin-dashboard.spec.ts
// ============================================================================
{
const ADMIN_USER = {
  id: 1,
  email: 'admin@autocare.vn',
  fullName: 'Quản Trị Hệ Thống',
  roles: ['ADMIN'],
};

function buildDashboardPayload(period: string) {
  const kpiValues: Record<string, number[]> = {
    today: [52, 48, 18, 14],
    '7days': [55, 50, 20, 48],
    '30days': [64, 58, 22, 186],
    this_month: [60, 54, 21, 142],
  };
  const vals = kpiValues[period] || kpiValues['7days'];

  return {
    success: true,
    data: {
      portal: 'admin',
      period: {
        key: period,
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-11-13T23:59:59.999Z',
      },
      kpis: [
        { key: 'totalUsers', label: 'Tổng tài khoản IAM', value: vals[0], prevValue: 45, format: 'number' },
        { key: 'activeUsers', label: 'Tài khoản hoạt động', value: vals[1], prevValue: 42, format: 'number', unit: 'người dùng' },
        { key: 'totalEmployees', label: 'Nhân sự kỹ thuật', value: vals[2], format: 'number', unit: 'nhân viên' },
        { key: 'totalServices', label: 'Dịch vụ niêm yết', value: vals[3], format: 'number', unit: 'dịch vụ' },
      ],
      charts: {
        rbacDistribution: [
          { role: 'ADMIN', label: 'Quản trị viên', count: 2 },
          { role: 'MANAGER', label: 'Quản lý xưởng', count: 2 },
          { role: 'TECHNICIAN', label: 'Kỹ thuật viên', count: 16 },
          { role: 'CUSTOMER', label: 'Khách hàng', count: 30 },
        ],
      },
      actionableList: [
        {
          id: 10,
          title: 'Lê Kỹ Thuật',
          subtitle: 'tech.le@autocare.vn',
          status: 'ACTIVE',
          timestamp: '2026-11-10T08:30:00.000Z',
        },
        {
          id: 11,
          title: 'Phạm Cố Vấn',
          subtitle: 'sa.pham@autocare.vn',
          status: 'INACTIVE',
          timestamp: '2026-11-09T10:15:00.000Z',
        },
      ],
    },
  };
}

test.describe('Admin Portal E2E: Admin Dashboard (/admin)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-admin-jwt-token');
    }, ADMIN_USER);
  });

  test("[AT-E2E-007][UC-44] E2E-ADM-DASH-01: Chuyển đổi DashboardFilterBar gọi lại API với query period tương ứng và cập nhật 4 KPICards", async ({
    page,
  }) => {
    const requestedPeriods: string[] = [];

    await page.route('**/api/dashboard/admin**', async (route) => {
      const url = new URL(route.request().url());
      const period = url.searchParams.get('period') || '7days';
      requestedPeriods.push(period);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildDashboardPayload(period)),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/admin', { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('saas-topbar').getByText('Tổng quan hệ thống')).toBeVisible({
      timeout: 20000,
    });
    const main = page.getByRole('main');
    await expect(main.getByText('Tổng tài khoản IAM', { exact: true })).toBeVisible();
    await expect(main.getByText('Tài khoản hoạt động', { exact: true })).toBeVisible();
    await expect(main.getByText('Nhân sự kỹ thuật', { exact: true })).toBeVisible();
    await expect(main.getByText('Dịch vụ niêm yết', { exact: true })).toBeVisible();
    expect(requestedPeriods).toContain('7days');

    // Switch to 'today'
    await page.click('button:has-text("Hôm nay")');
    await expect.poll(() => requestedPeriods).toContain('today');

    // Switch to '30days'
    await page.click('button:has-text("30 ngày")');
    await expect.poll(() => requestedPeriods).toContain('30days');

    // Switch to 'this_month'
    await page.click('button:has-text("Tháng này")');
    await expect.poll(() => requestedPeriods).toContain('this_month');
  });

  test("[AT-E2E-008][UC-44] E2E-ADM-DASH-02: Chuyển đổi tabs ALL/ACTIVE/LOCKED trên TelemetryMiniBars và tìm kiếm trên DashboardActionTable", async ({
    page,
  }) => {
    await page.route('**/api/dashboard/admin**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildDashboardPayload('7days')),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/admin', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Lê Kỹ Thuật')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=Phạm Cố Vấn')).toBeVisible();

    // Switch Telemetry tabs
    await page.click('button:has-text("Khả dụng")');
    await page.click('button:has-text("Tạm khóa")');
    await page.click('button:has-text("Tất cả")');

    // Search on DashboardActionTable
    const searchInput = page.locator('input[placeholder="Tìm theo tên hoặc email..."]');
    await searchInput.fill('Lê Kỹ Thuật');
    await expect(page.locator('text=Lê Kỹ Thuật')).toBeVisible();
    await expect(page.locator('text=Phạm Cố Vấn')).toBeHidden();
  });

  test("[AT-E2E-009][UC-44] E2E-ADM-DASH-03: Nhấn Chi tiết trên dòng người dùng gọi GET /api/users/:id và hiển thị UserDetailModal", async ({
    page,
  }) => {
    await page.route('**/api/dashboard/admin**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(buildDashboardPayload('7days')),
      });
    });

    await page.route('**/api/users/10', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: {
            id: 10,
            email: 'tech.le@autocare.vn',
            fullName: 'Lê Kỹ Thuật',
            phone: '0903334444',
            address: 'Quận 7, TP.HCM',
            isActive: true,
            roles: ['TECHNICIAN'],
            employee: {
              id: 5,
              position: 'TECHNICIAN',
              isActive: true,
              skills: [{ id: 1, name: 'Điện & Chẩn đoán OBD-II' }],
            },
            createdAt: '2026-11-10T08:30:00.000Z',
          },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/admin', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Lê Kỹ Thuật')).toBeVisible({ timeout: 20000 });
    await page.locator('button:has-text("Chi tiết")').first().click();

    await expect(page.locator('h2:has-text("Chi tiết Tài khoản Người dùng")')).toBeVisible();
    await expect(page.locator('text=USR-0010')).toBeVisible();
    await expect(page.locator('text=Thông tin Nhân sự Kỹ thuật')).toBeVisible();
    await expect(page.locator('text=Điện & Chẩn đoán OBD-II')).toBeVisible();

    const accountsLink = page.locator('a:has-text("Mở trong Quản lý Tài khoản")');
    await expect(accountsLink).toHaveAttribute(
      'href',
      '/accounts?search=tech.le%40autocare.vn'
    );

    await page.click('button:has-text("Đóng")');
    await expect(page.locator('h2:has-text("Chi tiết Tài khoản Người dùng")')).toBeHidden();
  });

  test("[AT-E2E-010][UC-44] E2E-ADM-DASH-04: Xử lý Empty State và Error State (API 500) không gây crash trang", async ({
    page,
  }) => {
    // 1. Empty State
    await page.route('**/api/dashboard/admin**', async (route) => {
      const payload = buildDashboardPayload('7days');
      payload.data.actionableList = [];
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/admin', { waitUntil: 'domcontentloaded' });

    await expect(
      page.locator('text=Không có tài khoản nào được tạo trong thời gian này')
    ).toBeVisible({ timeout: 20000 });

    // 2. Error State (API 500)
    await page.unroute('**/api/dashboard/admin**');
    await page.route('**/api/dashboard/admin**', async (route) => {
      return route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Internal Server Error' }),
      });
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('saas-topbar').getByText('Tổng quan hệ thống')).toBeVisible({
      timeout: 20000,
    });
  });
});
}

// ============================================================================
// Merged from: e2e/admin-system-config.spec.ts
// ============================================================================
{
function createInitialState() {
  return {
    workshop: {
      logoUrl: null,
      workshopName: 'AutoCare Pro Thủ Đức',
      legalEntityName: 'Công ty TNHH Dịch vụ Kỹ thuật Ô tô AutoCare Pro',
      taxCode: '0316892451',
      streetAddress: 'Khu Công Nghệ Cao',
      ward: 'Phường Tăng Nhơn Phú A',
      district: 'TP. Thủ Đức',
      province: 'TP. Hồ Chí Minh',
      googleMapsUrl: 'https://maps.google.com/?q=AutoCare+Pro',
      hotline: '1900 6868',
      contactEmail: 'cskh@autocarepro.vn',
      websiteUrl: 'https://autocarepro.vn',
      representativeName: 'Nguyễn Minh Tuấn',
      allowedWeekdays: [1, 2, 3, 4, 5, 6],
      openTime: '07:30',
      closeTime: '17:30',
      hasBreakTime: true,
      breakStart: '12:00',
      breakEnd: '13:30',
      holidays: [],
    },
    appearance: {
      logoUrl: null,
      faviconUrl: null,
      siteName: 'AutoCare Pro',
      brandDisplayName: 'AutoCare Pro',
      colors: {
        primary: '#0050CD',
        secondary: '#059669',
        accent: '#0866FF',
        background: '#F6F8FC',
        text: '#0F172A',
        border: '#E2E8F0',
      },
      typography: {
        primaryFont: 'Be Vietnam Pro',
        secondaryFont: 'JetBrains Mono',
        baseFontSizePx: 15,
      },
      content: {
        metaTitle: 'AutoCare Pro – Cổng Dịch vụ Kỹ thuật Ô tô',
        metaDescription: 'Đặt lịch bảo dưỡng và theo dõi sửa chữa trực tuyến.',
        homepageAnnouncement: '',
        showAnnouncement: false,
      },
    },
    booking: {
      allowedWeekdays: [1, 2, 3, 4, 5, 6],
      allowStaffOnClosedDays: false,
      openTime: '08:00',
      closeTime: '17:00',
      timeSlots: ['08:00', '09:00', '10:00', '14:00', '15:00'],
      enforceSlotWhitelist: false,
      minLeadMinutes: 0,
      maxAdvanceDays: 0,
      maxBookingsPerSlot: 0,
      closedDates: [],
      breakIntervals: [],
    },
    notifications: {
      channels: { inAppEnabled: true, emailEnabled: true },
      events: [
        {
          eventKey: 'BOOKING_CREATED',
          label: 'Khách hàng đặt lịch thành công',
          audience: 'CUSTOMER',
          mappedTypes: ['GENERAL'],
          enabled: true,
          inApp: true,
          email: true,
          sendTiming: 'IMMEDIATE',
          customOverride: false,
          inAppTemplate: {
            title: 'Đặt lịch thành công',
            body: 'Xin chào {{customerName}}, xe {{licensePlate}} ngày {{appointmentDate}}.',
          },
          emailTemplate: {
            subject: 'Xác nhận đặt lịch {{licensePlate}}',
            body: 'Kính chào {{customerName}}, mã {{workOrderCode}}.',
          },
        },
        {
          eventKey: 'QC_FAILED',
          label: 'QC không đạt',
          audience: 'INTERNAL',
          mappedTypes: ['QC_FAILED'],
          enabled: true,
          inApp: true,
          email: true,
          sendTiming: 'IMMEDIATE',
          customOverride: false,
          inAppTemplate: {
            title: 'Cảnh báo QC không đạt',
            body: 'Lệnh {{workOrderCode}} chưa đạt QC.',
          },
          emailTemplate: {
            subject: '[Nội bộ] QC không đạt {{workOrderCode}}',
            body: 'Lệnh {{workOrderCode}} cần xử lý lại.',
          },
        },
      ],
    },
    maintenanceConfig: {
      enabled: false,
      scheduleEnabled: false,
      scheduledStartAt: null as string | null,
      estimatedEndAt: null as string | null,
      notifyBeforeMinutes: 30,
      autoResumeAtEnd: true,
      title: 'Hệ thống đang bảo trì & nâng cấp định kỳ',
      message: 'Chúng tôi đang nâng cấp hệ thống và sẽ sớm hoạt động trở lại.',
      bannerUrl: null,
      useWorkshopLogo: true,
      supportHotline: '1900 6868',
      supportEmail: 'cskh@autocarepro.vn',
    },
  };
}

function computeRuntime(cfg: ReturnType<typeof createInitialState>['maintenanceConfig']) {
  const now = Date.now();
  const startMs = cfg.scheduledStartAt ? Date.parse(cfg.scheduledStartAt) : NaN;
  const endMs = cfg.estimatedEndAt ? Date.parse(cfg.estimatedEndAt) : NaN;

  if (cfg.enabled) {
    return {
      status: 'MAINTENANCE',
      isEffectiveMaintenance: true,
      isInWarningWindow: false,
      remainingSecondsToStart: 0,
      remainingSecondsToEnd: Number.isFinite(endMs) ? Math.max(0, Math.ceil((endMs - now) / 1000)) : null,
      serverNow: new Date(now).toISOString(),
      config: cfg,
    };
  }

  if (cfg.scheduleEnabled && Number.isFinite(startMs)) {
    if (now >= startMs) {
      return {
        status: 'MAINTENANCE',
        isEffectiveMaintenance: true,
        isInWarningWindow: false,
        remainingSecondsToStart: 0,
        remainingSecondsToEnd: Number.isFinite(endMs) ? Math.max(0, Math.ceil((endMs - now) / 1000)) : null,
        serverNow: new Date(now).toISOString(),
        config: cfg,
      };
    }
    const warnMs = startMs - cfg.notifyBeforeMinutes * 60_000;
    const isWarning = now >= warnMs;
    return {
      status: isWarning ? 'PRE_MAINTENANCE_WARNING' : 'SCHEDULED',
      isEffectiveMaintenance: false,
      isInWarningWindow: isWarning,
      remainingSecondsToStart: Math.max(0, Math.ceil((startMs - now) / 1000)),
      remainingSecondsToEnd: Number.isFinite(endMs) ? Math.max(0, Math.ceil((endMs - now) / 1000)) : null,
      serverNow: new Date(now).toISOString(),
      config: cfg,
    };
  }

  return {
    status: 'ONLINE',
    isEffectiveMaintenance: false,
    isInWarningWindow: false,
    remainingSecondsToStart: null,
    remainingSecondsToEnd: null,
    serverNow: new Date(now).toISOString(),
    config: cfg,
  };
}

test.describe('Admin System Configuration Full E2E (2.1 -> 2.5 + Cross-Portal Maintenance)', () => {
  test("[AT-E2E-011][UC-57] E2E-ADM-SYSCFG-01: Cấu hình Xưởng, Giao diện, Lịch hẹn nghỉ giữa ca, Thông báo & Hẹn giờ/Bật/Tắt Bảo trì liên thông 2 cổng", async ({
    page,
    context,
  }) => {
    const state = createInitialState();

    await context.addInitScript(() => {
      if (window.location.port === '3001') {
        localStorage.setItem(
          'user',
          JSON.stringify({
            id: 1,
            email: 'admin@autocare.vn',
            fullName: 'Quản Trị Hệ Thống',
            roles: ['ADMIN'],
          })
        );
        localStorage.setItem('token', 'mock-admin-jwt-token');
      }
    });

    await context.route('**/api/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method();

      if (path === '/api/public/system-status') {
        const maintenance = computeRuntime(state.maintenanceConfig);
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            code: 200,
            data: {
              serverNow: maintenance.serverNow,
              workshop: state.workshop,
              appearance: state.appearance,
              maintenance,
            },
          }),
        });
      }

      if (path === '/api/system-config/workshop') {
        if (method === 'PUT') {
          state.workshop = { ...state.workshop, ...JSON.parse(req.postData() || '{}') };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.workshop }),
        });
      }

      if (path === '/api/system-config/appearance') {
        if (method === 'PUT') {
          state.appearance = { ...state.appearance, ...JSON.parse(req.postData() || '{}') };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.appearance }),
        });
      }

      if (path === '/api/system-catalogs/booking-config') {
        if (method === 'PUT') {
          state.booking = { ...state.booking, ...JSON.parse(req.postData() || '{}') };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.booking }),
        });
      }

      if (path === '/api/system-config/notifications') {
        if (method === 'PUT') {
          state.notifications = { ...state.notifications, ...JSON.parse(req.postData() || '{}') };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.notifications }),
        });
      }

      if (path === '/api/system-config/maintenance') {
        if (method === 'PUT') {
          state.maintenanceConfig = {
            ...state.maintenanceConfig,
            ...JSON.parse(req.postData() || '{}'),
          };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: computeRuntime(state.maintenanceConfig) }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          status: 'success',
          data: [],
          pagination: { totalRecords: 0, totalPages: 1, currentPage: 1, limit: 10 },
        }),
      });
    });

    // 1. Màn hình 2.1: Workshop Information + Unsaved Guard
    await page.goto('http://localhost:3001/system-config/workshop', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'A. Thông tin nhận diện' })).toBeVisible();
    const workshopInput = page.locator('input[value="AutoCare Pro Thủ Đức"]');
    await workshopInput.fill('AutoCare Pro Quận 9');
    await expect(page.getByText('Bạn có thay đổi chưa được lưu')).toBeVisible();
    await page.getByRole('button', { name: 'Lưu thông tin xưởng' }).first().click();
    await expect(page.getByText('Bạn có thay đổi chưa được lưu')).toBeHidden();

    // 2. Màn hình 2.2: Website Appearance + Live Preview + Contrast Badge
    await page.goto('http://localhost:3001/system-config/appearance', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'A. Branding (Nhận diện Website)' })).toBeVisible();
    await expect(page.getByTestId('wcag-contrast-badge')).toContainText('Đạt chuẩn dễ đọc WCAG AA');
    await page.getByLabel('Mã HEX Primary Color').fill('#1D4ED8');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).first().click();
    expect(state.appearance.colors.primary).toBe('#1D4ED8');

    // 3. Màn hình 2.3: Thêm khung giờ nhận lịch và lưu cấu hình
    await page.goto('http://localhost:3001/booking-settings', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Khung giờ nhận lịch' })).toBeVisible();
    await page.locator('input[type="time"]').nth(2).fill('11:30');
    await page.getByRole('button', { name: '+ Thêm', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Xóa khung giờ 11:30' })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu cấu hình lịch hẹn' }).first().click();
    expect(state.booking.timeSlots).toContain('11:30');

    // 4. Màn hình 2.4: Notification Config + Template Editor + Preview
    await page.goto('http://localhost:3001/system-config/notifications', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByText('Khách hàng đặt lịch thành công')).toBeVisible();
    await page.getByRole('button', { name: 'Sửa mẫu & Xem trước' }).first().click();
    await expect(page.getByTestId('notification-template-preview')).toBeVisible();
    await page.getByRole('button', { name: '{{workOrderCode}}' }).click();
    await page.getByRole('button', { name: 'Lưu mẫu thông báo' }).click();
    await page.getByRole('button', { name: 'Lưu cấu hình thông báo' }).first().click();

    // 5. Màn hình 2.5: Hẹn giờ bảo trì trước N phút -> Hiện Banner ở trang khác trên cả 2 cổng
    const startSoon = new Date(Date.now() + 8 * 60_000);
    const endLater = new Date(Date.now() + 68 * 60_000);
    const toLocal = (d: Date) => {
      const p = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
    };

    await page.goto('http://localhost:3001/system-config/maintenance', {
      waitUntil: 'domcontentloaded',
    });
    await page.getByLabel('Bật lịch hẹn giờ bảo trì tự động').check();
    const dtInputs = page.locator('input[type="datetime-local"]');
    await dtInputs.nth(0).fill(toLocal(startSoon));
    await dtInputs.nth(1).fill(toLocal(endLater));
    await page.getByRole('button', { name: '15p', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu cấu hình', exact: true }).click();
    await expect(page.getByTestId('maintenance-status-badge')).toContainText('Sắp bảo trì');

    // Kiểm tra trang khác trên internal-web (/catalogs) hiển thị banner đếm ngược sắp bảo trì
    await page.getByRole('link', { name: 'Danh mục chung' }).click();
    await expect(page.getByTestId('internal-maintenance-banner')).toContainText(
      'Cảnh báo sắp bảo trì cổng khách hàng'
    );

    // Kiểm tra customer-web (/home) hiển thị Sticky Countdown Banner
    const customerPage = await context.newPage();
    await customerPage.goto('http://localhost:3000/home', { waitUntil: 'domcontentloaded' });
    await expect(customerPage.getByTestId('customer-pre-maintenance-banner')).toContainText(
            'Thông báo bảo trì:'
    );

    // 6. Bật bảo trì tức thời -> customer-web bị khóa sang Maintenance Screen, Admin vẫn bình thường
    await page.goto('http://localhost:3001/system-config/maintenance', {
      waitUntil: 'domcontentloaded',
    });
    await page.getByRole('button', { name: 'Bật chế độ bảo trì ngay' }).click();
    await page
      .getByLabel('Tôi đã kiểm tra và xác nhận muốn chuyển cổng khách hàng sang Chế độ Bảo trì.')
      .check();
    await page.getByRole('button', { name: 'Xác nhận bật bảo trì ngay' }).click();
    await expect(page.getByTestId('maintenance-status-badge')).toContainText('Đang bảo trì');

    await customerPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(customerPage.getByTestId('customer-maintenance-screen')).toBeVisible();
    await expect(customerPage.getByTestId('customer-maintenance-screen')).toContainText(
      'Hệ thống đang bảo trì & nâng cấp định kỳ'
    );

    // 7. Đưa Website hoạt động trở lại -> customer-web mở lại bình thường
    await page.getByRole('button', { name: 'Đưa Website hoạt động trở lại' }).click();
    await page.getByRole('button', { name: 'Mở lại Website cho khách hàng' }).click();
    await expect(page.getByTestId('maintenance-status-badge')).toContainText('Đang hoạt động');

    await customerPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(customerPage.getByTestId('customer-maintenance-screen')).toBeHidden();
    await customerPage.close();
  });
});
}
