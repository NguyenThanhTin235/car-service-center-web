# KẾ HOẠCH BỔ SUNG & ĐỒNG BỘ TEST CASE TỰ ĐỘNG (AUTOMATED TEST EXPANSION PLAN)
## DỰ ÁN: HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Ngày lập:** 2026-12-08  
> **Ngày rà soát & cập nhật theo mã nguồn:** 2026-12-09  
> **Cơ sở lập kế hoạch:**
> - Kết quả thực thi kiểm thử thực tế tại [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) (`54/58` Backend files pass, `21` tests fail ở `4` files; `Infra` thiếu `node_modules`; `Playwright E2E` chưa chạy)
> - Phân tích khoảng trống độ phủ tại [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) (`83/88` đã có cả Manual & Auto; **`5/88` chỉ có Manual**: `UC-32, UC-35, UC-45, UC-47, UC-49`; các phân hệ còn thiếu tầng Backend Integration `AT-API-*` và Manager E2E)
> - Đối chiếu trực tiếp với route, controller, service, DTO và middleware thực tế trong `src/backend/src` & `src/frontend/e2e`

---

## 1. TỔNG QUAN 4 GIAI ĐOẠN HÀNH ĐỘNG

| Giai đoạn | Mức ưu tiên | Mục tiêu chính | Phạm vi ảnh hưởng | Số test dự kiến |
| :--- | :---: | :--- | :--- | :---: |
| **Phase 0: Fix & Sync** | **P0 (Khẩn cấp)** | Khắc phục **21 test Backend đang FAIL** theo đúng nguyên nhân gốc rễ đã đối chiếu code | `4` files Backend đang có trong repo | Đồng bộ `21` tests |
| **Phase 1: Lấp 5 UC chỉ có Manual** | **P1 (Cao)** | Bổ sung Backend Unit + Integration cho `UC-32, UC-35, UC-45, UC-47, UC-49` (kèm siết guard/DTO nếu lệch AC) | `advisor/work-order-*`, `manager/inventory-management` | `+20` Unit / API tests |
| **Phase 2: Integration Tier cho Manager, Bảo hành & các UC mỏng** | **P2 (Cao)** | Tạo tầng Backend Integration (`AT-API-*`) cho Kho (`/part-categories`, `/inventory-items`), Báo cáo (`v1` + `v2`), Bảo hành (`/warranty/*`) và bổ sung API tests cho `UC-08, UC-09, UC-31, UC-80` | `tests/integration/manager/`, `tests/integration/shared/`, `customer`/`advisor` | `+38` Integration tests |
| **Phase 3: E2E bổ sung & Kích hoạt CI/Infra** | **P3 (Trung bình)** | Bổ sung E2E cho phần Kho/Báo cáo Manager còn thiếu, đặt test Đóng hồ sơ (`UC-43`) đúng vai trò `SA/ADMIN`, và chạy kiểm chứng đủ E2E + AWS CDK Infra + Coverage | `e2e/manager/`, `e2e/advisor/`, `infra/`, Playwright runner | `+9` E2E + kích hoạt `105` tests |

---

## 2. CHI TIẾT TỪNG GIAI ĐOẠN TRIỂN KHAI

### Phase 0 (P0): Sửa đồng bộ 21 Test Case Backend đang FAIL

Khi chạy `npm test` tại `src/backend`, có **4 file / 21 test case fail** (chi tiết tại Mục 6 của [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md#L1384-L1410)). Dưới đây là **nguyên nhân gốc rễ đã xác minh trực tiếp trong mã nguồn** và hướng sửa chuẩn:

| STT | File cần cập nhật | Số Fail | Nguyên nhân gốc rễ đã xác minh trong code | Hướng khắc phục chuẩn |
| :---: | :--- | :---: | :--- | :--- |
| 1 | [`src/backend/tests/integration/staff/appointment-api.spec.ts`](../../../src/backend/tests/integration/staff/appointment-api.spec.ts) | `14` | Route `/api/appointments/*` ([`appointment.routes.ts`](../../../src/backend/src/routes/appointment.routes.ts#L17-L27)) gắn `requirePermissions('booking.appointment.*')`. [`resolveUserAuthz`](../../../src/backend/src/rbac/permission.service.ts#L42-L77) chỉ nạp permissions khi `role.is_active !== false`, `is_assignable_permissions !== false` và có mảng `role.permissions[].permission.code`, nhưng mock `prisma.user.findUnique` chỉ trả `{ roles: [{ role: { name } }] }` nên `requirePermissions` trả `403`. | Bổ sung cấu trúc mock `roles[].role` đầy đủ (`is_active: true`, `is_assignable_permissions: true`, `portal_scope`, `permissions: [...]`) tương ứng cho `CUSTOMER` và `DESK STAFF` trong `beforeEach`. |
| 2 | [`src/backend/tests/integration/staff/customer-api.spec.ts`](../../../src/backend/tests/integration/staff/customer-api.spec.ts) | `5` | Route `/api/customers/*` ([`customer.routes.ts`](../../../src/backend/src/routes/customer.routes.ts#L8-L32)) bắt buộc `authenticate` + `requirePermissions('crm.customer.*' / 'crm.vehicle.create')` (riêng `DELETE /:id/hard` thêm `authorize('ADMIN')`), nhưng file test gọi HTTP không kèm token nên nhận `401`. | Sinh `staffToken` & `adminToken`, gắn header `Authorization: Bearer ...` và mock `prismaMock.user.findUnique` đủ `roles -> permissions` (test `401` không token đã nằm ở `rbac-hardening-api.spec.ts`). |
| 3 | [`src/backend/tests/unit/staff/appointment-service.spec.ts`](../../../src/backend/tests/unit/staff/appointment-service.spec.ts#L144-L198) | `1` | Rule khung giờ `08:00` – `17:00` trong `BookingConfigService` **không thay đổi**, nhưng test `accepts exact boundary hours 08:00 and 17:00` **hardcode ngày quá khứ `'2026-12-02'`** (dòng `158, 166, 172`), dẫn đến [`appointment.service.ts`](../../../src/backend/src/services/appointment.service.ts#L233-L236) ném lỗi `'Không thể đặt lịch hẹn trong quá khứ.'` khi chạy từ ngày `2026-12-03` trở đi (tương tự dòng `191` đang hardcode `'2026-12-03'`). | Thay các mốc ngày hardcode trong test bằng ngày tương lai động (T2–T7 trong năm kế tiếp hoặc helper tính `nextWeekday`) kết hợp `vi.useFakeTimers()` để test không bao giờ hết hạn theo thời gian thực. |
| 4 | [`src/backend/tests/integration/shared/auth-rbac-api.spec.ts`](../../../src/backend/tests/integration/shared/auth-rbac-api.spec.ts#L110-L131) | `1` | Test `API-RBAC-02` (dòng `130`) assert `expect(response.body.message).toContain('không có quyền truy cập trang quản trị nội bộ')`, trong khi [`auth.middleware.ts`](../../../src/backend/src/middlewares/auth.middleware.ts#L194) trả `'Tài khoản này không có quyền truy cập cổng quản trị nội bộ.'` (**lệch từ `"trang"` vs `"cổng"`**). | Cập nhật assertion khớp chuỗi `'cổng quản trị nội bộ'` và bổ sung đầy đủ field role chuẩn trong mock `prisma.user.findUnique`. |

---

### Phase 1 (P1): Lấp 5 Use Case hiện chỉ có Manual Test (`+20` tests)

Căn cứ Mục 3 của [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md), có 5 Use Case chưa có Automated test case chuyên biệt (`UC-32`, `UC-35`, `UC-45`, `UC-47`, `UC-49`):

1. **`UC-32` (Xóa hạng mục dịch vụ — `AC-32.1`)**
   - **File đích:** [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) & [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts)
   - **Đối chiếu code:** [`WorkOrderService.removeService`](../../../src/backend/src/services/work-order.service.ts#L653-L718) & [`removeServiceFromWO`](../../../src/backend/src/controllers/work-order.controller.ts#L253-L292) trả **`422`** (không phải `400/409`) khi có thông báo `'Không thể xóa...'` hoặc `'không thuộc'`.
   - **Test cases cần thêm (`+5`):**
     - `WO-SVC-DEL-01` (Unit): Cho phép xóa `WoService` và dọn sạch các `Job` ở `PLANNED` (chưa phân công thợ, chưa có `quotation_lines`) cùng `Finding` liên kết khi Work Order ở `DRAFT` / `IN_PLANNING`.
     - `WO-SVC-DEL-02` (Unit): Chặn xóa khi đã có báo giá `APPROVED`, Work Order ở `APPROVED`/`IN_PROGRESS`, dịch vụ/job ở `IN_PROGRESS`, hoặc job đã gắn `JobLabour` có `employee_id !== null`, hoặc đã có `quotation_lines`.
     - `WO-SVC-DEL-03` (Unit): Ném lỗi khi Work Order hoặc `WoService` không tồn tại / không thuộc Work Order đó / đã `CLOSED`/`CANCELLED`/`RELEASED`.
     - `WO-SVC-DEL-API-01` (Integration): `DELETE /api/work-orders/:id/services/:serviceId` trả **`200`** khi hợp lệ và **`422`** khi báo giá đã duyệt, đã phân công thợ hoặc đang thi công (`404` khi không tìm thấy, `400` khi `serviceId` không hợp lệ).
     - `WO-SVC-DEL-API-02` (Integration): Chặn vai trò không có quyền (`CUSTOMER`, `DESK STAFF`, `MANAGER`) trả `403`.

2. **`UC-35` (Khai báo nhân công — `AC-35.1`, `AC-35.2`)**
   - **File đích:** [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) & [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts)
   - **Đối chiếu code & Hạng mục cần siết logic trước khi test:**
     - Hệ thống dùng **tiền công cố định trọn gói (`price`)** và `estimated_hours` trên `JobLabour` ([`pricing-calculator.util.ts`](../../../src/backend/src/utils/pricing-calculator.util.ts#L4)), **không** tính theo `hours * hourly_rate` và **không** có endpoint riêng cho `JobLabour` (đi qua `POST /api/work-orders/:id/jobs` và `PATCH /api/work-orders/:id/jobs/:jobId`).
     - **Kiểm tra trước khi viết `JOB-LAB-UT-03`:** [`createManualJob`](../../../src/backend/src/services/work-order.service.ts#L984-L987) hiện mới chặn WO `CLOSED/CANCELLED/RELEASED`, còn [`updateManualJob`](../../../src/backend/src/services/work-order.service.ts#L1286-L1291) mới chặn `job.status !== 'PLANNED' && job.status !== 'REWORK'` — **cần bổ sung check khóa khi đã có báo giá `APPROVED`** để khớp `AC-35.2` trước khi chạy test.
   - **Test cases cần thêm (`+5`):**
     - `JOB-LAB-UT-01` (Unit): Tạo/cập nhật công việc với `labours: [{ estimated_hours, price, employee_id, job_type_id }]` lưu đúng `estimated_hours` và tiền công cố định `price` (không nhân theo giờ).
     - `JOB-LAB-UT-02` (Unit): Chặn lưu khi `estimated_hours <= 0` hoặc `price <= 0` (cả ở `createManualJob` và `updateManualJob`).
     - `JOB-LAB-UT-03` (Unit): Chặn gán nhân viên không phải `TECHNICIAN` hoặc `is_active === false`.
     - `JOB-LAB-UT-04` (Unit): Khóa thêm/sửa nhân công khi Work Order đã có báo giá `APPROVED` hoặc `Job` đang ở `IN_PROGRESS`/`COMPLETED`.
     - `JOB-LAB-API-01` (Integration): Kiểm chứng `POST /api/work-orders/:id/jobs` (`201` hợp lệ) và `PATCH /api/work-orders/:id/jobs/:jobId` (`200` hợp lệ, `400` khi `estimated_hours <= 0` / `price <= 0` / trạng thái đã khóa, `403` cho `CUSTOMER`).

3. **`UC-45`, `UC-47`, `UC-49` (Quản lý Danh mục & Mã phụ tùng — `AC-45.1`, `AC-47.1`, `AC-49.1`)**
   - **File đích:** [`src/backend/tests/unit/manager/inventory-management.spec.ts`](../../../src/backend/tests/unit/manager/inventory-management.spec.ts)
   - **Đối chiếu code & Hạng mục cần siết DTO trước khi test:**
     - Tên trường thực tế là `sellingPrice` (`selling_price`), `reorderLevel` (`reorder_level`), `averageCost` (`average_cost`), `onHand` (`on_hand`) — không dùng `avg_cost` hay `min_stock`.
     - **Kiểm tra trước khi viết `ITEM-CRT-03`:** [`createInventoryItemSchema`](../../../src/backend/src/dtos/inventory.dto.ts#L51) hiện đang đặt `sellingPrice: Joi.number().min(0).required()` (đang cho phép `0`) và [`InventoryService.createItem`](../../../src/backend/src/services/inventory.service.ts#L273-L323) cũng chưa chặn `<= 0` — **cần siết thành `.greater(0)`** ở DTO & Service để khớp `AC-49.1` (`chặn giá bán <= 0`) và `TC-MGR-08`.
   - **Test cases cần thêm (`+10`):**
     - `UC-45` (`CAT-CRT-01..02` — `createCategory`): Tạo mới `PartCategory` thành công (`itemType`, `uomId`); chặn trùng `code` (`'Mã danh mục đã tồn tại'`).
     - `UC-47` (`CAT-UPD-01..02` — `updateCategory`): Cập nhật tên/đơn vị tính/trạng thái `PartCategory` thành công; ném lỗi `'Không tìm thấy danh mục phụ tùng'` hoặc trùng `code`.
     - `UC-49` (`ITEM-CRT-01..06` — `createItem` & `createInventoryItemSchema`):
       - Tự động sinh mã SKU duy nhất (`VT-...-A`, bỏ qua SKU đã tồn tại) và chặn trùng SKU khi nhập tay.
       - Khởi tạo mặc định `on_hand = 0`, `average_cost = 0`, `warranty_months >= 0`.
       - Chặn `sellingPrice <= 0` (`0` và số âm) ở DTO & Service validation.
       - Chấp nhận `reorderLevel = 0` (biên hợp lệ) và chặn `reorderLevel < 0` hoặc số thập phân.
       - Kiểm tra tồn tại `partCategoryId` & `brandId` (ném lỗi khi không tìm thấy).

---

### Phase 2 (P2): Bổ sung tầng Backend Integration (`AT-API-*`) cho Manager, Bảo hành & các UC mỏng (`+38` tests)

Hiện tại `src/backend/tests/integration/` chưa có thư mục `manager/`, chưa có suite Integration riêng cho Bảo hành (`UC-81..UC-85`) và một số Use Case khách hàng/cố vấn hiện mới chỉ có `AT-E2E-*` (mock API):

1. **[`src/backend/tests/integration/manager/inventory-api.spec.ts`](../../../src/backend/tests/integration/manager/inventory-api.spec.ts) (`~14` tests — `UC-45..UC-53`)**
   - **Route thực tế ([`inventory.routes.ts`](../../../src/backend/src/routes/inventory.routes.ts)) & cơ chế quyền (`authorize`):**
     - `GET /api/part-categories`, `GET /api/part-categories/:id`, `GET /api/inventory-items`, `GET /api/inventory-items/:id`, `GET /api/inventory-items/:id/movements`, `GET /api/inventory/brands`, `GET /api/inventory/uoms`: Cho phép `MANAGER`, `ADMIN`, **`SA`, `ADVISOR`** (`200`); chặn `CUSTOMER` và `DESK STAFF` (`403`); thiếu token trả `401`.
     - `POST`/`PUT`/`PATCH /toggle`/`DELETE` trên `/api/part-categories*` và `/api/inventory-items*`: Chỉ `MANAGER`, `ADMIN` (`403` với `SA`, `CUSTOMER`, `DESK STAFF`).
     - `GET /api/inventory/suppliers*`, `POST`/`PUT`/`PATCH`: Chỉ `MANAGER`, `ADMIN` (trùng MST trả `400`).
     - `GET`/`POST` `/api/inventory/receipts`, `POST /api/inventory/receipts/:id/post`, `POST /api/inventory/receipts/:id/cancel`: Chỉ `MANAGER`, `ADMIN`; kiểm chứng vòng đời `DRAFT` → `POSTED` (tăng tồn + Moving WAC) → `CANCELLED` (bắt buộc `cancelReason >= 3` ký tự, hoàn tác tồn & WAC).

2. **[`src/backend/tests/integration/manager/reports-api.spec.ts`](../../../src/backend/tests/integration/manager/reports-api.spec.ts) (`~10` tests — `UC-54`, `UC-86`)**
   - **Phân tách rõ v1 và v2 ([`app.ts`](../../../src/backend/src/app.ts#L181-L182), [`report.routes.ts`](../../../src/backend/src/routes/report.routes.ts), [`report-v2.routes.ts`](../../../src/backend/src/routes/report-v2.routes.ts)):**
     - **Reports v1 (`/api/reports/*`):** `GET /api/reports/operational` & `GET /api/reports/warranty` — kiểm tra `requirePermissions('analytics.report.view')` (`403` với non-Manager/Advisor/Customer), `400` khi `startDate > endDate`.
     - **Reports v2 (`/api/v2/reports/*`):** Kiểm chứng `GET /api/v2/reports/executive`, `/financial`, `/services`, `/inventory`, `/workshop`, `/workforce`, `/quality`, `/warranty` theo từng permission domain (`analytics.report.financial.view`, `analytics.report.inventory.view`, `analytics.report.operations.view`, `analytics.report.workforce.view`), kiểm tra khoảng ngày > 366 ngày (`400`) và ẩn dữ liệu mật ở `/warranty`.
     - **Export v2:** `GET /api/v2/reports/export`, `POST /api/v2/reports/export-jobs`, `GET /api/v2/reports/export-jobs/:jobId`, `GET /api/v2/reports/export-jobs/:jobId/download` — kiểm tra cặp quyền `view + export`, mã `410` khi job hết hạn và `X-Report-Row-Count`.

3. **[`src/backend/tests/integration/shared/warranty-api.spec.ts`](../../../src/backend/tests/integration/shared/warranty-api.spec.ts) (`~8` tests — `UC-81..UC-85`)**
   - **Route thực tế ([`warranty.routes.ts`](../../../src/backend/src/routes/warranty.routes.ts#L15-L37)):**
     - `GET /api/warranty/lookup` & `GET /api/warranty/vehicles/:vehicleId/eligibility` (`UC-81`): Khách hàng xem xe mình (`200`), chặn xem xe khách khác (`403`), trả đúng trạng thái còn hạn / quá hạn theo tháng.
     - `GET /api/warranty/vehicles/:vehicleId/history` (`UC-83`): Chỉ nhân viên nội bộ (`403` với `CUSTOMER`).
     - `POST /api/appointments` với `is_warranty=true` (`UC-82`): Cho phép khi còn hạn, `400` khi quá hạn hoặc thiếu `symptoms_description`.
     - `POST /api/intake` với `intakeType=WARRANTY` (`UC-83`): Thành công khi còn hạn hoặc kết hợp dịch vụ tính phí, chặn khi toàn bộ hạng mục gốc quá hạn.
     - Luồng `WorkOrder` + `Quotation` + `Invoice` bảo hành `0đ` và phiếu kết hợp `MIXED` (`UC-84`, `AC-84.2`, `UC-85`): tự động `PAID` & `FINANCIAL_CLEARED` khi tổng = `0đ`, giữ chờ thanh toán nếu có phần tính phí > `0đ`.

4. **Gia cố Backend API Integration cho các UC hiện mới chỉ có `AT-E2E-*` (`+6` tests — `UC-01`, `UC-08`, `UC-09`, `UC-31`, `UC-80`)**
   - **Phương tiện (`UC-08`, `UC-09`, `AC-08.2`, `AC-09.2`):** Thêm test cho `GET /api/vehicles`, `PUT /api/vehicles/:id`, `PATCH /api/vehicles/:id/restore` vào `customer-api.spec.ts` (hoặc `vehicle-api.spec.ts` riêng): cô lập xe theo `customer_id`, khóa biển số khi cập nhật, `403` khi thiếu quyền `crm.vehicle.*`.
   - **Hạng mục dịch vụ & Lịch sử khách hàng (`UC-31`, `AC-31.2`, `UC-80`):** Thêm test vào `work-order-api.spec.ts` cho `POST /api/work-orders/:id/services` (áp dụng 3 mô hình định giá, `409` khi thêm trùng dịch vụ) và `GET /api/work-orders/my-history` / `/:id` (chỉ trả phiếu `CLOSED` thuộc sở hữu khách hàng, `403` với nhân viên/khách khác).
   - **Public API (`UC-01`):** Kiểm tra `GET /api/public/categories`, `GET /api/public/services`, `GET /api/public/booking-config`, `GET /api/public/system-status`.

---

### Phase 3 (P3): Bổ sung Playwright E2E theo đúng phân quyền & Kích hoạt kiểm chứng toàn phần (`+9` E2E)

> **Lưu ý tránh trùng lặp và đúng phân quyền:** `AT-E2E-082` trong [`auth-rbac-dashboards.spec.ts`](../../../src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts#L777) đã kiểm thử workspace 3 tab `/inventory` + MWA, và `AT-E2E-083` trong [`internal-warranty.spec.ts`](../../../src/frontend/e2e/shared/internal-warranty.spec.ts#L44) đã kiểm thử tab Báo cáo bảo hành `/reports`. Đồng thời theo [`work-order.routes.ts`](../../../src/backend/src/routes/work-order.routes.ts#L116), `POST /api/work-orders/:id/close` chỉ cấp quyền `('SA', 'ADMIN')` (**Manager không có quyền đóng hồ sơ**).

1. **Tạo mới [`src/frontend/e2e/manager/manager-inventory-reports.spec.ts`](../../../src/frontend/e2e/manager/manager-inventory-reports.spec.ts) (`~7` tests — `UC-45..UC-54` phần chưa có E2E):**
   - `E2E-MGR-CAT-01`: Tạo, sửa, ngừng hoạt động và chặn xóa Danh mục phụ tùng (`/part-categories`) có phụ tùng con (`UC-45..48`).
   - `E2E-MGR-SKU-01`: Tạo mới SKU (kiểm tra chặn giá bán `<= 0`), lọc cảnh báo dưới mức an toàn và xem biến động Thẻ kho (`/inventory` — `UC-49..52`).
   - `E2E-MGR-SUP-01`: Thêm mới Nhà cung cấp (kiểm tra cảnh báo trùng MST) & ngừng hợp tác (`UC-51`).
   - `E2E-MGR-GR-01`: Lập phiếu nhập kho Lưu bản nháp, cảnh báo trực quan `Giá vốn >= Giá bán!` khi đơn giá nhập >= giá bán, Xác nhận & Ghi sổ và Hủy phiếu kèm lý do `>= 3` ký tự (`UC-53`).
   - `E2E-MGR-RPT-01`: Mở đủ 5 mục Báo cáo vận hành (`/v2/reports`), lọc khoảng ngày, kiểm tra phân trang tồn kho và tải Excel (`UC-54`).
   - `E2E-MGR-ERR-01`: Kiểm tra 4-state UI (Loading / Empty / Error + Retry) & responsive trên 4 viewports (`390`, `768`, `1024`, `1440`).
   - `E2E-MGR-RBAC-01`: Kiểm chứng giao diện Manager xem chi tiết Phiếu công việc ở chế độ chỉ đọc (không hiển thị/không thực hiện thao tác đóng hồ sơ trái quyền).

2. **Bổ sung test Đóng hồ sơ (`UC-43`) vào [`src/frontend/e2e/advisor/advisor-wo-execution.spec.ts`](../../../src/frontend/e2e/advisor/advisor-wo-execution.spec.ts) (`+2` tests):**
   - `E2E-SA-CLS-01`: Cố vấn dịch vụ (`SA`) kiểm tra đủ chốt chặn và Đóng hồ sơ Phiếu công việc vĩnh viễn tại màn hình chi tiết Work Order → chuyển chỉ đọc (`UC-43`).
   - `E2E-SA-CLS-02`: Chặn đóng hồ sơ khi chưa bàn giao xe hoặc còn công việc chưa hoàn thành / hóa đơn chưa thanh toán đủ.

3. **Kích hoạt & chạy kiểm chứng các suite đang chưa chạy tại local:**
   ```powershell
   # 1. Cài dependencies và chạy kiểm thử hạ tầng AWS CDK (6 tests)
   cd infra
   npm ci
   npm test

   # 2. Chạy kiểm thử toàn bộ Backend kèm thống kê code coverage (sau Phase 0-2)
   cd ../src/backend
   npx vitest run --coverage

   # 3. Chạy kiểm thử Frontend Unit (35 tests) & Playwright E2E (108+ tests, yêu cầu khởi động :3000 & :3001)
   cd ../frontend
   npm run test:unit
   npm run test:e2e
   ```

---

## 3. ĐỊNH NGHĨA HOÀN THÀNH (DEFINITION OF DONE) TRƯỚC KHI VIẾT BÁO CÁO ĐỘ PHỦ

- [ ] **0 test case FAIL** trên toàn bộ Backend (`npm test`), Frontend Unit (`npm run test:unit`), Infra (`npm test`) và Playwright E2E (`npm run test:e2e`). *(Hiện trạng 2026-12-09: Backend `787/787` Pass, Frontend Unit `35/35` Pass, Infra `6/6` Pass; Playwright E2E đạt `90/108` Pass — còn `18` ca pre-existing Fail do lệch selector UI cũ).*
- [x] Toàn bộ **88/88** Use Case & `NFR-SYS` trong [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) đều có **cả Manual (`355` Excel / `359` `.md`) lẫn Automated (`>= 1` `AT-*`)** (`0` mục chỉ có Manual, `0` mục chỉ có Auto).
- [x] Không còn Use Case nào thiếu tầng kiểm thử API/nghiệp vụ cốt lõi (đặc biệt nhóm Manager Kho/Báo cáo, Bảo hành và Work Order `UC-32`, `UC-35`).
- [x] Cập nhật lại [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) và [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) sau khi triển khai code test (`COVERAGE_REPORT_TEMPLATE.md` sẵn sàng để điền khi chốt báo cáo độ phủ).
