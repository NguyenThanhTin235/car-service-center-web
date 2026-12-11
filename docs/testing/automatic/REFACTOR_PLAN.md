# KẾ HOẠCH TÁI CẤU TRÚC HỆ THỐNG AUTOMATED TESTING
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

- **Ngày lập kế hoạch:** 2026-12-11
- **Nhánh tham chiếu:** `develop` (`6282fbde`)
- **Phạm vi:** Toàn bộ tầng kiểm thử tự động — Backend (`src/backend/tests`), Frontend Unit (`src/frontend/apps/*/tests/unit`), Frontend E2E (`src/frontend/e2e`), Infrastructure (`infra/test`) và bộ tài liệu kiểm thử (`docs/testing/`).
- **Tài liệu nguồn đối chiếu:** [`UseCase V2.md`](../../requirements/UseCase%20V2.md) (`UC-01` → `UC-87`), [`ACCEPTANCE_CRITERIA.md`](../ACCEPTANCE_CRITERIA.md), [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md), [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md).

---

## 1. Bảng Quyết định Đã Chốt (Settled Decision Log)

| Mã | Hạng mục | Quyết định đã thống nhất |
| :---: | :--- | :--- |
| **D1** | Phạm vi NFR / Security / Infra | Giữ nhóm NFR/Security/Infra cốt lõi (gắn `AC-10` / `NFR-SYS`) nhưng **tách riêng vào thư mục `nfr/`**; loại bỏ test trùng lặp hoặc chi tiết kỹ thuật nội bộ không gắn UC/AC. |
| **D2** | Quy ước Test ID | Chuẩn hóa theo tài liệu hiện tại (`AT-UT-xxx`, `AT-API-xxx`, `AT-FE-CUST-xxx`, `AT-FE-INT-xxx`, `AT-INFRA-xxx`, `AT-E2E-xxx`) và **gắn trực tiếp vào tên `it(...)`/`test(...)` trong code** kèm `[UC-XX]` / `[NFR-SYS]` để khớp 1-1 với tài liệu. |
| **D3** | Tầng Frontend E2E | Tinh gọn E2E theo luồng nghiệp vụ trọng yếu của UC (cắt các ca trùng lặp với Unit/API và các bài visual/redesign audit cũ); **sửa xanh 100%** các ca giữ lại. |
| **D4** | Cô lập dữ liệu (DB / Redis) | **Cô lập tuyệt đối**: `tests/unit/**` phải mock 100% Prisma/Redis/external + bổ sung `vitest.config.ts` & global setup guard chặn chạm DB thật; `tests/integration/**` cô lập hoàn toàn không làm bẩn DB dev. |
| **D5** | Cấu trúc & Test Pyramid | Gộp các file vụn (1–3 test/file) về chuẩn `{role\|nfr}/{module}.spec.ts`; phân tầng Test Pyramid rõ ràng (Unit = logic/rule, API = HTTP contract/RBAC/DTO, FE Unit = pure utils, E2E = luồng đầu cuối đa bước). |
| **D6** | Dọn & đồng bộ tài liệu `.md` | Giữ & cập nhật bộ tài liệu sống (7 file chính), dọn/gộp 8 file plan/spec cũ đã lỗi thời trong `docs/testing/`. |

---

## 2. Kết quả Rà soát Hiện trạng (Audit Findings)

Tổng quy mô hiện tại trên nhánh `develop`: **80 file test** (`63` Backend, `2` FE Unit, `14` Playwright E2E, `1` Infra CDK) — **925+ block test** (`791` Backend, `35` FE Unit, `108` E2E, `6` Infra).

### 2.1. 5 Vấn đề cấu trúc nghiêm trọng đã phát hiện
1. **Rò rỉ DB thật trong Unit Test (Critical):**
   - `src/backend/` **chưa có `vitest.config.ts`** và chưa có global mock guard.
   - Có **12 file** Backend không `vi.mock` Prisma ở cấp module (chỉ `vi.spyOn` từng hàm), tiêu biểu là [`inventory-management.spec.ts`](../../../src/backend/tests/unit/manager/inventory-management.spec.ts) đã từng ghi nhầm bản ghi thật vào MySQL khi chạy test.
2. **Đứt gãy truy vết giữa Code ↔ Tài liệu:**
   - Code hiện không có mã `AT-*` mà dùng nhiều kiểu tiền tố tự phát (`ADM-SYSCAT-API-01`, `ITEM-CRT-03`, `WRT-API-08`, hoặc không có mã).
   - File [`payment-security.spec.ts`](../../../src/backend/tests/unit/staff/payment-security.spec.ts) (`4` test) đang có trong code (`791` tests) nhưng **chưa được liệt kê** trong [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) (vẫn ghi `62` file / `787` tests).
3. **18/108 ca Playwright E2E đang Fail & chứa nhiều test ngoài phạm vi UC:**
   - [`auth-rbac-dashboards.spec.ts`](../../../src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts) (`5` fail): chứa `AUDIT-01..05` (*Visual Taste & Viewport Audit*) và `SaaS Dashboard Redesign E2E` (*Bento Grid, Wave Chart, Harmonic Sidebar Tone Switcher*) — kiểm tra giao diện redesign cũ thay vì luồng UC; ca `AT-E2E-082` trùng hẳn với [`manager-inventory-reports.spec.ts`](../../../src/frontend/e2e/manager/manager-inventory-reports.spec.ts).
   - [`internal-warranty.spec.ts`](../../../src/frontend/e2e/shared/internal-warranty.spec.ts) (`2` fail): `AT-E2E-083` test tab v1 cũ đã bị thay thế bởi `AT-E2E-106`; `AT-E2E-085` chỉ là responsive 4-viewport check.
   - 11 ca fail còn lại nằm rải rác ở `admin-dashboard-config.spec.ts` (`3`), `customer-ai-chat.spec.ts` (`3`), `customer-portal-core.spec.ts` (`2`), `staff-intake-billing.spec.ts` (`1`), `staff-reception.spec.ts` (`2`) do lệch selector/route sau các đợt nâng cấp UI.
4. **Phân mảnh file & trùng lặp tầng kiểm thử:**
   - Nhiều file Backend Unit chỉ có **1–4 test**: `executive-retention-v2.spec.ts` (`1`), `report-export-v2.spec.ts` (`1`), `inventory-availability.spec.ts` (`2`), `auth-cache-idempotency.spec.ts` (`2`), `auth-lockout.spec.ts` (`2`), `vehicle-service.spec.ts` (`3`), `auth-verify-otp.spec.ts` (`3`), `report-analytics-v2.spec.ts` (`4`), `report-export-jobs-v2.spec.ts` (`4`).
   - `UC-87` (AI Chatbot) và `UC-34` (AI gợi ý việc) có tới `47` test adversarial/rag-hardening (`ai-chat-adversarial.spec.ts` `26` + `ai-rag-hardening.spec.ts` `21`) có nhiều biến thể prompt trùng ý định kiểm thử.
5. **Tài liệu kiểm thử phình to & chồng chéo:**
   - `docs/testing/` đang có **17 file `.md`** (chưa kể 10 file `manual/TC_*.md`), trong đó 8 file là kế hoạch/spec tạm từ các phase cũ.

---

## 3. Phân loại Chi tiết: Giữ / Gộp / Cắt bỏ / Bổ sung

### 3.1. Nhóm CẮT BỎ (Loại bỏ test ngoài UC / lỗi thời / trùng lặp)
| Tầng | File / Nhóm test | Lý do cắt bỏ |
| :--- | :--- | :--- |
| **E2E** | `auth-rbac-dashboards.spec.ts`: `AUDIT-01..05` (`AT-E2E-073..077`) & `SaaS Redesign 1..5` (`AT-E2E-078..082`) | Visual/Taste/Bento/Sidebar audit ngoài phạm vi UC (`AT-E2E-082` trùng `manager-inventory-reports.spec.ts`). Thay bằng các ca E2E gọn cho `UC-44` (Dashboard theo vai trò) & `UC-03` (RBAC guard). |
| **E2E** | `internal-warranty.spec.ts`: `AT-E2E-083` (tab v1 cũ) & `AT-E2E-085` (4-viewport layout) | `AT-E2E-083` đã được thay bởi `AT-E2E-106`; `AT-E2E-085` là visual layout audit ngoài UC. |
| **E2E** | Các assertion "4-viewport CSS overflow audit" nhúng lẫn trong E2E nghiệp vụ (`AT-E2E-087, 090, 093, 095, 098`) | Tách khỏi test nghiệp vụ để E2E chỉ assert hành vi UC, tránh fail giả khi chỉnh CSS. |
| **BE Unit** | Các biến thể prompt trùng lặp trong `ai-chat-adversarial.spec.ts` (26 → giữ ~12 ca đại diện) & `ai-rag-hardening.spec.ts` (21 → giữ ~10 ca đại diện) | Giữ đủ nhóm tấn công/fallback trong `AC-87.2` & `AC-34.1` (Prompt Injection, IDOR, XSS, rate-limit, Zero-500 fallback), bỏ các biến thể câu chữ lặp lại. |

### 3.2. Nhóm GỘP & TÁCH THƯ MỤC (Chuẩn hóa Cấu trúc)
**Backend (`src/backend/tests/`):**
- **Tách riêng `nfr/` (theo D1):**
  - `unit/nfr/audit-monitoring.spec.ts` *(chuyển từ `unit/admin/`)*
  - `unit/nfr/platform-infra-utils.spec.ts` *(tách phần infra/health/S3/SES/CORS từ `platform-utils-jobs.spec.ts`)*
  - `unit/nfr/security-resilience.spec.ts` *(gộp `auth-lockout` + `auth-cache-idempotency` + `payment-security`)*
  - `integration/nfr/audit-log-api.spec.ts`, `monitoring-api.spec.ts`, `rbac-hardening-api.spec.ts`
- **Gộp file vụn theo phân hệ UC (theo D5):**
  - `unit/manager/operational-reports.spec.ts` ← gộp 5 file (`operational-reports-v2`, `executive-retention-v2`, `report-analytics-v2`, `report-export-v2`, `report-export-jobs-v2`) cho `UC-54`.
  - `unit/manager/inventory.spec.ts` ← gộp `inventory-management` + `inventory-availability` cho `UC-45..UC-53`.
  - `unit/shared/auth-lifecycle.spec.ts` ← gộp `auth-jwt-refresh` + `auth-verify-otp` + `auth-helpers-middleware` + `auth-profile-controller` cho `UC-02..UC-06`.
  - Tách 3 test `UC-79` (Auto Reminder Job) từ `platform-utils-jobs.spec.ts` sang `unit/staff/appointment-service.spec.ts` (cùng nhóm lịch hẹn).

**Frontend (`src/frontend/`) & Hạ tầng (`infra/`):**
- Giữ `apps/customer-web/tests/unit/*.test.ts` & `apps/internal-web/tests/unit/*.test.ts` cho pure utils/state logic (chạy bằng `node --test`, không thêm package).
- Giữ `e2e/{admin,advisor,customer,manager,staff,shared}/` cho luồng nghiệp vụ đầu cuối trọng yếu theo vai trò.
- Giữ `infra/test/infra.test.ts` gắn nhãn `[NFR-SYS]` (`AC-NFR.1`).

### 3.3. Nhóm BỔ SUNG (Lấp các lỗ hổng nghiệp vụ UC đang mỏng)
| UC | Khoảng trống phát hiện | Test cần bổ sung |
| :--- | :--- | :--- |
| **UC-04** (Đăng xuất) | Thiếu tầng Integration API (`POST /api/auth/logout` thu hồi token + chặn dùng lại token) | +2 `AT-API` trong `integration/shared/auth-rbac-api.spec.ts` |
| **UC-07, UC-10** (Thêm/Xóa xe KH) | `UC-07` thiếu API test; `UC-10` thiếu API test xóa cứng/xóa mềm/chặn xóa khi có WO mở | +4 `AT-API` trong `integration/customer/vehicle-public-api.spec.ts` |
| **UC-13** (KH dời lịch hẹn) | Thiếu Unit test chặn KH tự dời khi lịch đã `CONFIRMED` hoặc trùng ngày | +2 `AT-UT` trong `unit/staff/appointment-service.spec.ts` |
| **UC-22, UC-24, UC-25** (QL khách hàng) | Mỏng ở API layer (chỉ 1 test/UC), thiếu kiểm tra chặn trùng SĐT/biển số & chặn xóa mềm khi còn WO/Invoice mở | +4 `AT-API` trong `integration/staff/customer-api.spec.ts` |
| **UC-39, UC-41** (Sửa & Hủy báo giá) | `UC-39` chỉ có 1 Unit test (thiếu API); `UC-41` thiếu Unit test state-guard chặn hủy sau `APPROVED` | +2 `AT-API` trong `integration/advisor/quotation-api.spec.ts` & +2 `AT-UT` trong `unit/advisor/work-order-workflow.spec.ts` |
| **UC-80** (Sổ bảo dưỡng 4 phần) | Thiếu Unit test tổng hợp dữ liệu 4 phần cho phiếu đã `CLOSED` | +2 `AT-UT` trong `unit/customer/vehicle-service.spec.ts` |
| **FE Internal Unit** | Chỉ có 7 test; thiếu pure logic tính chiết khấu/tổng tiền báo giá & kiểm tra trạng thái bảo hành | +5 `AT-FE-INT` trong `apps/internal-web/tests/unit/internal.unit.test.ts` |

---

## 4. Chuẩn hóa Quy ước Viết Test & Truy vết (Conventions)

1. **Quy ước đặt tên bắt buộc trong code (Single Source of Truth):**
   - `describe`: `describe('[UC-49] InventoryService — Tạo mới phụ tùng', ...)` (hoặc `[NFR-SYS]`).
   - `it` / `test`: bắt đầu bằng **mã cố định + mã UC**:
     ```ts
     it('[AT-UT-120][UC-49] Chặn tạo phụ tùng khi giá bán <= 0', async () => { ... });
     it('[AT-API-045][UC-04] POST /api/auth/logout thu hồi refresh token và trả 401 khi tái sử dụng', async () => { ... });
     test('[AT-E2E-012][UC-21] Lễ tân tiếp nhận xe có lịch hẹn đã xác nhận vào hàng đợi', async ({ page }) => { ... });
     ```
2. **Script kiểm tra & đồng bộ tự động (Node.js thuần — không cài thêm package):**
   - Tạo `scripts/sync-test-docs.mjs` (hoặc đặt tại `.agents/scripts/sync-test-docs.mjs`) để:
     - Quét toàn bộ file test, validate **không trùng ID**, **mọi `it`/`test` đều có `[AT-*-XXX][UC-XX|NFR-SYS]`**.
     - Tự động sinh bảng danh mục trong `docs/testing/automatic/AUTOMATED_TEST_CASES.md` và cập nhật cột `AT-*` trong `docs/testing/TRACEABILITY_MATRIX.md` — chấm dứt tình trạng lệch số dòng/mã.
3. **Cô lập DB/Redis bắt buộc (`src/backend/vitest.config.ts` + `tests/setup/unit-guard.ts`):**
   - Mọi test trong `tests/unit/**` chạy qua `setupFiles` chặn mọi lệnh gọi thật tới `prisma.$connect` / `prisma.$queryRaw` / `prisma.$executeRaw` chưa được mock (ném lỗi ngay nếu quên mock).
   - `tests/integration/**` cô lập hoàn toàn, không ghi dữ liệu rác xuống DB dev.

---

## 5. Lộ trình Thực thi theo Vertical Tickets (`/to-tickets`)

| Ticket | Tên công việc | Phụ thuộc | Xác minh hoàn tất (Verification Command) |
| :---: | :--- | :---: | :--- |
| **T1** | **Hạ tầng cô lập & Guard Backend**: Tạo `src/backend/vitest.config.ts`, `tests/setup/unit-guard.ts`, vá toàn bộ 12 file backend đang thiếu mock Prisma cấp module để 0% chạm DB thật. | — | `cd src/backend; npm test` (Exit 0, 0 truy vấn DB thật) |
| **T2** | **Tái cấu trúc & Tinh gọn Backend Unit + Tách `nfr/`**: Gộp các file vụn (Manager Reports, Inventory, Auth), tách `unit/nfr/`, tinh gọn biến thể trùng lặp AI adversarial/RAG, bổ sung test thiếu (`UC-13, UC-41, UC-80`). | `T1` | `cd src/backend; npm run test:unit` (Exit 0) |
| **T3** | **Tái cấu trúc Backend Integration API + Tách `integration/nfr/`**: Chuyển 3 file NFR vào `integration/nfr/`, bổ sung test thiếu (`UC-04, UC-07, UC-10, UC-22, UC-24, UC-25, UC-39`). | `T1` | `cd src/backend; npm run test:integration` (Exit 0) |
| **T4** | **Chuẩn hóa Frontend Unit & Tinh gọn + Sửa xanh 100% Playwright E2E**: Bổ sung pure unit tests cho `internal-web`; cắt bỏ visual/redesign audit ngoài UC (`auth-rbac-dashboards`, `internal-warranty`); sửa toàn bộ các ca E2E fail còn lại về **100% Pass**. | — | `cd src/frontend; npm run test:unit` & `npm run test:e2e` (Exit 0, 0 fail) |
| **T5** | **Gắn mã `[AT-*-XXX][UC-XX]` 1-1 trong Code & Script đồng bộ**: Gắn chuẩn tag cho toàn bộ file test Backend/FE/Infra; viết script Node.js kiểm tra tính duy nhất & tự sinh bảng cho docs. | `T2, T3, T4` | `node .agents/scripts/sync-test-docs.mjs --check` (0 lỗi, 0 trùng ID) + re-run toàn bộ test |
| **T6** | **Cập nhật & Dọn dẹp Tài liệu `docs/testing/`**: Chạy lại V8 coverage thật (`vitest --coverage`, `node --test --experimental-test-coverage`), cập nhật 7 file tài liệu sống (`TRACEABILITY_MATRIX.md`, `COVERAGE_REPORT_TEMPLATE.md`, `AUTOMATED_TEST_CASES.md`, `AUTOMATED_TESTING_DOCS.md`, `TestPlan.md`, `testingReport.md`, `ACCEPTANCE_CRITERIA.md`) và xóa 8 file plan/spec lỗi thời. | `T5` | Kiểm tra `git status`, đối chiếu số liệu 100% khớp terminal output thật + `npm run build` cả BE & FE |

---

## 6. Danh sách Dọn dẹp Tài liệu `docs/testing/` (Ticket T6)

- **Giữ & đồng bộ số liệu thật (7 file):**
  - [`TestPlan.md`](../TestPlan.md)
  - [`ACCEPTANCE_CRITERIA.md`](../ACCEPTANCE_CRITERIA.md)
  - [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md)
  - [`COVERAGE_REPORT_TEMPLATE.md`](../COVERAGE_REPORT_TEMPLATE.md)
  - [`testingReport.md`](../testingReport.md)
  - [`AUTOMATED_TESTING_DOCS.md`](./AUTOMATED_TESTING_DOCS.md)
  - [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md)
- **Xóa các file kế hoạch/spec tạm đã lỗi thời (8 file):**
  - `RemainingTestCase.md`, `TEST_CHECKLIST.md`, `TestPlanTemplate.md`
  - `automatic/AUTOMATED_TESTING_PLAN.md`, `automatic/AUTOMATED_TEST_EXPANSION_PLAN.md`
  - `automatic/SPEC-ADMIN-PORTAL-AUTOMATED-TESTING.md`, `automatic/SPEC-SA-PORTAL-AUTOMATED-TESTING.md`, `automatic/SPEC-STAFF-PORTAL-AUTOMATED-TESTING.md`
