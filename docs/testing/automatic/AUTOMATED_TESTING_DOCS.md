# HƯỚNG DẪN KIỂM THỬ TỰ ĐỘNG
## Car Service Center

- **Cập nhật:** 2026-12-11
- **Phạm vi:** Backend Unit / Integration, Frontend Unit, AWS CDK Infra, Playwright E2E.
- **Danh mục test theo mã:** [`AUTOMATED_TEST_CASES.md`](./AUTOMATED_TEST_CASES.md)
- **Ma trận Use Case:** [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md)
- **Kế hoạch tái cấu trúc:** [`REFACTOR_PLAN.md`](./REFACTOR_PLAN.md)

## Trạng thái đã xác minh

| Tầng | File | Khai báo có mã AT | Lượt thực thi | Kết quả lần chạy |
| :--- | ---: | ---: | ---: | :--- |
| Backend Unit | 40 | 521 | Đã tính trong tổng Backend | Pass |
| Backend Integration / API | 23 | 261 | Đã tính trong tổng Backend | Pass |
| Frontend Unit — Customer | 1 | 28 | 28 | Pass |
| Frontend Unit — Internal | 1 | 12 | 12 | Pass |
| AWS CDK Infra | 1 | 6 | 6 | Pass |
| Playwright E2E | 14 | 98 | 98 | Pass ở lần chạy T4 |
| **Tổng** | **80** | **926** | **941** | **941/941 pass** |

> Backend chạy `npm test`: 797 tests pass. Node test coverage của Frontend được đo lại ngày 2026-12-11. Backend coverage không đo được trong lượt này vì thiếu package `@vitest/coverage-v8`; không tự ý thêm dependency. Xem [`COVERAGE_REPORT_TEMPLATE.md`](../COVERAGE_REPORT_TEMPLATE.md) để biết phạm vi và số liệu baseline.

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

## Lệnh thực thi và đồng bộ

Chạy từ thư mục repository root trong PowerShell:

```powershell
# Đồng bộ test IDs từ AST và crosswalk hiện có
node .agents/scripts/sync-test-docs.mjs --tag

# Kiểm tra đủ tag, đúng prefix, không trùng ID và có ánh xạ
node .agents/scripts/sync-test-docs.mjs --check

# Tạo lại danh mục và cập nhật AT trong ma trận (giữ TC thủ công)
node .agents/scripts/sync-test-docs.mjs --write

# Chạy các tầng
Set-Location src/backend; npm test
Set-Location ../frontend; npm run test:unit; npm run test:e2e
Set-Location ../../infra; npm test
```

Script dùng TypeScript compiler đã có trong workspace, không cài package. Sau khi thêm/đổi tên test, chạy `--tag`, xem diff và chạy `--check`; chỉ chạy `--write` khi mapping hợp lệ. Mapping chưa xác định phải được xử lý bằng bằng chứng/ quyết định rõ ràng, không gán UC tùy tiện.

## Coverage

- Frontend Node Test Runner: `node --test --experimental-test-coverage` theo từng ứng dụng.
- Backend: `npx vitest run --coverage` yêu cầu provider `@vitest/coverage-v8`; lệnh đã thử nhưng dependency hiện không cài, nên chưa có số đo backend mới.
- Không suy diễn coverage từ số lượng test hoặc từ kết quả Pass. Cập nhật các tỷ lệ chỉ khi có output coverage mới và ghi rõ phạm vi file được đo.
