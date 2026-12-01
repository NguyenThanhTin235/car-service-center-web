import { test, expect } from '@playwright/test';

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
  test('E2E-ADM-SYSCFG-01: Cấu hình Xưởng, Giao diện, Lịch hẹn nghỉ giữa ca, Thông báo & Hẹn giờ/Bật/Tắt Bảo trì liên thông 2 cổng', async ({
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
        body: JSON.stringify({ success: true, status: 'success', data: [] }),
      });
    });

    // 1. Màn hình 2.1: Workshop Information + Unsaved Guard
    await page.goto('http://localhost:3001/system-config/workshop', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Thông tin Xưởng Dịch Vụ' })).toBeVisible();
    const workshopInput = page.locator('input[value="AutoCare Pro Thủ Đức"]');
    await workshopInput.fill('AutoCare Pro Quận 9');
    await expect(page.getByText('Bạn có thay đổi chưa được lưu')).toBeVisible();
    await page.getByRole('button', { name: 'Lưu thông tin xưởng' }).first().click();
    await expect(page.getByText('Bạn có thay đổi chưa được lưu')).toBeHidden();

    // 2. Màn hình 2.2: Website Appearance + Live Preview + Contrast Badge
    await page.goto('http://localhost:3001/system-config/appearance', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('appearance-live-preview')).toBeVisible();
    await expect(page.getByTestId('wcag-contrast-badge')).toContainText('Đạt chuẩn dễ đọc WCAG AA');
    await page.getByLabel('Mã HEX Primary Color').fill('#1D4ED8');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).first().click();
    expect(state.appearance.colors.primary).toBe('#1D4ED8');

    // 3. Màn hình 2.3: Booking Settings (Sync từ Workshop + Nghỉ giữa ca)
    await page.goto('http://localhost:3001/booking-settings', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Đồng bộ từ Thông tin xưởng' }).click();
    await expect(page.getByRole('button', { name: 'Xóa khoảng nghỉ 12:00-13:30' })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu cấu hình lịch hẹn' }).first().click();
    expect(state.booking.breakIntervals).toEqual([{ start: '12:00', end: '13:30' }]);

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
    await page.getByRole('button', { name: 'Lưu cấu hình & Lịch bảo trì' }).first().click();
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
      'Hệ thống sẽ tạm ngưng để bảo trì sau'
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
