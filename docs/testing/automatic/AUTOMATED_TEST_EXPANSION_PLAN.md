# KẾ HOẠCH BỔ SUNG & ĐỒNG BỘ TEST CASE TỰ ĐỘNG (AUTOMATED TEST EXPANSION PLAN)
## DỰ ÁN: HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Ngày lập:** 2026-12-08  
> **Cơ sở lập kế hoạch:**
> - Kết quả thực thi kiểm thử thực tế ngày 2026-12-08 tại [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) (`54/58` Backend files pass, `21` tests fail ở `4` files; `Infra` thiếu `node_modules`; `Playwright E2E` chưa chạy)
> - Phân tích khoảng trống độ phủ tại [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) (Mục 3)

---

## 1. TỔNG QUAN 4 GIAI ĐOẠN HÀNH ĐỘNG

| Giai đoạn | Mức ưu tiên | Mục tiêu chính | Phạm vi ảnh hưởng | Số test dự kiến |
| :--- | :---: | :--- | :--- | :---: |
| **Phase 0: Fix & Sync** | **P0 (Khẩn cấp)** | Khắc phục **21 test Backend đang FAIL** do lệch middleware RBAC/auth mới | 4 files Backend đang có trong repo | Đồng bộ `21` tests |
| **Phase 1: Lấp 5 UC chỉ có Manual** | **P1 (Cao)** | Bổ sung Backend Unit + Integration cho `UC-32, UC-35, UC-45, UC-47, UC-49` | `advisor/work-order-workflow`, `manager/inventory-management` | `+18` Unit / API tests |
| **Phase 2: Integration Tier cho Manager & Warranty** | **P2 (Cao)** | Tạo mới tầng Backend Integration (`AT-API-*`) cho Kho, Báo cáo v2 & Bảo hành | `tests/integration/manager/`, `tests/integration/shared/` | `+28` Integration tests |
| **Phase 3: Manager E2E & Kích hoạt CI/Infra** | **P3 (Trung bình)** | Bổ sung E2E cho Kho/Báo cáo Manager và chạy kiểm chứng đủ E2E + AWS CDK Infra | `e2e/manager/`, `infra/`, Playwright runner | `+10` E2E + kích hoạt `105` tests |

---

## 2. CHI TIẾT TỪNG GIAI ĐOẠN TRIỂN KHAI

### Phase 0 (P0): Sửa đồng bộ 21 Test Case Backend đang FAIL

Khi chạy `npm test` tại `src/backend` ngày 2026-12-08, có **4 file / 21 test case fail** (chi tiết tại Mục 6 của [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md#L1384-L1410)):

| STT | File cần cập nhật | Số test Fail | Nguyên nhân gốc rễ | Hướng khắc phục |
| :---: | :--- | :---: | :--- | :--- |
| 1 | [`src/backend/tests/integration/staff/appointment-api.spec.ts`](../../../src/backend/tests/integration/staff/appointment-api.spec.ts) | `14` | Route `/api/appointments/*` đã bổ sung `requirePermissions('booking.appointment.*')`, nhưng mock `prisma.user.findUnique` trong file test chưa trả về mảng permissions tương ứng nên nhận `403`. | Bổ sung mock `roles -> permissions` chuẩn theo role `CUSTOMER` và `DESK STAFF` trong setup `beforeEach` / từng case. |
| 2 | [`src/backend/tests/integration/staff/customer-api.spec.ts`](../../../src/backend/tests/integration/staff/customer-api.spec.ts) | `5` | Route `/api/customers/*` đã harden bắt buộc `authenticate` + `requirePermissions('crm.customer.*')`, nhưng file test gọi HTTP không gửi token nên nhận `401`. | Sinh `staffToken` & `adminToken` (cho `/hard`), gắn `Authorization: Bearer ...` và mock permissions tương ứng (vì test `401` không token đã nằm ở `rbac-hardening-api.spec.ts`). |
| 3 | [`src/backend/tests/unit/staff/appointment-service.spec.ts`](../../../src/backend/tests/unit/staff/appointment-service.spec.ts) | `1` | Test `accepts exact boundary hours 08:00 and 17:00` không còn khớp rule khung giờ nhận xe / `BookingConfigService` mới. | Kiểm tra lại điều kiện `AppointmentService` với `BookingConfigService` (giờ đóng cửa / slot cuối ngày) và đồng bộ kỳ vọng hoặc mốc giờ boundary đúng đặc tả. |
| 4 | [`src/backend/tests/integration/shared/auth-rbac-api.spec.ts`](../../../src/backend/tests/integration/shared/auth-rbac-api.spec.ts) | `1` | Test `API-RBAC-02` (`Header x-portal: internal` chặn `CUSTOMER`). | Kiểm tra lại middleware `authorize` / `authenticate` khi xử lý header `x-portal: internal` và cập nhật mock/assertion cho đúng contract mới. |

---

### Phase 1 (P1): Bổ sung Automated Test cho 5 Use Case hiện chỉ có Manual Test

Căn cứ Mục 3 của [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md), có 5 Use Case chưa có Automated test case chuyên biệt:

1. **`UC-32` (Xóa hạng mục dịch vụ — `AC-32.1`)**
   - **File đích:** [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) & [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts)
   - **Test cases cần thêm (`+4`):**
     - `WO-SVC-DEL-01` (Unit): Cho phép xóa `WoService` và dọn sạch các `Job` ở trạng thái `PLANNED` khi Work Order đang ở `DRAFT` / `IN_PLANNING`.
     - `WO-SVC-DEL-02` (Unit): Chặn xóa `WoService` khi Work Order đã có báo giá `APPROVED` hoặc dịch vụ đã ở `IN_PROGRESS` / `COMPLETED`.
     - `WO-SVC-DEL-API-01` (Integration): `DELETE /api/work-orders/:id/services/:serviceId` trả `200` khi hợp lệ và `400/409` khi đã duyệt báo giá hoặc đang thi công.
     - `WO-SVC-DEL-API-02` (Integration): Chặn vai trò không có quyền (`CUSTOMER`, `DESK STAFF`) trả `403`.

2. **`UC-35` (Khai báo nhân công — `AC-35.1`, `AC-35.2`)**
   - **File đích:** [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) & [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts)
   - **Test cases cần thêm (`+4`):**
     - `JOB-LAB-UT-01` (Unit): Tính đúng thành tiền nhân công (`hours * hourly_rate`) khi khai báo hoặc cập nhật `JobLabour`.
     - `JOB-LAB-UT-02` (Unit): Chặn lưu khi `estimated_hours <= 0` hoặc `hourly_rate <= 0`.
     - `JOB-LAB-UT-03` (Unit): Khóa cập nhật nhân công khi Work Order đã có báo giá `APPROVED`.
     - `JOB-LAB-API-01` (Integration): Kiểm chứng endpoint thêm/sửa `JobLabour` (200/201 khi hợp lệ, 400 khi số âm/0, 409 khi đã duyệt báo giá).

3. **`UC-45`, `UC-47`, `UC-49` (Quản lý Danh mục & Mã phụ tùng — `AC-45.1`, `AC-47.1`, `AC-49.1`)**
   - **File đích:** [`src/backend/tests/unit/manager/inventory-management.spec.ts`](../../../src/backend/tests/unit/manager/inventory-management.spec.ts)
   - **Test cases cần thêm (`+10`):**
     - `UC-45` (`CAT-CRT-01..02`): Tạo mới `PartCategory` thành công; chặn trùng mã/tên danh mục.
     - `UC-47` (`CAT-UPD-01..02`): Cập nhật thông tin `PartCategory` thành công; ném lỗi `404` khi không tìm thấy hoặc trùng mã.
     - `UC-49` (`ITEM-CRT-01..06`):
       - Tự động sinh mã SKU duy nhất và khởi tạo `on_hand = 0`, `avg_cost = 0`.
       - Chặn giá bán `<= 0` (số âm hoặc bằng `0`).
       - Chấp nhận `min_stock = 0` (biên hợp lệ) và chặn `min_stock < 0`.
       - Kiểm tra tồn tại `category_id` & `brand_id`.

---

### Phase 2 (P2): Bổ sung tầng Backend Integration (`AT-API-*`) cho Manager & Bảo hành

Hiện tại thư mục `src/backend/tests/integration/` chưa có thư mục `manager/` và chưa có suite Integration riêng cho Bảo hành (`UC-81..UC-85`). Đề xuất tạo mới **3 file Integration API**:

1. **`src/backend/tests/integration/manager/inventory-api.spec.ts` (`~12` tests — `UC-45..UC-53`)**
   - Bao phủ RBAC (`401` không token, `403` với `CUSTOMER`/`SA`/`DESK STAFF`, `200/201` với `MANAGER`/`ADMIN`).
   - CRUD `/api/inventory/categories` (`GET`, `POST`, `PUT`, `PATCH /toggle`, `DELETE`).
   - CRUD `/api/inventory/items` (`GET`, `POST`, `PUT`, `PATCH /toggle`, `DELETE`, lọc cảnh báo tồn thấp, xem thẻ kho `stock-cards`).
   - CRUD `/api/inventory/suppliers` (trùng MST `400`, toggle hợp tác).
   - Quy trình `/api/inventory/receipts`: Lưu `DRAFT` (không tăng tồn) → Ghi sổ `POSTED` (tăng tồn + tính Moving WAC) → Hủy phiếu `CANCELLED` (bắt buộc lý do >= 3 ký tự, hoàn tác tồn & WAC).

2. **`src/backend/tests/integration/manager/reports-api.spec.ts` (`~8` tests — `UC-54`, `UC-86`)**
   - Kiểm chứng 5 endpoint/tab báo cáo vận hành (`GET /api/reports/*`), kiểm tra RBAC (`MANAGER`, `ADMIN`), kiểm tra khoảng ngày > 366 ngày (`400`).
   - Kiểm chứng `GET /api/reports/warranty` (`UC-86`: `403` với non-Manager, `400` khi `startDate > endDate`, `200` trả đúng chi phí vốn MWA).
   - Kiểm chứng endpoint export CSV/Excel & async export jobs (`403` nếu thiếu quyền export, `410` khi job hết hạn).

3. **`src/backend/tests/integration/shared/warranty-api.spec.ts` (`~8` tests — `UC-81..UC-85`)**
   - `GET /api/warranty/eligibility` (`UC-81`): Khách hàng xem xe mình (`200`), chặn xem xe khách khác (`403`), trạng thái `VALID` / `EXPIRED`.
   - `POST /api/appointments` với `is_warranty=true` (`UC-82`): Cho phép còn hạn, chặn `400` khi quá hạn hoặc thiếu mô tả sự cố.
   - `POST /api/intake` với `intakeType=WARRANTY` (`UC-83`): Chặn khi phiếu gốc hết hạn, thành công khi còn hạn hoặc kết hợp dịch vụ tính phí.
   - Luồng `WorkOrder` + `Quotation` + `Invoice` bảo hành `0đ` (`UC-84`, `UC-85`): tự động `PAID` & `FINANCIAL_CLEARED` khi tổng = `0đ`.

---

### Phase 3 (P3): Bổ sung Playwright E2E cho Manager & Kích hoạt kiểm chứng toàn phần

1. **Tạo mới `src/frontend/e2e/manager/manager-inventory-reports.spec.ts` (`~10` tests — `UC-45..UC-54`):**
   - `E2E-MGR-CAT-01`: Tạo, sửa, ngừng hoạt động và chặn xóa danh mục có phụ tùng con.
   - `E2E-MGR-SKU-01`: Tạo mới SKU (kiểm tra chặn giá bán <= 0), tìm kiếm, lọc cảnh báo dưới mức an toàn và xem Thẻ kho.
   - `E2E-MGR-SUP-01`: Thêm mới Nhà cung cấp (kiểm tra cảnh báo trùng MST) & ngừng hợp tác.
   - `E2E-MGR-GR-01`: Lập phiếu nhập kho Lưu nháp (`DRAFT`), cảnh báo trực quan khi `Giá nhập >= Giá bán`, Xác nhận Ghi sổ tính lại giá vốn TB và Hủy phiếu kèm lý do.
   - `E2E-MGR-RPT-01`: Mở 5 mục Báo cáo vận hành, lọc khoảng ngày và kích hoạt tải Excel tồn kho.
   - `E2E-MGR-CLS-01`: Đóng hồ sơ Phiếu công việc vĩnh viễn tại Bảng điều hành và kiểm tra trạng thái chỉ đọc.
   - Kiểm tra 4-state UI (Loading / Empty / Error + Retry) & responsive trên 4 viewports (`390`, `768`, `1024`, `1440`).

2. **Kích hoạt & chạy kiểm chứng các suite đang chưa chạy tại local:**
   ```powershell
   # 1. Cài dependencies và chạy kiểm thử hạ tầng AWS CDK (6 tests)
   cd infra
   npm ci
   npm test

   # 2. Chạy kiểm thử toàn bộ Backend kèm thống kê code coverage (sau Phase 0-2)
   cd ../src/backend
   npx vitest run --coverage

   # 3. Chạy kiểm thử Frontend Unit (35 tests) & Playwright E2E (99+ tests)
   cd ../frontend
   npm run test:unit
   npm run test:e2e
   ```

---

## 3. ĐỊNH NGHĨA HOÀN THÀNH (DEFINITION OF DONE) TRƯỚC KHI VIẾT BÁO CÁO ĐỘ PHỦ

- [ ] **0 test case FAIL** trên toàn bộ Backend (`npm test`), Frontend Unit (`npm run test:unit`), Infra (`npm test`) và Playwright E2E (`npm run test:e2e`).
- [ ] Toàn bộ **88/88** Use Case & `NFR-SYS` trong [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) đều có ít nhất **1 Automated Test Case** (`0` mục chỉ có Manual).
- [ ] Cập nhật lại [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) và [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) sau khi bổ sung xong, rồi điền số liệu thực tế vào [`COVERAGE_REPORT_TEMPLATE.md`](../COVERAGE_REPORT_TEMPLATE.md).

