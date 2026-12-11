import { test, expect } from '@playwright/test';

// ============================================================================
// Merged from: e2e/advisor-wo-detail-tabs.spec.ts
// ============================================================================
{
const CURRENT_SA = {
  id: 2,
  email: 'advisor@autocare.vn',
  fullName: 'Trần Cố Vấn',
  roles: ['SA'],
};

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'tablet-960', width: 960, height: 1440 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

const MOCK_FINDINGS = [
  {
    id: 701,
    inspection_id: 1,
    marker_type: 'DENT',
    coordinates: { part_id: 'driver_front_door', x: 35, y: 45 },
    part_name: 'Cửa trước bên lái',
    description: 'Móp nhẹ góc dưới cửa lái',
    evidence_urls: ['https://example.com/dent-door.jpg'],
    job_findings: [],
  },
];

const MOCK_PARTS = [
  {
    id: 801,
    job_id: 901,
    item_id: 1,
    planned_quantity: 2,
    issued_quantity: 0,
    unit_price: 250000,
    status: 'PLANNED',
    item: {
      id: 1,
      sku: 'OIL-5W30',
      on_hand: 10,
      part_category: { name: 'Dầu nhớt tổng hợp 5W-30', uom: { name: 'Lít' } },
      brand: { name: 'Castrol' },
    },
    job: {
      id: 901,
      name: 'Chẩn đoán lỗi OBD-II',
      status: 'PLANNED',
      wo_service: { name: 'Sửa chữa động cơ bỏ máy' },
    },
  },
];

const MOCK_QUOTATIONS = [
  {
    id: 301,
    workOrderId: 101,
    quotationNumber: 'QUO-WO-261018-001-01',
    quotationType: 'PRIMARY',
    parentQuotationId: null,
    status: 'SENT',
    subtotal: 5000000,
    discountAmount: 0,
    taxRate: 10,
    taxAmount: 500000,
    grandTotal: 5500000,
    sentAt: new Date().toISOString(),
    approvedAt: null,
    approvedBy: null,
    rejectedAt: null,
    rejectReason: null,
    snapshotAt: null,
    createdBy: { id: 2, full_name: 'Trần Cố Vấn' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isLatestSent: true,
    lines: [
      {
        id: 1,
        lineType: 'LABOUR',
        description: 'Công chẩn đoán & sửa chữa động cơ bỏ máy',
        quantity: 1,
        snapshotUnitPrice: 4500000,
        amount: 4500000,
        sortOrder: 1,
        woServiceId: 501,
        woServiceName: 'Sửa chữa động cơ bỏ máy',
        jobId: 901,
        jobName: 'Chẩn đoán lỗi OBD-II',
      },
      {
        id: 2,
        lineType: 'PART',
        description: 'Dầu nhớt tổng hợp 5W-30',
        quantity: 2,
        snapshotUnitPrice: 250000,
        amount: 500000,
        sortOrder: 2,
        woServiceId: 501,
        woServiceName: 'Sửa chữa động cơ bỏ máy',
        jobId: 901,
        jobName: 'Chẩn đoán lỗi OBD-II',
      },
    ],
  },
];

const MOCK_QC_DETAILS = {
  workOrder: {
    id: 101,
    woNumber: 'WO-261018-001',
    status: 'IN_PROGRESS',
    licensePlate: '51A-999.99',
    vehicleModel: 'Honda CR-V',
    customerName: 'Nguyễn Văn Khách',
    advisorName: 'Trần Cố Vấn',
  },
  stats: {
    totalServices: 1,
    passedServices: 0,
    totalJobs: 1,
    completedJobs: 1,
    passedJobs: 0,
    reworkJobs: 0,
    progressPercent: 0,
    canRequestBilling: false,
    isBillingRequested: false,
  },
  services: [
    {
      id: 501,
      serviceId: 10,
      name: 'Sửa chữa động cơ bỏ máy',
      status: 'IN_PROGRESS',
      pricingType: 'LABOUR_PARTS',
      jobs: [
        {
          id: 901,
          name: 'Chẩn đoán lỗi OBD-II',
          status: 'COMPLETED',
          isRework: false,
          parentJobId: null,
          reworkSourceQcItemId: null,
          technician: 'Hồ Văn Lâm',
        },
      ],
      template: {
        id: 1,
        name: 'KCS Động cơ',
        items: [
          { id: 1, name: 'Kiểm tra mã lỗi OBD-II sau sửa chữa' },
        ],
      },
      latestQc: null,
    },
  ],
};

function buildMockWorkOrder(status: string) {
  return {
    id: 101,
    wo_number: 'WO-261018-001',
    status,
    source_type: 'WALK_IN',
    created_at: new Date().toISOString(),
    customer: {
      id: 1,
      full_name: 'Nguyễn Văn Khách',
      phone: '0901234567',
      email: 'khach@example.com',
    },
    vehicle: {
      id: 10,
      license_plate: '51A-999.99',
      make: 'Honda',
      model: 'CR-V',
      year: 2022,
      color: 'Trắng',
      vehicle_size: 'LARGE',
    },
    advisor: {
      id: 2,
      full_name: 'Trần Cố Vấn',
    },
    check_in: {
      id: 201,
      mileage: 45000,
      fuel_level: 50,
      exterior_condition: 'Bình thường',
      belongings: 'Sổ bảo hành',
      evidence_urls: [],
      complaint: JSON.stringify({ tags: ['Đèn Check Engine sáng'], notes: 'Xe rung nhẹ khi nổ máy.' }),
      intake_cost_estimate: 5500000,
    },
    services: [
      {
        id: 501,
        name: 'Sửa chữa động cơ bỏ máy',
        pricing_type: 'LABOUR_PARTS',
        status: 'PENDING',
        jobs: [
          {
            id: 901,
            name: 'Chẩn đoán lỗi OBD-II',
            status: 'PLANNED',
            estimated_hours: 1.0,
            job_type_name: 'Sửa chữa điện - điện tử',
            job_type_id: 1,
            parts: MOCK_PARTS,
          },
        ],
      },
      {
        id: 502,
        name: 'Bảo dưỡng hệ thống phanh',
        pricing_type: 'FIXED_PACKAGE',
        status: 'PENDING',
        jobs: [
          {
            id: 902,
            name: 'Vệ sinh má phanh 4 bánh',
            status: 'PLANNED',
            estimated_hours: 0.5,
            job_type_name: 'Bảo dưỡng nhanh',
            job_type_id: 2,
            parts: [],
          },
        ],
      },
    ],
    inspections: [
      {
        id: 1,
        work_order_id: 101,
        status: 'COMPLETED',
        findings: MOCK_FINDINGS,
      },
    ],
  };
}

test.describe('SA Portal E2E: Work Order Detail Tabs (/advisor/work-orders/[id])', () => {
  let mockWoStatus = 'IN_PROGRESS';

  test.beforeEach(async ({ page }) => {
    mockWoStatus = 'IN_PROGRESS';

    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-sa-jwt-token');
    }, CURRENT_SA);

    // 0. Global fallback for any unintercepted /api/** calls
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          meta: { pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } },
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/auth/me**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: CURRENT_SA,
          timestamp: Date.now(),
        }),
      });
    });

    await page.route(/\/api\/work-orders(\?.*)?$/, async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [buildMockWorkOrder(mockWoStatus)],
          meta: { pagination: { page: 1, limit: 100, total: 1, totalPages: 1 } },
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/work-orders/101', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: buildMockWorkOrder(mockWoStatus),
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/work-orders/101/inspection**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: {
            id: 1,
            work_order_id: 101,
            status: 'COMPLETED',
            created_by_id: 2,
            findings: MOCK_FINDINGS,
          },
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/work-orders/101/parts**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: MOCK_PARTS,
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/quotations/work-orders/101**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: MOCK_QUOTATIONS,
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/work-orders/101/qc**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: MOCK_QC_DETAILS,
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/employees**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [{ id: 12, fullName: 'Hồ Văn Lâm', position: 'TECHNICIAN', isActive: true }],
          timestamp: Date.now(),
        }),
      });
    });
  });

  test('E2E-SA-DET-01: Sticky Header + ChevronPipeline, Keep-Alive 6 Tabs + ?tab= URL sync, 5-viewport overflow check', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });

    // 1. Sticky Header + ChevronPipeline
    const stickyBar = page.locator('div.sticky').filter({ hasText: 'WO-261018-001' }).first();
    await expect(stickyBar).toBeVisible({ timeout: 20000 });
    await expect(stickyBar.getByText('Tiếp nhận')).toBeVisible();
    await expect(stickyBar.getByText('Đang sửa')).toBeVisible();
    await expect(stickyBar.getByText('Chờ giao xe')).toBeVisible();
    await expect(stickyBar.getByText('Đóng')).toBeVisible();

    // 2. All 6 Tabs visible
    const tabBar = page
      .locator('div.rounded-2xl')
      .filter({ hasText: 'Tiếp nhận & Kiểm tra' })
      .filter({ hasText: 'Kiểm tra chất lượng' })
      .first();

    const tabLabels = [
      { id: 'checkin', label: 'Tiếp nhận & Kiểm tra' },
      { id: 'job', label: 'Hạng mục sửa chữa' },
      { id: 'parts', label: 'Phụ tùng' },
      { id: 'quotation', label: 'Báo giá' },
      { id: 'qc', label: 'Kiểm tra chất lượng' },
      { id: 'release', label: 'Giao xe' },
    ];
    for (const tab of tabLabels) {
      await expect(tabBar.getByRole('button', { name: new RegExp(tab.label) })).toBeVisible();
    }

    // 3. ?tab= URL query sync + Keep-Alive state preservation
    await tabBar.getByRole('button', { name: /Hạng mục sửa chữa/ }).click();
    await expect(page).toHaveURL(/\/advisor\/work-orders\/101\?tab=job/);

    const jobSearchInput = page.locator('input[placeholder="Tìm hạng mục hoặc công việc..."]');
    await expect(jobSearchInput).toBeVisible();
    await jobSearchInput.fill('động cơ');

    // Switch to Tab 3 (parts) and back to Tab 2 (job) — Keep-Alive must preserve search value
    await tabBar.getByRole('button', { name: /Phụ tùng/ }).click();
    await expect(page).toHaveURL(/\/advisor\/work-orders\/101\?tab=parts/);
    await expect(page.getByText('Dầu nhớt tổng hợp 5W-30')).toBeVisible();

    await tabBar.getByRole('button', { name: /Hạng mục sửa chữa/ }).click();
    await expect(page).toHaveURL(/\/advisor\/work-orders\/101\?tab=job/);
    await expect(jobSearchInput).toHaveValue('động cơ');

    // Reload with ?tab=job — URL query sync restores Tab 2 on mount
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/advisor\/work-orders\/101\?tab=job/);
    const activeJobTabBtn = tabBar.getByRole('button', { name: /Hạng mục sửa chữa/ });
    await expect(activeJobTabBtn).toBeVisible({ timeout: 20000 });
    await expect(activeJobTabBtn).toHaveClass(/bg-\[#0050cd\]/);
    await expect(page.locator('input[placeholder="Tìm hạng mục hoặc công việc..."]')).toBeVisible();

    // 4. 5-viewport horizontal overflow check
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow detected at ${vp.name} (${vp.width}x${vp.height}): scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth}`
      ).toBeLessThanOrEqual(overflow.clientWidth + 2);
    }
  });

  test('E2E-SA-DET-02: Verify key interactions across all 6 tabs at 960x1440', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 1440 });
    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });

    await expect(page.getByText('WO-261018-001').first()).toBeVisible({ timeout: 20000 });

    // Tab 1 (checkin): tap marker on InteractiveCarSVG opens tooltip; findings list has horizontal scroll wrapper without "Chú thích:"
    const svgMarker = page.locator('div[style*="left: 35%"][style*="top: 45%"]').first();
    await expect(svgMarker).toBeVisible();
    await svgMarker.click();
    const tooltip = svgMarker.locator('div.z-50').first();
    await expect(tooltip).toBeVisible();
    await expect(tooltip.getByText('Cửa trước bên lái')).toBeVisible();

    await expect(page.getByText('Danh sách ghi nhận kiểm tra (1)')).toBeVisible();
    await expect(page.getByText('Móp nhẹ góc dưới cửa lái', { exact: true })).toBeVisible();
    await expect(page.getByText('Chú thích:')).toHaveCount(0);

    const tabBar = page
      .locator('div.rounded-2xl')
      .filter({ hasText: 'Tiếp nhận & Kiểm tra' })
      .filter({ hasText: 'Kiểm tra chất lượng' })
      .first();

    // Tab 2 (job): service header + "Chờ xử lý" badge + search filter
    await tabBar.getByRole('button', { name: /Hạng mục sửa chữa/ }).click();
    await expect(page).toHaveURL(/\?tab=job/);
    const activePanel = page.locator('div.pt-5 > div.block');
    await expect(activePanel.getByText('Sửa chữa động cơ bỏ máy').first()).toBeVisible();
    await expect(activePanel.getByText('Bảo dưỡng hệ thống phanh').first()).toBeVisible();
    await expect(activePanel.getByText('Chờ xử lý').first()).toBeVisible();

    const jobFilter = activePanel.locator('input[placeholder="Tìm hạng mục hoặc công việc..."]');
    await jobFilter.fill('phanh');
    await expect(activePanel.getByText('Bảo dưỡng hệ thống phanh').first()).toBeVisible();
    await expect(activePanel.getByText('Sửa chữa động cơ bỏ máy')).toHaveCount(0);

    // Tab 3 (parts): consolidated "DK / Xuất" & "Thành tiền" layout at 960x1440
    await tabBar.getByRole('button', { name: /Phụ tùng/ }).click();
    await expect(page).toHaveURL(/\?tab=parts/);
    await expect(activePanel.getByRole('columnheader', { name: 'DK / Xuất' })).toBeVisible();
    await expect(activePanel.getByRole('columnheader', { name: 'Thành tiền' })).toBeVisible();
    await expect(activePanel.getByText('Dầu nhớt tổng hợp 5W-30')).toBeVisible();

    // Tab 4 (quotation): quotation table + QuotationHistoryModal
    await tabBar.getByRole('button', { name: /Báo giá/ }).click();
    await expect(page).toHaveURL(/\?tab=quotation/);
    await expect(activePanel.getByText('QUO-WO-261018-001-01').first()).toBeVisible();
    await expect(activePanel.getByText('Công chẩn đoán & sửa chữa động cơ bỏ máy').first()).toBeVisible();

    await activePanel.getByRole('button', { name: /Lịch sử \(1\)/ }).click();
    await expect(page.getByRole('heading', { name: /Lịch sử các phiên bản Báo giá/i })).toBeVisible();
    await page.getByRole('button', { name: 'Đóng', exact: true }).last().click();
    await expect(page.getByRole('heading', { name: /Lịch sử các phiên bản Báo giá/i })).toHaveCount(0);

    // Tab 5 (qc): checklist items + "Chờ đánh giá" pill
    await tabBar.getByRole('button', { name: /Kiểm tra chất lượng/ }).click();
    await expect(page).toHaveURL(/\?tab=qc/);
    await expect(activePanel.getByText('Kiểm tra mã lỗi OBD-II sau sửa chữa')).toBeVisible();
    await expect(activePanel.getByText('Chờ đánh giá').first()).toBeVisible();

    // Tab 6 (release): StandardVehicleHandoverModal opens and signature <canvas> has touch-none
    mockWoStatus = 'FINANCIAL_CLEARED';
    await page.goto('http://localhost:3001/advisor/work-orders/101?tab=release', { waitUntil: 'domcontentloaded' });
    const handoverBtn = page.getByRole('button', { name: /Lập biên bản bàn giao xe/ });
    await expect(handoverBtn).toBeVisible({ timeout: 20000 });
    await handoverBtn.click();

    const signatureCanvas = page.locator('canvas.touch-none');
    await expect(signatureCanvas).toBeVisible();
    await expect(signatureCanvas).toHaveClass(/touch-none/);
  });
});
}

// ============================================================================
// Merged from: e2e/advisor-wo-lifecycle.spec.ts
// ============================================================================
{
test.describe('E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    // 0. Global fallback for any unintercepted /api/** calls to prevent 401 redirects from live backend
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          meta: { pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept auth login for Internal Web
    await page.route('**/api/auth/login', async (route) => {
      const requestData = JSON.parse(route.request().postData() || '{}');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Đăng nhập thành công',
          data: {
            user: {
              id: 2,
              email: requestData.email || 'advisor@autocare.vn',
              fullName: 'Trần Cố Vấn',
              roles: ['SA'],
            },
            token: 'mock-sa-jwt-token-998877',
          },
          timestamp: Date.now(),
        }),
      });
    });

    await page.route('**/api/auth/me**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: {
            id: 2,
            fullName: 'Trần Cố Vấn',
            roles: ['SA'],
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept work orders list
    await page.route(/\/api\/work-orders(\?.*)?$/, async (route) => {
      const url = route.request().url();
      // If it is asking for a specific ID e.g. /api/work-orders/101, let the specific route handle it
      if (url.match(/\/api\/work-orders\/\d+/)) {
        return route.fallback();
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Lấy danh sách phiếu thành công',
          data: [
            {
              id: 101,
              wo_number: 'WO-261018-001',
              status: 'IN_PLANNING',
              created_at: new Date().toISOString(),
              customer: { full_name: 'Nguyễn Văn Khách', phone: '0901234567' },
              vehicle: { license_plate: '51A-999.99', make: 'Honda', model: 'CR-V', vehicle_size: 'LARGE' },
              advisor: { full_name: 'Trần Cố Vấn' },
            },
          ],
          meta: {
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              totalPages: 1,
            },
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept intake queue list
    await page.route('**/api/intake-queue**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Lấy hàng đợi thành công',
          data: [
            {
              id: 55,
              intake_type: 'WALK_IN',
              status: 'QUEUED',
              arrived_at: new Date(Date.now() - 15 * 60000).toISOString(),
              notes: 'Kiểm tra hệ thống phanh và bảo dưỡng định kỳ',
              customer: { id: 1, full_name: 'Nguyễn Văn Khách', phone: '0901234567', email: 'khach@example.com' },
              vehicle: { id: 10, license_plate: '51A-999.99', make: 'Honda', model: 'CR-V', year: 2022, color: 'Trắng', vehicle_size: 'LARGE' },
              created_by: { id: 3, full_name: 'Lễ Tân Minh' },
              services: [{ id: 1, service: { id: 10, name: 'Bảo dưỡng định kỳ', category: { name: 'Bảo dưỡng' } } }],
              work_order: null,
            },
          ],
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept single work order detail
    await page.route('**/api/work-orders/101', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Lấy thông tin phiếu công việc thành công',
          data: {
            id: 101,
            wo_number: 'WO-261018-001',
            status: 'IN_PLANNING',
            source_type: 'WALK_IN',
            created_at: new Date().toISOString(),
            customer: {
              id: 1,
              full_name: 'Nguyễn Văn Khách',
              phone: '0901234567',
              email: 'khach@example.com',
            },
            vehicle: {
              id: 10,
              license_plate: '51A-999.99',
              make: 'Honda',
              model: 'CR-V',
              year: 2022,
              color: 'Trắng',
              vehicle_size: 'LARGE',
            },
            advisor: {
              id: 2,
              full_name: 'Trần Cố Vấn',
            },
            check_in: {
              id: 201,
              mileage: 121,
              fuel_level: 50,
              exterior_condition: 'Bình thường',
              belongings: 'KKKKKK',
              evidence_urls: [],
              complaint: JSON.stringify({ tags: ['Điều hòa không lạnh'], notes: 'Không có ghi chú.' }),
              intake_cost_estimate: 5120000,
            },
            services: [
              {
                id: 501,
                name: 'Sửa chữa động cơ bỏ máy',
                pricing_type: 'LABOUR_PARTS',
                status: 'PENDING',
                jobs: [
                  {
                    id: 901,
                    name: 'Chẩn đoán lỗi OBD-II',
                    status: 'PLANNED',
                    estimated_hours: 1.0,
                    job_type_name: 'Sửa chữa điện - điện tử',
                    job_type_id: 1,
                  },
                ],
              },
            ],
            inspections: [],
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept inspection endpoint
    await page.route('**/api/work-orders/101/inspection**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: {
            id: 1,
            work_order_id: 101,
            status: 'COMPLETED',
            created_by_id: 2,
            findings: [],
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept parts endpoint
    await page.route('**/api/work-orders/101/parts**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept QC endpoint
    await page.route('**/api/work-orders/101/qc**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: {
            stats: {
              progressPercent: 0,
              passedServices: 0,
              totalServices: 1,
              passedJobs: 0,
              totalJobs: 1,
              reworkJobs: 0,
              canRequestBilling: false,
              isBillingRequested: false,
            },
            services: [],
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept work order quotations
    await page.route('**/api/work-orders/101/quotations**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [
            {
              id: 301,
              quotation_number: 'QUO-WO-261018-001-01',
              status: 'DRAFT',
              grandTotal: 5120000,
            },
          ],
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept employees
    await page.route('**/api/employees**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [
            {
              id: 12,
              fullName: 'Hồ Văn Lâm',
              position: 'TECHNICIAN',
              isActive: true,
            },
          ],
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept services
    await page.route('**/api/services**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept AI job suggestions endpoint
    await page.route('**/api/work-orders/101/ai-job-suggestions*', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Tạo đề xuất công việc thành công',
          data: {
            summary: 'Đề xuất xử lý mã lỗi P0300 động cơ bỏ máy và bảo dưỡng bugi',
            confidence_score: 95,
            total_estimated_hours: 2.5,
            critical_findings_count: 0,
            available_technicians: [
              {
                id: 12,
                full_name: 'Hồ Văn Lâm',
                skills: ['Điện', 'Động cơ'],
                active_jobs_count: 1,
                today_assigned_hours: 2.0,
                status: 'AVAILABLE',
              },
            ],
            suggested_services: [
              {
                service_id: 501,
                service_name: 'Sửa chữa động cơ bỏ máy',
                category_type: 'REPAIR',
                is_existing_service: true,
                jobs: [
                  {
                    name: 'Chẩn đoán lỗi OBD-II',
                    description: 'Kết nối máy chẩn đoán đọc mã lỗi hệ thống động cơ',
                    job_type_id: 1,
                    job_type_name: 'Sửa chữa điện - điện tử',
                    estimated_hours: 1.0,
                    severity: 'HIGH',
                    is_already_exist: true, // Existing on ticket!
                    assigned_technician_id: 12,
                    assigned_technician_name: 'Hồ Văn Lâm',
                  },
                  {
                    name: 'Tháo và thay bugi',
                    description: 'Tháo cụm bugi đánh lửa để kiểm tra điện cực và thay thế',
                    job_type_id: 2,
                    job_type_name: 'Sửa chữa cơ khí',
                    estimated_hours: 1.0,
                    severity: 'MEDIUM',
                    is_already_exist: false, // New proposed job
                    assigned_technician_id: 12,
                    assigned_technician_name: 'Hồ Văn Lâm',
                  },
                ],
              },
            ],
          },
          timestamp: Date.now(),
        }),
      });
    });

    // Intercept applying AI jobs
    await page.route('**/api/work-orders/101/apply-ai-jobs', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Đã thêm 1 công việc vào phiếu',
          data: {
            applied_jobs_count: 1,
          },
          timestamp: Date.now(),
        }),
      });
    });
  });

  test('UC-44 & UC-05: Service Advisor login and dashboard navigation', async ({ page }) => {
    await page.goto('http://localhost:3001/login');

    await expect(page.locator('h1')).toContainText('Đăng nhập');

    // Fill SA credentials
    await page.fill('input[name="email"]', 'advisor@autocare.vn');
    await page.fill('input[name="password"]', 'Advisor@2026');
    await page.click('button[type="submit"]');

    // Should redirect to /advisor dashboard
    await expect(page).toHaveURL(/.*\/advisor/, { timeout: 10000 });
    await expect(page.locator('text=Xem hàng đợi')).toBeVisible();
  });

  test('UC-16 & UC-18: Service Advisor Work Order Tab Management', async ({ page }) => {
    // Inject pre-authenticated SA state
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 2,
          email: 'advisor@autocare.vn',
          fullName: 'Trần Cố Vấn',
          roles: ['SA'],
        })
      );
      localStorage.setItem('token', 'mock-sa-jwt-token-998877');
    });

    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });

    // Verify WO Header & Badge Bar
    await expect(page.locator('text=WO-261018-001').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('wo-detail-hero-grid').getByText('51A-999.99')).toBeVisible();

    // Verify Tab 1: Tiếp nhận & Kiểm tra
    await expect(page.locator('button:has-text("Tiếp nhận & Kiểm tra")')).toBeVisible();

    // Navigate to Tab 2: Hạng mục sửa chữa
    const tabJobButton = page.locator('button:has-text("Hạng mục sửa chữa")');
    await expect(tabJobButton).toBeVisible();
    await tabJobButton.click();

    // Verify Service Category and existing Job
    await expect(page.locator('div.pt-5 > div.block').getByText('Sửa chữa động cơ bỏ máy').first()).toBeVisible();
    await expect(page.locator('text=Chẩn đoán lỗi OBD-II')).toBeVisible();
  });

  test('UC-72 & UC-18: AI Job Planner with anti-duplication detection and apply flow', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 2,
          email: 'advisor@autocare.vn',
          fullName: 'Trần Cố Vấn',
          roles: ['SA'],
        })
      );
      localStorage.setItem('token', 'mock-sa-jwt-token-998877');
    });

    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });

    // Switch to Tab 2 (Hạng mục sửa chữa)
    await page.click('button:has-text("Hạng mục sửa chữa")');

    // Find and click "AI gợi ý việc" button
    const aiSuggestBtn = page.locator('button:has-text("AI gợi ý việc")');
    await expect(aiSuggestBtn).toBeVisible({ timeout: 10000 });
    await aiSuggestBtn.click();

    // Verify AI Job Planner modal opened
    await expect(page.locator('text=Đã có trên phiếu').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Tháo và thay bugi')).toBeVisible();

    // The existing job "Chẩn đoán lỗi OBD-II" should display "Đã có trên phiếu" badge
    const existingBadge = page.locator('text=Đã có trên phiếu').first();
    await expect(existingBadge).toBeVisible();

    // Click "Áp dụng vào Phiếu" button
    const applyButton = page.locator('button:has-text("Áp dụng")');
    await expect(applyButton).toBeVisible();
    await applyButton.dispatchEvent('click');

    // Verify success toast feedback
    await expect(page.locator('text=Đã thêm 1 công việc vào phiếu')).toBeVisible({ timeout: 10000 });
  });

  test('SA Portal Bento Redesign: 3-Tone Hero Cards, Clean WO Detail & 5-Viewport Responsive Verification', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 2,
          email: 'advisor@autocare.vn',
          fullName: 'Trần Cố Vấn',
          roles: ['SA'],
        })
      );
      localStorage.setItem('token', 'mock-sa-jwt-token-998877');
    });

    // 1. Check /advisor Bento Dashboard uses real API data and 3-Tone Hero Cards
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/advisor');

    await expect(page.getByTestId('sa-hero-bento-grid')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('sa-icon-rail')).toBeVisible();
    await expect(page.locator('text=WO-261018-001 >> visible=true').first()).toBeVisible();
    await expect(page.locator('text=RO-2309-001')).toHaveCount(0); // Old fake hardcoded row removed

    // 2. Check /advisor/work-orders/101 has removed fake sections (WOStatusControl, ChatterSidebar, fake membership)
    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('wo-detail-hero-grid')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Yêu cầu BH')).toHaveCount(0);
    await expect(page.locator('text=Sarah Jenkins')).toHaveCount(0);
    await expect(page.locator('text=Premium 10k svc')).toHaveCount(0);

    // 3. Verify 5 Viewports have zero horizontal overflow
    const viewports = [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'tablet-portrait', width: 768, height: 1024 },
      { name: 'tablet-landscape', width: 1024, height: 768 },
      { name: 'tablet-large-touch', width: 1440, height: 960 },
      { name: 'desktop', width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(hasOverflow, `Viewport ${vp.name} (${vp.width}x${vp.height}) should not overflow horizontally`).toBe(false);
    }
  });

});
}

test.describe('SA Portal E2E: Close Work Order (UC-43)', () => {
  const CLOSE_SA = {
    id: 2,
    email: 'advisor@autocare.vn',
    fullName: 'Trần Cố Vấn',
    roles: ['SA'],
  };

  function makeCloseMockWo(status: string, extra: Record<string, any> = {}) {
    return {
      id: 101,
      wo_number: 'WO-261018-001',
      status,
      source_type: 'WALK_IN',
      order_type: 'NORMAL',
      created_at: new Date().toISOString(),
      customer: { id: 1, full_name: 'Nguyễn Văn Khách', phone: '0901234567', email: 'khach@example.com' },
      vehicle: { id: 10, license_plate: '51A-999.99', make: 'Honda', model: 'CR-V', year: 2022, color: 'Trắng', vehicle_size: 'LARGE' },
      advisor: { id: 2, full_name: 'Trần Cố Vấn' },
      check_in: { mileage: 45000, fuel_level: '3/4', exterior_condition: 'Bình thường', belongings: '', notes: '', confirmed_at: new Date().toISOString() },
      services: [],
      inspections: [],
      ...extra,
    };
  }

  test('E2E-SA-CLS-01: Cố vấn đóng hồ sơ Phiếu công việc sau khi đã Xuất xưởng (RELEASED -> CLOSED) (UC-43)', async ({ page }) => {
    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-sa-jwt-token-close');
    }, CLOSE_SA);

    let woState: any = makeCloseMockWo('RELEASED', {
      release: {
        released_at: new Date().toISOString(),
        released_by: { id: 2, full_name: 'Trần Cố Vấn' },
        release_notes: JSON.stringify({ returnMileage: 45120, notes: 'Khách đã kiểm tra xe' }),
      },
      closed_at: null,
      close_notes: null,
    });

    await page.route('**/api/**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) })
    );
    await page.route('**/api/auth/me**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: CLOSE_SA }) })
    );
    await page.route('**/api/work-orders/101', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, code: 200, data: woState }) })
    );
    await page.route('**/api/work-orders/101/close', async (route) => {
      const body = route.request().postDataJSON();
      woState = {
        ...woState,
        status: 'CLOSED',
        closed_at: new Date().toISOString(),
        close_notes: body?.notes || 'Hoàn tất bàn giao và lưu trữ hồ sơ',
      };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, code: 200, message: 'Đóng hồ sơ thành công', data: woState }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/advisor/work-orders/101', { waitUntil: 'domcontentloaded' });

    const releaseTab = page.locator('button:has-text("Giao xe")');
    await expect(releaseTab).toBeVisible({ timeout: 15000 });
    await releaseTab.click();

    const closeNowBtn = page.locator('button:has-text("Đóng hồ sơ ngay")');
    await expect(closeNowBtn).toBeVisible({ timeout: 10000 });
    await closeNowBtn.click();

    await expect(page.locator('text=Đóng Hồ Sơ Phiếu Công Việc')).toBeVisible();
    await page.fill('textarea[placeholder*="Nhập ghi chú lưu trữ"]', 'Hoàn tất nghiệm thu và hẹn bảo dưỡng 5000km');

    const closeResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/work-orders/101/close') && res.request().method() === 'POST'
    );
    await page.click('button:has-text("Xác nhận đóng hồ sơ")');
    const closeRes = await closeResPromise;
    expect(closeRes.status()).toBe(200);

    await expect(page.locator('text=Hồ sơ đã được đóng và lưu trữ vĩnh viễn')).toBeVisible({ timeout: 10000 });
  });

  test('E2E-SA-CLS-02: Hồ sơ đã CLOSED hiển thị chỉ đọc và không cho đóng lại lần nữa (UC-43)', async ({ page }) => {
    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-sa-jwt-token-closed');
    }, CLOSE_SA);

    const closedWo = makeCloseMockWo('CLOSED', {
      release: {
        released_at: new Date().toISOString(),
        released_by: { id: 2, full_name: 'Trần Cố Vấn' },
        release_notes: JSON.stringify({ returnMileage: 45120 }),
      },
      closed_at: new Date().toISOString(),
      close_notes: 'Đã khóa lưu trữ',
    });

    await page.route('**/api/**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) })
    );
    await page.route('**/api/auth/me**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: CLOSE_SA }) })
    );
    await page.route('**/api/work-orders/101', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, code: 200, data: closedWo }) })
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/advisor/work-orders/101?tab=release', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Hồ sơ đã được đóng và lưu trữ vĩnh viễn')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('button:has-text("Đóng hồ sơ ngay")')).toHaveCount(0);
  });
});
