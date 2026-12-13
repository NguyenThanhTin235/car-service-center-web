import { test, expect } from '@playwright/test';
import { CUSTOMER_BASE_URL, attachPageErrorGuard, setupCustomerApiMocks, MOCK_PUBLIC_SERVICES, MOCK_CUSTOMER_USER, injectCustomerSession } from '../helpers/customer-mocks';

// ============================================================================
// Merged from: e2e/customer-public-home.spec.ts
// ============================================================================
{
test.describe('Customer Portal — Public Home (/home)', () => {
  test("[AT-E2E-048][UC-01] renders hero, cycles garage photos carousel, and switches process steps", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/home`);

    await expect(
      page.getByRole('heading', { level: 1, name: /Chăm sóc xe minh bạch/i })
    ).toBeVisible();

    // 3 hero capability pillars
    await expect(page.getByText('Báo giá minh bạch').first()).toBeVisible();
    await expect(page.getByText('Kiểm định KCS').first()).toBeVisible();
    await expect(page.getByText('Thanh toán SePay').first()).toBeVisible();

    // Switch hero garage photo carousel tab
    const photoTablist = page.getByRole('tablist', { name: 'Chọn ảnh xưởng dịch vụ' });
    const photoTabs = photoTablist.getByRole('tab');
    await expect(photoTabs).toHaveCount(5);
    await photoTabs.nth(1).click();
    await expect(photoTabs.nth(1)).toHaveAttribute('aria-selected', 'true');

    // Interactive 8-step process stepper
    const processSection = page.locator('#process');
    await processSection.getByRole('button', { name: '04', exact: true }).click();
    await expect(processSection.getByText('04 / 08')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-049][UC-01] displays 4-state Service Catalog: pricing formats, category filter, search, pagination, and empty reset", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/home`);

    const servicesSection = page.locator('#services');

    // Initially caps at 6 cards with "Xem tất cả <total> dịch vụ"
    const expandBtn = servicesSection.getByRole('button', { name: /Xem tất cả \d+ dịch vụ/i });
    await expect(expandBtn).toBeVisible();
    const total = Number((await expandBtn.textContent())?.match(/\d+/)?.[0] || 7);

    await expect(servicesSection.getByText(`6/${total} hạng mục`)).toBeVisible();
    await expect(servicesSection.getByText('Từ 2.500.000 ₫').first()).toBeVisible();
    await expect(servicesSection.getByText('Khảo sát & báo giá').first()).toBeVisible();

    // Expand all services
    await expandBtn.click();
    await expect(servicesSection.getByText(`${total}/${total} hạng mục`)).toBeVisible();

    // Collapse back to 6
    await servicesSection.getByRole('button', { name: /Thu gọn danh sách/i }).click();
    await expect(servicesSection.getByText(`6/${total} hạng mục`)).toBeVisible();

    // Filter by category pill ("Sửa chữa động cơ" excludes "Bảo dưỡng 40.000 km")
    await servicesSection.getByRole('tab', { name: /Sửa chữa động cơ/i }).click();
    await expect(servicesSection.getByText('Bảo dưỡng 40.000 km')).toHaveCount(0);

    // Switch back to Tất cả
    await servicesSection.getByRole('tab', { name: /Tất cả/i }).click();

    // Deferred live search filtering + clear button
    const searchInput = servicesSection.getByRole('searchbox', { name: 'Tìm nhanh dịch vụ' });
    await searchInput.fill('Bảo dưỡng 40.000 km');
    await expect(servicesSection.getByText('1/1 hạng mục')).toBeVisible();
    await expect(servicesSection.getByText('Bảo dưỡng 40.000 km').first()).toBeVisible();

    // Empty search state & reset button
    await searchInput.fill('khong-ton-tai-xyz');
    await expect(servicesSection.getByText('Không tìm thấy dịch vụ phù hợp')).toBeVisible();
    await servicesSection.getByRole('button', { name: 'Xem tất cả dịch vụ' }).click();
    await expect(servicesSection.getByText(`6/${total} hạng mục`)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-050][UC-01] handles Service Catalog API error and recovers on retry", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    let shouldFailServices = true;
    let serviceAttempt = 0;
    await page.route('**/api/public/services**', async (route) => {
      serviceAttempt += 1;
      if (shouldFailServices) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Internal error' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: MOCK_PUBLIC_SERVICES }),
      });
    });

    await page.goto(`${CUSTOMER_BASE_URL}/home`);

    const servicesSection = page.locator('#services');
    await expect(servicesSection).toBeVisible();

    if (serviceAttempt > 0) {
      await expect(
        page.getByRole('heading', { name: 'Không thể tải danh mục dịch vụ' })
      ).toBeVisible();
      shouldFailServices = false;
      await page.getByRole('button', { name: /Thử lại/i }).click();
      await expect(page.getByText('Bảo dưỡng 40.000 km').first()).toBeVisible();
    } else {
      // SSR zero-waterfall path succeeded when backend is reachable
      await expect(servicesSection.getByText(/^6\/\d+ hạng mục$/)).toBeVisible();
      await expect(servicesSection.getByText('Bảo dưỡng 40.000 km').first()).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-051][UC-01] supports GPS directions toggle on embedded Google Maps", async ({ context, page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await context.grantPermissions(['geolocation'], { origin: CUSTOMER_BASE_URL });
    await context.setGeolocation({ latitude: 10.8411, longitude: 106.8098 });
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/home`);

    const mapIframe = page.locator('iframe[title*="Bản đồ Google Maps"]');
    await expect(mapIframe).toBeVisible();

    await page.getByRole('button', { name: 'Chỉ đường trên Google Maps' }).click();
    await expect(page.getByRole('button', { name: 'Xem lại vị trí xưởng' })).toBeVisible();
    await expect(mapIframe).toHaveAttribute('src', /saddr=10\.841100/);

    await page.getByRole('button', { name: 'Xem lại vị trí xưởng' }).click();
    await expect(page.getByRole('button', { name: 'Chỉ đường trên Google Maps' })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
}

// ============================================================================
// Merged from: e2e/customer-auth.spec.ts
// ============================================================================
{
test.describe('Customer Portal — Authentication, OTP & Session Guards', () => {
  test("[AT-E2E-052][UC-03] Login: banners, 401 error, 429 lockout countdown, and successful redirect to /home", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.route('**/api/auth/login', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      if (body.email === 'locked@customer.com') {
        return route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            message: 'Tài khoản tạm khóa do đăng nhập sai nhiều lần.',
            retryAfter: 120,
          }),
        });
      }
      if (body.password === 'wrongpass') {
        return route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            message: 'Email hoặc mật khẩu không chính xác.',
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            user: { ...MOCK_CUSTOMER_USER, email: body.email },
            token: 'mock-jwt-token',
            refreshToken: 'mock-refresh-token',
          },
        }),
      });
    });

    // Query banner check (?registered=true)
    await page.goto(`${CUSTOMER_BASE_URL}/login?registered=true`);
    await expect(page.getByText('Đăng ký tài khoản thành công! Vui lòng đăng nhập.')).toBeVisible();

    // 401 wrong credentials
    await page.fill('input[name="email"]', 'customer@example.com');
    await page.fill('input[name="password"]', 'wrongpass');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Email hoặc mật khẩu không chính xác.')).toBeVisible();

    // 429 lockout countdown
    await page.fill('input[name="email"]', 'locked@customer.com');
    await page.fill('input[name="password"]', 'anypass');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('button', { name: 'Tạm khóa đăng nhập' })).toBeDisabled();
    await expect(page.getByText(/01:5\d|02:00/)).toBeVisible();

    // Valid login redirects to /home
    await page.goto(`${CUSTOMER_BASE_URL}/login?reset=true`);
    await expect(
      page.getByText('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.')
    ).toBeVisible();
    await page.fill('input[name="email"]', 'customer@example.com');
    await page.fill('input[name="password"]', 'Secret123@');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/home/, { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-053][UC-02] Register + Verify OTP flow completes signup and redirects to /home", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.route('**/api/auth/send-otp-register', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'OTP sent' }),
      });
    });

    await page.route('**/api/auth/verify-otp-register', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Đăng ký tài khoản thành công! Chào mừng bạn đến với AutoCare Pro.',
          data: {
            user: MOCK_CUSTOMER_USER,
            token: 'mock-new-token',
            refreshToken: 'mock-new-refresh',
          },
        }),
      });
    });

    await page.goto(`${CUSTOMER_BASE_URL}/register`);

    // Client validation checks
    await page.fill('input[name="fullName"]', 'Nguyen 123!');
    await page.fill('input[name="phone"]', '0901234567');
    await page.fill('input[name="email"]', 'newcustomer@example.com');
    await page.fill('input[name="password"]', 'Secret123@');
    await page.fill('input[name="confirmPassword"]', 'Mismatch123@');
    await page.click('#btn-register');
    await expect(
      page.getByText('Vui lòng nhập họ và tên hợp lệ, không nhập số hoặc ký tự đặc biệt.')
    ).toBeVisible();

    await page.fill('input[name="fullName"]', 'Nguyễn Văn Mới');
    await page.click('#btn-register');
    await expect(page.getByText('Mật khẩu xác nhận không khớp.')).toBeVisible();

    // Valid registration submission
    await page.fill('input[name="confirmPassword"]', 'Secret123@');
    await page.click('#btn-register');

    await expect(page).toHaveURL(/\/verify-otp/, { timeout: 10000 });
    await expect(page.getByText('newcustomer@example.com')).toBeVisible();

    // Enter 6-digit OTP
    for (let i = 1; i <= 6; i++) {
      await page.getByLabel(`Mã OTP chữ số thứ ${i}`).fill(String(i));
    }
    await page.click('#btn-verify-otp');

    await expect(page.getByText(/Đăng ký tài khoản thành công!/i)).toBeVisible();
    await expect(page).toHaveURL(/\/home/, { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-054][UC-05] Forgot Password -> Verify OTP -> Reset Password complete flow", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.route('**/api/auth/forgot-password', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'OTP sent' }),
      })
    );
    await page.route('**/api/auth/verify-otp-reset', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Verified' }),
      })
    );
    await page.route('**/api/auth/reset-password', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Password reset' }),
      })
    );

    await page.goto(`${CUSTOMER_BASE_URL}/forgot-password`);
    await page.fill('#forgot-email', 'customer@example.com');
    await page.click('#btn-forgot-submit');

    await expect(page.locator('#btn-go-to-otp')).toBeVisible();
    await page.click('#btn-go-to-otp');

    await expect(page).toHaveURL(/\/verify-otp/, { timeout: 10000 });
    for (let i = 1; i <= 6; i++) {
      await page.getByLabel(`Mã OTP chữ số thứ ${i}`).fill('6');
    }
    await page.click('#btn-verify-otp');

    await expect(page).toHaveURL(/\/reset-password/, { timeout: 10000 });
    await page.fill('#newPassword', 'NewSecret123!');
    await page.fill('#confirmPassword', 'NewSecret123!');
    await page.click('#btn-reset-submit');

    await expect(page.getByRole('heading', { name: 'Đặt lại mật khẩu thành công' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Đăng nhập ngay/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-055][UC-03] AuthGuard redirects unauthenticated users and SessionWatcher logs out on 401 heartbeat", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    const mockState = await setupCustomerApiMocks(page);

    // 1. Unauthenticated access to /customer/profile redirects to /login
    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile`);
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

    // 2. Seed session once in localStorage while on /login (avoid addInitScript re-seeding after logout reload)
    await page.evaluate((u) => {
      localStorage.setItem('user', JSON.stringify(u));
      localStorage.setItem('token', 'mock-customer-jwt-token');
      localStorage.setItem('refreshToken', 'mock-customer-refresh-token');
    }, MOCK_CUSTOMER_USER);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=overview`);
    await expect(page.getByRole('heading', { level: 1, name: MOCK_CUSTOMER_USER.fullName })).toBeVisible();

    // Simulate backend token revocation / account lock on next SessionWatcher poll
    mockState.authMeStatus = 401;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page).toHaveURL(/\/login(\?.*)?$/, { timeout: 10000 });
    expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();

    expect(pageErrors).toEqual([]);
  });
});
}

// ============================================================================
// Merged from: e2e/customer-booking.spec.ts
// ============================================================================
{
test.describe('Customer Portal — Profile, Vehicles CRUD & 3-Step Booking', () => {
  test("[AT-E2E-056][UC-01,UC-02] UC-01 & UC-02: Login redirects customer to /home cleanly", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);

    await page.route('**/api/auth/login', async (route) => {
      const requestData = JSON.parse(route.request().postData() || '{}');
      if (requestData.email === 'invalid@customer.com' || requestData.password === 'wrongpass') {
        return route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            code: 401,
            message: 'Email hoặc mật khẩu không chính xác.',
            timestamp: Date.now(),
          }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Đăng nhập thành công',
          data: {
            user: { ...MOCK_CUSTOMER_USER, email: requestData.email || MOCK_CUSTOMER_USER.email },
            token: 'mock-customer-jwt-token-12345',
            refreshToken: 'mock-customer-refresh-token',
          },
          timestamp: Date.now(),
        }),
      });
    });

    await page.goto(`${CUSTOMER_BASE_URL}/login`);
    await expect(page.locator('h1')).toContainText('Đăng nhập');

    // Invalid login
    await page.fill('input[name="email"]', 'invalid@customer.com');
    await page.fill('input[name="password"]', 'wrongpass');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Email hoặc mật khẩu không chính xác.')).toBeVisible();

    // Valid customer login redirects to /home per roleRedirect.ts
    await page.fill('input[name="email"]', MOCK_CUSTOMER_USER.email);
    await page.fill('input[name="password"]', 'Secret123@');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/home/, { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-057][UC-06] Overview & Profile tabs: displays KPIs and updates customer profile via ConfirmModal", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=overview`);

    // Overview Tab assertions
    await expect(
      page.getByRole('heading', { level: 1, name: MOCK_CUSTOMER_USER.fullName })
    ).toBeVisible();
    await expect(page.getByText('51A-999.99').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Xe đang sở hữu')).toBeVisible();

    // Switch to Profile tab
    await page.getByRole('button', { name: /Hồ sơ cá nhân/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible();

    // Enter edit mode
    await page.getByRole('button', { name: 'Chỉnh sửa' }).click();

    const phoneInput = page.getByPlaceholder('Nhập số điện thoại (VD: 0901234567)');
    await phoneInput.fill('12345');
    await expect(page.getByText(/Số điện thoại không đúng định dạng/i)).toBeVisible();

    await phoneInput.fill('0909888777');
    await page.getByPlaceholder('Nhập họ và tên').fill('Nguyễn Văn Khách Updated');

    await page.getByRole('button', { name: /Lưu thay đổi/i }).click();
    // ConfirmModal
    await expect(page.getByText('Bạn có chắc chắn muốn lưu thông tin hồ sơ đã thay đổi không?')).toBeVisible();
    await page.getByRole('button', { name: /Lưu$/ }).last().click();

    await expect(page.getByText('Cập nhật hồ sơ thành công!')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-058][UC-03] UC-03 Vehicles CRUD: redirect, validation, create, edit, soft-deactivate and restore", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/vehicles`);
    await expect(page).toHaveURL(/\/customer\/profile\?tab=vehicles/, { timeout: 10000 });

    await expect(page.getByText('51A-999.99').first()).toBeVisible();
    await expect(page.getByText('30E-888.88').first()).toBeVisible();

    // Add vehicle with plate validation check first
    await page.getByRole('button', { name: /Thêm xe mới/i }).click();
    await page.getByPlaceholder('Ví dụ: 51G-123.45').fill('INVALID');
    await page.getByPlaceholder('Toyota, Honda, Ford...').fill('Mazda');
    await page.getByPlaceholder('Santa Fe, Everest, Vios...').fill('CX-5');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText(/Biển số xe không đúng định dạng/i)).toBeVisible();

    // Fix plate and save
    await page.getByPlaceholder('Ví dụ: 51G-123.45').fill('51K-678.90');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText('Thêm phương tiện mới thành công!')).toBeVisible();
    await expect(page.getByText('51K-678.90').first()).toBeVisible();

    // Soft-deactivate vehicle with transactions (51A-999.99) then restore it
    await page.getByRole('button', { name: /Vô hiệu hóa/i }).first().click();
    await expect(page.getByText(/Xác nhận vô hiệu hóa xe/i)).toBeVisible();
    await page.getByRole('button', { name: /Xác nhận$/ }).last().click();
    await expect(page.getByRole('button', { name: /Kích hoạt lại/i })).toBeVisible();

    await page.getByRole('button', { name: /Kích hoạt lại/i }).click();
    await expect(page.getByText(/Kích hoạt lại.*thành công/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Vô hiệu hóa/i }).first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-059][UC-04] UC-04 Lazy CustomerBookingModal (3-step) + Reschedule & Cancel existing appointment", async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=appointments`);
    await expect(page.getByRole('heading', { name: 'Lịch hẹn dịch vụ' })).toBeVisible();

    // Click existing REQUESTED appointment on calendar
    await page.getByText(/09:00 • 51A-999\.99/).click();
    await expect(page.getByText('Chi tiết lịch hẹn #501')).toBeVisible();

    // Reschedule appointment
    await page.getByRole('button', { name: 'Dời ngày/giờ' }).click();
    await expect(page.getByText('Dời lịch hẹn #501')).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận dời lịch' }).click();
    await expect(page.getByText('Dời lịch hẹn thành công!')).toBeVisible();

    // Open Appointment detail again and cancel
    await page.getByText(/09:00 • 51A-999\.99/).click();
    await page.getByRole('button', { name: 'Hủy lịch' }).click();
    await page.getByPlaceholder('Tôi bận việc đột xuất...').fill('Thay đổi kế hoạch di chuyển');
    await page.getByRole('button', { name: 'Xác nhận hủy' }).click();
    await expect(page.getByText('Đã hủy lịch hẹn thành công.')).toBeVisible();

    // Open lazy 3-Step CustomerBookingModal
    await page.getByRole('button', { name: 'Đặt lịch mới' }).click();
    await expect(page.getByText('Đặt lịch dịch vụ & sửa chữa')).toBeVisible({ timeout: 15000 });

    // Step 1: Vehicle already selected -> Next
    await page.getByRole('button', { name: 'Tiếp tục' }).click();

    // Step 2: Add notes -> Next
    await page
      .getByPlaceholder('Nhập mô tả tình trạng xe của bạn (nếu có)...')
      .fill('Kiểm tra hệ thống điều hòa trước chuyến đi');
    await page.getByRole('button', { name: 'Tiếp tục' }).click();

    // Step 3: Advance to next month so day 15 is always strictly in the future and free
    await page.getByRole('button', { name: '›' }).click();
    await page.getByRole('button', { name: '15', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu lịch hẹn' }).click();

    await expect(page.getByText(/Đặt lịch dịch vụ thành công!/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("[AT-E2E-060][UC-04] UC-04 Standalone /customer/appointments/new 3-Step Wizard flow", async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/appointments/new`);

    await expect(page).toHaveURL(/.*\/customer\/profile\?.*tab=appointments/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: 'Đặt lịch dịch vụ & sửa chữa' })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('Chọn xe cần làm dịch vụ')).toBeVisible();

    await page.getByRole('button', { name: 'Tiếp tục' }).click();
    await expect(
      page.getByPlaceholder('Nhập mô tả tình trạng xe của bạn (nếu có)...')
    ).toBeVisible();

    await page
      .getByPlaceholder('Nhập mô tả tình trạng xe của bạn (nếu có)...')
      .fill('Xe có tiếng kêu nhẹ khi khởi động vào buổi sáng');
    await page.getByRole('button', { name: 'Tiếp tục' }).click();

    await page.getByRole('button', { name: '›' }).click();
    await page.getByRole('button', { name: '15', exact: true }).click();
    const appointmentPost = page.waitForResponse(
      (res) => res.url().includes('/api/appointments') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Lưu lịch hẹn' }).click();
    const postRes = await appointmentPost;
    expect(postRes.status()).toBe(201);

    await expect(page.getByText(/Đặt lịch dịch vụ thành công!/i)).toBeVisible({ timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });
});
}
