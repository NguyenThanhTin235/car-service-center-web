import { test, expect } from '@playwright/test';
import { CUSTOMER_BASE_URL, attachPageErrorGuard, injectCustomerSession, setupCustomerApiMocks } from '../helpers/customer-mocks';

// ============================================================================
// Merged from: e2e/customer-tracking-invoices-history.spec.ts
// ============================================================================
{
test.describe('Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications', () => {
  test('UC-15 TrackingView: loads CheckIn, QC, and Quotation Approve flow', async ({ page }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=tracking`);

    await expect(page.getByText('WO-202611-001').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('60%').first()).toBeVisible();

    // Open lazy CustomerCheckInModal
    await page.getByRole('button', { name: /Xem biên bản tiếp nhận/i }).first().click();
    await expect(page.getByText(/42[.,]500/).first()).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Đóng' }).first().click();

    // Open lazy CustomerQCModal
    await page.getByRole('button', { name: /Xem chứng nhận KCS/i }).click();
    const qcDialog = page.getByRole('dialog', { name: /Biên bản kiểm tra chất lượng/i });
    await expect(
      qcDialog.getByText('Biên Bản Kiểm Định Chất Lượng Xuất Xưởng')
    ).toBeVisible({ timeout: 15000 });
    await qcDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

    // Open lazy CustomerQuotationModal & Approve
    await page.getByRole('button', { name: /Xem chi tiết & Phê duyệt/i }).click();
    await expect(page.getByText('Bảng Báo Giá Chi Tiết Dịch Vụ')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Đồng ý & Phê duyệt thực hiện/i }).click();
    await expect(page.getByText('Xác nhận phê duyệt báo giá')).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận duyệt' }).click();

    await expect(
      page.getByText(/Quý khách đã phê duyệt báo giá thành công!/i)
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('UC-15 TrackingView: Quotation Reject / Revise flow submits customer feedback', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=tracking`);

    await page.getByRole('button', { name: /Xem chi tiết & Phê duyệt/i }).click({ timeout: 15000 });
    await expect(page.getByText('Bảng Báo Giá Chi Tiết Dịch Vụ')).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /Yêu cầu tư vấn lại \/ Từ chối/i }).click();
    await expect(page.getByText('Yêu cầu điều chỉnh phương án dịch vụ')).toBeVisible();

    await page.locator('textarea').last().fill('Nhờ cố vấn tư vấn thêm gói bảo dưỡng tiết kiệm hơn.');
    await page.getByRole('button', { name: 'Gửi yêu cầu điều chỉnh báo giá' }).click();

    await expect(
      page.getByText(/Quý khách đã yêu cầu điều chỉnh báo giá #QUO-261120-001/i)
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('UC-16 InvoicesView: filter, deferred search, lazy InvoiceDetailModal, and SePay sandbox payment', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=invoices`);

    const invoiceTable = page.locator('table');
    await expect(invoiceTable.getByText('INV-261120-001')).toBeVisible({ timeout: 15000 });
    await expect(invoiceTable.getByText('INV-261015-002')).toBeVisible();

    // Filter by unpaid tab
    await page.getByRole('button', { name: /Chưa thanh toán/i }).click();
    await expect(invoiceTable.getByText('INV-261120-001')).toBeVisible();
    await expect(invoiceTable.getByText('INV-261015-002')).toHaveCount(0);

    // Search by license plate (useDeferredValue)
    const searchInput = page.getByPlaceholder(/Tìm theo Mã HĐ/i).first();
    await searchInput.fill('51A-999.99');
    await expect(invoiceTable.getByText('INV-261120-001')).toBeVisible();

    // Open lazy InvoiceDetailModal
    await page.getByRole('button', { name: 'Chi tiết' }).first().click();
    await expect(page.getByText(/Chi tiết hóa đơn #INV-261120-001/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Lọc dầu động cơ chính hãng Honda')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng' }).first().click();

    // Open lazy CustomerPaymentModal & complete simulated SePay QR payment
    await page.getByTitle('Thanh toán trực tuyến từ xa').first().click();
    await expect(page.getByText('Thanh toán trực tuyến SePay')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('img[alt="VietQR SePay"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('CSC INV261120001')).toBeVisible();

    await page.getByRole('button', { name: /Giả lập thanh toán thành công/i }).click();
    await expect(page.getByText('Thanh toán thành công!')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('HistoryView & lazy HistoryDetailModal navigate cleanly across all 4 sub-tabs', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=history`);

    await expect(page.getByRole('heading', { name: 'Lịch sử bảo dưỡng' })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('WO-202610-088').first()).toBeVisible();

    await page.getByRole('button', { name: /Xem sổ bảo dưỡng/i }).first().click();
    await expect(
      page.getByRole('heading', { name: /Sổ Bảo Dưỡng Điện Tử/i })
    ).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /Hạng mục & Phụ tùng/i }).click();
    await expect(page.getByText('Danh mục công việc & kỹ thuật thực hiện')).toBeVisible();

    await page.getByRole('button', { name: /Kiểm định QC & Tiến trình/i }).click();
    await expect(page.getByText('Kiểm định chất lượng xưởng (QC Passed)')).toBeVisible();

    await page.getByRole('button', { name: /Bàn giao & Bảo hành/i }).click();
    await expect(page.getByText('Chính sách bảo hành phương tiện & phụ tùng')).toBeVisible();

    await page.getByRole('button', { name: 'Đóng', exact: true }).last().click();
    await expect(page.getByText('Sổ Bảo Dưỡng Điện Tử')).toHaveCount(0);

    // Clicking "Đặt lịch mới" inside HistoryView switches to appointments tab & opens 3-step booking modal
    await page.getByRole('button', { name: /Đặt lịch mới/i }).click();
    await expect(page).toHaveURL(/\/customer\/profile\?tab=appointments/);
    await expect(page.getByRole('heading', { name: 'Đặt lịch dịch vụ & sửa chữa' })).toBeVisible({ timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test('NotificationBell: marks notification as read and opens lazy NotificationDetailModal', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/home`);

    const bellButton = page.getByRole('button', { name: 'Thông báo' });
    await expect(bellButton).toBeVisible();
    await expect(bellButton.getByText('1')).toBeVisible();

    await bellButton.click();
    await expect(page.getByText('Báo giá mới #QUO-261120-001 cần phê duyệt')).toBeVisible();

    await page.getByText('Báo giá mới #QUO-261120-001 cần phê duyệt').click();
    await expect(page.getByText(/Cố vấn Võ Minh Đạt vừa gửi bảng báo giá/i).last()).toBeVisible({
      timeout: 15000,
    });

    expect(pageErrors).toEqual([]);
  });
});
}

// ============================================================================
// Merged from: e2e/customer-warranty.spec.ts
// ============================================================================
{
const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const MOCK_ELIGIBILITY_RESPONSE = {
  hasHistory: true,
  vehicle: {
    id: 101,
    licensePlate: '51H-888.99',
    make: 'Toyota',
    model: 'Camry',
    year: 2023,
  },
  summary: {
    totalItems: 3,
    validItems: 2,
    expiredItems: 1,
  },
  items: [
    {
      id: 11,
      type: 'SERVICE',
      name: 'Thay dầu động cơ 5W-30',
      woNumber: 'WO-2026-011',
      workOrderId: 11,
      completedDate: '2026-09-01T08:00:00.000Z',
      warrantyMonths: 6,
      expirationDate: '2027-03-01T08:00:00.000Z',
      daysRemaining: 98,
      status: 'VALID',
      overdueDays: 0,
    },
    {
      id: 11,
      type: 'PART',
      name: 'Lọc gió điều hòa',
      woNumber: 'WO-2026-011',
      workOrderId: 11,
      completedDate: '2026-08-01T08:00:00.000Z',
      warrantyMonths: 12,
      expirationDate: '2027-08-01T08:00:00.000Z',
      daysRemaining: 250,
      status: 'VALID',
      overdueDays: 0,
    },
    {
      id: 22,
      type: 'PART',
      name: 'Bình ắc quy GS',
      woNumber: 'WO-2025-099',
      workOrderId: 9,
      completedDate: '2025-01-10T08:00:00.000Z',
      warrantyMonths: 12,
      expirationDate: null,
      daysRemaining: 0,
      status: 'EXPIRED',
      overdueDays: 180,
    },
  ],
};

test.describe('Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses)', () => {
  test('E2E-CUST-WAR-01: /customer/warranty 4-state error + retry, 2 statuses (Còn hạn / Quá hạn), filter tabs & no ODO input', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);
    await injectCustomerSession(page);

    let eligibilityCalls = 0;
    await page.route('**/api/warranty/vehicles/*/eligibility**', async (route) => {
      eligibilityCalls += 1;
      if (eligibilityCalls === 1) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Lỗi tải dữ liệu bảo hành' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: MOCK_ELIGIBILITY_RESPONSE,
        }),
      });
    });

    await page.goto(`${CUSTOMER_BASE_URL}/customer/warranty`);

    // 1. Error state + Retry button
    const retryBtn = page.getByRole('button', { name: /Thử lại/i });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();

    // 2. Data state renders all 3 items & ODO input is completely gone
    await expect(page.getByText('Thay dầu động cơ 5W-30')).toBeVisible();
    await expect(page.getByText('Lọc gió điều hòa')).toBeVisible();
    await expect(page.getByText('Bình ắc quy GS')).toBeVisible();
    await expect(page.locator('#warranty-odo-input')).toHaveCount(0);

    // 3. Filter tabs work with 2 statuses (Còn hạn / Quá hạn)
    await page.getByRole('button', { name: /Còn hạn/i }).click();
    await expect(page.getByText('Thay dầu động cơ 5W-30')).toBeVisible();
    await expect(page.getByText('Bình ắc quy GS')).toBeHidden();

    await page.getByRole('button', { name: /Quá hạn/i }).click();
    await expect(page.getByText('Bình ắc quy GS')).toBeVisible();
    await expect(page.getByText('Thay dầu động cơ 5W-30')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('E2E-CUST-WAR-02: /customer/profile?tab=warranty embeds WarrantyView without header title', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);
    await injectCustomerSession(page);

    await page.route('**/api/warranty/vehicles/*/eligibility**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: MOCK_ELIGIBILITY_RESPONSE,
        }),
      });
    });

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=warranty`);
    await expect(page.getByText('Thay dầu động cơ 5W-30')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bảo hành & Hậu mãi' })).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test('E2E-CUST-WAR-03: Responsive layout check across 4 viewports (390, 768, 1024, 1440)', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await setupCustomerApiMocks(page);
    await injectCustomerSession(page);

    await page.route('**/api/warranty/vehicles/*/eligibility**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: MOCK_ELIGIBILITY_RESPONSE,
        }),
      });
    });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${CUSTOMER_BASE_URL}/customer/warranty`);
      await expect(page.getByText('Thay dầu động cơ 5W-30')).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth + 2;
      });
      expect(hasHorizontalOverflow, `Overflow detected on viewport ${vp.name}`).toBe(false);
    }

    expect(pageErrors).toEqual([]);
  });
});
}

// ============================================================================
// Merged from: e2e/customer-responsive-ui.spec.ts
// ============================================================================
{
test.describe('Customer Portal — UI, Responsive & Stacking-Context Regression Guards', () => {
  test('Stacking-Context Guard: Modals sit above PublicHeader without header overlap', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    // 1. Check CustomerBookingModal over PublicHeader
    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=appointments`);
    await page.getByRole('button', { name: 'Đặt lịch mới' }).click();
    await expect(page.getByText('Đặt lịch dịch vụ & sửa chữa')).toBeVisible({ timeout: 15000 });

    const bookingModalTopIsNotHeader = await page.evaluate(() => {
      const el = document.elementFromPoint(window.innerWidth / 2, 24);
      return Boolean(el && !el.closest('header'));
    });
    expect(bookingModalTopIsNotHeader).toBe(true);
    await page.getByRole('button', { name: 'Đóng', exact: true }).click();

    // 2. Check CustomerQuotationModal over PublicHeader
    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=tracking`);
    await page.getByRole('button', { name: /Xem chi tiết & Phê duyệt/i }).click({ timeout: 15000 });
    await expect(page.getByText('Bảng Báo Giá Chi Tiết Dịch Vụ')).toBeVisible({ timeout: 15000 });

    const quotationModalTopIsNotHeader = await page.evaluate(() => {
      const el = document.elementFromPoint(window.innerWidth / 2, 24);
      return Boolean(el && !el.closest('header'));
    });
    expect(quotationModalTopIsNotHeader).toBe(true);

    expect(pageErrors).toEqual([]);
  });

  test('Multi-Viewport Zero Horizontal Overflow across Desktop (1440), Tablet (768), and Mobile (390)', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    const viewports = [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);

      for (const routePath of ['/home', '/customer/profile?tab=overview']) {
        await page.goto(`${CUSTOMER_BASE_URL}${routePath}`);
        await page.waitForLoadState('domcontentloaded');
        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 1;
        });
        expect(hasOverflow, `Overflow detected on ${routePath} at ${vp.width}x${vp.height}`).toBe(
          false
        );
      }
    }

    expect(pageErrors).toEqual([]);
  });

  test('Mobile Drawer, 2-Col Footer, Horizontal Scrollbars, and Tracking/History UI fixes hold', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    // 1. /home checks: category horizontal scrollbar & 2-col mobile footer
    await page.goto(`${CUSTOMER_BASE_URL}/home`);
    const homeTablist = page.locator('#services [role="tablist"]');
    await expect(homeTablist).toHaveClass(/styled-scrollbar-x/);

    const footerColsAligned = await page.evaluate(() => {
      const h3s = Array.from(document.querySelectorAll('footer h3'));
      const explore = h3s.find((el) => el.textContent?.includes('Khám phá'));
      const portal = h3s.find((el) => el.textContent?.includes('Cổng khách hàng'));
      if (!explore || !portal) return false;
      const y1 = explore.getBoundingClientRect().top;
      const y2 = portal.getBoundingClientRect().top;
      return Math.abs(y1 - y2) < 12;
    });
    expect(footerColsAligned).toBe(true);

    // 2. Mobile drawer check: NO duplicate customer portal links inside mobile menu dialog
    await page.getByRole('button', { name: 'Mở menu điều hướng' }).click();
    const drawer = page.getByRole('dialog', { name: 'Menu điều hướng' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Vào cổng khách hàng')).toHaveCount(0);
    await page.getByRole('button', { name: 'Đóng menu' }).click();

    // 3. Profile mobile tab bar scrollbar
    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=tracking`);
    const profileScrollbar = page.locator('.styled-scrollbar-x').first();
    await expect(profileScrollbar).toBeVisible({ timeout: 15000 });

    // 4. TrackingView active step must NOT duplicate 'Đang thực hiện' with 'Đang kiểm định'
    await expect(page.getByText('Đang kiểm định').first()).toBeVisible({ timeout: 15000 });
    const step3Box = page
      .locator('h4', { hasText: 'Bước 3: Kiểm định chất lượng (KCS)' })
      .locator('..');
    await expect(step3Box.getByText('Đang thực hiện', { exact: true })).toHaveCount(0);

    // 5. HistoryView shortened heading check
    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=history`);
    await expect(page.getByRole('heading', { name: 'Lịch sử bảo dưỡng' })).toBeVisible({
      timeout: 15000,
    });

    expect(pageErrors).toEqual([]);
  });

  test('Accessibility: prefers-reduced-motion keeps modals and pages fully visible without stuck opacity', async ({
    page,
  }) => {
    const pageErrors = attachPageErrorGuard(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await injectCustomerSession(page);
    await setupCustomerApiMocks(page);

    await page.goto(`${CUSTOMER_BASE_URL}/customer/profile?tab=appointments`);
    await page.getByRole('button', { name: 'Đặt lịch mới' }).click();

    const modalTitle = page.getByText('Đặt lịch dịch vụ & sửa chữa');
    await expect(modalTitle).toBeVisible({ timeout: 15000 });

    const modalPanelOpacity = await page.evaluate(() => {
      const panel = document.querySelector('.cw-modal-panel');
      return panel ? getComputedStyle(panel).opacity : null;
    });
    expect(modalPanelOpacity).toBe('1');

    expect(pageErrors).toEqual([]);
  });
});
}
