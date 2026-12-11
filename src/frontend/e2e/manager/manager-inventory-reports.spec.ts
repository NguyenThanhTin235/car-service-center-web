import { test, expect } from '@playwright/test';

const MANAGER_USER = {
  id: 5,
  email: 'manager@autocare.vn',
  fullName: 'Lê Quản Lý',
  roles: ['MANAGER'],
  permissions: [
    'analytics.report.view',
    'analytics.report.export',
    'analytics.report.financial.view',
    'analytics.report.financial.export',
    'analytics.report.operations.view',
    'analytics.report.operations.export',
    'analytics.report.inventory.view',
    'analytics.report.inventory.export',
    'analytics.report.workforce.view',
  ],
};

test.describe('Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((user) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', 'mock-manager-jwt-token');
    }, MANAGER_USER);

    await page.route('**/api/**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    await page.route('**/api/auth/me**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: MANAGER_USER }),
      });
    });

    await page.route('**/api/public/system-status**', async (route) => {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            serverNow: new Date().toISOString(),
            workshop: { name: 'AutoCare Pro' },
            appearance: {},
            maintenance: { enabled: false },
          },
        }),
      });
    });
  });

  test("[AT-E2E-071][UC-45,UC-46] E2E-MGR-CAT-01: Quản lý tạo mới danh mục phụ tùng tại /part-categories (UC-45, UC-46)", async ({ page }) => {
    let categories = [
      {
        id: 1,
        code: 'LOC-NHOT',
        name: 'Lọc nhớt động cơ',
        itemType: 'PART',
        uomId: 1,
        uom: { id: 1, name: 'Cái' },
        description: 'Lọc nhớt chuẩn',
        isActive: true,
        variantCount: 2,
      },
    ];

    await page.route('**/api/inventory/uoms**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [{ id: 1, name: 'Cái' }, { id: 2, name: 'Bộ' }] }),
      })
    );

    await page.route('**/api/part-categories**', async (route) => {
      if (route.request().method() === 'POST') {
        const payload = route.request().postDataJSON();
        const created = {
          id: 2,
          code: payload.code,
          name: payload.name,
          itemType: payload.itemType,
          uomId: payload.uomId,
          uom: { id: 1, name: 'Cái' },
          description: payload.description || '',
          isActive: true,
          variantCount: 0,
        };
        categories = [created, ...categories];
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: created }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { categories, pagination: { page: 1, limit: 10, totalRecords: categories.length, totalPages: 1 } },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/part-categories', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=LOC-NHOT')).toBeVisible({ timeout: 20000 });
    await page.click('button:has-text("Thêm danh mục")');
    await page.fill('#part-category-name', 'Lọc gió điều hòa');
    await expect(page.locator('#part-category-code')).toHaveValue('LOC-GIO-DIEU-HOA');
    await page.selectOption('#part-category-uom', '1');

    const postPromise = page.waitForResponse(
      (res) => res.url().includes('/api/part-categories') && res.request().method() === 'POST'
    );
    await page.click('button:has-text("Lưu lại")');
    const postRes = await postPromise;
    expect(postRes.status()).toBe(201);

    await expect(page.locator('text=LOC-GIO-DIEU-HOA')).toBeVisible({ timeout: 10000 });
  });

  test("[AT-E2E-072][UC-47] E2E-MGR-SKU-01: Quản lý thêm mới biến thể phụ tùng SKU tại /inventory (UC-47)", async ({ page }) => {
    let items = [
      {
        id: 1,
        sku: 'VT-001-A',
        name: 'Thảm lót sàn - Bosch',
        partCategoryId: 1,
        partCategory: { id: 1, code: 'THAM-SAN', name: 'Thảm lót sàn', itemType: 'ACCESSORY' },
        brandId: 1,
        brand: { id: 1, name: 'Bosch' },
        itemType: 'ACCESSORY',
        uomId: 2,
        uom: { id: 2, name: 'Bộ' },
        sellingPrice: 350000,
        averageCost: 200000,
        onHand: 20,
        reorderLevel: 5,
        warrantyMonths: 6,
        isActive: true,
      },
    ];

    await page.route('**/api/part-categories**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            categories: [
              { id: 1, code: 'THAM-SAN', name: 'Thảm lót sàn', itemType: 'ACCESSORY', uomId: 2, uom: { id: 2, name: 'Bộ' }, isActive: true },
            ],
          },
        }),
      })
    );

    await page.route('**/api/inventory/brands**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [{ id: 1, name: 'Bosch' }, { id: 2, name: 'Denso' }] }),
      })
    );

    await page.route('**/api/inventory-items**', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const created = {
          id: 2,
          sku: 'VT-001-B',
          name: 'Thảm lót sàn - Denso',
          partCategoryId: body.partCategoryId,
          partCategory: { id: 1, code: 'THAM-SAN', name: 'Thảm lót sàn', itemType: 'ACCESSORY' },
          brandId: body.brandId,
          brand: { id: 2, name: 'Denso' },
          itemType: 'ACCESSORY',
          uomId: 2,
          uom: { id: 2, name: 'Bộ' },
          sellingPrice: body.sellingPrice,
          averageCost: 0,
          onHand: 0,
          reorderLevel: body.reorderLevel,
          warrantyMonths: body.warrantyMonths ?? 0,
          isActive: true,
        };
        items = [created, ...items];
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: created }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { items, pagination: { page: 1, limit: 10, totalRecords: items.length, totalPages: 1 } },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/inventory', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#btn-add-part')).toBeVisible({ timeout: 20000 });
    await page.click('#btn-add-part');
    await page.selectOption('#part-item-category', '1');
    await page.selectOption('#part-item-brand', '2');
    await page.fill('#part-item-price', '280000');

    const postPromise = page.waitForResponse(
      (res) => res.url().includes('/api/inventory-items') && res.request().method() === 'POST'
    );
    await page.click('button:has-text("Lưu phụ tùng")');
    const postRes = await postPromise;
    expect(postRes.status()).toBe(201);
    expect(postRes.request().postDataJSON().sellingPrice).toBe(280000);
  });

  test("[AT-E2E-073][UC-50] E2E-MGR-SUP-01: Quản lý thêm mới Nhà cung cấp tại tab Nhà cung cấp (UC-50)", async ({ page }) => {
    let suppliers = [
      {
        id: 1,
        code: 'NCC-001',
        name: 'Phụ tùng Chính Hãng',
        taxCode: '0301112223',
        phone: '02838111222',
        isActive: true,
        receiptCount: 2,
        totalPurchaseValue: 5000000,
      },
    ];

    await page.route('**/api/inventory-items**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { items: [], pagination: { page: 1, limit: 10, totalRecords: 0, totalPages: 1 } } }),
      })
    );

    await page.route('**/api/inventory/suppliers**', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const created = { id: 2, code: 'NCC-002', ...body, isActive: true, receiptCount: 0, totalPurchaseValue: 0 };
        suppliers = [created, ...suppliers];
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: created }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: suppliers }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/inventory', { waitUntil: 'domcontentloaded' });

    await page.click('button[role="tab"]:has-text("Nhà cung cấp")');
    await expect(page.locator('text=NCC-001')).toBeVisible({ timeout: 15000 });
    await page.click('button:has-text("+ Thêm Nhà cung cấp")');

    await page.fill('input[placeholder="VD: Công ty TNHH Phụ tùng Bosch Việt Nam"]', 'Công ty Phụ tùng Đại Nam');
    await page.fill('input[placeholder="VD: 0301234567"]', '0313344556');
    await page.fill('input[placeholder="VD: 02838123456"]', '02838789012');

    const postPromise = page.waitForResponse(
      (res) => res.url().includes('/api/inventory/suppliers') && res.request().method() === 'POST'
    );
    await page.locator('form button[type="submit"]:has-text("Thêm Nhà cung cấp")').click();
    const postRes = await postPromise;
    expect(postRes.status()).toBe(201);
    await expect(page.locator('text=NCC-002')).toBeVisible({ timeout: 10000 });
  });

  test("[AT-E2E-074][UC-51,UC-52] E2E-MGR-GR-01: Lập phiếu nhập kho hiển thị cảnh báo Giá vốn TB dự kiến >= Giá bán và Ghi sổ thành công (UC-51, UC-52)", async ({ page }) => {
    await page.route('**/api/inventory-items**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            items: [
              {
                id: 1,
                sku: 'THAM-01',
                name: 'Thảm lót sàn (bộ) · Bosch',
                partCategoryId: 1,
                partCategory: { id: 1, code: 'THAM', name: 'Thảm lót sàn (bộ)', itemType: 'ACCESSORY' },
                brandId: 1,
                brand: { id: 1, name: 'Bosch' },
                uom: { id: 2, name: 'Bộ' },
                sellingPrice: 350000,
                averageCost: 200000,
                onHand: 20,
                reorderLevel: 5,
                isActive: true,
              },
            ],
            pagination: { page: 1, limit: 10, totalRecords: 1, totalPages: 1 },
          },
        }),
      })
    );

    await page.route('**/api/inventory/suppliers**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [{ id: 7, code: 'NCC-007', name: 'Kho phụ tùng Đại Nam', taxCode: '0313344556', phone: '02838789012', isActive: true }],
        }),
      })
    );

    await page.route('**/api/inventory/receipts**', async (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { id: 99, receiptNumber: 'GR-202612-099', status: body.status || 'POSTED', grandTotal: 7560000, items: [] },
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { receipts: [], stats: { totalReceipts: 0, postedCount: 0, draftCount: 0, cancelledCount: 0, totalPostedValue: 0 }, pagination: { page: 1, limit: 10, totalRecords: 0, totalPages: 1 } },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/inventory', { waitUntil: 'domcontentloaded' });

    await page.click('#btn-create-receipt');
    await expect(page.locator('h2:has-text("Lập Chứng Từ Nhập Kho Phụ Tùng")')).toBeVisible({ timeout: 15000 });

    const modal = page.getByRole('dialog');
    // Chọn nhà cung cấp trước (PURCHASE yêu cầu NCC)
    await modal.locator('select').first().selectOption('7');

    // Chọn phụ tùng trong bảng chi tiết của modal
    const row = modal.locator('table tbody tr').first();
    await row.locator('select').selectOption('1');
    await row.locator('input[type="number"]').first().fill('10');

    // Nhập đơn giá 700.000 -> giá vốn TB dự kiến = (20*200k + 10*700k)/30 = 366.667 >= 350.000 -> cảnh báo
    await row.locator('input[inputmode="numeric"]').first().fill('700000');

    await expect(modal.locator('text=Cảnh báo: Có 1 mặt hàng có Giá vốn bình quân mới ≥ Giá bán hiện tại!')).toBeVisible({ timeout: 5000 });

    const postPromise = page.waitForResponse(
      (res) => res.url().includes('/api/inventory/receipts') && res.request().method() === 'POST'
    );
    await modal.locator('button:has-text("Xác nhận & Ghi sổ Nhập kho")').click();
    const postRes = await postPromise;
    expect(postRes.status()).toBe(201);
  });

  test("[AT-E2E-075][UC-54,UC-86] E2E-MGR-RPT-01: Quản lý xem đầy đủ 5 thẻ Báo cáo & Thống kê v2 tại /reports (UC-54, UC-86)", async ({ page }) => {
    const period = { startDate: '2026-12-01', endDate: '2026-12-09', timezone: 'Asia/Ho_Chi_Minh' };
    const execPayload = {
      period,
      generatedAt: new Date().toISOString(),
      kpis: {
        revenue: { value: 120000000, comparison: null, basis: 'cash' },
        paidInvoices: { value: 15 },
        completedWorkOrders: { value: 12, previousPeriodValue: 10, delta: 2 },
        averageCycleTimeHours: 4.5,
        inventory: { lowStockCount: 2, outOfStockCount: 0, estimatedCostValue: 45000000 },
        quality: { overallPassRate: 95, reworkRate: 5, qcRecordCount: 20 },
        warranty: { workOrderCount: 2, netWarrantyPartCost: 0, unattributedJobCount: 0 },
        openReceivables: { invoiceCount: 1, amountDue: 5000000 },
      },
      coverage: {
        cycleTime: { measuredCount: 12, totalCompletedCount: 12 },
        quality: { recordsWithItems: 20, recordsWithoutItems: 0 },
        warrantyAttribution: { attributedTechnicianCount: 2, unattributedWarrantyJobCount: 0 },
      },
      dataQuality: { warnings: [] },
      customerRetention: { totalCustomersInPeriod: 10, returningCustomers: 4, returningRate: 40 },
    };

    await page.route('**/api/v2/reports/executive**', async (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: execPayload }) })
    );
    await page.route('**/api/v2/reports/financial**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period,
            basis: 'cash',
            revenue: { total: 120000000, paidInvoiceCount: 15, averageOrderValue: 8000000, series: [], comparison: null },
            quotations: { approvedCount: 12, rejectedCount: 1, decidedCount: 13, approvalRate: 92.3 },
            receivables: { openInvoiceCount: 1, amountDue: 15000000, rows: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } },
            paymentMethodMix: [],
            revenueByLineType: [],
            dailyPaymentReconciliation: [],
          },
        }),
      })
    );
    await page.route('**/api/v2/reports/services**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { period, totalServiceCount: 18, rows: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } } }),
      })
    );
    await page.route('**/api/v2/reports/workshop**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { period, funnel: [{ status: 'IN_PROGRESS', count: 4 }], completedWorkOrders: 12, cycleTimeHours: 4.2, cycleTimeCoverage: { measuredCount: 12, totalCompletedCount: 12 } },
        }),
      })
    );
    await page.route('**/api/v2/reports/workforce**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period,
            technicians: [],
            technicianMeta: { page: 1, limit: 25, total: 0, totalPages: 1 },
            advisors: [],
            jobCoverage: { completedJobCount: 15, unassignedCompletedJobs: 0, jobsWithActualHours: 15 },
          },
        }),
      })
    );
    await page.route('**/api/v2/reports/inventory**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period,
            snapshot: { totalActiveSkus: 10, lowStockCount: 2, outOfStockCount: 0, estimatedCostValue: 45000000 },
            items: [],
            itemMeta: { page: 1, limit: 25, total: 0, totalPages: 1 },
            movementSummary: { issuedQuantity: 20, returnedQuantity: 2, netIssuedQuantity: 18, netIssuedCost: 3500000, receivedQuantity: 30 },
            topConsumedItems: [],
          },
        }),
      })
    );
    await page.route('**/api/v2/reports/quality**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period,
            metrics: { qcRecordCount: 20, passedRecordCount: 19, failedRecordCount: 1, overallPassRate: 95, completedJobCount: 20, reworkJobCount: 1, reworkRate: 5 },
            failureGrouping: 'item',
            topFailures: [],
            coverage: { recordsWithItems: 20, recordsWithoutItems: 0 },
          },
        }),
      })
    );
    await page.route('**/api/v2/reports/warranty**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period,
            metrics: { warrantyWorkOrderCount: 2, warrantyJobCount: 2, warrantyPartQuantity: 1, netWarrantyPartCost: 0, unattributedWarrantyJobCount: 0 },
            groupBy: 'CATEGORY',
            rows: [],
            meta: { page: 1, limit: 25, total: 0, totalPages: 1 },
            attribution: { rule: 'ORIGINAL_TECH', unattributedCount: 0, technicianRows: [] },
            coverage: { workOrdersWithWarrantyJob: 2, workOrdersWithoutFlaggedWarrantyJob: 0 },
          },
        }),
      })
    );

    const tabs = ['executive', 'financial', 'operations', 'inventory', 'quality-warranty'];
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const tab of tabs) {
      await page.goto(`http://localhost:3001/reports?tab=${tab}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('section[aria-label="Bộ lọc báo cáo"]')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('text=Báo cáo chưa tải được')).toHaveCount(0);
    }
  });

  test("[AT-E2E-076][UC-54] E2E-MGR-ERR-01: Hiển thị trạng thái lỗi & Thử tải lại khi API báo cáo gặp sự cố 500 (UC-54)", async ({ page }) => {
    let failFirst = true;
    await page.route('**/api/v2/reports/executive**', async (route) => {
      if (failFirst) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Lỗi kết nối dịch vụ báo cáo' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            period: { startDate: '2026-12-01', endDate: '2026-12-09', timezone: 'Asia/Ho_Chi_Minh' },
            generatedAt: new Date().toISOString(),
            kpis: {
              revenue: { value: 90000000, comparison: null, basis: 'cash' },
              paidInvoices: { value: 10 },
              completedWorkOrders: { value: 8, previousPeriodValue: 7, delta: 1 },
              averageCycleTimeHours: 4.0,
              inventory: { lowStockCount: 1, outOfStockCount: 0, estimatedCostValue: 30000000 },
              quality: { overallPassRate: 96, reworkRate: 4, qcRecordCount: 10 },
              warranty: { workOrderCount: 1, netWarrantyPartCost: 0, unattributedJobCount: 0 },
              openReceivables: { invoiceCount: 0, amountDue: 0 },
            },
            coverage: {
              cycleTime: { measuredCount: 8, totalCompletedCount: 8 },
              quality: { recordsWithItems: 10, recordsWithoutItems: 0 },
              warrantyAttribution: { attributedTechnicianCount: 1, unattributedWarrantyJobCount: 0 },
            },
            dataQuality: { warnings: [] },
          },
        }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/reports?tab=executive', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=Báo cáo chưa tải được')).toBeVisible({ timeout: 20000 });
    failFirst = false;
    await page.click('button:has-text("Thử tải lại")');
    await expect(page.locator('text=Báo cáo chưa tải được')).toHaveCount(0, { timeout: 10000 });
  });

  test("[AT-E2E-077][UC-26,UC-44] E2E-MGR-RBAC-01: MANAGER giám sát Phiếu công việc ở chế độ Chỉ xem (ReadOnlyROModal) từ Bảng điều hành xưởng", async ({ page }) => {
    await page.route('**/api/dashboard/manager**', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            kpis: [],
            charts: { stagePipeline: [{ status: 'RELEASED', count: 1 }] },
            alerts: { summary: { lowStockItems: 0, pendingStockAdjustments: 0 }, lowStockItems: [] },
            actionableList: [
              {
                id: 101,
                woNumber: 'WO-261018-001',
                customerName: 'Nguyễn Văn Khách',
                vehiclePlate: '51A-999.99',
                advisorName: 'Trần Cố Vấn',
                status: 'RELEASED',
                orderType: 'NORMAL',
                overdueJobsCount: 0,
                reworkJobsCount: 0,
                updatedAt: new Date().toISOString(),
              },
            ],
          },
        }),
      })
    );

    await page.route('**/api/work-orders/101', async (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: 101,
            wo_number: 'WO-261018-001',
            status: 'RELEASED',
            order_type: 'NORMAL',
            created_at: new Date().toISOString(),
            customer: { id: 1, full_name: 'Nguyễn Văn Khách', phone: '0901234567' },
            vehicle: { id: 10, license_plate: '51A-999.99', make: 'Honda', model: 'CR-V', vehicle_size: 'LARGE' },
            advisor: { id: 2, full_name: 'Trần Cố Vấn' },
            services: [],
            inspections: [],
            release: { released_at: new Date().toISOString(), release_notes: '{"notes":"Đã giao"}' },
          },
        }),
      })
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3001/dashboard', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('text=WO-261018-001')).toBeVisible({ timeout: 20000 });
    await page.click('button:has-text("Theo dõi →")');

    await expect(page.locator('h2:has-text("Chi tiết Lệnh sửa chữa: WO-261018-001")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('span:has-text("Chỉ xem")')).toBeVisible();
    await expect(page.locator('button:has-text("Đóng hồ sơ ngay")')).toHaveCount(0);
  });
});

