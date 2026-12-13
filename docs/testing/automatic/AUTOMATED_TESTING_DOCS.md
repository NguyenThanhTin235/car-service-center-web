# HƯỚNG DẪN KIỂM THỬ TỰ ĐỘNG
## Car Service Center

- **Cập nhật:** 2026-12-12
- **Phạm vi:** Backend Unit / Integration, Frontend Unit, AWS CDK Infra, Playwright E2E.
- **Danh mục test theo mã:** [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) (**913** khai báo trên **79** file, phân loại thành **706 ca Nghiệp vụ / Truy vết** và **207 ca Hàm phụ / Coverage**)
- **Danh mục test truy vết tinh gọn:** [`TRACEABLE_AUTOMATED_TEST_CASES.md`](./TRACEABLE_AUTOMATED_TEST_CASES.md) (**706 ca Nghiệp vụ / Truy vết** trên **78** file khớp 100% với ma trận)
- **Ma trận Use Case:** [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) (ánh xạ `706` ca `Nghiệp vụ / Truy vết` gắn trực tiếp với `91/91` Use Case & `NFR-SYS` theo Phương án 1; `207` ca hàm phụ/kỹ thuật được giữ trong CI để tính Code Coverage)
- **Kế hoạch tái cấu trúc:** [`REFACTOR_PLAN.md`](./REFACTOR_PLAN.md)

## Trạng thái đã xác minh

| Tầng | File | Khai báo có mã AT | Lượt thực thi | Kết quả lần chạy |
| :--- | ---: | ---: | ---: | :--- |
| Backend Unit | 39 | 507 | Đã tính trong tổng Backend | 780/782 Backend pass (2 pre-existing fail ở `AT-UT-317`, `AT-UT-318`) |
| Backend Integration / API | 23 | 260 | Đã tính trong tổng Backend | Pass (trong lần chạy `npm test` ngày 2026-12-12) |
| Frontend Unit — Customer | 1 | 30 | 30 | Pass (`30/30`) |
| Frontend Unit — Internal | 1 | 12 | 12 | Pass (`12/12`) |
| AWS CDK Infra | 1 | 6 | 6 | Pass (`6/6`) |
| Playwright E2E | 14 | 98 | 98 | Pass ở lần chạy T4 (`98/98`) |
| **Tổng** | **79** | **913** | **928** | **926/928 pass (2 pre-existing fail tại `inventory-management.spec.ts`)** |

> Backend chạy `npm test` ngày `2026-12-12`: 61/62 file và 780/782 test pass; 2 ca pre-existing fail thuộc `tests/unit/manager/inventory-management.spec.ts` (`AT-UT-317`, `AT-UT-318` do chưa mock `prisma.partCategory.findUnique` trước khi gọi `service.createItem`). Đã gỡ bỏ hoàn toàn kiểm thử Báo cáo Bảo hành (`warranty-report.spec.ts`, `AT-UT-329..330`, `AT-API-150`) và bổ sung `AT-FE-CUST-029..030` cho đặt lịch bảo hành. Xem [`COVERAGE_REPORT_TEMPLATE.md`](../COVERAGE_REPORT_TEMPLATE.md) để biết chi tiết độ phủ.

## Cấu trúc test

```text
src/backend/tests/
  unit/{admin,advisor,customer,manager,shared,staff,nfr}/
  integration/{admin,advisor,customer,manager,shared,staff,nfr}/
src/frontend/apps/customer-web/tests/unit/
src/frontend/apps/internal-web/tests/unit/
src/frontend/e2e/{admin,advisor,customer,manager,shared,staff}/
infra/test/
```

- **Backend Unit:** quy tắc nghiệp vụ, state guard, tính toán; mock Prisma/Redis/external dependencies.
- **Backend Integration:** HTTP contract, DTO, RBAC, hành vi API.
- **Frontend Unit:** logic thuần và state/helper, chạy bằng Node Test Runner.
- **Playwright E2E:** hành trình người dùng nhiều bước gắn trực tiếp UC; tránh biến kiểm tra responsive/visual thành test nghiệp vụ.
- **Infra:** kiểm tra cấu hình AWS CDK, gắn `NFR-SYS`.

## Quy ước ID và truy vết

Tên mỗi test theo mẫu:

```ts
it('[AT-UT-001][UC-49] Chặn tạo phụ tùng khi giá bán không hợp lệ', async () => {
  // Arrange — Act — Assert
});
```

Prefix theo tầng: `AT-UT`, `AT-API`, `AT-FE-CUST`, `AT-FE-INT`, `AT-INFRA`, `AT-E2E`. Mỗi ID chỉ dùng một lần; mỗi ca phải gắn `UC-XX` hoặc `NFR-SYS` có căn cứ. Không dùng mã UC của `describe` làm mặc định khi test title/legacy mapping không chứng minh được quan hệ nghiệp vụ.

## Lệnh thực thi

Chạy từ thư mục gốc mã nguồn trong PowerShell:

```powershell
# Chạy các tầng kiểm thử tự động
Set-Location src/backend; npm test
Set-Location ../frontend/apps/customer-web; npm run test:unit
Set-Location ../internal-web; npm run test:unit
Set-Location ../../infra; npm test
```

> Lưu ý: Tệp [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md) và [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) được đối soát trực tiếp từ các block `it`/`test` gắn thẻ `[AT-*][UC-*|NFR-SYS]` trong mã nguồn và bộ test case thủ công [`Test_Cases_V2.xlsx`](../manual/Test_Cases_V2.xlsx).

## Coverage

- Frontend Node Test Runner: `node --test --experimental-test-coverage` theo từng ứng dụng.
- Backend: `npx vitest run --coverage` yêu cầu provider `@vitest/coverage-v8`; lệnh đã thử nhưng dependency hiện không cài, nên chưa có số đo backend mới.
- Không suy diễn coverage từ số lượng test hoặc từ kết quả Pass. Cập nhật các tỷ lệ chỉ khi có output coverage mới và ghi rõ phạm vi file được đo.
