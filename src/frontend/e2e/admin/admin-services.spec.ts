import { test, expect } from '@playwright/test';

// ============================================================================
// Merged from: e2e/admin-services.spec.ts
// ============================================================================
{
test.describe('Admin Services E2E (/services) (TICKET-ADM-05)', () => {
  test.beforeEach(async ({ page }) => {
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

    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', success: true, data: [] }),
      });
    });

    await page.route('**/api/services/categories**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: [
            { id: 1, name: 'Bảo dưỡng định kỳ', is_active: true, sort_order: 1 },
            { id: 2, name: 'Chăm sóc xe', is_active: true, sort_order: 2 },
          ],
        }),
      });
    });
  });

  test("[AT-E2E-020][UC-64] E2E-ADM-SRV-01: Lọc danh sách theo search, dropdown filterCat và phân trang", async ({
    page,
  }) => {
    const queryLog: string[] = [];

    await page.route('**/api/services**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('/categories')) return route.fallback();

      queryLog.push(url.search);
      const search = url.searchParams.get('search') || '';
      const categoryId = url.searchParams.get('categoryId') || '';
      const pageNum = Number(url.searchParams.get('page') || '1');

      if (categoryId === '2' || search.includes('Ceramic')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: [
              {
                id: 22,
                name: 'Phủ Ceramic 9H',
                description: 'Bảo vệ sơn xe',
                pricingType: 'VEHICLE_SIZE',
                fixedPrice: null,
                isActive: true,
                category: { id: 2, name: 'Chăm sóc xe' },
                sizePrices: [{ vehicleSize: 'SMALL', price: 4500000 }],
                createdAt: new Date().toISOString(),
              },
            ],
            pagination: { totalRecords: 1, totalPages: 1, currentPage: 1, limit: 10 },
          }),
        });
      }

      if (pageNum === 2) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: [
              {
                id: 12,
                name: 'Vệ sinh kim phun',
                description: '',
                pricingType: 'FIXED',
                fixedPrice: 350000,
                isActive: true,
                category: { id: 1, name: 'Bảo dưỡng định kỳ' },
                sizePrices: [],
                createdAt: new Date().toISOString(),
              },
            ],
            pagination: { totalRecords: 11, totalPages: 2, currentPage: 2, limit: 10 },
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
              id: 1,
              name: 'Thay dầu nhớt tổng hợp',
              description: '5W-30',
              pricingType: 'FIXED',
              fixedPrice: 650000,
              isActive: true,
              category: { id: 1, name: 'Bảo dưỡng định kỳ' },
              sizePrices: [],
              createdAt: new Date().toISOString(),
            },
          ],
          pagination: { totalRecords: 11, totalPages: 2, currentPage: 1, limit: 10 },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/services', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Thay dầu nhớt tổng hợp')).toBeVisible({ timeout: 20000 });

    // Phân trang sang trang 2
    const page2Btn = page.locator('button[aria-label="Trang sau"], button:has-text("2")').first();
    await page2Btn.click();
    await expect(page.locator('text=Vệ sinh kim phun')).toBeVisible();

    // Lọc theo category dropdown (filterCat)
    const filterCatSelect = page.locator('select').filter({ hasText: 'Tất cả danh mục' });
    await filterCatSelect.selectOption('2');
    await expect(page.locator('text=Phủ Ceramic 9H')).toBeVisible();

    // Search theo tên
    const searchInput = page.getByPlaceholder('Tìm theo tên dịch vụ...');
    await searchInput.fill('Ceramic');
    await searchInput.press('Enter');
    await expect(page.locator('text=Phủ Ceramic 9H')).toBeVisible();

    expect(queryLog.some((q) => q.includes('categoryId=2'))).toBe(true);
    await expect.poll(() => queryLog.some((q) => q.includes('search=Ceramic'))).toBe(true);
  });

  test("[AT-E2E-021][UC-63,UC-65] E2E-ADM-SRV-02: Tạo & Sửa dịch vụ với cả 3 chế độ giá (FIXED, VEHICLE_SIZE, LABOUR_PARTS)", async ({
    page,
  }) => {
    let services = [
      {
        id: 1,
        name: 'Kiểm tra tổng quát',
        description: '30 hạng mục',
        pricingType: 'FIXED',
        fixedPrice: 200000,
        isActive: true,
        category: { id: 1, name: 'Bảo dưỡng định kỳ' },
        sizePrices: [],
        createdAt: new Date().toISOString(),
      },
    ];
    const submittedPayloads: any[] = [];

    await page.route('**/api/services**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname.endsWith('/categories')) return route.fallback();

      const method = req.method();
      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: services,
            pagination: {
              totalRecords: services.length,
              totalPages: 1,
              currentPage: 1,
              limit: 10,
            },
          }),
        });
      }

      if (method === 'POST') {
        const body = req.postDataJSON();
        submittedPayloads.push(body);
        const created = {
          id: services.length + 10,
          name: body.name,
          description: body.description || '',
          pricingType: body.pricingType,
          fixedPrice: body.fixedPrice ?? null,
          isActive: true,
          category: { id: body.categoryId, name: body.categoryId === 2 ? 'Chăm sóc xe' : 'Bảo dưỡng định kỳ' },
          sizePrices: body.sizePrices || [],
          createdAt: new Date().toISOString(),
        };
        services = [...services, created];
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Tạo danh mục dịch vụ thành công',
            data: created,
          }),
        });
      }

      if (method === 'PUT') {
        const body = req.postDataJSON();
        submittedPayloads.push({ updated: true, ...body });
        services = services.map((s) =>
          s.id === 1
            ? {
                ...s,
                name: body.name,
                pricingType: body.pricingType,
                fixedPrice: body.fixedPrice ?? null,
                sizePrices: body.sizePrices || [],
              }
            : s
        );
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Cập nhật danh mục dịch vụ thành công',
            data: services[0],
          }),
        });
      }

      return route.continue();
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/services', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Kiểm tra tổng quát')).toBeVisible({ timeout: 20000 });

    // 1. Tạo mới dịch vụ VEHICLE_SIZE với đủ 5 kích thước xe
    await page.click('button:has-text("Thêm dịch vụ mới")');
    await page.getByPlaceholder('Tên dịch vụ', { exact: true }).fill('Rửa xe chi tiết 3 bước');
    await page.locator('select').filter({ hasText: 'Chọn danh mục' }).selectOption('2');
    await page.locator('select').filter({ hasText: 'Giá cố định' }).selectOption('VEHICLE_SIZE');

    await page.locator('label:has-text("Xe nhỏ (S)") input').fill('80000');
    await page.locator('label:has-text("Xe vừa (M)") input').fill('100000');
    await page.locator('label:has-text("Xe lớn (L)") input').fill('120000');
    await page.locator('label:has-text("Xe rất lớn / SUV (XL)") input').fill('150000');
    await page.locator('label:has-text("Xe tải (Truck)") input').fill('200000');

    await page.click('button:has-text("Lưu lại")');
    await expect(page.locator('text=Rửa xe chi tiết 3 bước')).toBeVisible();
    await expect(page.locator('text=5 mức giá')).toBeVisible();

    // 2. Tạo mới dịch vụ LABOUR_PARTS
    await page.click('button:has-text("Thêm dịch vụ mới")');
    await page.getByPlaceholder('Tên dịch vụ', { exact: true }).fill('Đại tu hộp số tự động');
    await page.locator('select').filter({ hasText: 'Chọn danh mục' }).selectOption('1');
    await page.locator('select').filter({ hasText: 'Giá cố định' }).selectOption('LABOUR_PARTS');
    await page.click('button:has-text("Lưu lại")');
    await expect(page.locator('text=Đại tu hộp số tự động')).toBeVisible();
    await expect(page.locator('text=Tính sau')).toBeVisible();

    // 3. Chỉnh sửa dịch vụ FIXED
    await page.locator('button[title="Chỉnh sửa"]').first().click();
    await page.getByPlaceholder('Tên dịch vụ', { exact: true }).fill('Kiểm tra tổng quát Pro');
    await page.getByPlaceholder('VD: 500000').fill('300000');
    await page.click('button:has-text("Cập nhật")');
    await expect(page.locator('text=Kiểm tra tổng quát Pro')).toBeVisible();

    expect(submittedPayloads[0]).toMatchObject({
      name: 'Rửa xe chi tiết 3 bước',
      pricingType: 'VEHICLE_SIZE',
      sizePrices: [
        { vehicleSize: 'SMALL', price: 80000 },
        { vehicleSize: 'MEDIUM', price: 100000 },
        { vehicleSize: 'LARGE', price: 120000 },
        { vehicleSize: 'SUV', price: 150000 },
        { vehicleSize: 'TRUCK', price: 200000 },
      ],
    });
    expect(submittedPayloads[1]).toMatchObject({
      name: 'Đại tu hộp số tự động',
      pricingType: 'LABOUR_PARTS',
    });
    expect(submittedPayloads[2]).toMatchObject({
      updated: true,
      name: 'Kiểm tra tổng quát Pro',
      pricingType: 'FIXED',
      fixedPrice: 300000,
    });
  });

  test("[AT-E2E-022][UC-65,UC-66] E2E-ADM-SRV-03 & 04: Toggle kích hoạt và Xóa dịch vụ (soft-deactivation vs hard-delete)", async ({
    page,
  }) => {
    let services = [
      {
        id: 5,
        name: 'Bảo dưỡng phanh có lịch sử',
        description: '',
        pricingType: 'FIXED',
        fixedPrice: 400000,
        isActive: true,
        category: { id: 1, name: 'Bảo dưỡng định kỳ' },
        sizePrices: [],
        createdAt: new Date().toISOString(),
      },
      {
        id: 88,
        name: 'Dịch vụ tạo nhầm',
        description: '',
        pricingType: 'FIXED',
        fixedPrice: 100000,
        isActive: true,
        category: { id: 1, name: 'Bảo dưỡng định kỳ' },
        sizePrices: [],
        createdAt: new Date().toISOString(),
      },
    ];

    await page.route('**/api/services**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname.endsWith('/categories')) return route.fallback();

      const method = req.method();
      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: services,
            pagination: {
              totalRecords: services.length,
              totalPages: 1,
              currentPage: 1,
              limit: 10,
            },
          }),
        });
      }

      if (method === 'PATCH' && url.pathname.endsWith('/5/toggle')) {
        services = services.map((s) => (s.id === 5 ? { ...s, isActive: !s.isActive } : s));
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Vô hiệu hóa thành công',
            data: { isActive: false },
          }),
        });
      }

      if (method === 'DELETE' && url.pathname.endsWith('/5')) {
        services = services.map((s) => (s.id === 5 ? { ...s, isActive: false } : s));
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            status: 'success',
            deleted: false,
            isDeactivated: true,
            message:
              'Không thể xóa dịch vụ này vì đã có lịch sử sửa chữa của khách hàng tham chiếu. Hệ thống sẽ chuyển dịch vụ sang trạng thái Ngừng cung cấp để bảo toàn lịch sử.',
          }),
        });
      }

      if (method === 'DELETE' && url.pathname.endsWith('/88')) {
        services = services.filter((s) => s.id !== 88);
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            status: 'success',
            deleted: true,
            isDeactivated: false,
            message: 'Đã xóa dịch vụ thành công',
            data: { id: 88 },
          }),
        });
      }

      return route.continue();
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/services', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Bảo dưỡng phanh có lịch sử')).toBeVisible({ timeout: 20000 });

    // E2E-ADM-SRV-03: Toggle kích hoạt dịch vụ qua ConfirmModal
    await page.locator('button[title="Vô hiệu hóa"]').first().click();
    await expect(page.locator('h2:has-text("Vô hiệu hóa dịch vụ")')).toBeVisible();
    await page.click('button:has-text("Vô hiệu hóa")');
    await expect(page.locator('text=Ngừng cung cấp').first()).toBeVisible();

    // E2E-ADM-SRV-04 (1): Xóa dịch vụ có lịch sử -> soft-deactivation
    await page.locator('button[title="Xóa dịch vụ"]').first().click();
    await expect(page.locator('h2:has-text("Xóa dịch vụ")')).toBeVisible();
    await page.click('button:has-text("Xác nhận xóa")');
    await expect(
      page.locator('text=Không thể xóa dịch vụ này vì đã có lịch sử sửa chữa').first()
    ).toBeVisible();

    // E2E-ADM-SRV-04 (2): Xóa dịch vụ chưa có giao dịch -> hard-delete
    await page.locator('button[title="Xóa dịch vụ"]').nth(1).click();
    await page.click('button:has-text("Xác nhận xóa")');
    await expect(page.locator('text=Dịch vụ tạo nhầm')).toHaveCount(0);
  });
});
}

// ============================================================================
// Merged from: e2e/admin-service-categories.spec.ts
// ============================================================================
{
test.describe('Admin Service Categories E2E (/service-categories) (TICKET-ADM-04)', () => {
  test.beforeEach(async ({ page }) => {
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

    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', success: true, data: [] }),
      });
    });
  });

  test("[AT-E2E-023][UC-68] E2E-ADM-CAT-01: Tìm kiếm theo tên và phân trang danh sách nhóm dịch vụ", async ({ page }) => {
    const requestedUrls: string[] = [];

    await page.route('**/api/service-categories**', async (route) => {
      const url = new URL(route.request().url());
      requestedUrls.push(url.search);
      const search = url.searchParams.get('search') || '';
      const pageNum = Number(url.searchParams.get('page') || '1');

      if (search.includes('Đồng sơn')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: [
              {
                id: 12,
                name: 'Đồng sơn cao cấp',
                description: 'Sơn dặm và phục hồi thân vỏ',
                isActive: true,
                sortOrder: 12,
                templatesCount: 2,
              },
            ],
            pagination: { totalRecords: 1, totalPages: 1, currentPage: 1, limit: 10 },
          }),
        });
      }

      if (pageNum === 2) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: [
              {
                id: 11,
                name: 'Chăm sóc nội thất',
                description: 'Vệ sinh ghế da',
                isActive: true,
                sortOrder: 11,
                templatesCount: 1,
              },
            ],
            pagination: { totalRecords: 11, totalPages: 2, currentPage: 2, limit: 10 },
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
              id: 1,
              name: 'Bảo dưỡng định kỳ',
              description: 'Thay nhớt, lọc gió',
              isActive: true,
              sortOrder: 1,
              templatesCount: 5,
            },
          ],
          pagination: { totalRecords: 11, totalPages: 2, currentPage: 1, limit: 10 },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/service-categories', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Bảo dưỡng định kỳ')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=CAT-001')).toBeVisible();

    // Phân trang sang trang 2
    const nextBtn = page.locator('button[aria-label="Trang sau"], button:has-text("2")').first();
    await nextBtn.click();
    await expect(page.locator('text=Chăm sóc nội thất')).toBeVisible();

    // Tìm kiếm theo tên
    const searchInput = page.getByPlaceholder('Tìm theo tên nhóm dịch vụ...');
    await searchInput.fill('Đồng sơn');
    await searchInput.press('Enter');

    await expect(page.locator('text=Đồng sơn cao cấp')).toBeVisible();
    expect(requestedUrls.some((q) => q.includes('search='))).toBe(true);
  });

  test("[AT-E2E-024][UC-67,UC-69] E2E-ADM-CAT-02: Tạo mới và chỉnh sửa nhóm dịch vụ (name, description, isActive)", async ({
    page,
  }) => {
    let categories = [
      {
        id: 1,
        name: 'Bảo dưỡng định kỳ',
        description: 'Thay nhớt, kiểm tra tổng quát',
        isActive: true,
        sortOrder: 1,
        templatesCount: 3,
      },
    ];
    let createdPayload: any = null;
    let updatedPayload: any = null;

    await page.route('**/api/service-categories**', async (route) => {
      const req = route.request();
      const method = req.method();

      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: categories,
            pagination: {
              totalRecords: categories.length,
              totalPages: 1,
              currentPage: 1,
              limit: 10,
            },
          }),
        });
      }

      if (method === 'POST') {
        createdPayload = req.postDataJSON();
        const newCat = {
          id: 2,
          name: createdPayload.name,
          description: createdPayload.description,
          isActive: createdPayload.isActive ?? true,
          sortOrder: 2,
          templatesCount: 0,
        };
        categories = [...categories, newCat];
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Tạo nhóm dịch vụ thành công',
            data: newCat,
          }),
        });
      }

      if (method === 'PUT') {
        updatedPayload = req.postDataJSON();
        categories = categories.map((c) =>
          c.id === 2
            ? {
                ...c,
                name: updatedPayload.name,
                description: updatedPayload.description,
                isActive: updatedPayload.isActive,
              }
            : c
        );
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Cập nhật nhóm dịch vụ thành công',
            data: categories.find((c) => c.id === 2),
          }),
        });
      }

      return route.continue();
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/service-categories', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Bảo dưỡng định kỳ')).toBeVisible({ timeout: 20000 });

    // Tạo mới nhóm dịch vụ
    await page.click('button:has-text("Thêm nhóm dịch vụ")');
    await expect(page.locator('h2:has-text("Thêm nhóm dịch vụ")')).toBeVisible();
    await page.getByPlaceholder('Ví dụ: Vệ sinh xe, Bảo dưỡng...').fill('Vệ sinh khoang máy');
    await page.getByPlaceholder('Mô tả nhóm dịch vụ').fill('Làm sạch khoang động cơ an toàn');
    await page.click('button:has-text("Lưu lại")');

    await expect(page.locator('text=Vệ sinh khoang máy')).toBeVisible();
    expect(createdPayload).toMatchObject({
      name: 'Vệ sinh khoang máy',
      description: 'Làm sạch khoang động cơ an toàn',
      isActive: true,
    });

    // Chỉnh sửa nhóm dịch vụ vừa tạo (tắt isActive)
    const editButtons = page.locator('button[title="Chỉnh sửa"]');
    await editButtons.nth(1).click();
    await expect(page.locator('h2:has-text("Cập nhật nhóm dịch vụ")')).toBeVisible();

    await page.getByPlaceholder('Ví dụ: Vệ sinh xe, Bảo dưỡng...').fill('Vệ sinh khoang máy VIP');
    const checkbox = page.locator('label:has-text("Hoạt động") input[type="checkbox"]');
    await checkbox.uncheck();
    await page.click('button:has-text("Cập nhật")');

    await expect(page.locator('text=Vệ sinh khoang máy VIP')).toBeVisible();
    expect(updatedPayload).toMatchObject({
      name: 'Vệ sinh khoang máy VIP',
      isActive: false,
    });
  });

  test("[AT-E2E-025][UC-70] E2E-ADM-CAT-03: Xóa nhóm dịch vụ qua ConfirmModal (soft-deactivate khi templatesCount > 0 và hard-delete khi === 0)", async ({
    page,
  }) => {
    let categories = [
      {
        id: 5,
        name: 'Nhóm có dịch vụ con',
        description: 'Đang chứa 4 dịch vụ',
        isActive: true,
        sortOrder: 1,
        templatesCount: 4,
      },
      {
        id: 6,
        name: 'Nhóm trống mới tạo',
        description: 'Chưa có dịch vụ',
        isActive: true,
        sortOrder: 2,
        templatesCount: 0,
      },
    ];

    await page.route('**/api/service-categories**', async (route) => {
      const req = route.request();
      const method = req.method();
      const url = req.url();

      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            data: categories,
            pagination: {
              totalRecords: categories.length,
              totalPages: 1,
              currentPage: 1,
              limit: 10,
            },
          }),
        });
      }

      if (method === 'DELETE' && url.endsWith('/5')) {
        categories = categories.map((c) => (c.id === 5 ? { ...c, isActive: false } : c));
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'danh mục dịch vụ đã có dịch vụ phụ thuộc, đã được vô hiệu hóa thành công.',
            data: { deleted: false, isDeactivated: true },
          }),
        });
      }

      if (method === 'DELETE' && url.endsWith('/6')) {
        categories = categories.filter((c) => c.id !== 6);
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'success',
            message: 'Xóa danh mục dịch vụ thành công.',
            data: { deleted: true },
          }),
        });
      }

      return route.continue();
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/service-categories', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('text=Nhóm có dịch vụ con')).toBeVisible({ timeout: 20000 });

    // 1. Xóa nhóm có templatesCount > 0 -> hiển thị cảnh báo vô hiệu hóa
    const deleteButtons = page.locator('button[title="Xóa / Vô hiệu hóa"]');
    await deleteButtons.nth(0).click();
    await expect(
      page.locator('text=đang có 4 dịch vụ con phụ thuộc. Nếu xóa, nhóm này sẽ được chuyển sang vô hiệu hóa')
    ).toBeVisible();
    await page.click('button:has-text("Xác nhận xóa")');
    await expect(page.locator('text=Vô hiệu').first()).toBeVisible();

    // 2. Xóa nhóm có templatesCount === 0 -> xóa hẳn khỏi danh sách
    await deleteButtons.nth(1).click();
    await expect(
      page.locator('text=Bạn có chắc chắn muốn xóa nhóm dịch vụ "Nhóm trống mới tạo" không?')
    ).toBeVisible();
    await page.click('button:has-text("Xác nhận xóa")');
    await expect(page.locator('text=Nhóm trống mới tạo')).toHaveCount(0);
  });
});
}
