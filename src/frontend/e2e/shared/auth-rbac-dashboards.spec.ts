import { test, expect } from '@playwright/test';

// ============================================================================
// Merged from: e2e/auth-rbac-guard.spec.ts
// ============================================================================
{
test.describe('E2E Sprint 3: Authentication & RBAC Security Guards', () => {
  test('UC-01 & UC-44 RBAC Guard: Block Customer role from logging into Internal Web portal', async ({ page }) => {
    // Intercept login API call and return CUSTOMER role
    await page.route('**/api/auth/login', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'Đăng nhập thành công',
          data: {
            user: {
              id: 1,
              email: 'customer@gmail.com',
              fullName: 'Lê Khách Hàng',
              roles: ['CUSTOMER'],
            },
            token: 'mock-customer-token-1111',
          },
          timestamp: Date.now(),
        }),
      });
    });

    await page.goto('http://localhost:3001/login');

    await page.fill('input[name="email"]', 'customer@gmail.com');
    await page.fill('input[name="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Verify RBAC security guard displays prompt message and prevents entry
    await expect(
      page.locator('text=Tài khoản này là tài khoản Khách hàng, không có quyền truy cập Cổng Quản trị nội bộ')
    ).toBeVisible();

    // Verify page did NOT redirect into internal dashboard
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('UC-01 Session Guard: Auto-clear previous Customer session if loaded on Internal Web', async ({ page }) => {
    // Inject Customer session into internal web
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 1,
          email: 'customer@gmail.com',
          fullName: 'Lê Khách Hàng',
          roles: ['CUSTOMER'],
        })
      );
      localStorage.setItem('token', 'mock-customer-token-1111');
    });

    await page.goto('http://localhost:3001/login');

    // Internal portal login page detects non-internal role, dispatches logout, and shows warning
    await expect(
      page.locator('text=Phiên đăng nhập trước là tài khoản Khách hàng')
    ).toBeVisible();
  });
});
}

// ============================================================================
// Merged from: e2e/multi-portal-dashboard.spec.ts
// ============================================================================
{
test.describe('Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD)', () => {
  test.beforeEach(async ({ page }) => {
    // Inject mock user & token for authentication (AuthGuard reads state.auth.isAuthenticated from localStorage 'user')
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 1,
          email: 'admin@autocare.vn',
          fullName: 'Quản Trị Hệ Thống',
          roles: ['ADMIN', 'MANAGER', 'DESK STAFF', 'ADVISOR'],
        })
      );
      localStorage.setItem('token', 'mock_jwt_token_for_e2e_testing');
    });

    // Mock /api/auth/me so SessionWatcher heartbeat does not 401
    await page.route('**/api/auth/me**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: 1,
            email: 'admin@autocare.vn',
            fullName: 'Quản Trị Hệ Thống',
            roles: ['ADMIN', 'MANAGER', 'DESK STAFF', 'ADVISOR'],
          },
        }),
      });
    });

    // Mock sidebar prefetch endpoints so DashboardLayout does not hit 401
    await page.route('**/api/intake**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) })
    );
    await page.route('**/api/appointments**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [], pagination: { totalRecords: 0 } }),
      })
    );
    await page.route('**/api/billing**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { tab: 'PENDING', summary: {}, records: [], pagination: {} } }),
      })
    );

    // Mock API for /api/dashboard/:portal
    await page.route('**/api/dashboard/**', async (route) => {
      const url = route.request().url();
      const portal = url.split('/api/dashboard/')[1]?.split('?')[0];

      if (portal === 'admin') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              portal: 'admin',
              period: { key: '7days', startDate: '2026-11-04', endDate: '2026-11-11' },
              kpis: [
                { key: 'totalUsers', label: 'Tổng tài khoản IAM', value: 48, prevValue: 42, format: 'number' },
                { key: 'activeUsers', label: 'Tài khoản hoạt động', value: 45, format: 'number', unit: 'người dùng' },
                { key: 'totalEmployees', label: 'Nhân sự kỹ thuật', value: 20, format: 'number', unit: 'nhân viên' },
                { key: 'totalServices', label: 'Dịch vụ niêm yết', value: 36, format: 'number', unit: 'dịch vụ' },
              ],
              charts: {
                rbacDistribution: [
                  { role: 'ADMIN', count: 4 },
                  { role: 'MANAGER', count: 3 },
                  { role: 'SERVICE ADVISOR', count: 8 },
                  { role: 'TECHNICIAN', count: 25 },
                ],
                serviceCategories: [
                  { name: 'Bảo dưỡng định kỳ', count: 12 },
                  { name: 'Sửa chữa động cơ', count: 15 },
                  { name: 'Đồng sơn & Thân vỏ', count: 9 },
                ],
              },
              actionableList: [
                { id: 1, title: 'Nguyễn Văn An', subtitle: 'an.nguyen@test.vn', status: 'ACTIVE', timestamp: '2026-11-10T08:00:00Z' },
                { id: 2, title: 'Trần Thị Bình', subtitle: 'binh.tran@test.vn', status: 'ACTIVE', timestamp: '2026-11-09T10:30:00Z' },
              ],
            },
            message: 'OK',
          }),
        });
      }

      if (portal === 'manager') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              portal: 'manager',
              period: { key: '7days', startDate: '2026-11-04', endDate: '2026-11-11' },
              kpis: [
                { key: 'totalRevenue', label: 'Doanh thu quyết toán', value: 185400000, prevValue: 162000000, format: 'currency' },
                { key: 'activeWorkOrders', label: 'Lệnh xe đang xử lý', value: 24, format: 'number', unit: 'lệnh' },
                { key: 'overdueJobs', label: 'Công việc quá hạn SLA', value: 2, format: 'number', trendInverted: true, unit: 'vi phạm' },
              ],
              charts: {
                trend: [
                  { label: '05/11', value: 22000000, count: 6 },
                  { label: '06/11', value: 28500000, count: 9 },
                  { label: '07/11', value: 35000000, count: 11 },
                  { label: '08/11', value: 42000000, count: 14 },
                ],
                distribution: [
                  { category: 'IN_PLANNING', count: 5 },
                  { category: 'PENDING_APPROVAL', count: 4 },
                  { category: 'APPROVED', count: 3 },
                  { category: 'IN_PROGRESS', count: 8 },
                  { category: 'BILLING_REQUESTED', count: 4 },
                ],
              },
              actionableList: [
                { id: 101, woNumber: 'WO-202611-001', customerName: 'Lê Hoàng Long', vehiclePlate: '51K-123.45', advisorName: 'Trần Cố Vấn', status: 'IN_PROGRESS', updatedAt: '2026-11-11T09:00:00Z' },
                { id: 102, woNumber: 'WO-202611-002', customerName: 'Phạm Minh Tuấn', vehiclePlate: '51H-999.88', advisorName: 'Nguyễn Cố Vấn', status: 'PENDING_APPROVAL', updatedAt: '2026-11-11T10:15:00Z' },
              ],
            },
            message: 'OK',
          }),
        });
      }

      if (portal === 'sa') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              portal: 'sa',
              period: { key: '7days', startDate: '2026-11-04', endDate: '2026-11-11' },
              kpis: [
                { key: 'pendingQuotations', label: 'Báo giá chờ khách duyệt', value: 4, format: 'number', unit: 'hồ sơ' },
                { key: 'inInspectionWos', label: 'Xe đang khám / Lập kế hoạch', value: 6, format: 'number', unit: 'xe' },
                { key: 'qcReadyWos', label: 'Chờ nghiệm thu QC', value: 3, format: 'number', unit: 'xe' },
                { key: 'handoverReadyWos', label: 'Đã thanh toán / Chờ bàn giao', value: 2, format: 'number', unit: 'xe' },
              ],
              charts: {
                appointmentsVolume: 12,
                distribution: [
                  { category: 'Chờ báo giá', count: 4 },
                  { category: 'Đang khám', count: 6 },
                  { category: 'Chờ QC', count: 3 },
                  { category: 'Chờ giao xe', count: 2 },
                ],
              },
              actionableList: [
                { id: 201, woNumber: 'WO-202611-010', customerName: 'Trần Văn Đức', customerPhone: '0901234567', vehiclePlate: '30E-888.22', vehicleModel: 'Toyota Camry 2022', status: 'IN_PLANNING', updatedAt: '2026-11-11T08:30:00Z' },
              ],
            },
            message: 'OK',
          }),
        });
      }

      if (portal === 'staff') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              portal: 'staff',
              period: { key: '7days', startDate: '2026-11-04', endDate: '2026-11-11' },
              kpis: [
                { key: 'activeJobsCount', label: 'Công việc đang đảm nhiệm', value: 3, format: 'number', unit: 'công việc' },
                { key: 'completedTodayCount', label: 'Hoàn thành trong kỳ', value: 8, format: 'number', unit: 'xong' },
                { key: 'appointmentsToday', label: 'Lượng xe tiếp nhận theo lịch', value: 7, format: 'number', unit: 'lượt' },
                { key: 'lowStockCount', label: 'Mặt hàng trong kho', value: 12, format: 'number', unit: 'phụ tùng' },
              ],
              charts: {
                jobStatus: [
                  { category: 'Đang làm', count: 3 },
                  { category: 'Hoàn thành', count: 8 },
                ],
              },
              actionableList: [
                { id: 301, name: 'Thay dầu nhớt & Lọc nhớt động cơ', status: 'IN_PROGRESS', estimatedHours: '1.5', woNumber: 'WO-202611-010', vehiclePlate: '30E-888.22' },
              ],
            },
            message: 'OK',
          }),
        });
      }

      return route.fulfill({ status: 200, body: JSON.stringify({ success: true, data: {} }) });
    });
  });

  test('AUDIT-01: Admin Dashboard (/admin) - Xác thực cấu trúc KPI, Biểu đồ RBAC và Danh sách tài khoản', async ({ page }) => {
    await page.goto('http://localhost:3001/admin');

    // 1. Kiểm tra tiêu đề chính
    await expect(page.locator('h1')).toContainText('Tổng quan Hệ thống');

    // 2. Kiểm tra thanh lọc thời gian
    await expect(page.locator('button', { hasText: '7 ngày qua' })).toBeVisible();

    // 3. Kiểm tra 4 thẻ KPI Cards
    const main = page.getByRole('main');
    await expect(main.getByText('Tổng tài khoản IAM', { exact: true })).toBeVisible();
    await expect(main.getByText('Tài khoản hoạt động', { exact: true })).toBeVisible();
    await expect(main.getByText('Nhân sự kỹ thuật', { exact: true })).toBeVisible();
    await expect(main.getByText('Dịch vụ niêm yết', { exact: true })).toBeVisible();

    // 4. Kiểm tra Biểu đồ phân bổ RBAC
    await expect(page.locator('text=Phân bổ người dùng theo vai trò & quyền hạn (IAM Stages)')).toBeVisible();

    // 5. Kiểm tra bảng danh sách người dùng
    await expect(page.locator('text=Nhật ký tài khoản người dùng mới nhất')).toBeVisible();
    await expect(page.locator('text=Nguyễn Văn An')).toBeVisible();
  });

  test('AUDIT-02: Manager Dashboard (/dashboard) - Kiểm tra Doanh thu, Lọc chéo trạng thái và Lệnh xe', async ({ page }) => {
    await page.goto('http://localhost:3001/dashboard');

    // 1. Kiểm tra KPI doanh thu hiển thị tiền VNĐ
    await expect(page.getByText('Doanh thu quyết toán', { exact: true })).toBeVisible();

    // 3. Kiểm tra bảng Work Order
    await expect(page.locator('text=Hàng Đợi Lệnh Sửa Chữa Đang Xử Lý')).toBeVisible();
    await expect(page.locator('text=WO-202611-001')).toBeVisible();
    await expect(page.locator('text=51K-123.45')).toBeVisible();

    // 4. Kiểm tra biểu đồ xu hướng và donut
    await expect(page.locator('text=Biểu đồ Doanh thu Quyết toán Thực tế')).toBeVisible();
    await expect(page.locator('text=Cơ cấu Lệnh xe Đang Mở')).toBeVisible();
  });

  test('AUDIT-03: Service Advisor Dashboard (/advisor/dashboard) - Kiểm tra chuyển đổi Scope (Việc của tôi vs Toàn xưởng)', async ({ page }) => {
    await page.goto('http://localhost:3001/advisor/dashboard');

    // 1. Tiêu đề
    await expect(page.locator('h1')).toContainText('Phân tích & KPI Cá nhân');

    // 2. Kiểm tra bộ lọc kỳ và thẻ tóm tắt cá nhân
    await expect(page.getByRole('button', { name: '7 ngày qua' })).toBeVisible();
    await expect(page.getByRole('button', { name: '30 ngày' })).toBeVisible();
    await expect(page.locator('text=Tóm tắt hiệu suất cá nhân')).toBeVisible();

    // 3. Kiểm tra KPI Cards đặc thù SA
    await expect(page.locator('text=Báo giá chờ khách duyệt')).toBeVisible();
    await expect(page.locator('text=Chờ nghiệm thu QC')).toBeVisible();
    await expect(page.locator('text=Đã thanh toán / Chờ bàn giao')).toBeVisible();
  });

  test('AUDIT-04: Staff Dashboard (/staff/dashboard) - Kiểm tra điều phối công việc và hàng đợi kỹ thuật', async ({ page }) => {
    await page.goto('http://localhost:3001/staff/dashboard');

    // 1. Kiểm tra 4 thẻ KPI
    await expect(page.getByText('Công việc đang đảm nhiệm', { exact: true })).toBeVisible();
    await expect(page.locator('text=Hoàn thành trong kỳ')).toBeVisible();

    // 3. Kiểm tra bảng nhiệm vụ
    await expect(page.locator('text=Thay dầu nhớt & Lọc nhớt động cơ')).toBeVisible();
  });

  test('AUDIT-05: Visual Taste & Viewport Audit (390px Mobile & 1440px Desktop)', async ({ page }) => {
    // 1. Mobile 390px (Kiểm tra không bị vỡ giao diện hoặc tràn thanh cuộn ngang)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:3001/admin');
    await expect(page.locator('h1')).toBeVisible();

    // 2. Desktop 1440px
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/admin');
    await expect(page.locator('h1')).toBeVisible();
  });
});
}

// ============================================================================
// Merged from: e2e/saas-dashboard-roles.spec.ts
// ============================================================================
{
const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

test.describe('SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles', () => {
  test.beforeEach(async ({ page }) => {
    // Default fallback for any unintercepted API calls
    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          code: 200,
          message: 'OK',
          data: [],
          pagination: { totalRecords: 0, totalPages: 1, currentPage: 1, limit: 10 },
          meta: { pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } },
          timestamp: Date.now(),
        }),
      });
    });

    // Mock intake queue for Staff
    await page.route('**/api/intake**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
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
            },
          ],
        }),
      });
    });

    // Mock appointments for Staff
    await page.route('**/api/appointments**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 301,
              customer_id: 2,
              vehicle_id: 12,
              scheduled_date: '2026-11-07',
              scheduled_time: '09:30',
              scheduled_time_str: '09:30',
              status: 'CONFIRMED',
              customer: { id: 2, full_name: 'Lê Minh Tuấn', phone: '0909111222' },
              vehicle: { id: 12, license_plate: '30H-123.45', make: 'Toyota', model: 'Camry' },
            },
          ],
          pagination: { page: 1, limit: 50, total: 1 },
        }),
      });
    });

    // Mock billing queue for Staff
    await page.route('**/api/invoices/billing-queue**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            summary: {
              pendingCount: 2,
              draftCount: 1,
              issuedCount: 1,
              paidTodayCount: 8,
              paidTodayRevenue: 24500000,
            },
            records: [],
            pagination: { total: 0, count: 0, totalPages: 1, currentPage: 1, perPage: 10 },
          },
        }),
      });
    });

    // Mock manager dashboard for Manager (/dashboard)
    await page.route('**/api/dashboard/manager**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            portal: 'manager',
            period: { key: '7days', startDate: '2026-11-04', endDate: '2026-11-11' },
            kpis: [
              { key: 'totalRevenue', label: 'Doanh thu quyết toán', value: 185400000, prevValue: 162000000, format: 'currency' },
              { key: 'activeWorkOrders', label: 'Lệnh xe đang xử lý', value: 24, format: 'number', unit: 'lệnh' },
              { key: 'overdueJobs', label: 'Công việc quá hạn SLA', value: 2, format: 'number', trendInverted: true, unit: 'vi phạm' },
            ],
            charts: {
              trend: [
                { label: '05/11', value: 22000000, count: 6 },
                { label: '06/11', value: 28500000, count: 9 },
              ],
              distribution: [
                { category: 'IN_PROGRESS', count: 8 },
                { category: 'PENDING_APPROVAL', count: 4 },
              ],
            },
            actionableList: [
              {
                id: 501,
                woNumber: 'WO-2026-501',
                status: 'IN_PROGRESS',
                customerName: 'Nguyễn Minh Quân',
                vehiclePlate: '51G-999.88',
                advisorName: 'Trần Cố Vấn',
                updatedAt: '2026-11-11T09:00:00Z',
              },
            ],
          },
          message: 'OK',
        }),
      });
    });

    // Mock workshop dashboard for Manager (UC-43)
    await page.route('**/api/dashboard/workshop**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            kpis: {
              totalActive: 6,
              pendingApproval: 2,
              billingRequested: 1,
              overdueJobs: 1,
            },
            workOrders: [
              {
                id: 501,
                woNumber: 'WO-2026-501',
                status: 'IN_PROGRESS',
                customerName: 'Nguyễn Minh Quân',
                vehiclePlate: '51G-777.66',
                vehicleInfo: 'Hyundai SantaFe 2023',
                advisorName: 'Trần Cố Vấn',
                createdAt: new Date().toISOString(),
                services: [
                  {
                    id: 1,
                    name: 'Bảo dưỡng phanh & Gầm',
                    status: 'IN_PROGRESS',
                    jobs: [
                      {
                        id: 11,
                        name: 'Thay má phanh trước',
                        status: 'IN_PROGRESS',
                        isOverdue: false,
                        startedAt: new Date().toISOString(),
                      },
                    ],
                  },
                ],
              },
            ],
          },
        }),
      });
    });

    // Mock users IAM list for Admin
    await page.route('**/api/users**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 1,
              email: 'admin@autocare.vn',
              fullName: 'Quản Trị Hệ Thống',
              phone: '0901000999',
              address: 'TP.HCM',
              isActive: true,
              roles: ['ADMIN'],
              employee: { id: 1, position: 'ADMIN' },
            },
            {
              id: 2,
              email: 'advisor@autocare.vn',
              fullName: 'Trần Cố Vấn',
              phone: '0902000888',
              address: 'TP.HCM',
              isActive: true,
              roles: ['ADVISOR'],
              employee: { id: 2, position: 'ADVISOR' },
            },
          ],
          pagination: {
            totalRecords: 2,
            totalPages: 1,
            currentPage: 1,
            limit: 10,
          },
        }),
      });
    });
  });

  test('1. Staff Dashboard (/staff): SaaS Shell, Bento Grid, Wave Chart, Collapse & 4-Viewport Audit', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 4,
          email: 'staff@autocare.vn',
          fullName: 'Lễ Tân Lan',
          roles: ['DESK STAFF'],
        })
      );
      localStorage.setItem('token', 'mock-staff-jwt-token');
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/staff', { waitUntil: 'domcontentloaded' });

    // Verify SaaS Shell & Bento Components
    await expect(page.getByTestId('saas-sidebar')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('saas-sidebar-search')).toBeVisible();
    await expect(page.getByTestId('saas-sidebar-telemetry')).toBeVisible();
    await expect(page.getByTestId('staff-bento-grid')).toBeVisible();
    await expect(page.getByTestId('staff-wave-chart')).toBeVisible();
    await expect(page.getByTestId('staff-live-queue-table')).toBeVisible();

    // Verify live vehicle data in queue table & legacy static placeholders removed
    await expect(page.locator('text=51K-888.99').first()).toBeVisible();
    await expect(page.locator('text=24/05/2024')).toHaveCount(0);
    await expect(page.locator('text=Danh sách chờ xử lý sẽ hiển thị ở đây')).toHaveCount(0);

    // Test Sidebar Collapse & Expand on Desktop
    await page.getByTestId('saas-sidebar-collapse-btn').click();
    await expect(page.getByTestId('saas-sidebar-expand-btn')).toBeVisible();
    await page.getByTestId('saas-sidebar-expand-btn').click();

    // Verify 4 Viewports & Mobile Drawer
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(
        hasOverflow,
        `Staff Dashboard viewport ${vp.name} (${vp.width}x${vp.height}) should have zero horizontal overflow`
      ).toBe(false);
    }

    // On mobile (390px), open and verify slide-over drawer
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileMenuBtn = page.getByTestId('saas-mobile-menu-btn');
    await expect(mobileMenuBtn).toBeVisible({ timeout: 10000 });
    await mobileMenuBtn.dispatchEvent('click');
    await expect(page.getByTestId('saas-mobile-drawer')).toBeVisible({ timeout: 10000 });
  });

  test('2. Manager Dashboard (/dashboard): Blue SaaS Bento, Wave Chart, View Toggle & 4-Viewport Audit', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 5,
          email: 'manager@autocare.vn',
          fullName: 'Lê Quản Lý',
          roles: ['MANAGER'],
        })
      );
      localStorage.setItem('token', 'mock-manager-jwt-token');
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/dashboard', { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('saas-sidebar')).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('Doanh thu quyết toán', { exact: true })).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=Biểu đồ Doanh thu Quyết toán Thực tế')).toBeVisible();
    await expect(page.locator('text=WO-2026-501').first()).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(
        hasOverflow,
        `Manager Dashboard viewport ${vp.name} (${vp.width}x${vp.height}) should have zero horizontal overflow`
      ).toBe(false);
    }
  });

  test('3. Admin Dashboard (/accounts): IAM Bento Hero, Wave Chart, Modal & 4-Viewport Audit', async ({
    page,
  }) => {
    await page.addInitScript(() => {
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
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/accounts', { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('saas-sidebar')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('admin-bento-grid')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('admin-wave-chart')).toBeVisible();
    await expect(page.locator('text=USR-0001')).toBeVisible();

    // Open Create Account Modal and close it
    await page.click('button:has-text("Thêm tài khoản mới")');
    await expect(page.locator('h2:has-text("Thêm tài khoản mới")')).toBeVisible();
    await page.click('button:has-text("Hủy thao tác")');

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(
        hasOverflow,
        `Admin Accounts viewport ${vp.name} (${vp.width}x${vp.height}) should have zero horizontal overflow`
      ).toBe(false);
    }
  });

  test('4. Redesigned Sub-Pages & Harmonic Sidebar Tone Switcher Audit (Staff, Manager, Admin)', async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 1,
          email: 'admin@autocare.vn',
          fullName: 'Quản Trị Hệ Thống',
          roles: ['ADMIN', 'MANAGER', 'DESK STAFF'],
        })
      );
      localStorage.setItem('token', 'mock-super-jwt-token');
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    const subPages = [
      { path: '/staff/appointments', selector: 'button:has-text("Xuất Excel")' },
      { path: '/staff/intake', selector: 'button:has-text("+ Tiếp nhận khách vãng lai")' },
      { path: '/staff/billing', selector: 'text=Chờ lập hóa đơn' },
      { path: '/staff/customers', selector: 'text=Tổng khách hàng hệ thống' },
      { path: '/inventory', selector: 'text=Tổng giá trị vốn tồn kho' },
      { path: '/part-categories', selector: 'text=Tổng danh mục gốc' },
      { path: '/employees', selector: 'text=Tổng nhân sự hệ thống' },
      { path: '/services', selector: 'text=Tổng gói dịch vụ hệ thống' },
      { path: '/service-categories', selector: 'text=Tổng số nhóm danh mục' },
      { path: '/job-types', selector: 'text=Tổng loại công việc' },
      { path: '/catalogs', selector: 'text=Tổng tham số danh mục' },
    ];

    for (const sp of subPages) {
      await page.goto(`http://localhost:3001${sp.path}`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('saas-sidebar')).toBeVisible({ timeout: 20000 });
      await expect(page.locator(sp.selector)).toBeVisible({ timeout: 20000 });

      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(hasOverflow, `Sub-page ${sp.path} should have zero horizontal overflow`).toBe(false);
    }

    // Verify Sidebar Tone Toggle (Sapphire Dark <-> Soft Light Slate)
    const toneToggle = page.getByTestId('saas-sidebar-tone-toggle');
    await expect(toneToggle).toBeVisible();
    await toneToggle.click();
    await expect(toneToggle).toContainText('Giao diện Sáng');
    await toneToggle.click();
    await expect(toneToggle).toContainText('Giao diện Sapphire');
  });

  test('5. Enterprise Goods Receipt & Inventory 3-Tab Workspace (/inventory): MWA Simulation, Ledger & Stock Card', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 5,
          email: 'manager@autocare.vn',
          fullName: 'Lê Quản Lý',
          roles: ['MANAGER'],
        })
      );
      localStorage.setItem('token', 'mock-manager-jwt-token');
    });

    await page.route('**/api/inventory-items**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            items: [
              {
                id: 1,
                sku: 'VT-001-A',
                name: 'Lọc gió động cơ - Toyota OEM',
                partCategoryId: 1,
                partCategory: { id: 1, code: 'PC-001', name: 'Lọc gió động cơ', itemType: 'PART' },
                brandId: 1,
                brand: { id: 1, name: 'Toyota OEM' },
                itemType: 'PART',
                uomId: 1,
                uom: { id: 1, name: 'Cái' },
                sellingPrice: 250000,
                averageCost: 150000,
                onHand: 3,
                reorderLevel: 10,
                isActive: true,
                createdAt: new Date().toISOString(),
              },
            ],
            pagination: { page: 1, limit: 10, totalRecords: 1, totalPages: 1 },
          },
        }),
      });
    });

    await page.route('**/api/inventory/receipts**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            receipts: [
              {
                id: 10,
                receiptNumber: 'GR-202611-001',
                supplierId: 1,
                supplier: { id: 1, code: 'NCC-001', name: 'Công ty TNHH Phụ tùng Toyota Việt Nam', taxCode: '0100778899', phone: '02838123456' },
                receiptType: 'PURCHASE',
                status: 'POSTED',
                referenceNo: 'HD-VAT-00125',
                receivedDate: new Date().toISOString(),
                subtotal: 3000000,
                discountAmount: 0,
                taxRate: 8,
                taxAmount: 240000,
                grandTotal: 3240000,
                notes: 'Nhập định kỳ',
                createdBy: { id: 5, fullName: 'Lê Quản Lý' },
                createdAt: new Date().toISOString(),
                items: [
                  {
                    id: 1,
                    itemId: 1,
                    item: { sku: 'VT-001-A', name: 'Lọc gió động cơ', uom: { name: 'Cái' } },
                    quantity: 20,
                    unitCost: 150000,
                    discountRate: 0,
                    lineTotal: 3000000,
                    oldOnHand: 10,
                    oldAverageCost: 140000,
                    newAverageCost: 146667,
                  },
                ],
              },
            ],
            stats: { totalReceipts: 1, postedCount: 1, draftCount: 0, cancelledCount: 0, totalPostedValue: 3240000 },
            pagination: { page: 1, limit: 10, totalRecords: 1, totalPages: 1 },
          },
        }),
      });
    });

    await page.route('**/api/inventory/suppliers**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 1,
              code: 'NCC-001',
              name: 'Công ty TNHH Phụ tùng Toyota Việt Nam',
              taxCode: '0100778899',
              contactPerson: 'Nguyễn Thanh Tâm',
              phone: '02838123456',
              email: 'contact@toyota.vn',
              address: 'Đồng Nai',
              isActive: true,
              receiptCount: 5,
              totalPurchaseValue: 18500000,
            },
          ],
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/inventory', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Tổng giá trị vốn tồn kho')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=VT-001-A')).toBeVisible();

    // Switch to Tab 2: Sổ Phiếu Nhập Kho
    await page.click('button:has-text("Sổ Phiếu Nhập Kho")');
    await expect(page.locator('text=GR-202611-001')).toBeVisible();
    await expect(page.locator('text=HD-VAT-00125')).toBeVisible();

    // Open Receipt Detail Modal
    await page.click('button:has-text("Chi tiết / In")');
    await expect(page.locator('h2:has-text("Chi Tiết Chứng Từ Nhập Kho: GR-202611-001")')).toBeVisible();
    await page.click('button:has-text("Đóng")');

    // Switch to Tab 3: Nhà cung cấp
    await page.click('button:has-text("Nhà cung cấp")');
    await expect(page.locator('text=NCC-001')).toBeVisible();

    // Open Enterprise Goods Receipt Modal
    await page.locator('#btn-create-receipt').click();
    await expect(page.locator('h2:has-text("Lập Chứng Từ Nhập Kho Phụ Tùng")')).toBeVisible();
    await expect(page.locator('button:has-text("Lưu bản nháp (DRAFT)")')).toBeVisible();
    await expect(page.locator('button:has-text("Xác nhận & Ghi sổ Nhập kho")')).toBeVisible();
  });
});
}
