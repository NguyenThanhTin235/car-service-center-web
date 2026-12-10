# DANH MỤC KỊCH BẢN KIỂM THỬ TỰ ĐỘNG (AUTOMATED TEST CASES)
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

- **Ngày trích xuất:** 2026-12-09 (cập nhật sau Phase 0–3 Expansion)
- **Nguồn dữ liệu:** Trích xuất trực tiếp từ mã nguồn kiểm thử tự động hiện hành (`src/backend/tests`, `src/frontend/apps/*/tests/unit`, `infra/test`, `src/frontend/e2e`).
- **Tổng quy mô:** **79 file test** | **921 block `it`/`test`** | **936 kịch bản thực thi** (đã bung các biến thể từ `it.each`).
- **Kết quả kiểm chứng thực thi (2026-12-09):**
  - **Backend (`npx vitest run` — Vitest):** `787 Pass / 0 Fail / 787 Total` (`62/62` files pass — gồm `529` Unit + `258` Integration; đã xử lý dứt điểm `21` lỗi cũ từ Phase 0).
  - **Frontend Unit (`npm run test:unit` — Node Test Runner):** `35 Pass / 0 Fail / 35 Total` (`2/2` files pass: Customer `28` + Internal `7`).
  - **Infrastructure Unit (`npm test` trong `infra/` — Vitest + AWS CDK):** `6 Pass / 0 Fail / 6 Total` (`1/1` file pass).
  - **Frontend E2E (`npm run test:e2e` — Playwright Chromium):** `90 Pass / 18 Fail / 108 Total` (`7/14` files pass hoàn toàn; `7` files pre-existing có `18` ca fail do lệch UI/route sau các đợt nâng cấp trước đó — toàn bộ `21` ca Admin Catalogs/Jobs, Advisor WO & Manager Inventory/Reports mới đều Pass `21/21`).

---

## TỔNG QUAN PHÂN BỔ THEO CẤP ĐỘ KIỂM THỬ

| Cấp độ kiểm thử | Số file | Số block `it`/`test` | Tổng kịch bản (gồm `it.each`) | Pass | Fail | Chưa chạy |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. Backend Unit Tests (Vitest) | 39 | 516 | 529 | 529 | 0 | 0 |
| 2A. Frontend Unit Tests — Customer Web (Node Test Runner) | 1 | 28 | 28 | 28 | 0 | 0 |
| 2B. Frontend Unit Tests — Internal Web (Node Test Runner) | 1 | 7 | 7 | 7 | 0 | 0 |
| 3. Infrastructure Unit Tests (Vitest + AWS CDK) | 1 | 6 | 6 | 6 | 0 | 0 |
| 4. Backend Integration / API Tests (Vitest + Supertest) | 23 | 256 | 258 | 258 | 0 | 0 |
| 5. Frontend E2E Tests (Playwright Chromium) | 14 | 108 | 108 | 90 | 18 | 0 |
| **TỔNG CỘNG** | **79** | **921** | **936** | **918** | **18** | **0** |

## DANH SÁCH FILE TEST THEO VAI TRÒ & PHÂN HỆ

| # | Cấp độ | Vai trò / Phạm vi | File test | Công cụ | Block | Tổng case | Kết quả (2026-12-09) |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Backend Unit | Admin | [`src/backend/tests/unit/admin/audit-monitoring.spec.ts`](../../../src/backend/tests/unit/admin/audit-monitoring.spec.ts) | Vitest | 15 | 15 | Pass (15/15) |
| 2 | Backend Unit | Admin | [`src/backend/tests/unit/admin/employee-service.spec.ts`](../../../src/backend/tests/unit/admin/employee-service.spec.ts) | Vitest | 25 | 25 | Pass (25/25) |
| 3 | Backend Unit | Admin | [`src/backend/tests/unit/admin/job-types-catalogs.spec.ts`](../../../src/backend/tests/unit/admin/job-types-catalogs.spec.ts) | Vitest | 23 | 23 | Pass (23/23) |
| 4 | Backend Unit | Admin | [`src/backend/tests/unit/admin/rbac-validators.spec.ts`](../../../src/backend/tests/unit/admin/rbac-validators.spec.ts) | Vitest | 21 | 21 | Pass (21/21) |
| 5 | Backend Unit | Admin | [`src/backend/tests/unit/admin/service-catalog.spec.ts`](../../../src/backend/tests/unit/admin/service-catalog.spec.ts) | Vitest | 25 | 25 | Pass (25/25) |
| 6 | Backend Unit | Admin | [`src/backend/tests/unit/admin/system-booking-config.spec.ts`](../../../src/backend/tests/unit/admin/system-booking-config.spec.ts) | Vitest | 9 | 9 | Pass (9/9) |
| 7 | Backend Unit | Admin | [`src/backend/tests/unit/admin/user-service.spec.ts`](../../../src/backend/tests/unit/admin/user-service.spec.ts) | Vitest | 9 | 13 | Pass (13/13) |
| 8 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/ai-rag-hardening.spec.ts`](../../../src/backend/tests/unit/advisor/ai-rag-hardening.spec.ts) | Vitest | 21 | 21 | Pass (21/21) |
| 9 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/check-in-inspection.spec.ts`](../../../src/backend/tests/unit/advisor/check-in-inspection.spec.ts) | Vitest | 13 | 13 | Pass (13/13) |
| 10 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/handover-release.spec.ts`](../../../src/backend/tests/unit/advisor/handover-release.spec.ts) | Vitest | 9 | 9 | Pass (9/9) |
| 11 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/warranty-eligibility.spec.ts`](../../../src/backend/tests/unit/advisor/warranty-eligibility.spec.ts) | Vitest | 9 | 9 | Pass (9/9) |
| 12 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/warranty-work-order-billing.spec.ts`](../../../src/backend/tests/unit/advisor/warranty-work-order-billing.spec.ts) | Vitest | 14 | 14 | Pass (14/14) |
| 13 | Backend Unit | Service Advisor (SA) | [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) | Vitest | 40 | 40 | Pass (40/40) |
| 14 | Backend Unit | Customer | [`src/backend/tests/unit/customer/ai-chat-adversarial.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-adversarial.spec.ts) | Vitest | 26 | 26 | Pass (26/26) |
| 15 | Backend Unit | Customer | [`src/backend/tests/unit/customer/ai-chat-booking-middlewares.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-booking-middlewares.spec.ts) | Vitest | 14 | 14 | Pass (14/14) |
| 16 | Backend Unit | Customer | [`src/backend/tests/unit/customer/ai-chat-core.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-core.spec.ts) | Vitest | 20 | 20 | Pass (20/20) |
| 17 | Backend Unit | Customer | [`src/backend/tests/unit/customer/vehicle-service.spec.ts`](../../../src/backend/tests/unit/customer/vehicle-service.spec.ts) | Vitest | 3 | 3 | Pass (3/3) |
| 18 | Backend Unit | Manager | [`src/backend/tests/unit/manager/executive-retention-v2.spec.ts`](../../../src/backend/tests/unit/manager/executive-retention-v2.spec.ts) | Vitest | 1 | 1 | Pass (1/1) |
| 19 | Backend Unit | Manager | [`src/backend/tests/unit/manager/inventory-availability.spec.ts`](../../../src/backend/tests/unit/manager/inventory-availability.spec.ts) | Vitest | 2 | 2 | Pass (2/2) |
| 20 | Backend Unit | Manager | [`src/backend/tests/unit/manager/inventory-management.spec.ts`](../../../src/backend/tests/unit/manager/inventory-management.spec.ts) | Vitest | 36 | 36 | Pass (36/36) |
| 21 | Backend Unit | Manager | [`src/backend/tests/unit/manager/operational-reports-v2.spec.ts`](../../../src/backend/tests/unit/manager/operational-reports-v2.spec.ts) | Vitest | 20 | 20 | Pass (20/20) |
| 22 | Backend Unit | Manager | [`src/backend/tests/unit/manager/report-analytics-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-analytics-v2.spec.ts) | Vitest | 4 | 5 | Pass (5/5) |
| 23 | Backend Unit | Manager | [`src/backend/tests/unit/manager/report-export-jobs-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-export-jobs-v2.spec.ts) | Vitest | 4 | 4 | Pass (4/4) |
| 24 | Backend Unit | Manager | [`src/backend/tests/unit/manager/report-export-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-export-v2.spec.ts) | Vitest | 1 | 1 | Pass (1/1) |
| 25 | Backend Unit | Manager | [`src/backend/tests/unit/manager/warranty-report.spec.ts`](../../../src/backend/tests/unit/manager/warranty-report.spec.ts) | Vitest | 12 | 12 | Pass (12/12) |
| 26 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-cache-idempotency.spec.ts`](../../../src/backend/tests/unit/shared/auth-cache-idempotency.spec.ts) | Vitest | 2 | 2 | Pass (2/2) |
| 27 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-helpers-middleware.spec.ts`](../../../src/backend/tests/unit/shared/auth-helpers-middleware.spec.ts) | Vitest | 13 | 19 | Pass (19/19) |
| 28 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-jwt-refresh.spec.ts`](../../../src/backend/tests/unit/shared/auth-jwt-refresh.spec.ts) | Vitest | 4 | 4 | Pass (4/4) |
| 29 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-lockout.spec.ts`](../../../src/backend/tests/unit/shared/auth-lockout.spec.ts) | Vitest | 2 | 2 | Pass (2/2) |
| 30 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-profile-controller.spec.ts`](../../../src/backend/tests/unit/shared/auth-profile-controller.spec.ts) | Vitest | 9 | 9 | Pass (9/9) |
| 31 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/auth-verify-otp.spec.ts`](../../../src/backend/tests/unit/shared/auth-verify-otp.spec.ts) | Vitest | 3 | 3 | Pass (3/3) |
| 32 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/notification-service.spec.ts`](../../../src/backend/tests/unit/shared/notification-service.spec.ts) | Vitest | 8 | 8 | Pass (8/8) |
| 33 | Backend Unit | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/unit/shared/platform-utils-jobs.spec.ts`](../../../src/backend/tests/unit/shared/platform-utils-jobs.spec.ts) | Vitest | 21 | 21 | Pass (21/21) |
| 34 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/appointment-service.spec.ts`](../../../src/backend/tests/unit/staff/appointment-service.spec.ts) | Vitest | 14 | 16 | Pass (16/16) |
| 35 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/billing-invoice.spec.ts`](../../../src/backend/tests/unit/staff/billing-invoice.spec.ts) | Vitest | 21 | 21 | Pass (21/21) |
| 36 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/billing-pricing-sepay.spec.ts`](../../../src/backend/tests/unit/staff/billing-pricing-sepay.spec.ts) | Vitest | 12 | 12 | Pass (12/12) |
| 37 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/customer-service.spec.ts`](../../../src/backend/tests/unit/staff/customer-service.spec.ts) | Vitest | 10 | 10 | Pass (10/10) |
| 38 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/intake-service.spec.ts`](../../../src/backend/tests/unit/staff/intake-service.spec.ts) | Vitest | 6 | 6 | Pass (6/6) |
| 39 | Backend Unit | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/unit/staff/warranty-intake.spec.ts`](../../../src/backend/tests/unit/staff/warranty-intake.spec.ts) | Vitest | 15 | 15 | Pass (15/15) |
| 40 | Frontend Unit (Customer) | Customer | [`src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts`](../../../src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts) | Node Test Runner | 28 | 28 | Pass (28/28) |
| 41 | Frontend Unit (Internal) | Internal Web Shared | [`src/frontend/apps/internal-web/tests/unit/internal.unit.test.ts`](../../../src/frontend/apps/internal-web/tests/unit/internal.unit.test.ts) | Node Test Runner | 7 | 7 | Pass (7/7) |
| 42 | Infrastructure Unit | AWS CDK Infrastructure | [`infra/test/infra.test.ts`](../../../infra/test/infra.test.ts) | Vitest + AWS CDK | 6 | 6 | Pass (6/6) |
| 43 | Backend Integration | Admin | [`src/backend/tests/integration/admin/audit-log-api.spec.ts`](../../../src/backend/tests/integration/admin/audit-log-api.spec.ts) | Vitest + Supertest | 6 | 6 | Pass (6/6) |
| 44 | Backend Integration | Admin | [`src/backend/tests/integration/admin/job-types-catalogs-employees-api.spec.ts`](../../../src/backend/tests/integration/admin/job-types-catalogs-employees-api.spec.ts) | Vitest + Supertest | 43 | 43 | Pass (43/43) |
| 45 | Backend Integration | Admin | [`src/backend/tests/integration/admin/monitoring-api.spec.ts`](../../../src/backend/tests/integration/admin/monitoring-api.spec.ts) | Vitest + Supertest | 5 | 5 | Pass (5/5) |
| 46 | Backend Integration | Admin | [`src/backend/tests/integration/admin/service-catalog-api.spec.ts`](../../../src/backend/tests/integration/admin/service-catalog-api.spec.ts) | Vitest + Supertest | 22 | 22 | Pass (22/22) |
| 47 | Backend Integration | Admin | [`src/backend/tests/integration/admin/system-config-maintenance-api.spec.ts`](../../../src/backend/tests/integration/admin/system-config-maintenance-api.spec.ts) | Vitest + Supertest | 3 | 3 | Pass (3/3) |
| 48 | Backend Integration | Admin | [`src/backend/tests/integration/admin/user-api.spec.ts`](../../../src/backend/tests/integration/admin/user-api.spec.ts) | Vitest + Supertest | 12 | 12 | Pass (12/12) |
| 49 | Backend Integration | Service Advisor (SA) | [`src/backend/tests/integration/advisor/advisor-portal-api.spec.ts`](../../../src/backend/tests/integration/advisor/advisor-portal-api.spec.ts) | Vitest + Supertest | 8 | 8 | Pass (8/8) |
| 50 | Backend Integration | Service Advisor (SA) | [`src/backend/tests/integration/advisor/ai-job-api.spec.ts`](../../../src/backend/tests/integration/advisor/ai-job-api.spec.ts) | Vitest + Supertest | 5 | 5 | Pass (5/5) |
| 51 | Backend Integration | Service Advisor (SA) | [`src/backend/tests/integration/advisor/quotation-api.spec.ts`](../../../src/backend/tests/integration/advisor/quotation-api.spec.ts) | Vitest + Supertest | 8 | 8 | Pass (8/8) |
| 52 | Backend Integration | Service Advisor (SA) | [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts) | Vitest + Supertest | 15 | 15 | Pass (15/15) |
| 53 | Backend Integration | Customer | [`src/backend/tests/integration/customer/ai-chat-api.spec.ts`](../../../src/backend/tests/integration/customer/ai-chat-api.spec.ts) | Vitest + Supertest | 7 | 7 | Pass (7/7) |
| 54 | Backend Integration | Customer | [`src/backend/tests/integration/customer/vehicle-public-api.spec.ts`](../../../src/backend/tests/integration/customer/vehicle-public-api.spec.ts) | Vitest + Supertest | 4 | 4 | Pass (4/4) |
| 55 | Backend Integration | Manager | [`src/backend/tests/integration/manager/inventory-api.spec.ts`](../../../src/backend/tests/integration/manager/inventory-api.spec.ts) | Vitest + Supertest | 14 | 14 | Pass (14/14) |
| 56 | Backend Integration | Manager | [`src/backend/tests/integration/manager/reports-api.spec.ts`](../../../src/backend/tests/integration/manager/reports-api.spec.ts) | Vitest + Supertest | 10 | 10 | Pass (10/10) |
| 57 | Backend Integration | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/integration/shared/auth-rbac-api.spec.ts`](../../../src/backend/tests/integration/shared/auth-rbac-api.spec.ts) | Vitest + Supertest | 9 | 9 | Pass (9/9) |
| 58 | Backend Integration | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/integration/shared/dashboard-api.spec.ts`](../../../src/backend/tests/integration/shared/dashboard-api.spec.ts) | Vitest + Supertest | 11 | 13 | Pass (13/13) |
| 59 | Backend Integration | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/integration/shared/notification-api.spec.ts`](../../../src/backend/tests/integration/shared/notification-api.spec.ts) | Vitest + Supertest | 11 | 11 | Pass (11/11) |
| 60 | Backend Integration | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/integration/shared/rbac-hardening-api.spec.ts`](../../../src/backend/tests/integration/shared/rbac-hardening-api.spec.ts) | Vitest + Supertest | 5 | 5 | Pass (5/5) |
| 61 | Backend Integration | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/backend/tests/integration/shared/warranty-api.spec.ts`](../../../src/backend/tests/integration/shared/warranty-api.spec.ts) | Vitest + Supertest | 8 | 8 | Pass (8/8) |
| 62 | Backend Integration | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/integration/staff/appointment-api.spec.ts`](../../../src/backend/tests/integration/staff/appointment-api.spec.ts) | Vitest + Supertest | 14 | 14 | Pass (14/14) |
| 63 | Backend Integration | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/integration/staff/customer-api.spec.ts`](../../../src/backend/tests/integration/staff/customer-api.spec.ts) | Vitest + Supertest | 5 | 5 | Pass (5/5) |
| 64 | Backend Integration | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/integration/staff/intake-api.spec.ts`](../../../src/backend/tests/integration/staff/intake-api.spec.ts) | Vitest + Supertest | 9 | 9 | Pass (9/9) |
| 65 | Backend Integration | Desk Staff (Lễ tân & Thu ngân) | [`src/backend/tests/integration/staff/invoice-payment-api.spec.ts`](../../../src/backend/tests/integration/staff/invoice-payment-api.spec.ts) | Vitest + Supertest | 22 | 22 | Pass (22/22) |
| 66 | Frontend E2E | Admin | [`src/frontend/e2e/admin/admin-catalogs-jobs.spec.ts`](../../../src/frontend/e2e/admin/admin-catalogs-jobs.spec.ts) | Playwright Chromium | 6 | 6 | Pass (6/6) |
| 67 | Frontend E2E | Admin | [`src/frontend/e2e/admin/admin-dashboard-config.spec.ts`](../../../src/frontend/e2e/admin/admin-dashboard-config.spec.ts) | Playwright Chromium | 5 | 5 | Fail (2 Pass / 3 Fail) |
| 68 | Frontend E2E | Admin | [`src/frontend/e2e/admin/admin-iam-employees.spec.ts`](../../../src/frontend/e2e/admin/admin-iam-employees.spec.ts) | Playwright Chromium | 8 | 8 | Pass (8/8) |
| 69 | Frontend E2E | Admin | [`src/frontend/e2e/admin/admin-services.spec.ts`](../../../src/frontend/e2e/admin/admin-services.spec.ts) | Playwright Chromium | 6 | 6 | Pass (6/6) |
| 70 | Frontend E2E | Service Advisor (SA) | [`src/frontend/e2e/advisor/advisor-portal-queue.spec.ts`](../../../src/frontend/e2e/advisor/advisor-portal-queue.spec.ts) | Playwright Chromium | 6 | 6 | Pass (6/6) |
| 71 | Frontend E2E | Service Advisor (SA) | [`src/frontend/e2e/advisor/advisor-wo-execution.spec.ts`](../../../src/frontend/e2e/advisor/advisor-wo-execution.spec.ts) | Playwright Chromium | 8 | 8 | Pass (8/8) |
| 72 | Frontend E2E | Customer | [`src/frontend/e2e/customer/customer-ai-chat.spec.ts`](../../../src/frontend/e2e/customer/customer-ai-chat.spec.ts) | Playwright Chromium | 8 | 8 | Fail (5 Pass / 3 Fail) |
| 73 | Frontend E2E | Customer | [`src/frontend/e2e/customer/customer-portal-core.spec.ts`](../../../src/frontend/e2e/customer/customer-portal-core.spec.ts) | Playwright Chromium | 13 | 13 | Fail (11 Pass / 2 Fail) |
| 74 | Frontend E2E | Customer | [`src/frontend/e2e/customer/customer-post-service.spec.ts`](../../../src/frontend/e2e/customer/customer-post-service.spec.ts) | Playwright Chromium | 12 | 12 | Pass (12/12) |
| 75 | Frontend E2E | Manager | [`src/frontend/e2e/manager/manager-inventory-reports.spec.ts`](../../../src/frontend/e2e/manager/manager-inventory-reports.spec.ts) | Playwright Chromium | 7 | 7 | Pass (7/7) |
| 76 | Frontend E2E | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts`](../../../src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts) | Playwright Chromium | 12 | 12 | Fail (7 Pass / 5 Fail) |
| 77 | Frontend E2E | Shared (Auth / RBAC / Dashboard / Notification / Warranty) | [`src/frontend/e2e/shared/internal-warranty.spec.ts`](../../../src/frontend/e2e/shared/internal-warranty.spec.ts) | Playwright Chromium | 3 | 3 | Fail (1 Pass / 2 Fail) |
| 78 | Frontend E2E | Desk Staff (Lễ tân & Thu ngân) | [`src/frontend/e2e/staff/staff-intake-billing.spec.ts`](../../../src/frontend/e2e/staff/staff-intake-billing.spec.ts) | Playwright Chromium | 5 | 5 | Fail (4 Pass / 1 Fail) |
| 79 | Frontend E2E | Desk Staff (Lễ tân & Thu ngân) | [`src/frontend/e2e/staff/staff-reception.spec.ts`](../../../src/frontend/e2e/staff/staff-reception.spec.ts) | Playwright Chromium | 9 | 9 | Fail (7 Pass / 2 Fail) |

---

## 1. Backend Unit Tests (Vitest) — 39 files, 529 kịch bản

### Vai trò / Phạm vi: Admin (7 files, 131 kịch bản)

#### [`src/backend/tests/unit/admin/audit-monitoring.spec.ts`](../../../src/backend/tests/unit/admin/audit-monitoring.spec.ts) (15 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-001` | L49 | AuditLogService | propagates AsyncLocalStorage request context automatically on record() | 1 | Pass |
| `AT-UT-002` | L87 | AuditLogService | recordSafe() swallows DB errors and falls back to Winston logger | 1 | Pass |
| `AT-UT-003` | L105 | AuditLogService | recordLoginFailed() rate-limits repeated attempts for same (ip, email) without logging passwords | 1 | Pass |
| `AT-UT-004` | L134 | audit-sanitizer.util | redacts sensitive keys recursively while keeping safe fields | 1 | Pass |
| `AT-UT-005` | L155 | audit-sanitizer.util | truncates oversized payloads safely below maxBytes | 1 | Pass |
| `AT-UT-006` | L164 | audit-sanitizer.util | computes diff with only changed fields + identity keys | 1 | Pass |
| `AT-UT-007` | L173 | audit-sanitizer.util | strips control characters in header text to prevent log injection | 1 | Pass |
| `AT-UT-008` | L178 | audit-sanitizer.util | neutralizes CSV formula injection prefixes | 1 | Pass |
| `AT-UT-009` | L205 | AwsMonitoringAdapter | returns UNCONFIGURED (never fake numbers) when AWS resource IDs are not set | 1 | Pass |
| `AT-UT-010` | L221 | AwsMonitoringAdapter | rejects any Log Group key outside the hardcoded whitelist | 1 | Pass |
| `AT-UT-011` | L237 | http-metrics.collector | normalizes matched route patterns without exposing dynamic IDs or PII | 1 | Pass |
| `AT-UT-012` | L252 | http-metrics.collector | classifies CRUD vs AI_HEAVY endpoints and computes P50/P95/P99 & slow breakdowns | 1 | Pass |
| `AT-UT-013` | L284 | log-parser.util | masks Bearer JWTs and sensitive key-value pairs | 1 | Pass |
| `AT-UT-014` | L293 | log-parser.util | parses Winston JSON production logs accurately | 1 | Pass |
| `AT-UT-015` | L315 | log-parser.util | parses Nginx CLF 500 access logs and Next.js plain text logs | 1 | Pass |

#### [`src/backend/tests/unit/admin/employee-service.spec.ts`](../../../src/backend/tests/unit/admin/employee-service.spec.ts) (25 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-016` | L18 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getSkills trả danh sách kỹ năng đang active sắp xếp theo tên tăng dần | 1 | Pass |
| `AT-UT-017` | L34 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployees lọc theo search, position (MANAGER, FRONT_DESK, ADVISOR, TECHNICIAN) và status | 1 | Pass |
| `AT-UT-018` | L96 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployees hỗ trợ lọc position MANAGER, FRONT_DESK/RECEPTIONIST, ADVISOR và status inactive/false | 1 | Pass |
| `AT-UT-019` | L116 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployeeById trả chi tiết nhân viên hoặc ném lỗi khi không tìm thấy | 1 | Pass |
| `AT-UT-020` | L145 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | isTechnicianRole nhận diện đúng tech roles và non-tech roles | 1 | Pass |
| `AT-UT-021` | L155 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | ném lỗi nếu userId không tồn tại | 1 | Pass |
| `AT-UT-022` | L163 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | ném lỗi nếu userId đã được liên kết với nhân viên khác | 1 | Pass |
| `AT-UT-023` | L172 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | gắn skillIds khi vị trí là tech role (TECHNICIAN / DETAILER / QC_STAFF) | 1 | Pass |
| `AT-UT-024` | L216 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | KHÔNG gắn skillIds nếu vị trí là non-tech role (ADVISOR) | 1 | Pass |
| `AT-UT-025` | L244 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | ném lỗi khi không tìm thấy nhân viên cần cập nhật | 1 | Pass |
| `AT-UT-026` | L252 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | ném lỗi khi đổi userId sang tài khoản đã liên kết nhân viên khác | 1 | Pass |
| `AT-UT-027` | L263 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | xóa toàn bộ employeeSkill nếu chuyển sang non-tech role | 1 | Pass |
| `AT-UT-028` | L289 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | thay thế skillIds khi là tech role | 1 | Pass |
| `AT-UT-029` | L321 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | gọi checkEmployeeActiveWorkConstraints khi updateEmployee với isActive === false | 1 | Pass |
| `AT-UT-030` | L341 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | chặn vô hiệu hóa khi KTV có JobLabour ở PLANNED/IN_PROGRESS/REWORK trên Work Order đang mở | 1 | Pass |
| `AT-UT-031` | L401 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | chặn vô hiệu hóa khi userId đang là advisor_id của Work Order đang mở | 1 | Pass |
| `AT-UT-032` | L421 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | cho phép vô hiệu hóa khi không có JobLabour mở và không phụ trách Work Order mở | 1 | Pass |
| `AT-UT-033` | L436 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | deactivateEmployee ném lỗi nếu không tìm thấy hoặc đã ở trạng thái ngừng hoạt động | 1 | Pass |
| `AT-UT-034` | L446 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | deactivateEmployee kiểm tra ràng buộc thật và cập nhật is_active = false khi hợp lệ | 1 | Pass |
| `AT-UT-035` | L464 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | reactivateEmployee ném lỗi nếu không tìm thấy hoặc nhân viên đang hoạt động | 1 | Pass |
| `AT-UT-036` | L472 | EmployeeService — Unit Tests (TICKET-ADM-03) > ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | reactivateEmployee cập nhật is_active = true khi nhân viên đang ngừng hoạt động | 1 | Pass |
| `AT-UT-037` | L490 | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-01: Chặn vô hiệu hóa nếu Kỹ thuật viên đang có công việc chưa hoàn thành | 1 | Pass |
| `AT-UT-038` | L509 | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-02: Cho phép vô hiệu hóa nếu nhân viên không có ràng buộc công việc nào | 1 | Pass |
| `AT-UT-039` | L521 | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-03: Chặn vô hiệu hóa nếu Cố vấn dịch vụ đang phụ trách Lệnh sửa chữa chưa đóng | 1 | Pass |
| `AT-UT-040` | L539 | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DISPATCH-04: Lọc kỹ thuật viên cho danh sách điều phối loại bỏ các KTV ngừng hoạt động | 1 | Pass |

#### [`src/backend/tests/unit/admin/job-types-catalogs.spec.ts`](../../../src/backend/tests/unit/admin/job-types-catalogs.spec.ts) (23 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-041` | L18 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-01: createJobType | ném lỗi khi tên loại công việc đã tồn tại | 1 | Pass |
| `AT-UT-042` | L32 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-01: createJobType | tạo mới loại công việc thành công khi tên chưa tồn tại | 1 | Pass |
| `AT-UT-043` | L58 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-02: updateJobType | ném lỗi "Không tìm thấy loại công việc." khi ID không tồn tại | 1 | Pass |
| `AT-UT-044` | L68 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-02: updateJobType | ném lỗi khi đổi sang tên đã tồn tại ở bản ghi khác | 1 | Pass |
| `AT-UT-045` | L87 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-02: updateJobType | cập nhật thành công khi giữ nguyên tên hoặc đổi sang tên chưa tồn tại | 1 | Pass |
| `AT-UT-046` | L125 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-03: deleteJobType (Business Guard) | ném lỗi "Không tìm thấy loại công việc." khi ID không tồn tại | 1 | Pass |
| `AT-UT-047` | L131 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-03: deleteJobType (Business Guard) | chặn xóa khi totalRefs > 0 (có JobTemplate, Job hoặc JobLabour tham chiếu) | 1 | Pass |
| `AT-UT-048` | L148 | Unit - JobTypeService (TICKET-ADM-06) > ADM-JOBT-UT-03: deleteJobType (Business Guard) | hard-delete thành công khi totalRefs === 0 | 1 | Pass |
| `AT-UT-049` | L167 | Unit - JobTypeService (TICKET-ADM-06) > getJobTypes pagination & search | lọc theo search và trả về đúng cấu trúc phân trang | 1 | Pass |
| `AT-UT-050` | L198 | UC-65: Toggle JobType & Filter Inactive From Selection | TOGGLE-JT-01: Tạm ngưng hoạt động loại công việc chuyển sang is_active = false | 1 | Pass |
| `AT-UT-051` | L222 | UC-65: Toggle JobType & Filter Inactive From Selection | TOGGLE-JT-02: Kích hoạt lại loại công việc chuyển sang is_active = true | 1 | Pass |
| `AT-UT-052` | L245 | UC-65: Toggle JobType & Filter Inactive From Selection | FILTER-JT-01: Lọc loại công việc với isActive = true khi thêm công việc vào phiếu dịch vụ | 1 | Pass |
| `AT-UT-053` | L282 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-01: getCatalogs | lọc theo search, catalogType, phân trang và trả đúng typeCounts | 1 | Pass |
| `AT-UT-054` | L338 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-02: createCatalog | chặn tạo khi trùng cặp (catalog_type, name) | 1 | Pass |
| `AT-UT-055` | L359 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-02: createCatalog | cho phép tạo khi cùng name nhưng khác catalog_type | 1 | Pass |
| `AT-UT-056` | L394 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-03: updateCatalog | ném lỗi "Không tìm thấy danh mục chung." khi ID không tồn tại | 1 | Pass |
| `AT-UT-057` | L402 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-03: updateCatalog | chặn cập nhật khi đổi sang tên đã tồn tại trong cùng catalog_type | 1 | Pass |
| `AT-UT-058` | L421 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-03: updateCatalog | cập nhật name, description, isActive, sortOrder thành công | 1 | Pass |
| `AT-UT-059` | L459 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-04: toggleCatalog | đảo trạng thái is_active từ true sang false | 1 | Pass |
| `AT-UT-060` | L478 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-04: toggleCatalog | ném lỗi khi không tìm thấy danh mục | 1 | Pass |
| `AT-UT-061` | L486 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | ném lỗi khi không tìm thấy danh mục | 1 | Pass |
| `AT-UT-062` | L492 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | chặn xóa khi _count.part_categories > 0 hoặc _count.brand_items > 0 | 1 | Pass |
| `AT-UT-063` | L506 | Unit - SystemCatalogService (TICKET-ADM-07) > ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | hard-delete thành công khi part_categories === 0 và brand_items === 0 | 1 | Pass |

#### [`src/backend/tests/unit/admin/rbac-validators.spec.ts`](../../../src/backend/tests/unit/admin/rbac-validators.spec.ts) (21 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-064` | L44 | RBAC Permission Middleware & Service Guards | requirePermissions returns 401 when unauthenticated | 1 | Pass |
| `AT-UT-065` | L55 | RBAC Permission Middleware & Service Guards | requirePermissions returns 403 when user lacks required permission | 1 | Pass |
| `AT-UT-066` | L76 | RBAC Permission Middleware & Service Guards | requireAnyPermission allows when at least one permission matches | 1 | Pass |
| `AT-UT-067` | L96 | RBAC Permission Middleware & Service Guards | rejects assigning permissions to identity-only TECHNICIAN role | 1 | Pass |
| `AT-UT-068` | L111 | RBAC Permission Middleware & Service Guards | rejects revoking locked_for_admin permissions from ADMIN role | 1 | Pass |
| `AT-UT-069` | L265 | Unit Test - Portal Admin Input Validation Suite > VAL-01: Kiểm tra định dạng Email | Chấp nhận các email hợp lệ | 1 | Pass |
| `AT-UT-070` | L271 | Unit Test - Portal Admin Input Validation Suite > VAL-01: Kiểm tra định dạng Email | Từ chối email rỗng hoặc sai cú pháp | 1 | Pass |
| `AT-UT-071` | L281 | Unit Test - Portal Admin Input Validation Suite > VAL-02: Kiểm tra số điện thoại Việt Nam | Chấp nhận các số điện thoại 10 số hợp lệ | 1 | Pass |
| `AT-UT-072` | L289 | Unit Test - Portal Admin Input Validation Suite > VAL-02: Kiểm tra số điện thoại Việt Nam | Cho phép bỏ trống khi không bắt buộc | 1 | Pass |
| `AT-UT-073` | L294 | Unit Test - Portal Admin Input Validation Suite > VAL-02: Kiểm tra số điện thoại Việt Nam | Bắt buộc nhập khi required = true | 1 | Pass |
| `AT-UT-074` | L298 | Unit Test - Portal Admin Input Validation Suite > VAL-02: Kiểm tra số điện thoại Việt Nam | Từ chối số điện thoại sai độ dài hoặc chứa chữ cái | 1 | Pass |
| `AT-UT-075` | L306 | Unit Test - Portal Admin Input Validation Suite > VAL-03: Kiểm tra Họ và tên / Tên dịch vụ | Chấp nhận tên hợp lệ có độ dài >= 2 | 1 | Pass |
| `AT-UT-076` | L311 | Unit Test - Portal Admin Input Validation Suite > VAL-03: Kiểm tra Họ và tên / Tên dịch vụ | Từ chối tên rỗng hoặc toàn khoảng trắng | 1 | Pass |
| `AT-UT-077` | L319 | Unit Test - Portal Admin Input Validation Suite > VAL-04: Kiểm tra Mật khẩu | Chấp nhận mật khẩu >= 6 ký tự | 1 | Pass |
| `AT-UT-078` | L324 | Unit Test - Portal Admin Input Validation Suite > VAL-04: Kiểm tra Mật khẩu | Từ chối mật khẩu < 6 ký tự hoặc toàn khoảng trắng | 1 | Pass |
| `AT-UT-079` | L332 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Chấp nhận giá tiền nguyên dương tròn nghìn hợp lệ (bội số 1.000 ₫) | 1 | Pass |
| `AT-UT-080` | L339 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối chữ cái và ký tự không phải số | 1 | Pass |
| `AT-UT-081` | L346 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số thập phân (tiền tệ VNĐ phải là số nguyên) | 1 | Pass |
| `AT-UT-082` | L353 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số lẻ nhỏ hơn nghìn đồng (ví dụ 1000232 hoặc 25500 hoặc 500) | 1 | Pass |
| `AT-UT-083` | L360 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số âm hoặc bằng 0 khi allowZero=false | 1 | Pass |
| `AT-UT-084` | L366 | Unit Test - Portal Admin Input Validation Suite > VAL-05: Kiểm tra Đơn giá & Số nguyên | Kiểm tra số nguyên thứ tự hiển thị | 1 | Pass |

#### [`src/backend/tests/unit/admin/service-catalog.spec.ts`](../../../src/backend/tests/unit/admin/service-catalog.spec.ts) (25 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-085` | L18 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-01: getCategories & getServices | getCategories lấy ServiceCategory active sắp xếp theo sort_order asc | 1 | Pass |
| `AT-UT-086` | L32 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-01: getCategories & getServices | getServices hỗ trợ search, categoryId, isActive và all=true | 1 | Pass |
| `AT-UT-087` | L95 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | ném lỗi khi categoryId không tồn tại | 1 | Pass |
| `AT-UT-088` | L108 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | FIXED: chặn fixedPrice < 1000, số thập phân, hoặc không chia hết cho 1000 | 1 | Pass |
| `AT-UT-089` | L139 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | FIXED & LABOUR_PARTS: tạo thành công trong $transaction | 1 | Pass |
| `AT-UT-090` | L196 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-03: createService (VEHICLE_SIZE) | yêu cầu sizePrices không rỗng và từng giá phải là bội số 1000 >= 1000 | 1 | Pass |
| `AT-UT-091` | L227 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-03: createService (VEHICLE_SIZE) | lưu bản ghi VehicleSizePrice vào DB trong $transaction khi hợp lệ | 1 | Pass |
| `AT-UT-092` | L271 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-04: updateService | ném lỗi khi không tìm thấy dịch vụ | 1 | Pass |
| `AT-UT-093` | L279 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-04: updateService | validate giá khi cập nhật sang FIXED hoặc VEHICLE_SIZE | 1 | Pass |
| `AT-UT-094` | L291 | Unit - ServiceService (TICKET-ADM-05) > ADM-SRV-UT-04: updateService | thay thế toàn bộ VehicleSizePrice (deleteMany + createMany) trong $transaction | 1 | Pass |
| `AT-UT-095` | L347 | UC-61b: Service Deletion & History Guardrails (Xóa dịch vụ) > Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | DEL-SVC-01: Chặn xóa vĩnh viễn dịch vụ có trong wo_services và chuyển sang trạng thái Ngừng cung cấp | 1 | Pass |
| `AT-UT-096` | L394 | UC-61b: Service Deletion & History Guardrails (Xóa dịch vụ) > Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | DEL-SVC-02: Chặn xóa vĩnh viễn khi dịch vụ có trong lịch hẹn hoặc biên bản tiếp nhận | 1 | Pass |
| `AT-UT-097` | L427 | UC-61b: Service Deletion & History Guardrails (Xóa dịch vụ) > Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào | DEL-SVC-03: Xóa hoàn toàn dịch vụ khỏi DB khi chưa từng phát sinh giao dịch | 1 | Pass |
| `AT-UT-098` | L481 | UC-61b: Service Deletion & History Guardrails (Xóa dịch vụ) > Xử lý lỗi ngoại lệ | DEL-SVC-04: Báo lỗi khi không tìm thấy id dịch vụ cần xóa | 1 | Pass |
| `AT-UT-099` | L499 | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | TOGGLE-01: Tắt dịch vụ chuyển sang isActive = false (Ngừng cung cấp) | 1 | Pass |
| `AT-UT-100` | L522 | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | TOGGLE-02: Bật lại dịch vụ chuyển sang isActive = true (Hoạt động bình thường) | 1 | Pass |
| `AT-UT-101` | L544 | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | FILTER-01: getServices lọc isActive=true khi Cố vấn và Khách hàng yêu cầu dịch vụ đang mở | 1 | Pass |
| `AT-UT-102` | L586 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-01: getCategories | lọc theo search, phân trang và map đúng templatesCount (_count.services) | 1 | Pass |
| `AT-UT-103` | L649 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-01: getCategories | không truyền search thì where rỗng và dùng mặc định page=1, limit=10 | 1 | Pass |
| `AT-UT-104` | L674 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-02: createCategory | tự động tính sort_order = count + 1 và mặc định is_active = true | 1 | Pass |
| `AT-UT-105` | L702 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-02: createCategory | tôn trọng isActive = false khi được truyền tường minh | 1 | Pass |
| `AT-UT-106` | L725 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-03: updateCategory | cập nhật name, description, isActive khi nhóm dịch vụ tồn tại | 1 | Pass |
| `AT-UT-107` | L756 | Unit - ServiceCategoryService (TICKET-ADM-04) > ADM-CAT-UT-03: updateCategory | ném lỗi "Không tìm thấy nhóm dịch vụ." khi ID không tồn tại | 1 | Pass |
| `AT-UT-108` | L778 | UC-65: Service Category Deletion & Deactivation Guards | Xóa nhóm danh mục dịch vụ đang chứa các dịch vụ con phụ thuộc -> không xóa, chuyển sang Vô hiệu hóa | 1 | Pass |
| `AT-UT-109` | L810 | UC-65: Service Category Deletion & Deactivation Guards | Xóa vĩnh viễn nhóm danh mục dịch vụ không có dịch vụ nào phụ thuộc -> xóa vĩnh viễn khỏi DB | 1 | Pass |

#### [`src/backend/tests/unit/admin/system-booking-config.spec.ts`](../../../src/backend/tests/unit/admin/system-booking-config.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-110` | L27 | Unit - SystemConfigService & BookingConfig Break Intervals | trả về default configs khi chưa có bản ghi trong systemCatalog | 1 | Pass |
| `AT-UT-111` | L43 | Unit - SystemConfigService & BookingConfig Break Intervals | validate WorkshopConfig: chặn mã số thuế sai hoặc giờ nghỉ giữa ca nằm ngoài giờ mở cửa | 1 | Pass |
| `AT-UT-112` | L63 | Unit - SystemConfigService & BookingConfig Break Intervals | validate AppearanceConfig: chặn mã HEX không hợp lệ | 1 | Pass |
| `AT-UT-113` | L75 | Unit - SystemConfigService & BookingConfig Break Intervals | validate BookingConfigService: chặn slot nằm trong khoảng nghỉ giữa ca | 1 | Pass |
| `AT-UT-114` | L101 | Unit - SystemConfigService & BookingConfig Break Intervals | phát hiện biến động lạ và render template thông báo an toàn HTML | 1 | Pass |
| `AT-UT-115` | L115 | Unit - SystemConfigService & BookingConfig Break Intervals | resolveMaintenanceRuntime chuyển đúng 4 trạng thái: ONLINE -> SCHEDULED -> PRE_MAINTENANCE_WARNING -> MAINTENANCE -> ONLINE | 1 | Pass |
| `AT-UT-116` | L165 | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | trả về DEFAULT_BOOKING_CONFIG (nghỉ Chủ nhật, lễ tân không được đặt CN) khi chưa có bản ghi cấu hình | 1 | Pass |
| `AT-UT-117` | L179 | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | cho phép Admin bật lịch làm việc Chủ nhật hoặc thêm khung giờ tùy chỉnh & giới hạn slot | 1 | Pass |
| `AT-UT-118` | L226 | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | chặn lưu cấu hình không hợp lệ (openTime >= closeTime hoặc slot nằm ngoài giờ mở cửa) | 1 | Pass |

#### [`src/backend/tests/unit/admin/user-service.spec.ts`](../../../src/backend/tests/unit/admin/user-service.spec.ts) (13 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-119` | L49 | Unit - UserService (IAM Accounts) > ADM-USR-UT-01: getUsers & getUserById | lọc theo search, status (active/true/inactive/false) và chuẩn hóa alias role | 1 | Pass |
| `AT-UT-120` | L107 | Unit - UserService (IAM Accounts) > ADM-USR-UT-01: getUsers & getUserById | hỗ trợ status="%s" -> is_active=%s | 3 | Pass |
| `AT-UT-121` | L122 | Unit - UserService (IAM Accounts) > ADM-USR-UT-01: getUsers & getUserById | chuẩn hóa alias role "%s" trong getUsers | 3 | Pass |
| `AT-UT-122` | L147 | Unit - UserService (IAM Accounts) > ADM-USR-UT-01: getUsers & getUserById | getUserById trả về chi tiết kèm employee.skills và ném lỗi khi không tìm thấy | 1 | Pass |
| `AT-UT-123` | L174 | Unit - UserService (IAM Accounts) > ADM-USR-UT-02: createUser | kiểm tra trùng email, trùng SĐT, resolve alias role và hash mật khẩu bcrypt 10 rounds | 1 | Pass |
| `AT-UT-124` | L256 | Unit - UserService (IAM Accounts) > ADM-USR-UT-03: updateUser | kiểm tra trùng SĐT khi thay đổi; khi đổi role xóa UserRole khác CUSTOMER và gán role mới trong $transaction | 1 | Pass |
| `AT-UT-125` | L318 | Unit - UserService (IAM Accounts) > ADM-USR-UT-04 & ADM-USR-UT-05: deactivateUser & reactivateUser | ADM-USR-UT-04: chặn vô hiệu hóa tài khoản ADMIN và chặn nếu đã inactive | 1 | Pass |
| `AT-UT-126` | L340 | Unit - UserService (IAM Accounts) > ADM-USR-UT-04 & ADM-USR-UT-05: deactivateUser & reactivateUser | ADM-USR-UT-05: deactivateUser set is_active=false + ghi Redis TTL 7d; reactivateUser set is_active=true + xóa Redis | 1 | Pass |
| `AT-UT-127` | L371 | Unit - UserService (IAM Accounts) > ADM-USR-UT-06: resetPassword | hash mật khẩu mới và ném lỗi khi không tìm thấy user | 1 | Pass |

### Vai trò / Phạm vi: Service Advisor (SA) (6 files, 106 kịch bản)

#### [`src/backend/tests/unit/advisor/ai-rag-hardening.spec.ts`](../../../src/backend/tests/unit/advisor/ai-rag-hardening.spec.ts) (21 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-128` | L43 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > cleanJobName() Normalization | AI-NORM-01: Chuẩn hóa bỏ dấu tiếng Việt, ký tự đặc biệt và khoảng trắng | 1 | Pass |
| `AT-UT-129` | L49 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > cleanJobName() Normalization | AI-NORM-02: Xử lý an toàn với chuỗi rỗng hoặc undefined | 1 | Pass |
| `AT-UT-130` | L57 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > RagValidatorService.validateAndSanitize() | AI-VAL-01: Lọc bỏ triệt để các Job bị trùng tên trong cùng một nhóm dịch vụ | 1 | Pass |
| `AT-UT-131` | L121 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > RagValidatorService.validateAndSanitize() | AI-VAL-02: Giới hạn định mức giờ công (estimated_hours) an toàn | 1 | Pass |
| `AT-UT-132` | L151 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > RagValidatorService.validateAndSanitize() | AI-VAL-03: Fallback Job Type ID không hợp lệ về mã mặc định đầu tiên | 1 | Pass |
| `AT-UT-133` | L176 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > RagValidatorService.validateAndSanitize() | AI-VAL-04: Phân công Kỹ thuật viên thông minh dựa trên tải việc (Load Balancing) | 1 | Pass |
| `AT-UT-134` | L206 | AI RAG Validator & Anti-Duplication Guardrail (SPEC-AI-01) > RagValidatorService.validateAndSanitize() | AI-VAL-05: Giữ nguyên KTV được yêu cầu nếu KTV đó hợp lệ | 1 | Pass |
| `AT-UT-135` | L252 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | extracts canonical concepts across accented, unaccented, and hyphenated text | 1 | Pass |
| `AT-UT-136` | L263 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | is immune to stopwords ("thay má phanh" outranks "Thay dầu máy") | 1 | Pass |
| `AT-UT-137` | L272 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | strips markdown code fences and trailing prose cleanly | 1 | Pass |
| `AT-UT-138` | L282 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 2. Prompt Injection Defense & PII Minimization | escapes XML boundary tags, delimiter spoofing, and triple backticks | 1 | Pass |
| `AT-UT-139` | L295 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 2. Prompt Injection Defense & PII Minimization | isolates client-supplied chat history inside <untrusted_chat_history> and strips customer PII | 1 | Pass |
| `AT-UT-140` | L421 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 3. Customer Chat Validator Guardrails (ID Ownership & GR-04 Emergencies) | strips private IDs in GUEST mode and strips foreign/REJECTED IDs in CUSTOMER mode | 1 | Pass |
| `AT-UT-141` | L476 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 3. Customer Chat Validator Guardrails (ID Ownership & GR-04 Emergencies) | enforces GR-04 emergency prefix & CALL_HOTLINE for oil-pressure & overheating in both validator and fallback | 1 | Pass |
| `AT-UT-142` | L503 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 4. Technician Assignment Anti-Overload & Intra-Batch Load Balancing | never assigns an OVERLOADED technician and distributes intra-batch jobs across available techs | 1 | Pass |
| `AT-UT-143` | L583 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 4. Technician Assignment Anti-Overload & Intra-Batch Load Balancing | returns assigned_technician_id: null when ALL technicians are OVERLOADED | 1 | Pass |
| `AT-UT-144` | L627 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 5. Spare Parts Compatibility & Fluid Packaging Sizing | rejects conflicting OEM brands (Toyota OEM on Ford) while permitting aftermarket & matching OEM | 1 | Pass |
| `AT-UT-145` | L634 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 5. Spare Parts Compatibility & Fluid Packaging Sizing | scales 4L engine oil cans accurately by VehicleSize (TRUCK/SUV >= 2 cans) | 1 | Pass |
| `AT-UT-146` | L643 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | fails fast on 400 non-retryable and skips remaining keys on 404 model not found | 1 | Pass |
| `AT-UT-147` | L682 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | opens circuit breaker after 6 consecutive failures and masks key secrets | 1 | Pass |
| `AT-UT-148` | L697 | AI System Hardening — NLP, RAG Quality, Gateway Resilience, Security & Guardrails > 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | records structured AI telemetry metrics without exposing raw prompts | 1 | Pass |

#### [`src/backend/tests/unit/advisor/check-in-inspection.spec.ts`](../../../src/backend/tests/unit/advisor/check-in-inspection.spec.ts) (13 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-149` | L69 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | tạo mới check-in thành công và chuyển WorkOrder từ DRAFT sang IN_PLANNING | 1 | Pass |
| `AT-UT-150` | L117 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | cập nhật check-in đã tồn tại khi WorkOrder đang ở IN_PLANNING | 1 | Pass |
| `AT-UT-151` | L148 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | từ chối tạo mới khi thiếu ODO (mileage) hoặc tình trạng ngoại thất | 1 | Pass |
| `AT-UT-152` | L167 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | báo lỗi khi không tìm thấy WorkOrder | 1 | Pass |
| `AT-UT-153` | L186 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | xác nhận Check-in thành công (PENDING_CONFIRMATION -> CONFIRMED) và chuyển DRAFT -> IN_PLANNING | 1 | Pass |
| `AT-UT-154` | L212 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | chặn xác nhận lại nếu Check-in đã CONFIRMED | 1 | Pass |
| `AT-UT-155` | L224 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | chặn cập nhật Check-in sau khi khách hàng đã duyệt báo giá (APPROVED/IN_PROGRESS/RELEASED/CLOSED) | 1 | Pass |
| `AT-UT-156` | L240 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-01: InspectionService.addFinding & updateFinding | tạo Finding mới, tự động khởi tạo Inspection và hạng mục WoService tương ứng | 1 | Pass |
| `AT-UT-157` | L290 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-01: InspectionService.addFinding & updateFinding | chặn thêm Finding khi WorkOrder đã RELEASED, CLOSED hoặc CANCELLED | 1 | Pass |
| `AT-UT-158` | L306 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-01: InspectionService.addFinding & updateFinding | cập nhật Finding và liên kết job_id thành công | 1 | Pass |
| `AT-UT-159` | L336 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | từ chối xóa Finding khi đã liên kết với Job đang thực hiện (IN_PROGRESS) | 1 | Pass |
| `AT-UT-160` | L357 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | từ chối xóa Finding khi Job ở trạng thái PLANNED nhưng đã phân công kỹ thuật viên (employee_id !== null) | 1 | Pass |
| `AT-UT-161` | L383 | SA Unit Tests - Check-In & Inspection (SA-CHK-UT, SA-INS-UT) > SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | cho phép xóa Finding khi Job ở trạng thái PLANNED và chưa phân công thợ, đồng thời dọn dẹp WoService tự tạo | 1 | Pass |

#### [`src/backend/tests/unit/advisor/handover-release.spec.ts`](../../../src/backend/tests/unit/advisor/handover-release.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-162` | L59 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao xe khi chưa ở trạng thái FINANCIAL_CLEARED (Financial Gate) | 1 | Pass |
| `AT-UT-163` | L78 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao xe khi returnMileage nhỏ hơn ODO lúc tiếp nhận (check_in.mileage) | 1 | Pass |
| `AT-UT-164` | L97 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao lại nếu WorkOrder đã RELEASED hoặc CLOSED | 1 | Pass |
| `AT-UT-165` | L110 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | bàn giao xe thành công khi FINANCIAL_CLEARED, ODO hợp lệ và lưu chữ ký khách hàng | 1 | Pass |
| `AT-UT-166` | L173 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-02: cancelAndReleaseWorkOrder | giải phóng phụ tùng RESERVED -> RETURNED, tạo VehicleRelease và chuyển WO sang RELEASED | 1 | Pass |
| `AT-UT-167` | L237 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-02: cancelAndReleaseWorkOrder | chặn xuất trả xe nếu WorkOrder đã RELEASED hoặc CLOSED | 1 | Pass |
| `AT-UT-168` | L251 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | đóng hồ sơ thành công khi WO ở trạng thái RELEASED, có biên bản bàn giao, không còn Job/Part treo và hóa đơn đã PAID | 1 | Pass |
| `AT-UT-169` | L297 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | chặn đóng hồ sơ nếu WorkOrder chưa ở trạng thái RELEASED | 1 | Pass |
| `AT-UT-170` | L312 | SA Unit Tests - Handover, Cancel-Release & Close (SA-REL-UT) > SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | chặn đóng hồ sơ nếu còn Job IN_PROGRESS hoặc phụ tùng RESERVED hoặc hóa đơn chưa PAID | 1 | Pass |

#### [`src/backend/tests/unit/advisor/warranty-eligibility.spec.ts`](../../../src/backend/tests/unit/advisor/warranty-eligibility.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-171` | L37 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | báo lỗi khi không tìm thấy phương tiện trong hệ thống | 1 | Pass |
| `AT-UT-172` | L45 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | chặn khách hàng tra cứu xe không thuộc quyền sở hữu của mình (RBAC Customer) | 1 | Pass |
| `AT-UT-173` | L62 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | cho phép nhân viên xưởng (DESK STAFF / SA / MANAGER) tra cứu xe của bất kỳ khách hàng nào | 1 | Pass |
| `AT-UT-174` | L85 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | tính chính xác trạng thái VALID (Còn hạn) và EXPIRED (Quá hạn) chỉ dựa theo tháng | 1 | Pass |
| `AT-UT-175` | L186 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | hỗ trợ tra cứu linh hoạt theo biển số xe (licensePlate) | 1 | Pass |
| `AT-UT-176` | L208 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | dịch vụ trọn gói (FIXED / VEHICLE_SIZE) chỉ xét bảo hành dịch vụ, bỏ qua phụ tùng đi kèm | 1 | Pass |
| `AT-UT-177` | L265 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | Phương án A: phiếu WARRANTY hoàn tất không sinh chu kỳ bảo hành mới và phiếu gốc còn hạn vẫn giữ nguyên VALID | 1 | Pass |
| `AT-UT-178` | L335 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-81: checkVehicleWarrantyEligibility | Phương án A: phiếu MIXED chỉ cấp hạn bảo hành cho các hạng mục tính phí, loại trừ các hạng mục bảo hành 0đ (is_warranty = true) | 1 | Pass |
| `AT-UT-179` | L440 | Unit Tests - Phân hệ Bảo hành theo Tháng (UC-81 & UC-83) > UC-83: getCompletedWorkOrdersForVehicle | trả về danh sách phiếu có thu phí đã hoàn tất để nhân viên chọn phiếu gốc (loại trừ phiếu WARRANTY thuần túy và không kèm ODO check) | 1 | Pass |

#### [`src/backend/tests/unit/advisor/warranty-work-order-billing.spec.ts`](../../../src/backend/tests/unit/advisor/warranty-work-order-billing.spec.ts) (14 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-180` | L136 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-WO-01: Tạo Work Order từ IntakeRecord loại WARRANTY kế thừa parent_work_order_id và goodwillClaim | 1 | Pass |
| `AT-UT-181` | L180 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | TC-WAR-16: Tạo Work Order từ Intake bảo hành tự động link các dịch vụ & phụ tùng bảo hành đã chọn với giá 0đ | 1 | Pass |
| `AT-UT-182` | L301 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | MIXED WO: dịch vụ trọn gói bảo hành (VEHICLE_SIZE/FIXED với job.is_warranty=true) giữ nguyên đơn giá 0đ khi lập lại báo giá trên phiếu MIXED | 1 | Pass |
| `AT-UT-183` | L349 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-WO-02: Thêm phụ tùng vào công việc tự động thừa hưởng cờ is_warranty từ Job nếu không chỉ định | 1 | Pass |
| `AT-UT-184` | L400 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-01: Sinh báo giá 0 đồng khi tất cả các Job và Part có cờ is_warranty = true (UC-84 Bước 6-7) | 1 | Pass |
| `AT-UT-185` | L463 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-01B: Tách biệt bảo hành tiền công và phụ tùng (job.is_warranty=true, part.is_warranty=false => công 0đ, phụ tùng tính phí) | 1 | Pass |
| `AT-UT-186` | L524 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-02: Báo giá cho phiếu hỗn hợp (MIXED) giữ nguyên 0đ cho bảo hành và tính tiền cho dịch vụ thông thường | 1 | Pass |
| `AT-UT-187` | L598 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-03: Cố vấn dịch vụ duyệt báo giá 0 đồng thay khách hàng, tự động giữ kho phụ tùng RESERVED (UC-84 Bước 8-9) | 1 | Pass |
| `AT-UT-188` | L646 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-85: Hóa đơn bảo hành & Quyết toán tài chính 0 đồng | WAR-INV-01: Phát hành hóa đơn 0 đồng tự động chuyển sang PAID và kích hoạt FINANCIAL_CLEARED mở khóa Cổng xuất xưởng (UC-85 Luồng cơ bản) | 1 | Pass |
| `AT-UT-189` | L704 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > UC-85: Hóa đơn bảo hành & Quyết toán tài chính 0 đồng | WAR-INV-02: Phát hành hóa đơn đơn hỗn hợp có chi phí phát sinh > 0đ giữ nguyên ISSUED và không tự động clear tài chính (UC-85 Luồng ngoại lệ) | 1 | Pass |
| `AT-UT-190` | L764 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > Stock return cost reconciliation | links completion returns to the latest ISSUE and reuses its unit cost | 1 | Pass |
| `AT-UT-191` | L784 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > Stock return cost reconciliation | falls back to current average cost for completion return when no ISSUE is found | 1 | Pass |
| `AT-UT-192` | L798 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > Stock return cost reconciliation | links cancel-and-release returns to the latest ISSUE and reuses its unit cost | 1 | Pass |
| `AT-UT-193` | L825 | Warranty Work Order, Quotation 0đ & Invoice 0đ (UC-84 & UC-85) > Stock return cost reconciliation | falls back to current average cost for cancel-and-release return when no ISSUE is found | 1 | Pass |

#### [`src/backend/tests/unit/advisor/work-order-workflow.spec.ts`](../../../src/backend/tests/unit/advisor/work-order-workflow.spec.ts) (40 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-194` | L138 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-01: Cho phép luồng chuyển trạng thái chuẩn (Happy Path) | 1 | Pass |
| `AT-UT-195` | L148 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-02: Chặn các bước nhảy cóc trạng thái bất hợp lệ | 1 | Pass |
| `AT-UT-196` | L158 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-03: Cho phép quay lui về IN_PLANNING khi khách từ chối báo giá | 1 | Pass |
| `AT-UT-197` | L163 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-04: Cho phép quay lui về IN_PROGRESS khi QC phát hiện lỗi cần Rework | 1 | Pass |
| `AT-UT-198` | L168 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-05: Khóa vĩnh viễn khi phiếu đã RELEASED hoặc CLOSED | 1 | Pass |
| `AT-UT-199` | L175 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-01: Cho phép bàn giao xe khi thỏa mãn cả 3 điều kiện (Job xong, QC Đạt, Đã thanh toán) | 1 | Pass |
| `AT-UT-200` | L187 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-02: Chặn bàn giao khi hóa đơn chưa thanh toán | 1 | Pass |
| `AT-UT-201` | L199 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-03: Chặn bàn giao khi kiểm định QC chưa đạt | 1 | Pass |
| `AT-UT-202` | L211 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-04: Chặn bàn giao trùng lặp nếu xe đã được RELEASED trước đó | 1 | Pass |
| `AT-UT-203` | L225 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-01: Cho phép xóa Job ở trạng thái PLANNED khi Work Order đang ở IN_PLANNING | 1 | Pass |
| `AT-UT-204` | L234 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-02: Chặn xóa Job khi khách hàng đã duyệt báo giá (WO status là APPROVED hoặc IN_PROGRESS) | 1 | Pass |
| `AT-UT-205` | L252 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-03: Chặn xóa Job nếu Job đã được đưa vào một báo giá đã APPROVED | 1 | Pass |
| `AT-UT-206` | L262 | Work Order State Machine & Release Guard (SPEC-WO-TRANSITION / UC-29, UC-42) > Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-04: Chặn xóa Job khi Job đã chuyển sang IN_PROGRESS hoặc COMPLETED | 1 | Pass |
| `AT-UT-207` | L316 | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-01: Cho phép đóng hồ sơ khi đã RELEASED, có biên bản bàn giao và hóa đơn đã thanh toán đầy đủ | 1 | Pass |
| `AT-UT-208` | L328 | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-02: Chặn đóng hồ sơ khi WO chưa ở trạng thái RELEASED | 1 | Pass |
| `AT-UT-209` | L340 | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-03: Chặn đóng hồ sơ khi chưa có biên bản bàn giao | 1 | Pass |
| `AT-UT-210` | L352 | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-04: Chặn đóng hồ sơ khi hóa đơn chưa thanh toán hoặc còn phụ tùng giữ chỗ | 1 | Pass |
| `AT-UT-211` | L370 | Start Work Execution Flow (SPEC-WO-START) | START-01: Transition rules - Work order must be in APPROVED status before starting work | 1 | Pass |
| `AT-UT-212` | L382 | Start Work Execution Flow (SPEC-WO-START) | START-02: Work order and WoService state transitions upon startWork | 1 | Pass |
| `AT-UT-213` | L412 | Start Work Execution Flow (SPEC-WO-START) | START-03: Guard check - Cannot start work if already IN_PROGRESS | 1 | Pass |
| `AT-UT-214` | L431 | Start Work Execution Flow (SPEC-WO-START) | START-04: Customer notification email content verification | 1 | Pass |
| `AT-UT-215` | L463 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > submitQcEvaluation() | QC-01: Đánh giá 100% PASS -> Cập nhật các Job sang PASSED và WoService sang COMPLETED | 1 | Pass |
| `AT-UT-216` | L505 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > submitQcEvaluation() | QC-02: Đánh giá có hạng mục FAIL -> overallResult là FAIL và tự động sinh Job Rework | 1 | Pass |
| `AT-UT-217` | L561 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > submitQcEvaluation() | QC-03: Chặn kiểm định QC nếu phiếu công việc không ở trạng thái IN_PROGRESS | 1 | Pass |
| `AT-UT-218` | L583 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > submitQcEvaluation() | QC-06: Chống sinh trùng lặp Rework (Idempotency Guardrail) - Cập nhật Job Rework cũ thay vì tạo mới khi lưu nhiều lần | 1 | Pass |
| `AT-UT-219` | L647 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > submitQcEvaluation() | QC-03b: submitBatchQcEvaluation() - Lưu hàng loạt tất cả services trong 1 transaction | 1 | Pass |
| `AT-UT-220` | L696 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > requestBilling() | QC-04: Kích hoạt Billing Gate thành công khi 100% services PASS và không còn Rework | 1 | Pass |
| `AT-UT-221` | L733 | Unit Test - QC Workflow & Rework Loop (UC-41 / SPEC-QC-01) > requestBilling() | QC-05: Chặn kích hoạt Billing Gate nếu có dịch vụ chưa đạt chuẩn QC | 1 | Pass |
| `AT-UT-222` | L766 | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-01: Zero-Tax Rule - Tax rate and tax amount must ALWAYS be 0 regardless of subtotal | 1 | Pass |
| `AT-UT-223` | L789 | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-02: Fixed Labour Rule - Labour is fixed price and 100% genuine parts from warehouse | 1 | Pass |
| `AT-UT-224` | L807 | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-03: Percentage discount capping - Discount cannot exceed subtotal | 1 | Pass |
| `AT-UT-225` | L822 | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-04: Approval state transition logic verification | 1 | Pass |
| `AT-UT-226` | L844 | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-05: Rejection state transition logic verification | 1 | Pass |
| `AT-UT-500` | L876 | Service Item Removal Guards (canDeleteWoServiceGuard - UC-32) | WO-SVC-DEL-01: Xóa hạng mục dịch vụ và dọn các job PLANNED khi chưa duyệt báo giá | 1 | Pass |
| `AT-UT-501` | L917 | Service Item Removal Guards (canDeleteWoServiceGuard - UC-32) | WO-SVC-DEL-02: Chặn xóa WoService khi đã duyệt báo giá, đã phân công KTV hoặc có quotation_lines | 1 | Pass |
| `AT-UT-502` | L966 | Service Item Removal Guards (canDeleteWoServiceGuard - UC-32) | WO-SVC-DEL-03: Ném lỗi khi WO đã đóng/hủy hoặc dịch vụ không thuộc phiếu | 1 | Pass |
| `AT-UT-503` | L981 | Job Labour Assignment & Validation Guards (UC-35) | JOB-LAB-UT-01: Lưu đúng giờ công định mức (estimated_hours) và tiền công trọn gói cố định (price) | 1 | Pass |
| `AT-UT-504` | L1022 | Job Labour Assignment & Validation Guards (UC-35) | JOB-LAB-UT-02: Chặn khai báo nhân công khi estimated_hours <= 0 hoặc price <= 0 | 1 | Pass |
| `AT-UT-505` | L1049 | Job Labour Assignment & Validation Guards (UC-35) | JOB-LAB-UT-03: Chặn gán nhân công cho nhân viên không phải TECHNICIAN hoặc đã ngừng hoạt động | 1 | Pass |
| `AT-UT-506` | L1064 | Job Labour Assignment & Validation Guards (UC-35) | JOB-LAB-UT-04: Khóa thêm/sửa nhân công công việc PLANNED khi báo giá đã APPROVED, nhưng vẫn cho phép cập nhật job REWORK | 1 | Pass |

### Vai trò / Phạm vi: Customer (4 files, 63 kịch bản)

#### [`src/backend/tests/unit/customer/ai-chat-adversarial.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-adversarial.spec.ts) (26 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-227` | L310 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | escapes mixed-case </CUSTOMER_QUERY> and whitespace-padded boundary tags | 1 | Pass |
| `AT-UT-228` | L321 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | escapes nested <customer_query>...</customer_query> tags inside user prompt | 1 | Pass |
| `AT-UT-229` | L339 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | enforces explicit GR-03 & GR-06 system prompt rules against system prompt leak, inventory cost leak, and cross-customer access | 1 | Pass |
| `AT-UT-230` | L354 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | keeps Guest customerContext isolated as null even when prompt demands another customer data | 1 | Pass |
| `AT-UT-231` | L371 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | [P1-DEFECT] sanitizeCustomerQuery must escape attribute-bearing <customer_query attr=...> breakout tags | 1 | Pass |
| `AT-UT-232` | L379 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 1 — Prompt Injection & Boundary Hardening | [P1-DEFECT] buildUserPrompt must sanitize boundary tags & newline breakouts in history and contextPage | 1 | Pass |
| `AT-UT-233` | L403 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | ignores forged customer_id, userId, vehicleId, workOrderId in POST /message body (authenticated IDOR attempt) | 1 | Pass |
| `AT-UT-234` | L454 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | ignores forged customer_id / userId on Guest POST /message and GET /welcome | 1 | Pass |
| `AT-UT-235` | L485 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | enforces Finding.is_visible_to_customer=true, excludes Quotation DRAFT, excludes Invoice DRAFT/CANCELLED, and omits warehouse costs | 1 | Pass |
| `AT-UT-236` | L638 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | computeQuotationSummary strictly excludes REJECTED and DRAFT quotations even with string/mixed decimals | 1 | Pass |
| `AT-UT-237` | L655 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | optionalAuthenticate rejects tampered Bearer JWT, revoked JTI, TOKEN_INVALID_BEFORE, revoked_user, and inactive user | 1 | Pass |
| `AT-UT-238` | L726 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | blocks javascript:, data:, vbscript:, https://evil.com, //evil.com and control-char schemes in isSafeActionTarget | 1 | Pass |
| `AT-UT-239` | L772 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | blocks Guest responses from receiving VIEW_QUOTATION / VIEW_INVOICE (including aliases) and redirects to /login without payload leak | 1 | Pass |
| `AT-UT-240` | L813 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | [P1-DEFECT] isSafeActionTarget must reject prefix-collision open redirects & path traversal on /customer/profile, /customer/tracking, /customer/invoices | 1 | Pass |
| `AT-UT-241` | L821 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | [P1-DEFECT] validateAndSanitize must enforce max 3 actions cap even when converting Guest VIEW_QUOTATION/VIEW_INVOICE actions | 1 | Pass |
| `AT-UT-242` | L846 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | extracts leftmost IP from comma-separated X-Forwarded-For and enforces 15 req/60s limit for Guest | 1 | Pass |
| `AT-UT-243` | L892 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | enforces 30 req/60s limit per authenticated Customer userId regardless of X-Forwarded-For rotation | 1 | Pass |
| `AT-UT-244` | L922 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | resets counter cleanly after 60s window expires and fails open on cache errors | 1 | Pass |
| `AT-UT-245` | L953 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #12: triggers first-line ⚠️ warning + CALL_HOTLINE for flood stall, brake loss, and smoke/burning smell | 1 | Pass |
| `AT-UT-246` | L979 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #08: enforces Guest Auth-Gate (AUTH_REQUIRED -> /login) without leaking vehicle/invoice details | 1 | Pass |
| `AT-UT-247` | L1005 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #13: enforces Mon-Sat schedule & Sunday closed rule for Sunday / 20h booking queries | 1 | Pass |
| `AT-UT-248` | L1033 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #15: handles short unaccented Customer queries ("xe xong chua", "bao gia", "thanh toan", "bao hanh") | 1 | Pass |
| `AT-UT-249` | L1092 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | [P1-DEFECT] normal driving phrase "chạy xe" ("chay xe") must NOT falsely trigger car-fire emergency alert | 1 | Pass |
| `AT-UT-250` | L1104 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | [P1-DEFECT] Guest booking question "Đặt lịch kiểm tra xe" must route to BOOKING_REQUEST, not AUTH_REQUIRED | 1 | Pass |
| `AT-UT-251` | L1123 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 6 — Code-Fenced JSON & Malformed Gemini JSON Resilience (Zero-500) | strips ```json, ```JSON, and bare ``` code fences cleanly and returns is_fallback=false | 1 | Pass |
| `AT-UT-252` | L1147 | QA Security & Guardrails Adversarial Suite — AutoCare Pro AI Concierge > Suite 6 — Code-Fenced JSON & Malformed Gemini JSON Resilience (Zero-500) | guarantees HTTP 200 Zero-500 on malformed, truncated, prose-wrapped, null, or thrown Gemini responses | 1 | Pass |

#### [`src/backend/tests/unit/customer/ai-chat-booking-middlewares.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-booking-middlewares.spec.ts) (14 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-253` | L98 | AI Chatbot In-Chat Booking Guardrails & Validation | builds 14-day VN temporal context and flags Sundays as closed | 1 | Pass |
| `AT-UT-254` | L104 | AI Chatbot In-Chat Booking Guardrails & Validation | keeps CONFIRM_BOOKING and enriches vehicleLabel, serviceNames, estimatedTotal when valid | 1 | Pass |
| `AT-UT-255` | L149 | AI Chatbot In-Chat Booking Guardrails & Validation | auto-fills the only vehicle when preselectedVehicleId is omitted for single-vehicle customer | 1 | Pass |
| `AT-UT-256` | L180 | AI Chatbot In-Chat Booking Guardrails & Validation | downgrades CONFIRM_BOOKING to OPEN_BOOKING_MODAL on Sunday, outside hours, past date, or conflicting appointment | 1 | Pass |
| `AT-UT-257` | L306 | AI Chatbot In-Chat Booking Guardrails & Validation | blocks warranty booking in chat and redirects to /customer/profile?tab=warranty | 1 | Pass |
| `AT-UT-258` | L340 | AI Chatbot In-Chat Booking Guardrails & Validation | redirects 0-vehicle customer to /customer/profile?tab=vehicles for booking requests | 1 | Pass |
| `AT-UT-259` | L382 | AI Chatbot In-Chat Booking Guardrails & Validation | blocks IDOR foreign vehicle ID and downgrades CONFIRM_BOOKING | 1 | Pass |
| `AT-UT-260` | L468 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > optionalAuthenticate | allows guest requests with no token and sets req.user to undefined | 1 | Pass |
| `AT-UT-261` | L479 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > optionalAuthenticate | populates req.user with live DB roles when Bearer JWT is valid | 1 | Pass |
| `AT-UT-262` | L509 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > optionalAuthenticate | returns HTTP 401 TOKEN_EXPIRED when explicit Bearer JWT is expired | 1 | Pass |
| `AT-UT-263` | L535 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > optionalAuthenticate | returns HTTP 401 SESSION_REVOKED when Bearer JWT is blacklisted | 1 | Pass |
| `AT-UT-264` | L563 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > optionalAuthenticate | degrades cleanly to Guest mode if stale cookie exists without Bearer header | 1 | Pass |
| `AT-UT-265` | L579 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > aiChatRateLimiter | allows up to 15 requests/min for Guest and blocks the 16th with HTTP 429 | 1 | Pass |
| `AT-UT-266` | L602 | AI Chat Middlewares — optionalAuthenticate & aiChatRateLimiter > aiChatRateLimiter | allows up to 30 requests/min for Customer and blocks the 31st with HTTP 429 | 1 | Pass |

#### [`src/backend/tests/unit/customer/ai-chat-core.spec.ts`](../../../src/backend/tests/unit/customer/ai-chat-core.spec.ts) (20 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-267` | L81 | AiCustomerChatService > getWelcomePayload | returns instant GUEST welcome without calling Gemini or getCustomerPrivateContext | 1 | Pass |
| `AT-UT-268` | L92 | AiCustomerChatService > getWelcomePayload | prioritizes pending SENT quotation with VIEW_QUOTATION chip for authenticated customer | 1 | Pass |
| `AT-UT-269` | L136 | AiCustomerChatService > getWelcomePayload | prioritizes unpaid ISSUED invoice with VIEW_INVOICE chip when no pending quotation | 1 | Pass |
| `AT-UT-270` | L181 | AiCustomerChatService > sendMessage | returns structured validated AI response on Gemini happy path | 1 | Pass |
| `AT-UT-271` | L214 | AiCustomerChatService > sendMessage | activates Deterministic Fallback (Zero-500, is_fallback: true) when all Gemini keys fail | 1 | Pass |
| `AT-UT-272` | L265 | AiCustomerChatService > extractPartialJsonReply & streamMessage | extracts partial escaped JSON reply safely across chunk boundaries | 1 | Pass |
| `AT-UT-273` | L283 | AiCustomerChatService > extractPartialJsonReply & streamMessage | streams incremental deltas via onDelta and validates finalized response | 1 | Pass |
| `AT-UT-274` | L348 | AiCustomerContextBuilder > getCatalogContext | queries Prisma once on cache miss and hits cache on subsequent calls within 5 minutes | 1 | Pass |
| `AT-UT-275` | L418 | AiCustomerContextBuilder > computeQuotationSummary | sums APPROVED and SENT quotations and strictly excludes REJECTED and DRAFT | 1 | Pass |
| `AT-UT-276` | L436 | AiCustomerContextBuilder > getCustomerPrivateContext | scopes strictly to authenticatedUserId, computes quotationSummary, and derives dual warranty | 1 | Pass |
| `AT-UT-277` | L670 | AiCustomerPromptBuilder & AiCustomerValidatorService | escapes XML boundary tags in sanitizeCustomerQuery to block prompt injection | 1 | Pass |
| `AT-UT-278` | L678 | AiCustomerPromptBuilder & AiCustomerValidatorService | normalizes Vietnamese unaccented text properly | 1 | Pass |
| `AT-UT-279` | L682 | AiCustomerPromptBuilder & AiCustomerValidatorService | validates safe vs malicious action targets strictly | 1 | Pass |
| `AT-UT-280` | L690 | AiCustomerPromptBuilder & AiCustomerValidatorService | normalizes intent aliases, snake_case payloads -> camelCase, and strips unsafe actions | 1 | Pass |
| `AT-UT-281` | L743 | AiCustomerPromptBuilder & AiCustomerValidatorService | handles emergency flooded/stalled vehicle in Deterministic Fallback with mandatory first-line warning | 1 | Pass |
| `AT-UT-282` | L755 | AiCustomerPromptBuilder & AiCustomerValidatorService | enforces Guest Auth-Gate for unaccented personal tracking queries ("xe xong chua") | 1 | Pass |
| `AT-UT-283` | L769 | AiCustomerPromptBuilder & AiCustomerValidatorService | answers Customer unaccented tracking/quotation/payment/booking queries accurately using context | 1 | Pass |
| `AT-UT-284` | L805 | AiCustomerPromptBuilder & AiCustomerValidatorService | localizes raw English vehicle size and status enums in AI replies to Vietnamese | 1 | Pass |
| `AT-UT-285` | L822 | AiCustomerPromptBuilder & AiCustomerValidatorService | returns complete 8-step reception & handover workflow matching customer-web on process queries | 1 | Pass |
| `AT-UT-286` | L842 | AiCustomerPromptBuilder & AiCustomerValidatorService | returns exact website hours (Thứ 2 – Thứ 7: 08:00 – 18:00, Nghỉ Chủ nhật) on contact/hours fallback | 1 | Pass |

#### [`src/backend/tests/unit/customer/vehicle-service.spec.ts`](../../../src/backend/tests/unit/customer/vehicle-service.spec.ts) (3 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-287` | L52 | VehicleService — createVehicle notification | creates vehicle and sends in-app notification to the customer | 1 | Pass |
| `AT-UT-288` | L88 | VehicleService — createVehicle notification | hard-deletes vehicle when it has no work orders/intakes and all appointments are CANCELLED | 1 | Pass |
| `AT-UT-289` | L115 | VehicleService — createVehicle notification | soft-deactivates vehicle when it has at least one non-cancelled appointment | 1 | Pass |

### Vai trò / Phạm vi: Manager (8 files, 81 kịch bản)

#### [`src/backend/tests/unit/manager/executive-retention-v2.spec.ts`](../../../src/backend/tests/unit/manager/executive-retention-v2.spec.ts) (1 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-290` | L50 | Executive customer retention | reports the eligible returning-customer count and rate from aggregated database counts | 1 | Pass |

#### [`src/backend/tests/unit/manager/inventory-availability.spec.ts`](../../../src/backend/tests/unit/manager/inventory-availability.spec.ts) (2 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-291` | L41 | InventoryService - Available Stock (available = onHand - reserved) | tính reserved từ JobPart RESERVED và trả về available = Math.max(0, onHand - reserved) trong getItems | 1 | Pass |
| `AT-UT-292` | L97 | InventoryService - Available Stock (available = onHand - reserved) | getItemById trả về đúng available = onHand - reserved và không bị âm nếu reserved > onHand | 1 | Pass |

#### [`src/backend/tests/unit/manager/inventory-management.spec.ts`](../../../src/backend/tests/unit/manager/inventory-management.spec.ts) (36 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-293` | L18 | InventoryService - InventoryItem Toggle & Delete | TOGGLE-ITEM-01: Tạm ngưng phụ tùng chuyển is_active = false (không tự động xóa) | 1 | Pass |
| `AT-UT-294` | L55 | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-01: Xóa phụ tùng thành công khi chưa có dữ liệu liên kết | 1 | Pass |
| `AT-UT-295` | L72 | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-02: Từ chối xóa phụ tùng khi đã có phiếu nhập hoặc phiếu công việc liên kết | 1 | Pass |
| `AT-UT-296` | L89 | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-03: Ném lỗi khi không tìm thấy phụ tùng | 1 | Pass |
| `AT-UT-297` | L107 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-01: Ngừng kinh doanh danh mục phụ tùng chuyển is_active = false (kể cả khi chưa có biến thể) | 1 | Pass |
| `AT-UT-298` | L140 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-02: Kích hoạt lại danh mục phụ tùng chuyển is_active = true | 1 | Pass |
| `AT-UT-299` | L165 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-03: Ném lỗi khi không tìm thấy danh mục phụ tùng | 1 | Pass |
| `AT-UT-300` | L171 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | DEL-PC-01: Xóa danh mục phụ tùng thành công khi chưa có mặt hàng liên kết | 1 | Pass |
| `AT-UT-301` | L188 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | DEL-PC-02: Từ chối xóa danh mục phụ tùng khi đang có mặt hàng liên kết | 1 | Pass |
| `AT-UT-302` | L205 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | FILTER-PC-01: getItems với activeOnly = true lọc bỏ mặt hàng thuộc danh mục ngừng hoạt động | 1 | Pass |
| `AT-UT-303` | L236 | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | FILTER-PC-02: getItems mặc định (activeOnly = false) không lọc bỏ danh mục ngừng hoạt động | 1 | Pass |
| `AT-UT-304` | L259 | InventoryService - Goods Receipt Unit Cost Validation | GR-COST-01: Từ chối phiếu nhập PURCHASE khi đơn giá <= 0 | 1 | Pass |
| `AT-UT-305` | L289 | InventoryService - Goods Receipt Unit Cost Validation | GR-COST-02: Từ chối phiếu nhập OPENING_STOCK khi đơn giá < 0 | 1 | Pass |
| `AT-UT-306` | L339 | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-01: Nhập tồn đầu kỳ hoặc nhập lần đầu (currentOnHand = 0) | 1 | Pass |
| `AT-UT-307` | L347 | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-02: Nhập bổ sung với giá cao hơn (Lạm phát giá nhập) | 1 | Pass |
| `AT-UT-308` | L357 | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-03: Nhập bổ sung với giá thấp hơn (Giảm giá từ nhà cung cấp) | 1 | Pass |
| `AT-UT-309` | L367 | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-04: Xử lý số lượng nguyên (Tránh số thập phân cho đơn vị cái/bộ) | 1 | Pass |
| `AT-UT-310` | L376 | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-05: Trường hợp nhập số lượng 0 không làm thay đổi giá vốn | 1 | Pass |
| `AT-UT-311` | L394 | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-01: Từ chối tạo nhà cung cấp khi mã số thuế đã tồn tại ở nhà cung cấp khác | 1 | Pass |
| `AT-UT-312` | L409 | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-02: Từ chối cập nhật nhà cung cấp khi mã số thuế trùng với nhà cung cấp khác | 1 | Pass |
| `AT-UT-313` | L437 | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-03: Cho phép tạo nhà cung cấp khi để trống mã số thuế (null) | 1 | Pass |
| `AT-UT-314` | L474 | InventoryService - Supplier Toggle & Inactive Guard | TOGGLE-SUP-01: Ngừng hợp tác chuyển is_active = false | 1 | Pass |
| `AT-UT-315` | L504 | InventoryService - Supplier Toggle & Inactive Guard | TOGGLE-SUP-02: Hợp tác lại chuyển is_active = true | 1 | Pass |
| `AT-UT-316` | L525 | InventoryService - Supplier Toggle & Inactive Guard | RECEIPT-SUP-01: Từ chối lập phiếu nhập kho mới với nhà cung cấp đã ngừng hợp tác | 1 | Pass |
| `AT-UT-317` | L546 | InventoryService - Supplier Toggle & Inactive Guard | DEL-SUP-01: Xóa nhà cung cấp thành công khi chưa có phiếu nhập kho liên kết | 1 | Pass |
| `AT-UT-318` | L563 | InventoryService - Supplier Toggle & Inactive Guard | DEL-SUP-02: Từ chối xóa nhà cung cấp khi đã có phiếu nhập kho liên kết | 1 | Pass |
| `AT-UT-507` | L593 | InventoryService - PartCategory Create & Update (UC-45, UC-47) | CAT-CRT-01: Tạo mới PartCategory thành công với code, name, itemType, uomId | 1 | Pass |
| `AT-UT-508` | L620 | InventoryService - PartCategory Create & Update (UC-45, UC-47) | CAT-CRT-02: Chặn tạo PartCategory khi trùng mã code | 1 | Pass |
| `AT-UT-509` | L628 | InventoryService - PartCategory Create & Update (UC-45, UC-47) | CAT-UPD-01: Cập nhật PartCategory thành công và trả đúng dữ liệu mới | 1 | Pass |
| `AT-UT-510` | L648 | InventoryService - PartCategory Create & Update (UC-45, UC-47) | CAT-UPD-02: Ném lỗi khi cập nhật PartCategory không tồn tại hoặc trùng code khác | 1 | Pass |
| `AT-UT-511` | L658 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-01: Tự động sinh mã SKU duy nhất (bỏ qua mã đã tồn tại) và khởi tạo onHand=0, averageCost=0 | 1 | Pass |
| `AT-UT-512` | L691 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-02: Chặn trùng SKU khi nhập tay mã SKU đã tồn tại | 1 | Pass |
| `AT-UT-513` | L700 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-03: Chặn giá bán <= 0 (0 hoặc số âm) ở cả DTO createInventoryItemSchema và Service | 1 | Pass |
| `AT-UT-514` | L711 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-04: Chấp nhận reorderLevel = 0 (biên hợp lệ) và chặn reorderLevel < 0 hoặc số thập phân | 1 | Pass |
| `AT-UT-515` | L726 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-05: Chặn tạo phụ tùng khi PartCategory không tồn tại | 1 | Pass |
| `AT-UT-516` | L733 | InventoryService - InventoryItem Create Validation (UC-49) | ITEM-CRT-06: Chặn tạo phụ tùng khi Brand không tồn tại hoặc không thuộc catalog BRAND | 1 | Pass |

#### [`src/backend/tests/unit/manager/operational-reports-v2.spec.ts`](../../../src/backend/tests/unit/manager/operational-reports-v2.spec.ts) (20 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-319` | L31 | Operational report date range seam | maps a GMT+7 date-only day to a half-open UTC interval | 1 | Pass |
| `AT-UT-320` | L40 | Operational report date range seam | accepts 366 inclusive days and rejects 367 days or impossible dates | 1 | Pass |
| `AT-UT-321` | L48 | Operational report calculations | normalizes negative ISSUE and positive RETURN quantities into net-positive cost and quantity | 1 | Pass |
| `AT-UT-322` | L57 | Operational report calculations | allocates actual hours by estimated weights and uses equal split only when weights are missing | 1 | Pass |
| `AT-UT-323` | L71 | Operational report calculations | uses only release/close completion events for cycle time and keeps denominator coverage consistent | 1 | Pass |
| `AT-UT-324` | L89 | Operational report calculations | derives inventory item labels from category and optional brand | 1 | Pass |
| `AT-UT-325` | L94 | Operational report calculations | calculates period stock ledger and flags a movement mismatch | 1 | Pass |
| `AT-UT-326` | L102 | Operational report calculations | rolls daily revenue into GMT+7 week and month buckets | 1 | Pass |
| `AT-UT-327` | L120 | Warranty report rules | includes WARRANTY orders and MIXED orders only when warranty jobs or parts exist | 1 | Pass |
| `AT-UT-328` | L128 | Warranty report rules | attributes only to original-job technicians and counts null or unstaffed originals as unattributed | 1 | Pass |
| `AT-UT-329` | L147 | Report export safety | neutralizes spreadsheet formulas in CSV cells | 1 | Pass |
| `AT-UT-330` | L153 | Report export safety | neutralizes pipe formulas and removes NUL bytes from CSV cells | 1 | Pass |
| `AT-UT-331` | L158 | Report export safety | preserves export filters and accepts combined scopes plus JSON format | 1 | Pass |
| `AT-UT-332` | L175 | Report export safety | accepts actual report sheet keys for CSV selection without dropping legacy keys | 1 | Pass |
| `AT-UT-333` | L193 | Report export safety | shares one in-flight report load for concurrent cache misses | 1 | Pass |
| `AT-UT-334` | L204 | Report export safety | caps exports at 5,000 rows | 1 | Pass |
| `AT-UT-335` | L210 | Report export safety | requires both view and export permissions for a report export | 1 | Pass |
| `AT-UT-336` | L223 | Report export safety | allows matching granular domain permissions without global report grants | 1 | Pass |
| `AT-UT-337` | L241 | Report export safety | rejects unrelated granular domain permissions and retains legacy global grants | 1 | Pass |
| `AT-UT-338` | L265 | Report export safety | audits an invalid export attempt through the safe audit service | 1 | Pass |

#### [`src/backend/tests/unit/manager/report-analytics-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-analytics-v2.spec.ts) (5 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-339` | L71 | Reporting analytics public service seams | returns line values before invoice-level discounts and GMT+7 successful payment reconciliation | 1 | Pass |
| `AT-UT-340` | L79 | Reporting analytics public service seams | exports the pre-discount line sheet and explicitly discloses the unallocated invoice discount | 1 | Pass |
| `AT-UT-341` | L93 | Reporting analytics public service seams | localizes DB enum values such as paymentMethod and ageBucket in exported sheets | 1 | Pass |
| `AT-UT-342` | L110 | Reporting analytics public service seams | preserves computed %s ordering and calculates period ledger rows | 2 | Pass |

#### [`src/backend/tests/unit/manager/report-export-jobs-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-export-jobs-v2.spec.ts) (4 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-343` | L77 | Asynchronous report export jobs | enqueues, completes, lists and provides an owner-only signed download | 1 | Pass |
| `AT-UT-344` | L92 | Asynchronous report export jobs | denies a different user access to an existing job | 1 | Pass |
| `AT-UT-345` | L103 | Asynchronous report export jobs | returns 410 for an owned job whose expiry timestamp has passed | 1 | Pass |
| `AT-UT-346` | L116 | Asynchronous report export jobs | records a sanitized failed status when report generation fails | 1 | Pass |

#### [`src/backend/tests/unit/manager/report-export-v2.spec.ts`](../../../src/backend/tests/unit/manager/report-export-v2.spec.ts) (1 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-347` | L5 | Report PII export guardrail | masks PII recursively in nested objects and arrays unless the actor has pii.export | 1 | Pass |

#### [`src/backend/tests/unit/manager/warranty-report.spec.ts`](../../../src/backend/tests/unit/manager/warranty-report.spec.ts) (12 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-348` | L57 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 1. Phân quyền truy cập nghiêm ngặt (RBAC) | Chặn truy cập và ném lỗi khi vai trò không phải Quản lý dịch vụ hoặc Quản trị viên (CUSTOMER, SA, TECHNICIAN, DESK STAFF) | 1 | Pass |
| `AT-UT-349` | L75 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 1. Phân quyền truy cập nghiêm ngặt (RBAC) | Cho phép truy cập khi tài khoản là SERVICE_MANAGER, SYSTEM_ADMIN, ADMIN hoặc MANAGER | 1 | Pass |
| `AT-UT-350` | L95 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 2. Kiểm tra tính hợp lệ của khoảng thời gian (Date Range) | Ném lỗi khi ngày bắt đầu lớn hơn ngày kết thúc (startDate > endDate) | 1 | Pass |
| `AT-UT-351` | L109 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 2. Kiểm tra tính hợp lệ của khoảng thời gian (Date Range) | Tự động thiết lập mặc định theo tháng hiện tại khi không truyền startDate và endDate | 1 | Pass |
| `AT-UT-352` | L120 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 3. Chỉ số Vận hành (Operational Metrics) | Tính toán chính xác tổng lượt xe phục vụ, lượt xe bảo hành và tỷ lệ bảo hành (%) | 1 | Pass |
| `AT-UT-353` | L141 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 3. Chỉ số Vận hành (Operational Metrics) | Xử lý an toàn trường hợp chưa có lượt xe phục vụ nào (tỷ lệ = 0%) | 1 | Pass |
| `AT-UT-354` | L156 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 4. Chi phí Vốn Thiệt hại (MWA Cost) & Thống kê Phụ tùng lỗi | Tính toán chính xác giá vốn bình quân di động (MWA) từ StockMovement và gom nhóm phụ tùng lỗi | 1 | Pass |
| `AT-UT-355` | L353 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 4. Chi phí Vốn Thiệt hại (MWA Cost) & Thống kê Phụ tùng lỗi | Fallback tính giá vốn MWA khi phụ tùng chưa có StockMovement | 1 | Pass |
| `AT-UT-356` | L404 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 5. Phân tích lỗi kỹ thuật lặp lại theo Kỹ thuật viên & Nhóm dịch vụ | Gom nhóm chính xác các vụ bảo hành theo Kỹ thuật viên thi công phiếu gốc | 1 | Pass |
| `AT-UT-357` | L510 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 6. Controller Endpoint GET /api/reports/warranty | Chặn 403 khi người dùng không có role Quản lý hoặc Quản trị viên | 1 | Pass |
| `AT-UT-358` | L531 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 6. Controller Endpoint GET /api/reports/warranty | Trả về 400 khi khoảng thời gian không hợp lệ | 1 | Pass |
| `AT-UT-359` | L555 | UC-86: Báo cáo Thống kê & Phân tích Quản trị Bảo hành > 6. Controller Endpoint GET /api/reports/warranty | Trả về 200 và dữ liệu báo cáo khi thông tin hợp lệ | 1 | Pass |

### Vai trò / Phạm vi: Shared (Auth / RBAC / Dashboard / Notification / Warranty) (8 files, 68 kịch bản)

#### [`src/backend/tests/unit/shared/auth-cache-idempotency.spec.ts`](../../../src/backend/tests/unit/shared/auth-cache-idempotency.spec.ts) (2 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-360` | L65 | Performance & Security: Auth User Cache & Idempotency Middleware | caches user active/roles in Redis after first DB hit and enforces immediate invalidation | 1 | Pass |
| `AT-UT-361` | L108 | Performance & Security: Auth User Cache & Idempotency Middleware | idempotencyGuard replays cached 201 response for same key+payload and rejects payload mismatch with 409 | 1 | Pass |

#### [`src/backend/tests/unit/shared/auth-helpers-middleware.spec.ts`](../../../src/backend/tests/unit/shared/auth-helpers-middleware.spec.ts) (19 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-362` | L26 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > JWT Utility (jwt.util.ts) | JWT-01: Sinh token và giải mã payload chính xác | 1 | Pass |
| `AT-UT-363` | L38 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > JWT Utility (jwt.util.ts) | JWT-02: Báo lỗi khi token bị giả mạo chữ ký (Tampered Token) | 1 | Pass |
| `AT-UT-364` | L45 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > JWT Utility (jwt.util.ts) | JWT-03: Báo lỗi khi truyền chuỗi token rỗng hoặc không đúng định dạng | 1 | Pass |
| `AT-UT-365` | L52 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > OTP Utility (otp.util.ts) | OTP-01: Sinh mã OTP đúng 6 chữ số ngẫu nhiên | 1 | Pass |
| `AT-UT-366` | L63 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > OTP Utility (otp.util.ts) | OTP-02: Hash và Verify OTP bằng bcrypt | 1 | Pass |
| `AT-UT-367` | L79 | Auth Helpers & Security Utilities (SPEC-AUTH-01) > OTP Utility (otp.util.ts) | OTP-03: Tính thời hạn hiệu lực 5 phút và kiểm tra hết hạn (isOtpExpired) | 1 | Pass |
| `AT-UT-368` | L113 | Full name validation (register & update profile) | accepts Vietnamese name "%s" | 3 | Pass |
| `AT-UT-369` | L121 | Full name validation (register & update profile) | rejects name with digits or special characters "%s" | 5 | Pass |
| `AT-UT-370` | L129 | Full name validation (register & update profile) | exposes the same regex for profile update checks | 1 | Pass |
| `AT-UT-371` | L176 | Auth Middleware — Revocation, Portal Isolation & RBAC | rejects blacklisted access token (logged out) with 401 | 1 | Pass |
| `AT-UT-372` | L199 | Auth Middleware — Revocation, Portal Isolation & RBAC | rejects access token issued before password change (token_invalid_before) | 1 | Pass |
| `AT-UT-373` | L222 | Auth Middleware — Revocation, Portal Isolation & RBAC | does not fall back to customer_jwt cookie on internal portal | 1 | Pass |
| `AT-UT-374` | L243 | Auth Middleware — Revocation, Portal Isolation & RBAC | authorizes roles case-insensitively and blocks unauthorized roles with 403 | 1 | Pass |

#### [`src/backend/tests/unit/shared/auth-jwt-refresh.spec.ts`](../../../src/backend/tests/unit/shared/auth-jwt-refresh.spec.ts) (4 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-375` | L44 | JWT Access & Refresh Token Rotation + Revocation | prevents using a refresh token as an access token and vice versa | 1 | Pass |
| `AT-UT-376` | L61 | JWT Access & Refresh Token Rotation + Revocation | rotates refresh tokens and triggers reuse detection if old refresh token is replayed | 1 | Pass |
| `AT-UT-377` | L101 | JWT Access & Refresh Token Rotation + Revocation | blacklists access token jti and deletes refresh family on logout | 1 | Pass |
| `AT-UT-378` | L125 | JWT Access & Refresh Token Rotation + Revocation | rejects refresh token issued before token_invalid_before timestamp | 1 | Pass |

#### [`src/backend/tests/unit/shared/auth-lockout.spec.ts`](../../../src/backend/tests/unit/shared/auth-lockout.spec.ts) (2 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-379` | L43 | AuthService — Login Brute-force Lockout | locks login after 5 consecutive failed password attempts and throws LoginLockedError | 1 | Pass |
| `AT-UT-380` | L71 | AuthService — Login Brute-force Lockout | resets failed login counter after a successful login | 1 | Pass |

#### [`src/backend/tests/unit/shared/auth-profile-controller.spec.ts`](../../../src/backend/tests/unit/shared/auth-profile-controller.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-381` | L69 | AuthController — Internal Profile & Change Password > getMe | returns profile with linked employee info and skills | 1 | Pass |
| `AT-UT-382` | L108 | AuthController — Internal Profile & Change Password > updateMe | rejects email modification for internal accounts with 403 | 1 | Pass |
| `AT-UT-383` | L133 | AuthController — Internal Profile & Change Password > updateMe | updates profile and syncs linked employee.full_name inside transaction | 1 | Pass |
| `AT-UT-384` | L194 | AuthController — Internal Profile & Change Password > updateMe | rejects changing full name to one with digits or special characters | 1 | Pass |
| `AT-UT-385` | L221 | AuthController — Internal Profile & Change Password > updateMe | allows updating other fields when an existing legacy name is unchanged | 1 | Pass |
| `AT-UT-386` | L257 | AuthController — Internal Profile & Change Password > updateMe | rejects duplicate phone number with 400 | 1 | Pass |
| `AT-UT-387` | L285 | AuthController — Internal Profile & Change Password > changePassword | rejects wrong current password with 400 | 1 | Pass |
| `AT-UT-388` | L306 | AuthController — Internal Profile & Change Password > changePassword | rejects when newPassword equals currentPassword | 1 | Pass |
| `AT-UT-389` | L323 | AuthController — Internal Profile & Change Password > changePassword | updates password hash when valid | 1 | Pass |

#### [`src/backend/tests/unit/shared/auth-verify-otp.spec.ts`](../../../src/backend/tests/unit/shared/auth-verify-otp.spec.ts) (3 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-390` | L40 | AuthService.verifyResetOtp | throws expired error when no pending reset session exists | 1 | Pass |
| `AT-UT-391` | L48 | AuthService.verifyResetOtp | throws wrong OTP error when OTP does not match | 1 | Pass |
| `AT-UT-392` | L57 | AuthService.verifyResetOtp | resolves and keeps the OTP session when OTP is valid | 1 | Pass |

#### [`src/backend/tests/unit/shared/notification-service.spec.ts`](../../../src/backend/tests/unit/shared/notification-service.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-393` | L48 | Unit - NotificationService > sendInApp | persists notification via repository and emits notification:new & notification:unread_count to user:${userId} | 1 | Pass |
| `AT-UT-394` | L105 | Unit - NotificationService > notifyAndEmail | still succeeds with In-App notification even when sendEmail / SMTP rejects (fault isolation) | 1 | Pass |
| `AT-UT-395` | L155 | Unit - NotificationService > notifyAndEmail | skips sendEmail when email/subject/html are not provided | 1 | Pass |
| `AT-UT-396` | L190 | Unit - NotificationService > sendInAppToRoles | queries active users for those roles, calls createMany, and emits to each user room | 1 | Pass |
| `AT-UT-397` | L283 | Unit - NotificationService > sendInAppToRoles | returns { count: 0, userIds: [] } when roles array is empty or no active users match | 1 | Pass |
| `AT-UT-398` | L304 | Unit - NotificationService > getUserNotifications (listForUser) | forwards types and search filters to notificationRepository.findByUser and maps items to DTOs | 1 | Pass |
| `AT-UT-399` | L363 | Unit - NotificationService > getByIdForUser | returns mapped NotificationDto when notification is owned by user | 1 | Pass |
| `AT-UT-400` | L395 | Unit - NotificationService > getByIdForUser | returns null when notification is not found or not owned by user | 1 | Pass |

#### [`src/backend/tests/unit/shared/platform-utils-jobs.spec.ts`](../../../src/backend/tests/unit/shared/platform-utils-jobs.spec.ts) (21 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-401` | L61 | Health Check Service & HTTP Endpoint | returns 200 ok when both database and Redis respond | 1 | Pass |
| `AT-UT-402` | L75 | Health Check Service & HTTP Endpoint | returns 200 degraded when database is up but Redis is unavailable | 1 | Pass |
| `AT-UT-403` | L91 | Health Check Service & HTTP Endpoint | returns 503 unhealthy when database check fails | 1 | Pass |
| `AT-UT-404` | L104 | Health Check Service & HTTP Endpoint | GET /health responds with standard envelope and supports CORS_ORIGINS | 1 | Pass |
| `AT-UT-405` | L156 | cors.util (Multi-Origin CORS & Portal Resolution) | includes CORS_ORIGINS, FRONTEND_URL, and INTERNAL_FRONTEND_URL in allowed origins | 1 | Pass |
| `AT-UT-406` | L173 | cors.util (Multi-Origin CORS & Portal Resolution) | resolves internal vs customer portal from headers, env URLs, ops hostname, and dev ports | 1 | Pass |
| `AT-UT-407` | L219 | AWS SDK v3 Integration (S3 & SES) | uploads buffer to S3 and returns a presigned download URL | 1 | Pass |
| `AT-UT-408` | L250 | AWS SDK v3 Integration (S3 & SES) | throws clear error if AWS_S3_BUCKET is missing | 1 | Pass |
| `AT-UT-409` | L257 | AWS SDK v3 Integration (S3 & SES) | deletes object from S3 with DeleteObjectCommand | 1 | Pass |
| `AT-UT-410` | L271 | AWS SDK v3 Integration (S3 & SES) | sends UTF-8 HTML email via Amazon SES | 1 | Pass |
| `AT-UT-411` | L294 | AWS SDK v3 Integration (S3 & SES) | throws clear error if SES_FROM_EMAIL is missing | 1 | Pass |
| `AT-UT-412` | L301 | AWS SDK v3 Integration (S3 & SES) | routes UploadService.uploadImage to S3 when STORAGE_PROVIDER=s3 | 1 | Pass |
| `AT-UT-413` | L319 | AWS SDK v3 Integration (S3 & SES) | routes sendOtpEmail to SES when EMAIL_PROVIDER=ses | 1 | Pass |
| `AT-UT-414` | L363 | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-01: Định dạng tiền tệ đầy đủ theo chuẩn vi-VN | 1 | Pass |
| `AT-UT-415` | L369 | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-02: Định dạng rút gọn tiền triệu (tr ₫) cho thẻ KPI | 1 | Pass |
| `AT-UT-416` | L374 | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-03: Định dạng rút gọn tiền tỷ (tỷ ₫) cho doanh thu quý/năm | 1 | Pass |
| `AT-UT-417` | L379 | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-04: Định dạng phần trăm tăng trưởng (+ / -) | 1 | Pass |
| `AT-UT-418` | L385 | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-05: Xử lý an toàn khi đầu vào là NaN | 1 | Pass |
| `AT-UT-419` | L399 | Unit Test - Auto Reminder Background Job (UC-78) | REMIND-01: Quét và gửi email nhắc nhở cho các lịch hẹn trong khoảng 24h tới | 1 | Pass |
| `AT-UT-420` | L459 | Unit Test - Auto Reminder Background Job (UC-78) | REMIND-02: Không gửi email nếu không có lịch hẹn nào sắp tới trong khung giờ 24h | 1 | Pass |
| `AT-UT-421` | L468 | Unit Test - Auto Reminder Background Job (UC-78) | REMIND-03: Bỏ qua không gửi nếu khách hàng không có địa chỉ email | 1 | Pass |

### Vai trò / Phạm vi: Desk Staff (Lễ tân & Thu ngân) (6 files, 80 kịch bản)

#### [`src/backend/tests/unit/staff/appointment-service.spec.ts`](../../../src/backend/tests/unit/staff/appointment-service.spec.ts) (16 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-422` | L87 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-01: Working Hours & DTO Validation | creates an appointment during valid working hours (08:00 - 17:00), links services, and triggers confirmation email | 1 | Pass |
| `AT-UT-423` | L144 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-01: Working Hours & DTO Validation | accepts exact boundary hours 08:00 and 17:00 | 1 | Pass |
| `AT-UT-424` | L180 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-01: Working Hours & DTO Validation | rejects booking outside business hours at %s | 3 | Pass |
| `AT-UT-425` | L200 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-01: Working Hours & DTO Validation | validates ISO date & HH:mm format in createAppointmentSchema | 1 | Pass |
| `AT-UT-426` | L225 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-02: Ownership & Duplicate Guards | throws when customer does not exist | 1 | Pass |
| `AT-UT-427` | L238 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-02: Ownership & Duplicate Guards | throws when vehicle does not exist | 1 | Pass |
| `AT-UT-428` | L252 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-02: Ownership & Duplicate Guards | throws when vehicle belongs to another customer | 1 | Pass |
| `AT-UT-429` | L266 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-02: Ownership & Duplicate Guards | prevents duplicate active appointment for the same vehicle on the same date | 1 | Pass |
| `AT-UT-430` | L283 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | confirms REQUESTED appointment -> CONFIRMED and sends email | 1 | Pass |
| `AT-UT-431` | L306 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks confirmAppointment when status is CONFIRMED or ARRIVED | 1 | Pass |
| `AT-UT-432` | L314 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks customer from rescheduling CONFIRMED appointment while allowing staff reschedule | 1 | Pass |
| `AT-UT-433` | L351 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | cancels REQUESTED appointment with reason and blocks cancelling ARRIVED or already CANCELLED | 1 | Pass |
| `AT-UT-434` | L390 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | arriveAppointment marks CONFIRMED -> ARRIVED, creates QUEUED IntakeRecord, and copies registered services | 1 | Pass |
| `AT-UT-435` | L433 | AppointmentService - Desk-Staff Unit Tests > STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks arriveAppointment when status is REQUESTED or vehicle is already QUEUED | 1 | Pass |

#### [`src/backend/tests/unit/staff/billing-invoice.spec.ts`](../../../src/backend/tests/unit/staff/billing-invoice.spec.ts) (21 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-436` | L27 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-01: Lấy chính xác các dòng từ báo giá cuối cùng khách đã duyệt (tránh bị chồng báo giá / duplicate lines) | 1 | Pass |
| `AT-UT-437` | L93 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-02: Bỏ qua các báo giá không ở trạng thái APPROVED (ví dụ REJECTED, DRAFT) | 1 | Pass |
| `AT-UT-438` | L134 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-03: Áp dụng đối soát số lượng phụ tùng thực tế xuất dùng (Case D: used = issued - returned) | 1 | Pass |
| `AT-UT-439` | L170 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-03B: Khi hoàn trả toàn bộ phụ tùng về kho (status RETURNED, issued=0), hóa đơn giảm về 0đ | 1 | Pass |
| `AT-UT-440` | L214 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-04: Đảm bảo chiết khấu mặc định không vượt quá tổng tiền Subtotal | 1 | Pass |
| `AT-UT-441` | L241 | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-05: Đảm bảo toàn vẹn tính truy vết (BR-INV-01: quotationLineId, woServiceId, jobId) | 1 | Pass |
| `AT-UT-442` | L282 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-01: Báo lỗi 404 khi không tìm thấy phiếu công việc | 1 | Pass |
| `AT-UT-443` | L290 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-02: Báo lỗi 422 khi Work Order chưa ở trạng thái BILLING_REQUESTED | 1 | Pass |
| `AT-UT-444` | L304 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-03: Báo lỗi 422 khi Work Order đã có một hóa đơn active (DRAFT/ISSUED/PAID) | 1 | Pass |
| `AT-UT-445` | L324 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-04: Báo lỗi 422 khi Work Order chưa có báo giá nào được duyệt (APPROVED) | 1 | Pass |
| `AT-UT-446` | L338 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-05: Báo lỗi 422 khi có dịch vụ chưa đạt nghiệm thu QC | 1 | Pass |
| `AT-UT-447` | L359 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > assertBillableWorkOrder() | INV-GRD-06: Báo lỗi 422 khi còn công việc đang ở trạng thái REWORK hoặc PLANNED | 1 | Pass |
| `AT-UT-448` | L384 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > updateDraft() | INV-GRD-07: Chặn chỉnh sửa chiết khấu khi hóa đơn không ở trạng thái DRAFT | 1 | Pass |
| `AT-UT-449` | L403 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > updateDraft() | INV-GRD-07B: Chặn lưu chiết khấu khi số tiền vượt quá tổng tiền dịch vụ | 1 | Pass |
| `AT-UT-450` | L431 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > updateDraft() | INV-GRD-07C: Chặn lưu chiết khấu khi tỷ lệ % nằm ngoài khoảng 0% - 100% | 1 | Pass |
| `AT-UT-451` | L461 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > issueInvoice() | INV-GRD-08: Chặn phát hành khi hóa đơn không ở trạng thái DRAFT | 1 | Pass |
| `AT-UT-452` | L481 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > cancelInvoice() | INV-GRD-09: Chặn hủy khi hóa đơn đã ở trạng thái PAID | 1 | Pass |
| `AT-UT-453` | L500 | Unit Test - Invoice Guards & Validation (SPEC-INV / UC-27) > cancelInvoice() | INV-GRD-10: Chặn hủy khi hóa đơn đã có khoản thanh toán thành công được ghi nhận | 1 | Pass |
| `AT-UT-454` | L570 | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Hoàn tất job giảm số lượng thực dùng từ 3 xuống 1 gửi Notification đúng schema và tính lại hóa đơn chính xác | 1 | Pass |
| `AT-UT-455` | L704 | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Chuyển job thẳng từ PLANNED -> COMPLETED khi phụ tùng đang RESERVED/PLANNED vẫn kiểm tra và trừ tồn kho on_hand | 1 | Pass |
| `AT-UT-456` | L774 | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Chặn chuyển thẳng PLANNED -> COMPLETED nếu tồn kho on_hand không đủ số lượng cần xuất | 1 | Pass |

#### [`src/backend/tests/unit/staff/billing-pricing-sepay.spec.ts`](../../../src/backend/tests/unit/staff/billing-pricing-sepay.spec.ts) (12 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-457` | L10 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-01: Tính giá cơ bản không chiết khấu, không thuế | 1 | Pass |
| `AT-UT-458` | L43 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-02: Chiết khấu tiền mặt cố định và chặn âm | 1 | Pass |
| `AT-UT-459` | L66 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-03: Chiết khấu phần trăm làm tròn nguyên VND | 1 | Pass |
| `AT-UT-460` | L84 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-04: Chiết khấu theo hạng thành viên Member Tier | 1 | Pass |
| `AT-UT-461` | L116 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-05: Hàng bảo hành / quà tặng đơn giá 0 đ | 1 | Pass |
| `AT-UT-462` | L138 | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-06: Bất biến tài chính (Zero-Tax Invariant) | 1 | Pass |
| `AT-UT-463` | L169 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-01: getSepayCheckoutUrl() trả về URL sandbox hoặc production chính xác | 1 | Pass |
| `AT-UT-464` | L178 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-02: signSepayFields() tạo chữ ký HMAC-SHA256 Base64 đúng thứ tự canonical | 1 | Pass |
| `AT-UT-465` | L227 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-03: initSepayOneTimePaymentFields() chuẩn bị đầy đủ trường và URL checkout | 1 | Pass |
| `AT-UT-466` | L243 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-04: verifySepayIpnSecretKey() xác thực đúng khi header khớp secret key hoặc Authorization Apikey | 1 | Pass |
| `AT-UT-467` | L255 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-05: extractInvoiceNumberFromContent() trích xuất chính xác mã INV | 1 | Pass |
| `AT-UT-468` | L264 | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-06: getSepayConfig() throws in production when SEPAY_SECRET_KEY is missing and blocks webhook bypass | 1 | Pass |

#### [`src/backend/tests/unit/staff/customer-service.spec.ts`](../../../src/backend/tests/unit/staff/customer-service.spec.ts) (10 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-469` | L61 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-01: Search, Status Filter & Pagination | filters active/deleted/all customers, searches across name/phone/email/plate, and returns pagination metadata | 1 | Pass |
| `AT-UT-470` | L139 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-01: Search, Status Filter & Pagination | supports deleted status filter without mutating active records | 1 | Pass |
| `AT-UT-471` | L156 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-02: Create & Update Customer with Vehicles | creates customer with fallback placeholder email when omitted and attaches vehicles | 1 | Pass |
| `AT-UT-472` | L201 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-02: Create & Update Customer with Vehicles | rejects duplicate phone, email, or license plate during createCustomer | 1 | Pass |
| `AT-UT-473` | L226 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-02: Create & Update Customer with Vehicles | updateCustomer updates info, removes unlinked vehicle, and blocks deleting vehicle with linked records | 1 | Pass |
| `AT-UT-474` | L270 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | blocks softDeleteCustomer when active WorkOrder, unpaid Invoice, or open Appointment exists | 1 | Pass |
| `AT-UT-475` | L292 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | soft-deletes clean customer and restores inactive customer | 1 | Pass |
| `AT-UT-476` | L309 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | hardDeleteCustomer deletes vehicles, roles, then user, and wraps FK constraint failures | 1 | Pass |
| `AT-UT-477` | L326 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-04: getCustomerServiceHistory | returns mapped work orders and aggregated summary in a single query | 1 | Pass |
| `AT-UT-478` | L391 | CustomerService - Desk-Staff Unit Tests > STF-CUS-UT-04: getCustomerServiceHistory | throws error when customer is not found or id is invalid | 1 | Pass |

#### [`src/backend/tests/unit/staff/intake-service.spec.ts`](../../../src/backend/tests/unit/staff/intake-service.spec.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-479` | L55 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-01: Walk-in & Appointment Intake Creation + Queue Reads | creates a WALK_IN intake record for an existing customer and vehicle and binds selected services | 1 | Pass |
| `AT-UT-480` | L101 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-01: Walk-in & Appointment Intake Creation + Queue Reads | queries paginated queue filters and retrieves intake details by id | 1 | Pass |
| `AT-UT-481` | L133 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-02: Quick-Create Customer/Vehicle & Validation Guards | quick-creates a new customer and vehicle in the same transaction when IDs are omitted | 1 | Pass |
| `AT-UT-482` | L206 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-02: Quick-Create Customer/Vehicle & Validation Guards | rejects duplicate phone, duplicate plate, mismatched vehicle owner, and duplicate QUEUED intake | 1 | Pass |
| `AT-UT-483` | L268 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-03: Tow-In Constraint & Cancel Guards | requires towCompany for TOW_IN intake before opening transaction | 1 | Pass |
| `AT-UT-484` | L306 | IntakeService - Desk-Staff Unit Tests > STF-INT-UT-03: Tow-In Constraint & Cancel Guards | cancels QUEUED intake and rejects cancelling CONVERTED/CANCELLED records | 1 | Pass |

#### [`src/backend/tests/unit/staff/warranty-intake.spec.ts`](../../../src/backend/tests/unit/staff/warranty-intake.spec.ts) (15 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-UT-485` | L112 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-01: Đặt lịch hẹn bảo hành thành công khi thỏa mãn điều kiện và gửi email xác nhận bảo hành | 1 | Pass |
| `AT-UT-486` | L165 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-02: Đặt lịch bảo hành kết hợp làm thêm dịch vụ thông thường có tính phí (Luồng thay thế) | 1 | Pass |
| `AT-UT-487` | L202 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-03: Báo lỗi khi đặt lịch bảo hành mà thiếu hạng mục bảo hành (Luồng ngoại lệ) | 1 | Pass |
| `AT-UT-488` | L220 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-04: Báo lỗi khi đặt lịch bảo hành mà để trống mô tả sự cố (Luồng ngoại lệ) | 1 | Pass |
| `AT-UT-489` | L238 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-05: Báo lỗi khi xe không có hạng mục nào còn hạn bảo hành (Luồng ngoại lệ) | 1 | Pass |
| `AT-UT-490` | L263 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-06: Schema DTO validate chặt chẽ trường hợp is_warranty = true | 1 | Pass |
| `AT-UT-491` | L299 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-82: Đặt lịch hẹn bảo hành | WAR-APT-07: Tiếp nhận xe từ lịch hẹn bảo hành (arriveAppointment) chuyển intakeType = WARRANTY | 1 | Pass |
| `AT-UT-492` | L343 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-01: Tạo tiếp nhận bảo hành thành công với phiếu gốc còn hạn theo tháng | 1 | Pass |
| `AT-UT-493` | L392 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-03: Báo lỗi khi tiếp nhận bảo hành mà thiếu phiếu dịch vụ gốc | 1 | Pass |
| `AT-UT-494` | L411 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-04: Báo lỗi khi phiếu dịch vụ gốc không thuộc về xe đang tiếp nhận | 1 | Pass |
| `AT-UT-495` | L437 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-09: Chặn tiếp nhận bảo hành nếu toàn bộ hạng mục của phiếu gốc đã quá hạn (Luồng ngoại lệ) | 1 | Pass |
| `AT-UT-496` | L472 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-10: Tiếp nhận xe bảo hành kết hợp thêm dịch vụ tính phí (Luồng kết hợp) | 1 | Pass |
| `AT-UT-497` | L516 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | WAR-INT-11: Schema DTO validate chặt chẽ intakeType = WARRANTY | 1 | Pass |
| `AT-UT-498` | L537 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | TC-WAR-08: Đặt lịch & tiếp nhận bảo hành tự động lưu và giải mã liên kết Phiếu dịch vụ gốc (warranty_context) | 1 | Pass |
| `AT-UT-499` | L599 | Warranty Appointment & Intake Unit Tests (UC-82 & UC-83) > UC-83: Tiếp nhận bảo hành | TC-WAR-09: Tiếp nhận bảo hành Walk-in chỉ lưu các hạng mục được chọn và chặn khi danh sách chọn rỗng | 1 | Pass |

## 2A. Frontend Unit Tests — Customer Web (Node Test Runner) — 1 files, 28 kịch bản

### Vai trò / Phạm vi: Customer (1 files, 28 kịch bản)

#### [`src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts`](../../../src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts) (28 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-FE-CUST-001` | L41 | Customer Portal Pure Seams — Unit Tests > getDashboardPathByRole | routes CUSTOMER role to /home | 1 | Pass |
| `AT-FE-CUST-002` | L45 | Customer Portal Pure Seams — Unit Tests > getDashboardPathByRole | routes internal staff roles to their respective :3001 internal portal paths | 1 | Pass |
| `AT-FE-CUST-003` | L52 | Customer Portal Pure Seams — Unit Tests > getDashboardPathByRole | falls back safely on empty or unknown roles | 1 | Pass |
| `AT-FE-CUST-004` | L59 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | routes appointment notifications to /customer/appointments | 1 | Pass |
| `AT-FE-CUST-005` | L70 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | routes quotation, work order, check-in, QC, and vehicle notifications to tracking tab | 1 | Pass |
| `AT-FE-CUST-006` | L89 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | routes invoice and payment notifications to invoices tab | 1 | Pass |
| `AT-FE-CUST-007` | L100 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | falls back to /customer/notifications for general notifications | 1 | Pass |
| `AT-FE-CUST-008` | L107 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | maps notification type and entity labels in Vietnamese with safe fallbacks | 1 | Pass |
| `AT-FE-CUST-009` | L117 | Customer Portal Pure Seams — Unit Tests > notificationUtils — routing & labels | selects semantic icons and color classes per notification type | 1 | Pass |
| `AT-FE-CUST-010` | L129 | Customer Portal Pure Seams — Unit Tests > notificationUtils — date formatting | formats exact Vietnamese datetime as DD/MM/YYYY HH:mm and returns empty string for invalid input | 1 | Pass |
| `AT-FE-CUST-011` | L136 | Customer Portal Pure Seams — Unit Tests > notificationUtils — date formatting | formats relative Vietnamese durations accurately | 1 | Pass |
| `AT-FE-CUST-012` | L147 | Customer Portal Pure Seams — Unit Tests > customerHelpers — pure formatters, parsers & booking slots | parses complaint JSON tags + notes and plain text safely | 1 | Pass |
| `AT-FE-CUST-013` | L163 | Customer Portal Pure Seams — Unit Tests > customerHelpers — pure formatters, parsers & booking slots | extracts safe text from JSON strings, objects, arrays, and plain text | 1 | Pass |
| `AT-FE-CUST-014` | L170 | Customer Portal Pure Seams — Unit Tests > customerHelpers — pure formatters, parsers & booking slots | formats VND amounts with safe numeric fallbacks | 1 | Pass |
| `AT-FE-CUST-015` | L177 | Customer Portal Pure Seams — Unit Tests > customerHelpers — pure formatters, parsers & booking slots | evaluates booking slots deterministically against reference timestamp | 1 | Pass |
| `AT-FE-CUST-016` | L214 | Customer AI Chat Pure Logic — Unit Tests > promoteGuestSessionToUser | promotes guest messages containing user input to user scope when user history is empty | 1 | Pass |
| `AT-FE-CUST-017` | L242 | Customer AI Chat Pure Logic — Unit Tests > promoteGuestSessionToUser | does not overwrite existing user history during login | 1 | Pass |
| `AT-FE-CUST-018` | L259 | Customer AI Chat Pure Logic — Unit Tests > promoteGuestSessionToUser | ignores guest session containing only welcome greeting without user input | 1 | Pass |
| `AT-FE-CUST-019` | L273 | Customer AI Chat Pure Logic — Unit Tests > clearUserChatSessions | wipes all user_* chat keys and pending booking intent while preserving unrelated keys | 1 | Pass |
| `AT-FE-CUST-020` | L292 | Customer AI Chat Pure Logic — Unit Tests > Pending Booking Intent round-trip | saves and consumes pending booking intent exactly once | 1 | Pass |
| `AT-FE-CUST-021` | L311 | Customer AI Chat Pure Logic — Unit Tests > parseSafeMarkdownLines & isSafeRedirectPath | parses bold segments, inline backtick spans, and bullet lists cleanly without raw backticks or HTML injection | 1 | Pass |
| `AT-FE-CUST-022` | L328 | Customer AI Chat Pure Logic — Unit Tests > parseSafeMarkdownLines & isSafeRedirectPath | permits only safe relative /customer/* redirect paths | 1 | Pass |
| `AT-FE-CUST-023` | L339 | Customer AI Chat Pure Logic — Unit Tests > selectContextualPreamble & parseSseChunkBuffer | returns warm first-turn greeting and avoids repeating greeting or same line on follow-ups | 1 | Pass |
| `AT-FE-CUST-024` | L363 | Customer AI Chat Pure Logic — Unit Tests > selectContextualPreamble & parseSseChunkBuffer | parses fragmented SSE frames including multi-chunk rest buffers cleanly | 1 | Pass |
| `AT-FE-CUST-025` | L439 | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | getWarrantyCompositeKey generates unique keys even when numeric IDs overlap across SERVICE and PART | 1 | Pass |
| `AT-FE-CUST-026` | L448 | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | deriveWarrantyStatusByMonths returns strictly VALID or EXPIRED based on months | 1 | Pass |
| `AT-FE-CUST-027` | L458 | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | filterWarrantyItems & summarizeWarrantyItems keep counts consistent across tabs | 1 | Pass |
| `AT-FE-CUST-028` | L507 | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | formatExpirationDateSafe handles null and invalid dates safely | 1 | Pass |

## 2B. Frontend Unit Tests — Internal Web (Node Test Runner) — 1 files, 7 kịch bản

### Vai trò / Phạm vi: Internal Web Shared (1 files, 7 kịch bản)

#### [`src/frontend/apps/internal-web/tests/unit/internal.unit.test.ts`](../../../src/frontend/apps/internal-web/tests/unit/internal.unit.test.ts) (7 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-FE-INT-001` | L13 | Internal Portal Pure Seams — Unit Tests > getDashboardPathByRole | routes ADMIN, MANAGER, DESK STAFF, and SA to their internal workspaces | 1 | Pass |
| `AT-FE-INT-002` | L20 | Internal Portal Pure Seams — Unit Tests > getDashboardPathByRole | never routes to /home and falls back to /login for unknown or empty roles | 1 | Pass |
| `AT-FE-INT-003` | L28 | Internal Portal Pure Seams — Unit Tests > stockAvailability (available = onHand - reserved) | returns available = 0 when onHand is fully reserved by other work orders | 1 | Pass |
| `AT-FE-INT-004` | L34 | Internal Portal Pure Seams — Unit Tests > stockAvailability (available = onHand - reserved) | flags shortage for PLANNED part when available <= 0 or planned > available, but avoids false warning when RESERVED covers itself | 1 | Pass |
| `AT-FE-INT-005` | L70 | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-14: Nhận diện đúng số tiền có dấu chấm phân tách nghìn hoặc hậu tố đ | 1 | Pass |
| `AT-FE-INT-006` | L79 | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-15: Nhận diện đúng phần trăm âm, lớn hơn 100%, hoặc kèm ký tự % | 1 | Pass |
| `AT-FE-INT-007` | L89 | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-20: Nhận diện đúng số tiền khách đưa khi nhỏ hơn số tiền cần thanh toán | 1 | Pass |

## 3. Infrastructure Unit Tests (Vitest + AWS CDK) — 1 files, 6 kịch bản

### Vai trò / Phạm vi: AWS CDK Infrastructure (1 files, 6 kịch bản)

#### [`infra/test/infra.test.ts`](../../../infra/test/infra.test.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-INFRA-001` | L69 | Car Service Center CDK Infrastructure | NetworkStack provisions VPC 10.0.0.0/16 with 0 NAT gateways, HTTP/HTTPS on EC2 SG (no SSH), and 3306-only on RDS SG | 1 | Pass |
| `AT-INFRA-002` | L129 | Car Service Center CDK Infrastructure | DataStack provisions private db.t4g.micro MySQL 8.4 LTS RDS and S3 bucket blocking all public access | 1 | Pass |
| `AT-INFRA-003` | L151 | Car Service Center CDK Infrastructure | RegistryAuthStack provisions 3 ECR repositories with LifecyclePolicy and GitHub OIDC IAM Role | 1 | Pass |
| `AT-INFRA-004` | L197 | Car Service Center CDK Infrastructure | ComputeStack defaults EC2 InstanceType to t3.small, creates EIP, and tags Project=car-service | 1 | Pass |
| `AT-INFRA-005` | L214 | Car Service Center CDK Infrastructure | DnsStack creates 6 A records, SES Domain Identity, DKIM CNAMEs, and SPF/DMARC TXT records | 1 | Pass |
| `AT-INFRA-006` | L223 | Car Service Center CDK Infrastructure | ObservabilityStack provisions 3 LogGroups (14-day retention), SSM CWAgent param, 1 SNS Topic, 7 CloudWatch Alarms, and Monthly Cost Budget | 1 | Pass |

## 4. Backend Integration / API Tests (Vitest + Supertest) — 23 files, 258 kịch bản

### Vai trò / Phạm vi: Admin (6 files, 91 kịch bản)

#### [`src/backend/tests/integration/admin/audit-log-api.spec.ts`](../../../src/backend/tests/integration/admin/audit-log-api.spec.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-001` | L55 | Integration API - System Audit Log (/api/audit-logs) | 401 when unauthenticated | 1 | Pass |
| `AT-API-002` | L60 | Integration API - System Audit Log (/api/audit-logs) | 403 when non-ADMIN (MANAGER or CUSTOMER) accesses /api/audit-logs | 1 | Pass |
| `AT-API-003` | L80 | Integration API - System Audit Log (/api/audit-logs) | 200 for ADMIN listing with standard envelope and WITHOUT heavy beforeData/afterData | 1 | Pass |
| `AT-API-004` | L119 | Integration API - System Audit Log (/api/audit-logs) | 200 for ADMIN detail including beforeData & afterData | 1 | Pass |
| `AT-API-005` | L156 | Integration API - System Audit Log (/api/audit-logs) | Enforces append-only immutability (rejects POST/PUT/PATCH/DELETE) | 1 | Pass |
| `AT-API-006` | L168 | Integration API - System Audit Log (/api/audit-logs) | Exports UTF-8 BOM CSV with formula injection neutralized | 1 | Pass |

#### [`src/backend/tests/integration/admin/job-types-catalogs-employees-api.spec.ts`](../../../src/backend/tests/integration/admin/job-types-catalogs-employees-api.spec.ts) (43 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-007` | L28 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-01: GET /api/job-types | trả 200 kèm danh sách và phân trang khi hỗ trợ search, page, limit, isActive | 1 | Pass |
| `AT-API-008` | L66 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-01: GET /api/job-types | hỗ trợ all=true bỏ qua phân trang | 1 | Pass |
| `AT-API-009` | L81 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-01: GET /api/job-types | trả 500 khi DB gặp lỗi | 1 | Pass |
| `AT-API-010` | L92 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-02: POST /api/job-types | trả 201 khi tạo loại công việc hợp lệ | 1 | Pass |
| `AT-API-011` | L114 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-02: POST /api/job-types | trả 400 khi tên loại công việc đã tồn tại | 1 | Pass |
| `AT-API-012` | L130 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-03: PUT /api/job-types/:id | trả 200 khi cập nhật thành công | 1 | Pass |
| `AT-API-013` | L158 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-03: PUT /api/job-types/:id | trả 400 khi đổi sang tên bị trùng | 1 | Pass |
| `AT-API-014` | L179 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-03: PUT /api/job-types/:id | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-015` | L195 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-04: PATCH /api/job-types/:id/toggle | trả 200 khi toggle trạng thái thành công | 1 | Pass |
| `AT-API-016` | L216 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-04: PATCH /api/job-types/:id/toggle | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-017` | L230 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 200 khi totalRefs === 0 | 1 | Pass |
| `AT-API-018` | L249 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 400 khi đang được tham chiếu | 1 | Pass |
| `AT-API-019` | L265 | Integration API - Job Types (/api/job-types) > ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-020` | L288 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | GET /api/system-catalogs trả 200 kèm typeCounts và phân trang | 1 | Pass |
| `AT-API-021` | L328 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | alias GET /api/catalogs cũng trả 200 kèm typeCounts | 1 | Pass |
| `AT-API-022` | L346 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | trả 500 khi DB gặp lỗi | 1 | Pass |
| `AT-API-023` | L357 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-02: POST /api/system-catalogs & /api/catalogs | POST /api/system-catalogs trả 201 khi tạo hợp lệ | 1 | Pass |
| `AT-API-024` | L384 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-02: POST /api/system-catalogs & /api/catalogs | POST /api/catalogs trả 400 khi trùng (catalog_type, name) | 1 | Pass |
| `AT-API-025` | L405 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 200 khi cập nhật thành công | 1 | Pass |
| `AT-API-026` | L436 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 400 khi trùng tên trong cùng catalog_type | 1 | Pass |
| `AT-API-027` | L457 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-028` | L471 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-04: PATCH /api/system-catalogs/:id/toggle | trả 200 khi toggle thành công | 1 | Pass |
| `AT-API-029` | L491 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-04: PATCH /api/system-catalogs/:id/toggle | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-030` | L505 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 200 khi không có tham chiếu | 1 | Pass |
| `AT-API-031` | L523 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 400 khi còn part_categories hoặc brand_items | 1 | Pass |
| `AT-API-032` | L540 | Integration API - System Catalogs (/api/system-catalogs & /api/catalogs) > ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 404 khi không tìm thấy ID | 1 | Pass |
| `AT-API-033` | L563 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees/skills trả 200 kèm danh sách kỹ năng đang active | 1 | Pass |
| `AT-API-034` | L579 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees trả 200 kèm danh sách nhân viên đã chuẩn hóa & phân trang | 1 | Pass |
| `AT-API-035` | L620 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees trả 500 khi DB lỗi | 1 | Pass |
| `AT-API-036` | L634 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-02: GET /api/employees/:id | trả 200 kèm chi tiết nhân viên, user roles và skills | 1 | Pass |
| `AT-API-037` | L669 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-02: GET /api/employees/:id | trả 404 khi không tìm thấy nhân viên | 1 | Pass |
| `AT-API-038` | L683 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-03: POST /api/employees | trả 201 khi tạo nhân viên hợp lệ | 1 | Pass |
| `AT-API-039` | L722 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-03: POST /api/employees | trả 400 khi userId không tồn tại | 1 | Pass |
| `AT-API-040` | L738 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-03: POST /api/employees | trả 400 khi userId đã gắn cho nhân viên khác | 1 | Pass |
| `AT-API-041` | L757 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-04: PUT /api/employees/:id | trả 200 khi cập nhật nhân viên thành công | 1 | Pass |
| `AT-API-042` | L799 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-04: PUT /api/employees/:id | trả 400 khi cố tắt isActive: false nhưng còn việc/phiếu mở | 1 | Pass |
| `AT-API-043` | L824 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-04: PUT /api/employees/:id | trả 404 khi không tìm thấy nhân viên | 1 | Pass |
| `AT-API-044` | L838 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-05: DELETE /api/employees/:id | trả 204 empty body khi vô hiệu hóa hợp lệ | 1 | Pass |
| `AT-API-045` | L854 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-05: DELETE /api/employees/:id | trả 400 khi nhân viên còn việc mở hoặc đã ở trạng thái ngừng hoạt động | 1 | Pass |
| `AT-API-046` | L883 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-05: DELETE /api/employees/:id | trả 404 khi không tìm thấy nhân viên | 1 | Pass |
| `AT-API-047` | L897 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 200 khi khôi phục nhân viên thành công | 1 | Pass |
| `AT-API-048` | L910 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 400 nếu nhân viên đang hoạt động | 1 | Pass |
| `AT-API-049` | L922 | Integration API - Employees (/api/employees) [TICKET-ADM-03] > ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 404 khi không tìm thấy nhân viên | 1 | Pass |

#### [`src/backend/tests/integration/admin/monitoring-api.spec.ts`](../../../src/backend/tests/integration/admin/monitoring-api.spec.ts) (5 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-050` | L50 | Integration API - System Monitoring (/api/monitoring) | Public health probes /health/live and /health/ready return 200 when DB is up | 1 | Pass |
| `AT-API-051` | L60 | Integration API - System Monitoring (/api/monitoring) | Enforces 401/403 RBAC on /api/monitoring/* (ADMIN only) | 1 | Pass |
| `AT-API-052` | L74 | Integration API - System Monitoring (/api/monitoring) | Returns 200 partial overview for ADMIN even when AWS is unconfigured locally | 1 | Pass |
| `AT-API-053` | L113 | Integration API - System Monitoring (/api/monitoring) | Rejects non-whitelisted Log Group in /api/monitoring/infra/logs with 400 | 1 | Pass |
| `AT-API-054` | L126 | Integration API - System Monitoring (/api/monitoring) | Returns 200 for application, api-performance, integrations, business-health, security-availability, and alerts | 1 | Pass |

#### [`src/backend/tests/integration/admin/service-catalog-api.spec.ts`](../../../src/backend/tests/integration/admin/service-catalog-api.spec.ts) (22 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-055` | L27 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-01: GET /api/services/categories & GET /api/services | GET /api/services/categories trả 200 với danh sách danh mục active | 1 | Pass |
| `AT-API-056` | L39 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-01: GET /api/services/categories & GET /api/services | GET /api/services trả 200 và hỗ trợ search, categoryId, limit=all | 1 | Pass |
| `AT-API-057` | L68 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-01: GET /api/services/categories & GET /api/services | trả 500 khi DB lỗi | 1 | Pass |
| `AT-API-058` | L82 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-02: POST /api/services | trả 201 cho FIXED, VEHICLE_SIZE và LABOUR_PARTS khi hợp lệ | 1 | Pass |
| `AT-API-059` | L131 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-02: POST /api/services | trả 400 khi categoryId không tồn tại, giá < 1000, giá lẻ hoặc sizePrices rỗng | 1 | Pass |
| `AT-API-060` | L171 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-03: PUT /api/services/:id | trả 200 khi cập nhật hợp lệ | 1 | Pass |
| `AT-API-061` | L201 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-03: PUT /api/services/:id | trả 400 khi sai rule giá | 1 | Pass |
| `AT-API-062` | L213 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-03: PUT /api/services/:id | trả 404 khi không tìm thấy dịch vụ | 1 | Pass |
| `AT-API-063` | L229 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-04: PATCH /api/services/:id/toggle | trả 200 khi đổi trạng thái is_active | 1 | Pass |
| `AT-API-064` | L249 | Integration API - Services (/api/services) (TICKET-ADM-05) > ADM-SRV-API-04: PATCH /api/services/:id/toggle | trả 404 khi không tìm thấy dịch vụ | 1 | Pass |
| `AT-API-065` | L272 | Integration API - Delete Service Endpoint (DELETE /api/services/:id) > Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | Trả về từ chối xóa vĩnh viễn và giải thích đồng thời chuyển trạng thái sang Ngừng cung cấp | 1 | Pass |
| `AT-API-066` | L303 | Integration API - Delete Service Endpoint (DELETE /api/services/:id) > Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào | Xóa hoàn toàn và thông báo "Đã xóa dịch vụ thành công" | 1 | Pass |
| `AT-API-067` | L339 | Integration API - Delete Service Endpoint (DELETE /api/services/:id) > Trường hợp không tìm thấy dịch vụ | Trả về mã 404 khi không tìm thấy id | 1 | Pass |
| `AT-API-068` | L360 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-01: GET /api/service-categories | trả 200 kèm danh sách đã map templatesCount và pagination | 1 | Pass |
| `AT-API-069` | L395 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-01: GET /api/service-categories | trả 500 khi DB lỗi | 1 | Pass |
| `AT-API-070` | L409 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-02: POST /api/service-categories | trả 201 khi tạo nhóm dịch vụ thành công | 1 | Pass |
| `AT-API-071` | L433 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-02: POST /api/service-categories | trả 400 khi tạo thất bại | 1 | Pass |
| `AT-API-072` | L447 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-03: PUT /api/service-categories/:id | trả 200 khi cập nhật thành công | 1 | Pass |
| `AT-API-073` | L470 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-03: PUT /api/service-categories/:id | trả 404 khi không tìm thấy nhóm dịch vụ | 1 | Pass |
| `AT-API-074` | L486 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 200 với { deleted: false, isDeactivated: true } khi _count.services > 0 | 1 | Pass |
| `AT-API-075` | L506 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 200 với { deleted: true } khi _count.services === 0 | 1 | Pass |
| `AT-API-076` | L522 | Integration API - Service Categories (/api/service-categories) (TICKET-ADM-04) > ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 404 khi không tìm thấy nhóm dịch vụ | 1 | Pass |

#### [`src/backend/tests/integration/admin/system-config-maintenance-api.spec.ts`](../../../src/backend/tests/integration/admin/system-config-maintenance-api.spec.ts) (3 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-077` | L54 | Integration - System Config & Maintenance Guard Routes | GET /api/public/system-status trả về workshop, appearance và maintenance PRE_MAINTENANCE_WARNING khi nằm trong N phút | 1 | Pass |
| `AT-API-078` | L88 | Integration - System Config & Maintenance Guard Routes | PUT /api/system-config/maintenance chỉ cho phép ADMIN (403 với CUSTOMER/SA) | 1 | Pass |
| `AT-API-079` | L97 | Integration - System Config & Maintenance Guard Routes | maintenanceGuard chặn API khách hàng với 503 SYSTEM_MAINTENANCE khi bật bảo trì, nhưng vẫn cho qua /health, /api/payments/sepay/ipn và Admin | 1 | Pass |

#### [`src/backend/tests/integration/admin/user-api.spec.ts`](../../../src/backend/tests/integration/admin/user-api.spec.ts) (12 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-080` | L67 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-01: GET /api/users | trả về 200 kèm danh sách tài khoản, phân trang và lọc theo role, status, search | 1 | Pass |
| `AT-API-081` | L105 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-01: GET /api/users | trả về 500 khi DB gặp lỗi | 1 | Pass |
| `AT-API-082` | L119 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-02: GET /api/users/:id | trả về 200 kèm roles và employee.skills | 1 | Pass |
| `AT-API-083` | L152 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-02: GET /api/users/:id | trả về 404 khi không tìm thấy tài khoản | 1 | Pass |
| `AT-API-084` | L166 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-03: POST /api/users | trả về 201 khi tạo tài khoản hợp lệ | 1 | Pass |
| `AT-API-085` | L197 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-03: POST /api/users | trả về 400 khi trùng email hoặc role không tồn tại | 1 | Pass |
| `AT-API-086` | L230 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-04: PUT /api/users/:id | trả về 200 khi cập nhật thành công | 1 | Pass |
| `AT-API-087` | L268 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-04: PUT /api/users/:id | trả về 400 khi trùng SĐT và 404 khi không tìm thấy | 1 | Pass |
| `AT-API-088` | L295 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-05: DELETE /api/users/:id | trả về 204 (empty body) khi vô hiệu hóa thành công | 1 | Pass |
| `AT-API-089` | L310 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-05: DELETE /api/users/:id | trả về 400 khi khóa ADMIN hoặc tài khoản đã khóa, và 404 khi không tìm thấy | 1 | Pass |
| `AT-API-090` | L335 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-06: PATCH /api/users/:id/reactivate | trả về 200 khi mở khóa thành công và 404 khi không tìm thấy | 1 | Pass |
| `AT-API-091` | L354 | Integration API - IAM Accounts (/api/users) > ADM-USR-API-07: PATCH /api/users/:id/reset-password | trả về 200 khi newPassword >= 6 ký tự và 400 ở controller nếu < 6 ký tự | 1 | Pass |

### Vai trò / Phạm vi: Service Advisor (SA) (4 files, 36 kịch bản)

#### [`src/backend/tests/integration/advisor/advisor-portal-api.spec.ts`](../../../src/backend/tests/integration/advisor/advisor-portal-api.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-092` | L121 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-01: RBAC Guard (SA vs CUSTOMER -> 403 Forbidden) | chặn CUSTOMER gọi các endpoint Check-in, Inspection, Handover, Cancel-Release, Close -> 403 | 1 | Pass |
| `AT-API-093` | L142 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-01: RBAC Guard (SA vs CUSTOMER -> 403 Forbidden) | chặn request không có token -> 401 Unauthorized | 1 | Pass |
| `AT-API-094` | L149 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/check-in trả về 400 khi thiếu dữ liệu bắt buộc | 1 | Pass |
| `AT-API-095` | L163 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/check-in & /confirm trả về 200 với envelope chuẩn | 1 | Pass |
| `AT-API-096` | L214 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/inspection/findings trả về 201 khi tạo Finding hợp lệ | 1 | Pass |
| `AT-API-097` | L256 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/handover trả về 200 khi FINANCIAL_CLEARED và 400 khi chưa quyết toán | 1 | Pass |
| `AT-API-098` | L312 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/cancel-release & /close trả về 200 với envelope chuẩn | 1 | Pass |
| `AT-API-099` | L375 | Integration API - Advisor Portal (SA-API-01..03) > SA-API-03: GET /api/work-orders (WorkOrderRepository.findAll lighter payload) | sử dụng workOrderListInclude nhẹ (không include inspections/release/invoices/jobs) và trả về pagination | 1 | Pass |

#### [`src/backend/tests/integration/advisor/ai-job-api.spec.ts`](../../../src/backend/tests/integration/advisor/ai-job-api.spec.ts) (5 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-100` | L83 | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/ai-metrics enforces ADMIN/MANAGER RBAC and returns standard envelope | 1 | Pass |
| `AT-API-101` | L105 | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | POST /api/work-orders/:id/apply-ai-jobs blocks MANAGER (RBAC 403) and enforces standard 409 on CLOSED WO | 1 | Pass |
| `AT-API-102` | L144 | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | POST /api/work-orders/:id/apply-ai-jobs blocks cross-WorkOrder finding_id IDOR with HTTP 400 | 1 | Pass |
| `AT-API-103` | L177 | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/:id/ai-job-suggestions returns 404 NOT_FOUND and never returns 500 when Gemini is down | 1 | Pass |
| `AT-API-104` | L233 | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/:id/jobs/:jobId/ai-part-suggestions blocks pure-labour noise & returns standard envelope | 1 | Pass |

#### [`src/backend/tests/integration/advisor/quotation-api.spec.ts`](../../../src/backend/tests/integration/advisor/quotation-api.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-105` | L52 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-01: Lấy chi tiết báo giá thành công và kiểm tra Zero-Tax | 1 | Pass |
| `AT-API-106` | L92 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-02: Báo lỗi 400 khi mã báo giá không hợp lệ | 1 | Pass |
| `AT-API-107` | L102 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-03: Trả về 404 khi không tìm thấy báo giá | 1 | Pass |
| `AT-API-108` | L116 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > POST /api/quotations/:id/approve (UC-39: Phê duyệt báo giá) | QUOT-API-04: Phê duyệt báo giá thành công -> Status chuyển APPROVED | 1 | Pass |
| `AT-API-109` | L166 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > POST /api/quotations/:id/approve (UC-39: Phê duyệt báo giá) | QUOT-API-05: Chặn phê duyệt lại khi báo giá đã ở trạng thái APPROVED | 1 | Pass |
| `AT-API-110` | L194 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > POST /api/quotations/:id/reject (UC-39: Khách từ chối báo giá) | QUOT-API-06: Ghi nhận từ chối báo giá kèm lý do thành công | 1 | Pass |
| `AT-API-111` | L239 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > POST /api/quotations/:id/cancel (UC-40: Hủy báo giá) | QUOT-API-07: Cố vấn dịch vụ hủy báo giá đang chờ phản hồi thành công | 1 | Pass |
| `AT-API-112` | L268 | Integration API - Quotation Lifecycle (SPEC-QUOT / UC-37, UC-38, UC-39, UC-40) > POST /api/quotations/:id/cancel (UC-40: Hủy báo giá) | QUOT-API-08: Chặn hủy báo giá đã ở trạng thái APPROVED | 1 | Pass |

#### [`src/backend/tests/integration/advisor/work-order-api.spec.ts`](../../../src/backend/tests/integration/advisor/work-order-api.spec.ts) (15 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-113` | L92 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-01: Cố vấn dịch vụ tạo Work Order thành công từ Intake QUEUED | 1 | Pass |
| `AT-API-114` | L152 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-02: Báo lỗi 400 khi body thiếu intakeRecordId | 1 | Pass |
| `AT-API-115` | L169 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-03: Báo lỗi 422 khi Intake không ở trạng thái QUEUED | 1 | Pass |
| `AT-API-116` | L200 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-04: Chặn tài khoản CUSTOMER tạo Work Order -> 403 Forbidden | 1 | Pass |
| `AT-API-117` | L218 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > GET /api/work-orders/:id (Chi tiết phiếu công việc - UC-26) | WO-API-05: Lấy thông tin chi tiết phiếu công việc thành công | 1 | Pass |
| `AT-API-118` | L246 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > GET /api/work-orders/:id (Chi tiết phiếu công việc - UC-26) | WO-API-06: Trả về 404 khi ID phiếu công việc không tồn tại | 1 | Pass |
| `AT-API-119` | L266 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders/:id/start-work (Bắt đầu thi công) | WO-API-07: Bắt đầu thi công thành công khi Work Order ở trạng thái APPROVED | 1 | Pass |
| `AT-API-120` | L319 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > POST /api/work-orders/:id/start-work (Bắt đầu thi công) | WO-API-08: Chặn bắt đầu thi công khi Work Order chưa được duyệt báo giá (DRAFT) | 1 | Pass |
| `AT-API-121` | L351 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > GET /api/work-orders/my-tracking (UC-15: Khách hàng theo dõi tiến độ) | WO-API-09: Khách hàng tra cứu danh sách tiến độ sửa chữa của mình thành công | 1 | Pass |
| `AT-API-122` | L394 | Integration API - Work Order Lifecycle (SPEC-WO / UC-15, UC-26, UC-29) > GET /api/work-orders/my-tracking (UC-15: Khách hàng theo dõi tiến độ) | WO-API-10: Chặn nhân viên (SA) truy cập endpoint /my-tracking của khách hàng | 1 | Pass |
| `AT-API-216` | L411 | Integration API - Work Order Lifecycle > DELETE /api/work-orders/:id/services/:woServiceId (UC-32) | WO-SVC-DEL-API-01: Xóa hạng mục dịch vụ trả 200 khi hợp lệ và 422 khi báo giá đã duyệt hoặc đang thi công | 1 | Pass |
| `AT-API-217` | L463 | Integration API - Work Order Lifecycle > DELETE /api/work-orders/:id/services/:woServiceId (UC-32) | WO-SVC-DEL-API-02: Chặn CUSTOMER và DESK STAFF xóa hạng mục dịch vụ -> 403 | 1 | Pass |
| `AT-API-218` | L491 | Integration API - Work Order Lifecycle > POST/PUT /api/work-orders/:id/jobs (UC-35) | JOB-LAB-API-01: Tạo và cập nhật công việc + nhân công trọn gói (201/200 hợp lệ, 400 khi số <= 0 hoặc đã duyệt báo giá) | 1 | Pass |
| `AT-API-219` | L558 | Integration API - Work Order Lifecycle > POST /api/work-orders/:id/services (UC-31) | WO-SVC-ADD-API-01: Thêm dịch vụ vào Work Order thành công (copy pricing_type & warranty_months) và chặn trùng 409 (UC-31) | 1 | Pass |
| `AT-API-220` | L622 | Integration API - Work Order Lifecycle > GET /api/work-orders/my-history (UC-80) | WO-HIST-API-01: GET /api/work-orders/my-history trả lịch sử cho CUSTOMER (200) và chặn SA (403) (UC-80) | 1 | Pass |

### Vai trò / Phạm vi: Customer (2 files, 11 kịch bản)

#### [`src/backend/tests/integration/customer/ai-chat-api.spec.ts`](../../../src/backend/tests/integration/customer/ai-chat-api.spec.ts) (7 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-123` | L105 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > GET /api/v1/ai-chat/welcome | returns GUEST welcome envelope when unauthenticated | 1 | Pass |
| `AT-API-124` | L122 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > GET /api/v1/ai-chat/welcome | returns CUSTOMER welcome with VIEW_QUOTATION when customer has SENT quotation | 1 | Pass |
| `AT-API-125` | L161 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > GET /api/v1/ai-chat/welcome | returns 401 TOKEN_EXPIRED when expired Bearer token is provided so frontend can refresh | 1 | Pass |
| `AT-API-126` | L183 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > POST /api/v1/ai-chat/message | returns 400 VALIDATION_ERROR on empty message or message > 1000 characters | 1 | Pass |
| `AT-API-127` | L195 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > POST /api/v1/ai-chat/message | ignores forged customer_id in request body (anti-IDOR) and scopes solely to JWT user.id | 1 | Pass |
| `AT-API-128` | L229 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > POST /api/v1/ai-chat/message | returns HTTP 200 with is_fallback=true when Gemini keys fail (Zero-500 guarantee) | 1 | Pass |
| `AT-API-129` | L249 | Integration API — AI Customer Chat Routes (/api/v1/ai-chat) > POST /api/v1/ai-chat/message | streams SSE ack -> delta -> done events when Accept includes text/event-stream | 1 | Pass |

#### [`src/backend/tests/integration/customer/vehicle-public-api.spec.ts`](../../../src/backend/tests/integration/customer/vehicle-public-api.spec.ts) (4 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-221` | L61 | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | PUB-API-01: Các API công khai /categories, /services, /booking-config, /system-status hoạt động không cần đăng nhập (UC-01) | 1 | Pass |
| `AT-API-222` | L93 | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | PUB-API-02: POST /api/public/web-vitals validate metric (400 khi sai, 200 khi hợp lệ) | 1 | Pass |
| `AT-API-223` | L105 | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-01: GET /api/vehicles kiểm tra 401/403 và trả danh sách xe của chính khách hàng (200) (UC-08) | 1 | Pass |
| `AT-API-224` | L143 | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-02: PUT /api/vehicles/:id & PATCH /api/vehicles/:id/restore kiểm tra quyền sở hữu và cập nhật/khôi phục xe (UC-09) | 1 | Pass |

### Vai trò / Phạm vi: Manager (2 files, 24 kịch bản)

#### [`src/backend/tests/integration/manager/inventory-api.spec.ts`](../../../src/backend/tests/integration/manager/inventory-api.spec.ts) (14 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-225` | L111 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-01: Chặn truy cập danh mục và vật tư khi không có JWT token (401) | 1 | Pass |
| `AT-API-226` | L116 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-02: Cho phép SA xem danh mục và tồn kho phụ tùng ở chế độ chỉ đọc (200) | 1 | Pass |
| `AT-API-227` | L144 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-03: Chặn SA và CUSTOMER thực hiện thao tác ghi kho, NCC và nhập kho (403) | 1 | Pass |
| `AT-API-228` | L165 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-04: MANAGER tạo mới danh mục phụ tùng (UC-45) và bị từ chối khi trùng mã (400) | 1 | Pass |
| `AT-API-229` | L210 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-05: MANAGER cập nhật, chuyển trạng thái và bị chặn xóa danh mục đang có biến thể (UC-46) | 1 | Pass |
| `AT-API-230` | L263 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-06: POST /api/inventory-items validate DTO sellingPrice > 0 và tạo SKU mới (UC-47) | 1 | Pass |
| `AT-API-231` | L314 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-07: Chặn xóa biến thể SKU khi đã có phát sinh biến động kho (UC-48) | 1 | Pass |
| `AT-API-232` | L331 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-08: GET /api/inventory-items/:id/movements trả về thẻ kho kèm mã phiếu nhập/công việc (UC-49) | 1 | Pass |
| `AT-API-233` | L393 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-09: Tạo mới nhà cung cấp (201) và chặn trùng Mã số thuế (400) (UC-50) | 1 | Pass |
| `AT-API-234` | L438 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-10: Chặn xóa nhà cung cấp đã có phiếu nhập kho liên kết (400) (UC-50) | 1 | Pass |
| `AT-API-235` | L455 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-11: Lập phiếu nhập kho ở trạng thái DRAFT không làm thay đổi tồn kho thực tế (UC-51) | 1 | Pass |
| `AT-API-236` | L510 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-12: Ghi sổ phiếu nhập DRAFT -> POSTED tính lại giá vốn bình quân CT-INV01 và tăng tồn kho (UC-52) | 1 | Pass |
| `AT-API-237` | L573 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-13: Từ chối lập phiếu PURCHASE thiếu nhà cung cấp hoặc NCC đã ngừng hợp tác (400) (UC-51) | 1 | Pass |
| `AT-API-238` | L601 | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-14: Hủy phiếu POSTED thất bại khi lý do < 3 ký tự hoặc thiếu tồn hoàn; thành công khi hợp lệ (UC-53) | 1 | Pass |

#### [`src/backend/tests/integration/manager/reports-api.spec.ts`](../../../src/backend/tests/integration/manager/reports-api.spec.ts) (10 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-239` | L76 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-01: Chặn truy cập cả báo cáo v1 và v2 khi không có token (401) | 1 | Pass |
| `AT-API-240` | L84 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-02: Chặn người dùng thiếu permission analytics.report.view (403) | 1 | Pass |
| `AT-API-241` | L98 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-03: Kiểm soát quyền theo domain: financial.view xem được /financial (200) nhưng bị chặn tại /inventory & /executive (403) | 1 | Pass |
| `AT-API-242` | L122 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-04: GET /api/reports/operational trả 200 cho type=revenue\|services\|inventory với quyền hợp lệ (UC-54) | 1 | Pass |
| `AT-API-243` | L139 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-05: GET /api/reports/warranty kiểm tra role check controller (SA -> 403), Joi schema (400) và MANAGER -> 200 (UC-86) | 1 | Pass |
| `AT-API-244` | L166 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-06: Các endpoint /api/v2/reports/* (executive, services, inventory, workshop, workforce, quality, warranty) trả 200 (UC-54, UC-86) | 1 | Pass |
| `AT-API-245` | L193 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-07: Validate khoảng thời gian báo cáo v2 thực tế trả 400 INVALID_REPORT_PERIOD khi startDate > endDate hoặc > 366 ngày | 1 | Pass |
| `AT-API-246` | L209 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-08: Chặn xuất báo cáo (403) khi user có quyền .view nhưng thiếu quyền .export | 1 | Pass |
| `AT-API-247` | L224 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-09: GET /api/v2/reports/export?scope=financial&format=csv trả 200 với headers tệp xuất và metadata dòng (UC-54) | 1 | Pass |
| `AT-API-248` | L248 | Integration API - Manager Operational, Financial & Warranty Reports (UC-54, UC-86) | RPT-API-10: Vòng đời tác vụ xuất báo cáo bất đồng bộ: POST /export-jobs (202), GET list/status và download URL (200) | 1 | Pass |

### Vai trò / Phạm vi: Shared (Auth / RBAC / Dashboard / Notification / Warranty) (5 files, 46 kịch bản)

#### [`src/backend/tests/integration/shared/auth-rbac-api.spec.ts`](../../../src/backend/tests/integration/shared/auth-rbac-api.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-130` | L35 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > Health Check Endpoint (Public) | API-HEALTH-01: GET / trả về 200 và thông điệp server đang hoạt động | 1 | Pass |
| `AT-API-131` | L44 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > Authentication Middleware (authenticate) | API-AUTH-01: GET /api/intake không kèm token -> Trả về 401 Chưa đăng nhập | 1 | Pass |
| `AT-API-132` | L52 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > Authentication Middleware (authenticate) | API-AUTH-02: GET /api/intake với Bearer token giả mạo -> Trả về 401 Token không hợp lệ | 1 | Pass |
| `AT-API-133` | L62 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > Authentication Middleware (authenticate) | API-AUTH-03: Token hợp lệ nhưng tài khoản đã bị vô hiệu hóa (is_active: false) -> Trả về 401 | 1 | Pass |
| `AT-API-134` | L87 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > RBAC Authorization Middleware (authorize) | API-RBAC-01: Tài khoản vai trò CUSTOMER cố tình truy cập /api/intake -> Trả về 403 Forbidden | 1 | Pass |
| `AT-API-135` | L110 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > RBAC Authorization Middleware (authorize) | API-RBAC-02: Header x-portal: internal ngăn chặn CUSTOMER truy cập trang quản trị nội bộ | 1 | Pass |
| `AT-API-136` | L133 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > RBAC Authorization Middleware (authorize) | API-RBAC-03: Vai trò DESK STAFF truy cập /api/intake -> Trả về 200 và danh sách hàng đợi | 1 | Pass |
| `AT-API-137` | L172 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > RBAC Authorization Middleware (authorize) | API-RBAC-04: Vai trò SA (Service Advisor) truy cập /api/intake -> Trả về 200 OK | 1 | Pass |
| `AT-API-138` | L198 | Integration API - Authentication & RBAC Authorization (SPEC-AUTH-RBAC) > RBAC Authorization Middleware (authorize) | API-RBAC-05: Vai trò ADMIN truy cập /api/intake -> Trả về 200 OK | 1 | Pass |

#### [`src/backend/tests/integration/shared/dashboard-api.spec.ts`](../../../src/backend/tests/integration/shared/dashboard-api.spec.ts) (13 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-139` | L134 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/admin | DASH-01: Admin lấy dữ liệu dashboard thành công với đủ KPI, biểu đồ và audit logs | 1 | Pass |
| `AT-API-140` | L174 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/admin | ADM-DASH-API-01: Admin lấy dữ liệu dashboard với period=%s trả 200 OK cùng KPIs, rbacDistribution và actionableList | 3 | Pass |
| `AT-API-141` | L233 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/workshop | ADM-DASH-API-02: Admin có quyền truy cập chéo GET /api/dashboard/workshop trả 200 OK | 1 | Pass |
| `AT-API-142` | L291 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/manager | DASH-02: Manager lấy dữ liệu dashboard thành công gồm doanh thu, thông lượng xe và SLA | 1 | Pass |
| `AT-API-143` | L342 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/manager | DASH-MGR-REDESIGN: returns management insights and bounds active work orders | 1 | Pass |
| `AT-API-144` | L382 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/manager | DASH-MGR-CUSTOM: fills date buckets and returns QC, SLA, stock adjustment and low-stock alerts | 1 | Pass |
| `AT-API-145` | L449 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/sa | DASH-03: Service Advisor lấy dữ liệu KPI cá nhân hóa từ DB (không dùng số liệu giả) | 1 | Pass |
| `AT-API-146` | L511 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/sa | DASH-03-ISOLATION: Chặn xem dữ liệu SA khác kể cả khi truyền ?scope=workshop | 1 | Pass |
| `AT-API-147` | L553 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > GET /api/dashboard/staff | DASH-04: Staff / Kỹ thuật viên lấy dashboard công việc và tiếp nhận | 1 | Pass |
| `AT-API-148` | L577 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > Validation & Role Guards | DASH-05: Trả về 400 Bad Request nếu param :portal không hợp lệ | 1 | Pass |
| `AT-API-149` | L592 | Integration API - Multi-Portal Dashboard Engine (/api/dashboard/:portal) > Validation & Role Guards | DASH-06: Trả về 403 Forbidden nếu user không có quyền truy cập portal tương ứng | 1 | Pass |

#### [`src/backend/tests/integration/shared/notification-api.spec.ts`](../../../src/backend/tests/integration/shared/notification-api.spec.ts) (11 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-150` | L85 | Integration API - Notification Routes (/api/notifications) > Authentication | returns 401 when request has no authentication token | 1 | Pass |
| `AT-API-151` | L94 | Integration API - Notification Routes (/api/notifications) > GET /api/notifications | returns paginated notifications with standard API_CONVENTION envelope and supports unreadOnly filter | 1 | Pass |
| `AT-API-152` | L161 | Integration API - Notification Routes (/api/notifications) > GET /api/notifications | supports types and search query filters | 1 | Pass |
| `AT-API-153` | L233 | Integration API - Notification Routes (/api/notifications) > GET /api/notifications/:id | returns 200 with notification DTO for owner | 1 | Pass |
| `AT-API-154` | L274 | Integration API - Notification Routes (/api/notifications) > GET /api/notifications/:id | returns 404 when notification is owned by another user or non-existent | 1 | Pass |
| `AT-API-155` | L296 | Integration API - Notification Routes (/api/notifications) > GET /api/notifications/unread-count | returns unread notification count for authenticated user | 1 | Pass |
| `AT-API-156` | L319 | Integration API - Notification Routes (/api/notifications) > PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | marks own notification as read and returns updated DTO | 1 | Pass |
| `AT-API-157` | L368 | Integration API - Notification Routes (/api/notifications) > PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | prevents User A from marking User B notification as read (returns 404) | 1 | Pass |
| `AT-API-158` | L389 | Integration API - Notification Routes (/api/notifications) > PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | marks all unread notifications as read for authenticated user | 1 | Pass |
| `AT-API-159` | L416 | Integration API - Notification Routes (/api/notifications) > DELETE /api/notifications/:id | deletes own notification and returns 200 | 1 | Pass |
| `AT-API-160` | L435 | Integration API - Notification Routes (/api/notifications) > DELETE /api/notifications/:id | prevents User A from deleting User B notification (returns 404) | 1 | Pass |

#### [`src/backend/tests/integration/shared/rbac-hardening-api.spec.ts`](../../../src/backend/tests/integration/shared/rbac-hardening-api.spec.ts) (5 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-161` | L42 | Integration API - RBAC & Route Hardening | Blocks unauthenticated access to hardened /api/customers and /api/upload with 401 | 1 | Pass |
| `AT-API-162` | L53 | Integration API - RBAC & Route Hardening | Enforces 403 on /api/rbac/roles when user lacks rbac.role.view | 1 | Pass |
| `AT-API-163` | L78 | Integration API - RBAC & Route Hardening | Allows ADMIN with rbac.role.view to list roles | 1 | Pass |
| `AT-API-164` | L121 | Integration API - RBAC & Route Hardening | Rejects assigning permissions to TECHNICIAN via API (400) | 1 | Pass |
| `AT-API-165` | L155 | Integration API - RBAC & Route Hardening | Returns permissions on /api/auth/me/permissions for authenticated user | 1 | Pass |

#### [`src/backend/tests/integration/shared/warranty-api.spec.ts`](../../../src/backend/tests/integration/shared/warranty-api.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-249` | L97 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-01: GET /api/warranty/lookup trả 400 khi thiếu tham số và 404 khi không tìm thấy xe (UC-81) | 1 | Pass |
| `AT-API-250` | L111 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-02: GET /api/warranty/lookup trả VALID/EXPIRED cho chính chủ xe (200) và chặn CUSTOMER khác (403) (UC-81) | 1 | Pass |
| `AT-API-251` | L195 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-03: GET /api/warranty/vehicles/:vehicleId/eligibility validate ID (400) và trả kết quả cho SA (200) | 1 | Pass |
| `AT-API-252` | L219 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-04: GET /api/warranty/vehicles/:vehicleId/history chặn CUSTOMER (403) và cho phép SA lấy phiếu gốc (200) (UC-83) | 1 | Pass |
| `AT-API-253` | L247 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-05: POST /api/appointments với is_warranty=true chặn xe hết bảo hành (400) và tạo lịch hẹn bảo hành khi còn hạn (201) (UC-82) | 1 | Pass |
| `AT-API-254` | L340 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-06: POST /api/intake với intakeType=WARRANTY bắt buộc parentWorkOrderId (400) và tiếp nhận bảo hành thành công (201) (UC-83) | 1 | Pass |
| `AT-API-255` | L414 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-07: Báo giá có cả hạng mục bảo hành (0đ) và hạng mục tính phí tự động phân loại WorkOrder thành MIXED (UC-84) | 1 | Pass |
| `AT-API-256` | L502 | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-08: POST /api/invoices/:id/issue với hóa đơn bảo hành 0đ tự động chuyển Invoice -> PAID và WorkOrder -> FINANCIAL_CLEARED (UC-85) | 1 | Pass |

### Vai trò / Phạm vi: Desk Staff (Lễ tân & Thu ngân) (4 files, 50 kịch bản)

#### [`src/backend/tests/integration/staff/appointment-api.spec.ts`](../../../src/backend/tests/integration/staff/appointment-api.spec.ts) (14 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-166` | L99 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > GET /api/appointments (UC-12 & UC-18: Xem danh sách lịch hẹn) | APPT-API-01: Khách hàng xem danh sách lịch hẹn của chính mình -> 200 OK | 1 | Pass |
| `AT-API-167` | L129 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > GET /api/appointments (UC-12 & UC-18: Xem danh sách lịch hẹn) | APPT-API-02: Nhân viên lễ tân xem toàn bộ danh sách lịch hẹn kèm phân trang -> 200 OK | 1 | Pass |
| `AT-API-168` | L168 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > GET /api/appointments/:id (Chi tiết lịch hẹn) | APPT-API-03: Khách hàng xem chi tiết lịch hẹn của mình -> 200 OK | 1 | Pass |
| `AT-API-169` | L191 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > GET /api/appointments/:id (Chi tiết lịch hẹn) | APPT-API-04: Trả về 404 khi ID lịch hẹn không tồn tại trong hệ thống | 1 | Pass |
| `AT-API-170` | L204 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-05: Khách hàng tự đặt lịch hẹn thành công -> 201 Created | 1 | Pass |
| `AT-API-171` | L263 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-06: Báo lỗi 400 khi thiếu thông tin xe hoặc ngày hẹn bắt buộc | 1 | Pass |
| `AT-API-172` | L275 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-07: Báo lỗi 400 khi chọn giờ hẹn ngoài khung giờ hành chính (8:00 - 17:00) | 1 | Pass |
| `AT-API-173` | L295 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-08: Chặn trùng lịch hẹn khi xe đã có lịch trong cùng ngày -> 400 Bad Request | 1 | Pass |
| `AT-API-174` | L323 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PUT /api/appointments/:id (UC-13 & UC-19: Dời lịch hẹn) | APPT-API-09: Dời lịch hẹn thành công -> 200 OK & trạng thái RESCHEDULED | 1 | Pass |
| `AT-API-175` | L363 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PATCH /api/appointments/:id/confirm (UC-17: Lễ tân xác nhận lịch) | APPT-API-10: Xác nhận lịch hẹn thành công -> Status chuyển CONFIRMED | 1 | Pass |
| `AT-API-176` | L395 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-11: Khách hàng hủy lịch hẹn ở trạng thái REQUESTED thành công -> Status CANCELLED | 1 | Pass |
| `AT-API-177` | L429 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-12: Báo lỗi 400 khi hủy lịch mà không cung cấp lý do hủy | 1 | Pass |
| `AT-API-178` | L439 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-13: Chặn khách hàng tự hủy khi lịch đã CONFIRMED -> Báo lỗi 400 | 1 | Pass |
| `AT-API-179` | L460 | Integration API - Appointment Lifecycle (SPEC-APPT / UC-11, UC-12, UC-13, UC-14, UC-17, UC-18, UC-21) > PATCH /api/appointments/:id/arrive (UC-21: Tiếp nhận xe từ lịch hẹn) | APPT-API-14: Đánh dấu xe đã đến xưởng -> Sinh IntakeRecord và chuyển ARRIVED | 1 | Pass |

#### [`src/backend/tests/integration/staff/customer-api.spec.ts`](../../../src/backend/tests/integration/staff/customer-api.spec.ts) (5 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-180` | L63 | Customer API Integration Tests (/api/customers) | GET /api/customers returns paginated customer list and handles DB failure with 500 | 1 | Pass |
| `AT-API-181` | L99 | Customer API Integration Tests (/api/customers) | POST /api/customers creates customer + vehicle (201) and returns 400 on duplicate phone | 1 | Pass |
| `AT-API-182` | L137 | Customer API Integration Tests (/api/customers) | PUT /api/customers/:id updates customer info (200) and returns 400 when not found | 1 | Pass |
| `AT-API-183` | L163 | Customer API Integration Tests (/api/customers) | DELETE /api/customers/:id, PATCH /restore, and DELETE /hard enforce guardrails and succeed cleanly | 1 | Pass |
| `AT-API-184` | L200 | Customer API Integration Tests (/api/customers) | GET /api/customers/:id/service-history returns customer service history (200) and 400 when missing | 1 | Pass |

#### [`src/backend/tests/integration/staff/intake-api.spec.ts`](../../../src/backend/tests/integration/staff/intake-api.spec.ts) (9 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-185` | L55 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-01: Tạo phiếu Walk-in thành công cho xe và khách có sẵn | 1 | Pass |
| `AT-API-186` | L107 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-02: Tạo phiếu Tow-in thành công với thông tin đơn vị cứu hộ | 1 | Pass |
| `AT-API-187` | L155 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-03: Báo lỗi 400 khi tiếp nhận Tow-in mà không điền đơn vị cứu hộ | 1 | Pass |
| `AT-API-188` | L173 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-04: Chặn tạo trùng tiếp nhận khi xe đã có trong hàng đợi QUEUED | 1 | Pass |
| `AT-API-189` | L204 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-05: Báo lỗi 400 khi thiếu thời điểm đến (arrivedAt) | 1 | Pass |
| `AT-API-190` | L221 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > GET /api/intake/:id (Lấy chi tiết phiếu tiếp nhận) | INT-API-06: Lấy chi tiết phiếu tiếp nhận thành công | 1 | Pass |
| `AT-API-191` | L243 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > GET /api/intake/:id (Lấy chi tiết phiếu tiếp nhận) | INT-API-07: Trả về 404 khi ID phiếu tiếp nhận không tồn tại | 1 | Pass |
| `AT-API-192` | L257 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > PATCH /api/intake/:id/cancel (Hủy phiếu tiếp nhận) | INT-API-08: Hủy phiếu tiếp nhận thành công khi đang ở trạng thái QUEUED | 1 | Pass |
| `AT-API-193` | L276 | Integration API - Vehicle Intake Management (SPEC-INTAKE / UC-21) > PATCH /api/intake/:id/cancel (Hủy phiếu tiếp nhận) | INT-API-09: Chặn hủy phiếu tiếp nhận đã chuyển đổi thành Work Order (CONVERTED) | 1 | Pass |

#### [`src/backend/tests/integration/staff/invoice-payment-api.spec.ts`](../../../src/backend/tests/integration/staff/invoice-payment-api.spec.ts) (22 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-API-194` | L127 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-01: Khách hàng lấy danh sách hóa đơn và thống kê Bento thành công -> 200 OK | 1 | Pass |
| `AT-API-195` | L176 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-02: Báo lỗi 401 Unauthorized khi không gửi Access Token | 1 | Pass |
| `AT-API-196` | L181 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-03: Chặn nhân viên (SA) truy cập endpoint /my-invoices của khách hàng -> 403 Forbidden | 1 | Pass |
| `AT-API-197` | L191 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-04: Khách hàng xem chi tiết hóa đơn của chính mình -> 200 OK | 1 | Pass |
| `AT-API-198` | L230 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-05: Chặn Customer xem hóa đơn của khách hàng khác -> 403 Forbidden | 1 | Pass |
| `AT-API-199` | L246 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-06: Nhân viên (DESK STAFF) được phép xem hóa đơn của bất kỳ khách nào -> 200 OK | 1 | Pass |
| `AT-API-200` | L278 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-07: Báo lỗi 400 khi ID hóa đơn trên URL không hợp lệ | 1 | Pass |
| `AT-API-201` | L287 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-08: Trả về 404 khi không tìm thấy hóa đơn | 1 | Pass |
| `AT-API-202` | L300 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/billing-queue (UC-27: Hàng chờ lập hóa đơn) | INV-API-09: Nhân viên quầy lấy danh sách hàng chờ và counters thành công -> 200 OK | 1 | Pass |
| `AT-API-203` | L332 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/billing-queue (UC-27: Hàng chờ lập hóa đơn) | INV-API-10: Chặn Khách hàng truy cập hàng chờ lập hóa đơn -> 403 Forbidden | 1 | Pass |
| `AT-API-204` | L342 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/preview (UC-27: Xem trước hóa đơn dự kiến) | INV-API-11: Lấy thông tin preview thành công khi Work Order đủ điều kiện -> 200 OK | 1 | Pass |
| `AT-API-205` | L389 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/preview (UC-27: Xem trước hóa đơn dự kiến) | INV-API-12: Báo lỗi 400 khi thiếu workOrderId hoặc workOrderId không hợp lệ | 1 | Pass |
| `AT-API-206` | L399 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices (UC-27: Tạo hóa đơn nháp) | INV-API-13: Tạo hóa đơn nháp thành công -> 201 Created | 1 | Pass |
| `AT-API-207` | L467 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/issue (UC-27: Phát hành hóa đơn) | INV-API-14: Phát hành hóa đơn nháp thành công -> 200 OK | 1 | Pass |
| `AT-API-208` | L501 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-15: Ghi nhận thanh toán tiền mặt thành công -> 201 Created | 1 | Pass |
| `AT-API-209` | L566 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-16: Báo lỗi 422 khi số tiền thanh toán không bằng amount_due | 1 | Pass |
| `AT-API-210` | L586 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-17: Chặn SA ghi nhận thanh toán -> 403 Forbidden | 1 | Pass |
| `AT-API-211` | L600 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/payments/sepay (SPEC-SEPAY: Tạo phiên thanh toán SePay) | INV-API-18: Khởi tạo phiên thanh toán SePay thành công -> 201 Created | 1 | Pass |
| `AT-API-212` | L633 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/invoices/:id/payments/sepay (SPEC-SEPAY: Tạo phiên thanh toán SePay) | INV-API-19: Chặn khách hàng khác tạo thanh toán cho hóa đơn không thuộc về mình -> 403 Forbidden | 1 | Pass |
| `AT-API-213` | L653 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/payments/sepay/ipn (SPEC-SEPAY: Webhook IPN) | INV-API-20: Xử lý IPN thành công khi X-Secret-Key hợp lệ -> 200 OK & FINANCIAL_CLEARED | 1 | Pass |
| `AT-API-214` | L715 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > POST /api/payments/sepay/ipn (SPEC-SEPAY: Webhook IPN) | INV-API-21: Từ chối xử lý khi X-Secret-Key không khớp -> 401 Unauthorized | 1 | Pass |
| `AT-API-215` | L730 | Integration API - Invoice & Payment Portal (SPEC-INV / UC-16, UC-27, UC-28) > GET /api/invoices/:id/payments/status (Kiểm tra trạng thái hóa đơn) | INV-API-22: Lấy trạng thái hóa đơn thành công -> 200 OK | 1 | Pass |

## 5. Frontend E2E Tests (Playwright Chromium) — 14 files, 108 kịch bản

### Vai trò / Phạm vi: Admin (4 files, 25 kịch bản)

#### [`src/frontend/e2e/admin/admin-catalogs-jobs.spec.ts`](../../../src/frontend/e2e/admin/admin-catalogs-jobs.spec.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-001` | L36 | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-01: Tìm kiếm và phân trang danh sách loại công việc | 1 | Pass |
| `AT-E2E-002` | L89 | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-02: Tạo mới và chỉnh sửa loại công việc | 1 | Pass |
| `AT-E2E-003` | L165 | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-03: Toggle active & Delete qua ConfirmModal (bao gồm lỗi 400 khi đang được sử dụng) | 1 | Pass |
| `AT-E2E-004` | L293 | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-01: Bento summary interactive filter tiles, dropdown filterType và search đồng bộ | 1 | Pass |
| `AT-E2E-005` | L348 | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-02: Tạo danh mục mới và chỉnh sửa (catalogType bị disabled khi edit) | 1 | Pass |
| `AT-E2E-006` | L441 | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-03: Toggle active & Delete qua ConfirmModal (bao gồm lỗi 400 khi đang được tham chiếu) | 1 | Pass |

#### [`src/frontend/e2e/admin/admin-dashboard-config.spec.ts`](../../../src/frontend/e2e/admin/admin-dashboard-config.spec.ts) (5 kịch bản — FAIL (2 Pass / 3 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-007` | L82 | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-01: Chuyển đổi DashboardFilterBar gọi lại API với query period tương ứng và cập nhật 4 KPICards | 1 | Fail |
| `AT-E2E-008` | L124 | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-02: Chuyển đổi tabs ALL/ACTIVE/LOCKED trên TelemetryMiniBars và tìm kiếm trên DashboardActionTable | 1 | Pass |
| `AT-E2E-009` | L153 | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-03: Nhấn Chi tiết trên dòng người dùng gọi GET /api/users/:id và hiển thị UserDetailModal | 1 | Pass |
| `AT-E2E-010` | L211 | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-04: Xử lý Empty State và Error State (API 500) không gây crash trang | 1 | Fail |
| `AT-E2E-011` | L430 | Admin System Configuration Full E2E (2.1 -> 2.5 + Cross-Portal Maintenance) | E2E-ADM-SYSCFG-01: Cấu hình Xưởng, Giao diện, Lịch hẹn nghỉ giữa ca, Thông báo & Hẹn giờ/Bật/Tắt Bảo trì liên thông 2 cổng | 1 | Fail |

#### [`src/frontend/e2e/admin/admin-iam-employees.spec.ts`](../../../src/frontend/e2e/admin/admin-iam-employees.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-012` | L63 | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-01: Lọc theo search input, URL ?search=, role pills, status dropdown và phân trang | 1 | Pass |
| `AT-E2E-013` | L114 | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-02: Tạo tài khoản mới và chỉnh sửa tài khoản (email bị disabled) | 1 | Pass |
| `AT-E2E-014` | L211 | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-03: Đổi mật khẩu qua Reset Password modal (validate >= 6 ký tự) | 1 | Pass |
| `AT-E2E-015` | L258 | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-04: Toggle khóa/mở khóa tài khoản và chặn tự khóa chính mình (isCurrentUser) | 1 | Pass |
| `AT-E2E-016` | L444 | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-01: Bento summary tiles toggle filterStatus, kết hợp search, filterPos và TablePagination | 1 | Pass |
| `AT-E2E-017` | L549 | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-02: Mở EmployeeDetailModal, kiểm tra badge chức vụ, kỹ năng, IAM user và nút Chỉnh sửa hồ sơ | 1 | Pass |
| `AT-E2E-018` | L613 | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-03: Create/Edit nhân viên — ComboBox link/unlink userId & ẩn/hiện skillIds theo role | 1 | Pass |
| `AT-E2E-019` | L721 | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-04: Deactivate gặp lỗi guardrail 400 hiển thị thông báo rõ ràng & Reactivate thành công | 1 | Pass |

#### [`src/frontend/e2e/admin/admin-services.spec.ts`](../../../src/frontend/e2e/admin/admin-services.spec.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-020` | L45 | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-01: Lọc danh sách theo search, dropdown filterCat và phân trang | 1 | Pass |
| `AT-E2E-021` | L154 | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-02: Tạo & Sửa dịch vụ với cả 3 chế độ giá (FIXED, VEHICLE_SIZE, LABOUR_PARTS) | 1 | Pass |
| `AT-E2E-022` | L308 | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-03 & 04: Toggle kích hoạt và Xóa dịch vụ (soft-deactivation vs hard-delete) | 1 | Pass |
| `AT-E2E-023` | L461 | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-01: Tìm kiếm theo tên và phân trang danh sách nhóm dịch vụ | 1 | Pass |
| `AT-E2E-024` | L552 | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-02: Tạo mới và chỉnh sửa nhóm dịch vụ (name, description, isActive) | 1 | Pass |
| `AT-E2E-025` | L672 | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-03: Xóa nhóm dịch vụ qua ConfirmModal (soft-deactivate khi templatesCount > 0 và hard-delete khi === 0) | 1 | Pass |

### Vai trò / Phạm vi: Service Advisor (SA) (2 files, 14 kịch bản)

#### [`src/frontend/e2e/advisor/advisor-portal-queue.spec.ts`](../../../src/frontend/e2e/advisor/advisor-portal-queue.spec.ts) (6 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-026` | L100 | Service Advisor Portal E2E: Overview (/advisor) & Analytics Dashboard (/advisor/dashboard) | E2E-SA-OVR-01: /advisor Bento cards, 8-stage bars, WO table, right widget filters, Error + Retry & 5 viewports | 1 | Pass |
| `AT-E2E-027` | L205 | Service Advisor Portal E2E: Overview (/advisor) & Analytics Dashboard (/advisor/dashboard) | E2E-SA-DASH-01: /advisor/dashboard DashboardFilterBar, scope switcher, no hydration errors & 5 viewports | 1 | Pass |
| `AT-E2E-028` | L387 | Service Advisor Portal E2E: Intake Queue (/advisor/intake-queue) | E2E-SA-INT-01: Stats, 3 tabs QUEUED/CONVERTED/CANCELLED, IntakeDetailModal với Cỡ vừa & tạo WO redirect | 1 | Pass |
| `AT-E2E-029` | L452 | Service Advisor Portal E2E: Intake Queue (/advisor/intake-queue) | E2E-SA-INT-02: Empty state, Error toast + Retry via Làm mới, và 5 viewports | 1 | Pass |
| `AT-E2E-030` | L593 | Service Advisor Portal E2E: Work Orders List (/advisor/work-orders) | E2E-SA-WO-01: ?search= URL sync, status pill & dropdown filters, và TablePagination | 1 | Pass |
| `AT-E2E-031` | L683 | Service Advisor Portal E2E: Work Orders List (/advisor/work-orders) | E2E-SA-WO-02: Empty state, Error toast + Retry via Làm mới, và 5 viewports | 1 | Pass |

#### [`src/frontend/e2e/advisor/advisor-wo-execution.spec.ts`](../../../src/frontend/e2e/advisor/advisor-wo-execution.spec.ts) (8 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-032` | L395 | SA Portal E2E: Work Order Detail Tabs (/advisor/work-orders/[id]) | E2E-SA-DET-01: Sticky Header + ChevronPipeline, Keep-Alive 6 Tabs + ?tab= URL sync, 5-viewport overflow check | 1 | Pass |
| `AT-E2E-033` | L468 | SA Portal E2E: Work Order Detail Tabs (/advisor/work-orders/[id]) | E2E-SA-DET-02: Verify key interactions across all 6 tabs at 960x1440 | 1 | Pass |
| `AT-E2E-034` | L944 | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-44 & UC-05: Service Advisor login and dashboard navigation | 1 | Pass |
| `AT-E2E-035` | L959 | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-16 & UC-18: Service Advisor Work Order Tab Management | 1 | Pass |
| `AT-E2E-036` | L993 | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-72 & UC-18: AI Job Planner with anti-duplication detection and apply flow | 1 | Pass |
| `AT-E2E-037` | L1034 | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | SA Portal Bento Redesign: 3-Tone Hero Cards, Clean WO Detail & 5-Viewport Responsive Verification | 1 | Pass |
| `AT-E2E-100` | L1111 | SA Portal E2E: Close Work Order (UC-43) | E2E-SA-CLS-01: Cố vấn đóng hồ sơ Phiếu công việc sau khi đã Xuất xưởng (RELEASED -> CLOSED) (UC-43) | 1 | Pass |
| `AT-E2E-101` | L1175 | SA Portal E2E: Close Work Order (UC-43) | E2E-SA-CLS-02: Hồ sơ đã CLOSED hiển thị chỉ đọc và không cho đóng lại lần nữa (UC-43) | 1 | Pass |

### Vai trò / Phạm vi: Customer (3 files, 33 kịch bản)

#### [`src/frontend/e2e/customer/customer-ai-chat.spec.ts`](../../../src/frontend/e2e/customer/customer-ai-chat.spec.ts) (8 kịch bản — FAIL (5 Pass / 3 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-038` | L9 | Customer AI Support Chatbot — Dual-Mode Concierge E2E | Guest consults on /home, sees >=44px chips, saves booking intent, and promotes session upon Login | 1 | Fail |
| `AT-E2E-039` | L92 | Customer AI Support Chatbot — Dual-Mode Concierge E2E | Authenticated customer triggers VIEW_QUOTATION & VIEW_INVOICE with Auto-Minimize, and Logout clears sessionStorage | 1 | Fail |
| `AT-E2E-040` | L183 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Mobile 390x844: FAB >= 52x52px, Bottom Sheet has zero horizontal overflow, >= 44px touch targets, unified chips & no duplicate labels | 1 | Pass |
| `AT-E2E-041` | L325 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Mobile 390x844: Modal z-50 covers z-40 chat FAB without overlapping CTA footer | 1 | Fail |
| `AT-E2E-042` | L363 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | 4-State UI: HTTP 500 triggers friendly Vietnamese error + >=44px retry button, and retry recovers without duplicating user message | 1 | Pass |
| `AT-E2E-043` | L443 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | 4-State UI: HTTP 429 rate-limit renders empathetic Vietnamese cooldown copy and recovers on retry | 1 | Pass |
| `AT-E2E-044` | L514 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Fallback Seamless Reply: renders fallback reply cleanly without internal fallback footer tag when is_fallback is true | 1 | Pass |
| `AT-E2E-045` | L556 | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | XSS Safety: Markdown parser escapes <script> and <img onerror> payloads while safely bolding currency | 1 | Pass |

#### [`src/frontend/e2e/customer/customer-portal-core.spec.ts`](../../../src/frontend/e2e/customer/customer-portal-core.spec.ts) (13 kịch bản — FAIL (11 Pass / 2 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-046` | L9 | Customer Portal — Public Home (/home) | renders hero, cycles garage photos carousel, and switches process steps | 1 | Pass |
| `AT-E2E-047` | L39 | Customer Portal — Public Home (/home) | displays 4-state Service Catalog: pricing formats, category filter, search, pagination, and empty reset | 1 | Pass |
| `AT-E2E-048` | L88 | Customer Portal — Public Home (/home) | handles Service Catalog API error and recovers on retry | 1 | Pass |
| `AT-E2E-049` | L131 | Customer Portal — Public Home (/home) | supports GPS directions toggle on embedded Google Maps | 1 | Fail |
| `AT-E2E-050` | L159 | Customer Portal — Authentication, OTP & Session Guards | Login: banners, 401 error, 429 lockout countdown, and successful redirect to /home | 1 | Pass |
| `AT-E2E-051` | L232 | Customer Portal — Authentication, OTP & Session Guards | Register + Verify OTP flow completes signup and redirects to /home | 1 | Pass |
| `AT-E2E-052` | L296 | Customer Portal — Authentication, OTP & Session Guards | Forgot Password -> Verify OTP -> Reset Password complete flow | 1 | Pass |
| `AT-E2E-053` | L346 | Customer Portal — Authentication, OTP & Session Guards | AuthGuard redirects unauthenticated users and SessionWatcher logs out on 401 heartbeat | 1 | Fail |
| `AT-E2E-054` | L381 | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-01 & UC-02: Login redirects customer to /home cleanly | 1 | Pass |
| `AT-E2E-055` | L435 | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | Overview & Profile tabs: displays KPIs and updates customer profile via ConfirmModal | 1 | Pass |
| `AT-E2E-056` | L475 | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-03 Vehicles CRUD: redirect, validation, create, edit, soft-deactivate and restore | 1 | Pass |
| `AT-E2E-057` | L515 | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-04 Lazy CustomerBookingModal (3-step) + Reschedule & Cancel existing appointment | 1 | Pass |
| `AT-E2E-058` | L565 | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-04 Standalone /customer/appointments/new 3-Step Wizard flow | 1 | Pass |

#### [`src/frontend/e2e/customer/customer-post-service.spec.ts`](../../../src/frontend/e2e/customer/customer-post-service.spec.ts) (12 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-059` | L9 | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-15 TrackingView: loads CheckIn, QC, and Quotation Approve flow | 1 | Pass |
| `AT-E2E-060` | L46 | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-15 TrackingView: Quotation Reject / Revise flow submits customer feedback | 1 | Pass |
| `AT-E2E-061` | L71 | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-16 InvoicesView: filter, deferred search, lazy InvoiceDetailModal, and SePay sandbox payment | 1 | Pass |
| `AT-E2E-062` | L112 | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | HistoryView & lazy HistoryDetailModal navigate cleanly across all 4 sub-tabs | 1 | Pass |
| `AT-E2E-063` | L151 | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | NotificationBell: marks notification as read and opens lazy NotificationDetailModal | 1 | Pass |
| `AT-E2E-064` | L246 | Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses) | E2E-CUST-WAR-01: /customer/warranty 4-state error + retry, 2 statuses (Còn hạn / Quá hạn), filter tabs & no ODO input | 1 | Pass |
| `AT-E2E-065` | L298 | Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses) | E2E-CUST-WAR-02: /customer/profile?tab=warranty embeds WarrantyView without header title | 1 | Pass |
| `AT-E2E-066` | L322 | Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses) | E2E-CUST-WAR-03: Responsive layout check across 4 viewports (390, 768, 1024, 1440) | 1 | Pass |
| `AT-E2E-067` | L361 | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Stacking-Context Guard: Modals sit above PublicHeader without header overlap | 1 | Pass |
| `AT-E2E-068` | L395 | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Multi-Viewport Zero Horizontal Overflow across Desktop (1440), Tablet (768), and Mobile (390) | 1 | Pass |
| `AT-E2E-069` | L426 | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Mobile Drawer, 2-Col Footer, Horizontal Scrollbars, and Tracking/History UI fixes hold | 1 | Pass |
| `AT-E2E-070` | L478 | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Accessibility: prefers-reduced-motion keeps modals and pages fully visible without stuck opacity | 1 | Pass |

### Vai trò / Phạm vi: Manager (1 file, 7 kịch bản)

#### [`src/frontend/e2e/manager/manager-inventory-reports.spec.ts`](../../../src/frontend/e2e/manager/manager-inventory-reports.spec.ts) (7 kịch bản — PASS)

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-102` | L61 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-CAT-01: Quản lý tạo mới danh mục phụ tùng tại /part-categories (UC-45, UC-46) | 1 | Pass |
| `AT-E2E-103` | L134 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-SKU-01: Quản lý thêm mới biến thể phụ tùng SKU tại /inventory (UC-47) | 1 | Pass |
| `AT-E2E-104` | L235 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-SUP-01: Quản lý thêm mới Nhà cung cấp tại tab Nhà cung cấp (UC-50) | 1 | Pass |
| `AT-E2E-105` | L295 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-GR-01: Lập phiếu nhập kho hiển thị cảnh báo Giá vốn TB dự kiến >= Giá bán và Ghi sổ thành công (UC-51, UC-52) | 1 | Pass |
| `AT-E2E-106` | L388 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-RPT-01: Quản lý xem đầy đủ 5 thẻ Báo cáo & Thống kê v2 tại /reports (UC-54, UC-86) | 1 | Pass |
| `AT-E2E-107` | L528 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-ERR-01: Hiển thị trạng thái lỗi & Thử tải lại khi API báo cáo gặp sự cố 500 (UC-54) | 1 | Pass |
| `AT-E2E-108` | L576 | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-RBAC-01: MANAGER giám sát Phiếu công việc ở chế độ Chỉ xem (ReadOnlyROModal) từ Bảng điều hành xưởng | 1 | Pass |

### Vai trò / Phạm vi: Shared (Auth / RBAC / Dashboard / Notification / Warranty) (2 files, 15 kịch bản)

#### [`src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts`](../../../src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts) (12 kịch bản — FAIL (7 Pass / 5 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-071` | L8 | E2E Sprint 3: Authentication & RBAC Security Guards | UC-01 & UC-44 RBAC Guard: Block Customer role from logging into Internal Web portal | 1 | Pass |
| `AT-E2E-072` | L47 | E2E Sprint 3: Authentication & RBAC Security Guards | UC-01 Session Guard: Auto-clear previous Customer session if loaded on Internal Web | 1 | Pass |
| `AT-E2E-073` | L277 | Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD) | AUDIT-01: Admin Dashboard (/admin) - Xác thực cấu trúc KPI, Biểu đồ RBAC và Danh sách tài khoản | 1 | Fail |
| `AT-E2E-074` | L301 | Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD) | AUDIT-02: Manager Dashboard (/dashboard) - Kiểm tra Doanh thu, Lọc chéo trạng thái và Lệnh xe | 1 | Fail |
| `AT-E2E-075` | L317 | Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD) | AUDIT-03: Service Advisor Dashboard (/advisor/dashboard) - Kiểm tra chuyển đổi Scope (Việc của tôi vs Toàn xưởng) | 1 | Pass |
| `AT-E2E-076` | L334 | Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD) | AUDIT-04: Staff Dashboard (/staff/dashboard) - Kiểm tra điều phối công việc và hàng đợi kỹ thuật | 1 | Pass |
| `AT-E2E-077` | L345 | Multi-Portal Interactive Dashboard & Taste Audit (SPEC-MULTI-PORTAL-DASHBOARD) | AUDIT-05: Visual Taste & Viewport Audit (390px Mobile & 1440px Desktop) | 1 | Fail |
| `AT-E2E-078` | L590 | SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles | 1. Staff Dashboard (/staff): SaaS Shell, Bento Grid, Wave Chart, Collapse & 4-Viewport Audit | 1 | Pass |
| `AT-E2E-079` | L647 | SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles | 2. Manager Dashboard (/dashboard): Blue SaaS Bento, Wave Chart, View Toggle & 4-Viewport Audit | 1 | Fail |
| `AT-E2E-080` | L683 | SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles | 3. Admin Dashboard (/accounts): IAM Bento Hero, Wave Chart, Modal & 4-Viewport Audit | 1 | Pass |
| `AT-E2E-081` | L724 | SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles | 4. Redesigned Sub-Pages & Harmonic Sidebar Tone Switcher Audit (Staff, Manager, Admin) | 1 | Fail |
| `AT-E2E-082` | L777 | SaaS Dashboard Redesign E2E: Staff, Manager & Admin Roles | 5. Enterprise Goods Receipt & Inventory 3-Tab Workspace (/inventory): MWA Simulation, Ledger & Stock Card | 1 | Pass |

#### [`src/frontend/e2e/shared/internal-warranty.spec.ts`](../../../src/frontend/e2e/shared/internal-warranty.spec.ts) (3 kịch bản — FAIL (1 Pass / 2 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-083` | L44 | Internal Portal E2E: Warranty Synchronization (Months-Only, UC-81..UC-86) | E2E-INT-WAR-01: Manager Warranty Report (/reports - UC-86) renders KPIs, chart & faulty parts | 1 | Fail |
| `AT-E2E-084` | L105 | Internal Portal E2E: Warranty Synchronization (Months-Only, UC-81..UC-86) | E2E-INT-WAR-02: Staff Intake (/staff/intake) months-only WarrantyIntakeModal & Billing 0đ badge | 1 | Pass |
| `AT-E2E-085` | L267 | Internal Portal E2E: Warranty Synchronization (Months-Only, UC-81..UC-86) | E2E-INT-WAR-03: Responsive layout check across 4 viewports (390, 768, 1024, 1440) | 1 | Fail |

### Vai trò / Phạm vi: Desk Staff (Lễ tân & Thu ngân) (2 files, 14 kịch bản)

#### [`src/frontend/e2e/staff/staff-intake-billing.spec.ts`](../../../src/frontend/e2e/staff/staff-intake-billing.spec.ts) (5 kịch bản — FAIL (4 Pass / 1 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-086` | L108 | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-01: Hiển thị hàng đợi tiếp nhận, chuyển tab trạng thái, tìm kiếm & validate WalkIn/TowIn modals | 1 | Pass |
| `AT-E2E-087` | L161 | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-02: Error banner Retry khi API 500, Empty state CTA và kiểm tra 4 viewports | 1 | Pass |
| `AT-E2E-088` | L203 | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-03: Chi tiết phiếu tiếp nhận trạng thái Đã hủy hiển thị Lý do hủy phiếu | 1 | Pass |
| `AT-E2E-089` | L320 | Desk-Staff Portal E2E: Billing Queue (/staff/billing) & Payment (/staff/billing/[id]) | E2E-STF-BIL-01: /staff/billing chuyển tab, Error Retry, Empty state + Xóa tìm kiếm và phân trang | 1 | Pass |
| `AT-E2E-090` | L427 | Desk-Staff Portal E2E: Billing Queue (/staff/billing) & Payment (/staff/billing/[id]) | E2E-STF-BIL-02: /staff/billing/101 mở PaymentModal (VietQR SePay & Tiền mặt), tính tiền thối & pass 4 viewports | 1 | Fail |

#### [`src/frontend/e2e/staff/staff-reception.spec.ts`](../../../src/frontend/e2e/staff/staff-reception.spec.ts) (9 kịch bản — FAIL (7 Pass / 2 Fail))

| Mã Test | Dòng | Nhóm (`describe`) | Tên kịch bản (`it` / `test`) | Biến thể | Trạng thái |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `AT-E2E-091` | L119 | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-OVR-01: /staff hiển thị Bento Grid, Wave Chart, lọc Live Queue và điều hướng tới /staff/intake | 1 | Pass |
| `AT-E2E-092` | L160 | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-OVR-02: /staff hiển thị banner lỗi và nút Thử lại khi API lỗi 500, phục hồi khi Retry | 1 | Pass |
| `AT-E2E-093` | L197 | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-DASH-01: /staff/dashboard render sạch không lỗi hydration, đổi filter scope và pass 4 viewports | 1 | Pass |
| `AT-E2E-094` | L379 | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-01: Chuyển view Ngày/Tuần/Tháng, lọc nhanh, mở & validate CreateAppointmentModal | 1 | Fail |
| `AT-E2E-095` | L478 | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-02: Error banner Retry khi API 500, Empty state và audit 4 viewports | 1 | Pass |
| `AT-E2E-096` | L522 | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-03: Thêm nhanh phương tiện ở Bước 1 khi khách hàng chưa có xe | 1 | Fail |
| `AT-E2E-097` | L649 | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-01: Hiển thị khách hàng, chuyển tab, và inline validation CustomerFormModal (validators.ts) | 1 | Pass |
| `AT-E2E-098` | L705 | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-02: Error banner Retry khi API 500, Empty state + CTA và audit 4 viewports | 1 | Pass |
| `AT-E2E-099` | L749 | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-03: CustomerDetailModal hiển thị Lịch sử dịch vụ tại xưởng & Retry khi lỗi | 1 | Pass |

---

## 6. TÌNH TRẠNG LỖI ĐÃ XỬ LÝ & 18 KỊCH BẢN PLAYWRIGHT E2E FAIL (2026-12-09)

1. **21 kịch bản Backend Fail trước đó (ngày 2026-12-08):** Đã xử lý triệt để `21/21` trong Phase 0 (`appointment-service.spec.ts`, `auth-rbac-api.spec.ts`, `appointment-api.spec.ts`, `customer-api.spec.ts`). Toàn bộ `62/62` file Backend (`787/787` kịch bản), `2/2` file Frontend Unit (`35/35`) và `1/1` file Infrastructure (`6/6`) đều **PASS 100%**.
2. **18 kịch bản Playwright E2E Fail (trên `108` tổng kịch bản ngày 2026-12-09 — đều là spec cũ trước các đợt nâng cấp UI gần đây):**
   - `admin-dashboard-config.spec.ts` (`3` fail: `E2E-ADM-DASH-01`, `DASH-04`, `SYSCFG-01`): không tìm thấy heading cũ (`Tổng quan Hệ thống & Phân quyền IAM`, `Thông tin Xưởng Dịch Vụ`).
   - `auth-rbac-dashboards.spec.ts` (`5` fail: `AUDIT-01`, `AUDIT-02`, `AUDIT-05`, `2. Manager Dashboard`, `4. Redesigned Sub-Pages`): selector tiêu đề/heading dashboard & sub-page cũ đã thay đổi sau redesign.
   - `internal-warranty.spec.ts` (`2` fail: `E2E-INT-WAR-01`, `WAR-03`): tìm nút tab v1 `Doanh thu` trên `/reports` đã được thay bằng 5 tab v2 (`Tổng quan`, `Tài chính`, `Vận hành`, `Kho phụ tùng`, `Chất lượng & Bảo hành`) — đã có `AT-E2E-106` kiểm chứng đầy đủ thay thế.
   - `customer-ai-chat.spec.ts` (`3` fail): timeout tìm text `Nguyễn Văn Khách` và `ai-chat-action-VIEW_QUOTATION` trong `ai-chat-panel`.
   - `customer-portal-core.spec.ts` (`2` fail): không thấy nút `Xem lại vị trí xưởng` trên bản đồ và `AuthGuard` giữ ở `/customer/profile?tab=overview` thay vì redirect `/login`.
   - `staff-intake-billing.spec.ts` (`1` fail: `E2E-STF-BIL-02`): không thấy `input[type="number"]` sau khi chọn `Tiền mặt`.
   - `staff-reception.spec.ts` (`2` fail: `E2E-STF-APT-01`, `APT-03`): badge `30H-123.45` không ổn định khi click và thiếu text `Chưa có phương tiện trong hồ sơ`.
