# DANH MỤC KỊCH BẢN KIỂM THỬ TỰ ĐỘNG (AUTOMATED TEST CASES)
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

- **Ngày trích xuất:** 2026-12-12
- **Nguồn:** Khai báo `it`/`test` trong mã nguồn (`src/` và `infra/test/`).
- **Tổng quy mô:** 79 file | 913 block kiểm thử (gồm **706 ca Nghiệp vụ / Truy vết** đưa vào [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) và **207 ca Hàm phụ / Kỹ thuật** phục vụ Code Coverage & CI regression).

## TỔNG QUAN PHÂN BỔ THEO CẤP ĐỘ KIỂM THỬ

| Cấp độ kiểm thử | Số file | Tổng block `it`/`test` | Nghiệp vụ / Truy vết | Hàm phụ / Coverage |
| :--- | :---: | :---: | :---: | :---: |
| Backend Unit | 39 | 507 | 370 | 137 |
| Frontend Unit — Customer | 1 | 30 | 6 | 24 |
| Frontend Unit — Internal | 1 | 12 | 2 | 10 |
| Infrastructure Unit | 1 | 6 | 6 | 0 |
| Backend Integration / API | 23 | 260 | 229 | 31 |
| Playwright E2E | 14 | 98 | 93 | 5 |
| **Tổng cộng** | **79** | **913** | **706** | **207** |
## DANH SÁCH FILE TEST VÀ CA KIỂM THỬ

### `infra/test/infra.test.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-INFRA-001 | NFR-SYS | 69 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | NetworkStack provisions VPC 10.0.0.0/16 with 0 NAT gateways, HTTP/HTTPS on EC2 SG (no SSH), and 3306-only on RDS SG |
| AT-INFRA-002 | NFR-SYS | 129 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | DataStack provisions private db.t4g.micro MySQL 8.4 LTS RDS and S3 bucket blocking all public access |
| AT-INFRA-003 | NFR-SYS | 151 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | RegistryAuthStack provisions 3 ECR repositories with LifecyclePolicy and GitHub OIDC IAM Role |
| AT-INFRA-004 | NFR-SYS | 197 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | ComputeStack defaults EC2 InstanceType to t3.small, creates EIP, and tags Project=car-service |
| AT-INFRA-005 | NFR-SYS | 214 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | DnsStack creates 6 A records, SES Domain Identity, DKIM CNAMEs, and SPF/DMARC TXT records |
| AT-INFRA-006 | NFR-SYS | 223 | Nghiệp vụ / Truy vết | Car Service Center CDK Infrastructure | ObservabilityStack provisions 3 LogGroups (14-day retention), SSM CWAgent param, 1 SNS Topic, 7 CloudWatch Alarms, and Monthly Cost Budget |

### `src/backend/tests/integration/admin/job-types-catalogs-employees-api.spec.ts` (43 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-001 | UC-72 | 39 | Nghiệp vụ / Truy vết | ADM-JOBT-API-01: GET /api/job-types | trả 200 kèm danh sách và phân trang khi hỗ trợ search, page, limit, isActive |
| AT-API-002 | UC-72 | 77 | Nghiệp vụ / Truy vết | ADM-JOBT-API-01: GET /api/job-types | hỗ trợ all=true bỏ qua phân trang |
| AT-API-003 | UC-72, UC-76 | 92 | Hàm phụ / Coverage | ADM-JOBT-API-01: GET /api/job-types | trả 500 khi DB gặp lỗi |
| AT-API-004 | UC-71 | 103 | Nghiệp vụ / Truy vết | ADM-JOBT-API-02: POST /api/job-types | trả 201 khi tạo loại công việc hợp lệ |
| AT-API-005 | UC-71 | 125 | Nghiệp vụ / Truy vết | ADM-JOBT-API-02: POST /api/job-types | trả 400 khi tên loại công việc đã tồn tại |
| AT-API-006 | UC-69, UC-73, UC-77 | 141 | Nghiệp vụ / Truy vết | ADM-JOBT-API-03: PUT /api/job-types/:id | trả 200 khi cập nhật thành công |
| AT-API-007 | UC-73 | 169 | Nghiệp vụ / Truy vết | ADM-JOBT-API-03: PUT /api/job-types/:id | trả 400 khi đổi sang tên bị trùng |
| AT-API-008 | UC-73, UC-74, UC-77, UC-78 | 190 | Hàm phụ / Coverage | ADM-JOBT-API-03: PUT /api/job-types/:id | trả 404 khi không tìm thấy ID |
| AT-API-009 | UC-73 | 206 | Nghiệp vụ / Truy vết | ADM-JOBT-API-04: PATCH /api/job-types/:id/toggle | trả 200 khi toggle trạng thái thành công |
| AT-API-010 | UC-73, UC-74, UC-77, UC-78 | 227 | Hàm phụ / Coverage | ADM-JOBT-API-04: PATCH /api/job-types/:id/toggle | trả 404 khi không tìm thấy ID |
| AT-API-011 | UC-74 | 241 | Nghiệp vụ / Truy vết | ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 200 khi totalRefs === 0 |
| AT-API-012 | UC-74 | 260 | Nghiệp vụ / Truy vết | ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 400 khi đang được tham chiếu |
| AT-API-013 | UC-73, UC-74, UC-77, UC-78 | 276 | Hàm phụ / Coverage | ADM-JOBT-API-05: DELETE /api/job-types/:id | trả 404 khi không tìm thấy ID |
| AT-API-014 | UC-76 | 299 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | GET /api/system-catalogs trả 200 kèm typeCounts và phân trang |
| AT-API-015 | UC-76 | 339 | Hàm phụ / Coverage | ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | alias GET /api/catalogs cũng trả 200 kèm typeCounts |
| AT-API-016 | UC-72, UC-76 | 357 | Hàm phụ / Coverage | ADM-SYSCAT-API-01: GET /api/system-catalogs & /api/catalogs | trả 500 khi DB gặp lỗi |
| AT-API-017 | UC-75 | 368 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-02: POST /api/system-catalogs & /api/catalogs | POST /api/system-catalogs trả 201 khi tạo hợp lệ |
| AT-API-018 | UC-75 | 395 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-02: POST /api/system-catalogs & /api/catalogs | POST /api/catalogs trả 400 khi trùng (catalog_type, name) |
| AT-API-019 | UC-69, UC-73, UC-77 | 416 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 200 khi cập nhật thành công |
| AT-API-020 | UC-77 | 447 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 400 khi trùng tên trong cùng catalog_type |
| AT-API-021 | UC-73, UC-74, UC-77, UC-78 | 468 | Hàm phụ / Coverage | ADM-SYSCAT-API-03: PUT /api/system-catalogs/:id | trả 404 khi không tìm thấy ID |
| AT-API-022 | UC-77 | 482 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-04: PATCH /api/system-catalogs/:id/toggle | trả 200 khi toggle thành công |
| AT-API-023 | UC-73, UC-74, UC-77, UC-78 | 502 | Hàm phụ / Coverage | ADM-SYSCAT-API-04: PATCH /api/system-catalogs/:id/toggle | trả 404 khi không tìm thấy ID |
| AT-API-024 | UC-78 | 516 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 200 khi không có tham chiếu |
| AT-API-025 | UC-78 | 534 | Nghiệp vụ / Truy vết | ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 400 khi còn part_categories hoặc brand_items |
| AT-API-026 | UC-73, UC-74, UC-77, UC-78 | 551 | Hàm phụ / Coverage | ADM-SYSCAT-API-05: DELETE /api/system-catalogs/:id | trả 404 khi không tìm thấy ID |
| AT-API-027 | UC-60 | 574 | Nghiệp vụ / Truy vết | ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees/skills trả 200 kèm danh sách kỹ năng đang active |
| AT-API-028 | UC-60 | 590 | Nghiệp vụ / Truy vết | ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees trả 200 kèm danh sách nhân viên đã chuẩn hóa & phân trang |
| AT-API-029 | UC-60 | 631 | Hàm phụ / Coverage | ADM-EMP-API-01: GET /api/employees/skills & GET /api/employees | GET /api/employees trả 500 khi DB lỗi |
| AT-API-030 | UC-60 | 646 | Nghiệp vụ / Truy vết | ADM-EMP-API-02: GET /api/employees/:id | trả 200 kèm chi tiết nhân viên, user roles và skills |
| AT-API-031 | UC-60, UC-61, UC-62 | 681 | Hàm phụ / Coverage | ADM-EMP-API-02: GET /api/employees/:id | trả 404 khi không tìm thấy nhân viên |
| AT-API-032 | UC-59 | 695 | Nghiệp vụ / Truy vết | ADM-EMP-API-03: POST /api/employees | trả 201 khi tạo nhân viên hợp lệ |
| AT-API-033 | UC-59 | 734 | Nghiệp vụ / Truy vết | ADM-EMP-API-03: POST /api/employees | trả 400 khi userId không tồn tại |
| AT-API-034 | UC-59 | 750 | Nghiệp vụ / Truy vết | ADM-EMP-API-03: POST /api/employees | trả 400 khi userId đã gắn cho nhân viên khác |
| AT-API-035 | UC-61 | 769 | Nghiệp vụ / Truy vết | ADM-EMP-API-04: PUT /api/employees/:id | trả 200 khi cập nhật nhân viên thành công |
| AT-API-036 | UC-61 | 811 | Nghiệp vụ / Truy vết | ADM-EMP-API-04: PUT /api/employees/:id | trả 400 khi cố tắt isActive: false nhưng còn việc/phiếu mở |
| AT-API-037 | UC-60, UC-61, UC-62 | 836 | Hàm phụ / Coverage | ADM-EMP-API-04: PUT /api/employees/:id | trả 404 khi không tìm thấy nhân viên |
| AT-API-038 | UC-62 | 850 | Nghiệp vụ / Truy vết | ADM-EMP-API-05: DELETE /api/employees/:id | trả 204 empty body khi vô hiệu hóa hợp lệ |
| AT-API-039 | UC-62 | 866 | Nghiệp vụ / Truy vết | ADM-EMP-API-05: DELETE /api/employees/:id | trả 400 khi nhân viên còn việc mở hoặc đã ở trạng thái ngừng hoạt động |
| AT-API-040 | UC-60, UC-61, UC-62 | 895 | Hàm phụ / Coverage | ADM-EMP-API-05: DELETE /api/employees/:id | trả 404 khi không tìm thấy nhân viên |
| AT-API-041 | UC-62 | 909 | Nghiệp vụ / Truy vết | ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 200 khi khôi phục nhân viên thành công |
| AT-API-042 | UC-62 | 922 | Nghiệp vụ / Truy vết | ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 400 nếu nhân viên đang hoạt động |
| AT-API-043 | UC-60, UC-61, UC-62 | 934 | Hàm phụ / Coverage | ADM-EMP-API-06: PATCH /api/employees/:id/reactivate | trả 404 khi không tìm thấy nhân viên |

### `src/backend/tests/integration/admin/service-catalog-api.spec.ts` (22 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-044 | UC-64 | 35 | Nghiệp vụ / Truy vết | ADM-SRV-API-01: GET /api/services/categories & GET /api/services | GET /api/services/categories trả 200 với danh sách danh mục active |
| AT-API-045 | UC-64 | 47 | Nghiệp vụ / Truy vết | ADM-SRV-API-01: GET /api/services/categories & GET /api/services | GET /api/services trả 200 và hỗ trợ search, categoryId, limit=all |
| AT-API-046 | UC-64, UC-68 | 76 | Hàm phụ / Coverage | ADM-SRV-API-01: GET /api/services/categories & GET /api/services | trả 500 khi DB lỗi |
| AT-API-047 | UC-63 | 90 | Nghiệp vụ / Truy vết | ADM-SRV-API-02: POST /api/services | trả 201 cho FIXED, VEHICLE_SIZE và LABOUR_PARTS khi hợp lệ |
| AT-API-048 | UC-63 | 139 | Nghiệp vụ / Truy vết | ADM-SRV-API-02: POST /api/services | trả 400 khi categoryId không tồn tại, giá < 1000, giá lẻ hoặc sizePrices rỗng |
| AT-API-049 | UC-65 | 179 | Nghiệp vụ / Truy vết | ADM-SRV-API-03: PUT /api/services/:id | trả 200 khi cập nhật hợp lệ |
| AT-API-050 | UC-65 | 209 | Nghiệp vụ / Truy vết | ADM-SRV-API-03: PUT /api/services/:id | trả 400 khi sai rule giá |
| AT-API-051 | UC-65 | 221 | Hàm phụ / Coverage | ADM-SRV-API-03: PUT /api/services/:id | trả 404 khi không tìm thấy dịch vụ |
| AT-API-052 | UC-65 | 237 | Nghiệp vụ / Truy vết | ADM-SRV-API-04: PATCH /api/services/:id/toggle | trả 200 khi đổi trạng thái is_active |
| AT-API-053 | UC-65 | 257 | Hàm phụ / Coverage | ADM-SRV-API-04: PATCH /api/services/:id/toggle | trả 404 khi không tìm thấy dịch vụ |
| AT-API-054 | UC-66 | 280 | Nghiệp vụ / Truy vết | Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | Trả về từ chối xóa vĩnh viễn và giải thích đồng thời chuyển trạng thái sang Ngừng cung cấp |
| AT-API-055 | UC-66 | 311 | Nghiệp vụ / Truy vết | Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào | Xóa hoàn toàn và thông báo "Đã xóa dịch vụ thành công" |
| AT-API-056 | UC-66 | 347 | Hàm phụ / Coverage | Trường hợp không tìm thấy dịch vụ | Trả về mã 404 khi không tìm thấy id |
| AT-API-057 | UC-68 | 368 | Nghiệp vụ / Truy vết | ADM-CAT-API-01: GET /api/service-categories | trả 200 kèm danh sách đã map templatesCount và pagination |
| AT-API-058 | UC-64, UC-68 | 403 | Hàm phụ / Coverage | ADM-CAT-API-01: GET /api/service-categories | trả 500 khi DB lỗi |
| AT-API-059 | UC-67 | 417 | Nghiệp vụ / Truy vết | ADM-CAT-API-02: POST /api/service-categories | trả 201 khi tạo nhóm dịch vụ thành công |
| AT-API-060 | UC-67 | 441 | Nghiệp vụ / Truy vết | ADM-CAT-API-02: POST /api/service-categories | trả 400 khi tạo thất bại |
| AT-API-061 | UC-69, UC-73, UC-77 | 455 | Nghiệp vụ / Truy vết | ADM-CAT-API-03: PUT /api/service-categories/:id | trả 200 khi cập nhật thành công |
| AT-API-062 | UC-69, UC-70 | 478 | Hàm phụ / Coverage | ADM-CAT-API-03: PUT /api/service-categories/:id | trả 404 khi không tìm thấy nhóm dịch vụ |
| AT-API-063 | UC-70 | 494 | Nghiệp vụ / Truy vết | ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 200 với { deleted: false, isDeactivated: true } khi _count.services > 0 |
| AT-API-064 | UC-70 | 514 | Nghiệp vụ / Truy vết | ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 200 với { deleted: true } khi _count.services === 0 |
| AT-API-065 | UC-69, UC-70 | 530 | Hàm phụ / Coverage | ADM-CAT-API-04: DELETE /api/service-categories/:id | trả 404 khi không tìm thấy nhóm dịch vụ |

### `src/backend/tests/integration/admin/system-config-maintenance-api.spec.ts` (3 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-066 | UC-57 | 58 | Nghiệp vụ / Truy vết | Integration - System Config & Maintenance Guard Routes | GET /api/public/system-status trả về workshop, appearance và maintenance PRE_MAINTENANCE_WARNING khi nằm trong N phút |
| AT-API-067 | UC-57 | 92 | Nghiệp vụ / Truy vết | Integration - System Config & Maintenance Guard Routes | PUT /api/system-config/maintenance chỉ cho phép ADMIN (403 với CUSTOMER/SA) |
| AT-API-068 | UC-57 | 101 | Nghiệp vụ / Truy vết | Integration - System Config & Maintenance Guard Routes | maintenanceGuard chặn API khách hàng với 503 SYSTEM_MAINTENANCE khi bật bảo trì, nhưng vẫn cho qua /health, /api/payments/sepay/ipn và Admin |

### `src/backend/tests/integration/admin/user-api.spec.ts` (12 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-069 | UC-56 | 67 | Nghiệp vụ / Truy vết | ADM-USR-API-01: GET /api/users | trả về 200 kèm danh sách tài khoản, phân trang và lọc theo role, status, search |
| AT-API-070 | UC-56 | 105 | Hàm phụ / Coverage | ADM-USR-API-01: GET /api/users | trả về 500 khi DB gặp lỗi |
| AT-API-071 | UC-56 | 119 | Nghiệp vụ / Truy vết | ADM-USR-API-02: GET /api/users/:id | trả về 200 kèm roles và employee.skills |
| AT-API-072 | UC-56 | 152 | Hàm phụ / Coverage | ADM-USR-API-02: GET /api/users/:id | trả về 404 khi không tìm thấy tài khoản |
| AT-API-073 | UC-55 | 166 | Nghiệp vụ / Truy vết | ADM-USR-API-03: POST /api/users | trả về 201 khi tạo tài khoản hợp lệ |
| AT-API-074 | UC-55 | 197 | Nghiệp vụ / Truy vết | ADM-USR-API-03: POST /api/users | trả về 400 khi trùng email hoặc role không tồn tại |
| AT-API-075 | UC-57 | 230 | Nghiệp vụ / Truy vết | ADM-USR-API-04: PUT /api/users/:id | trả về 200 khi cập nhật thành công |
| AT-API-076 | UC-57 | 268 | Nghiệp vụ / Truy vết | ADM-USR-API-04: PUT /api/users/:id | trả về 400 khi trùng SĐT và 404 khi không tìm thấy |
| AT-API-077 | UC-58 | 295 | Nghiệp vụ / Truy vết | ADM-USR-API-05: DELETE /api/users/:id | trả về 204 (empty body) khi vô hiệu hóa thành công |
| AT-API-078 | UC-58 | 310 | Nghiệp vụ / Truy vết | ADM-USR-API-05: DELETE /api/users/:id | trả về 400 khi khóa ADMIN hoặc tài khoản đã khóa, và 404 khi không tìm thấy |
| AT-API-079 | UC-58 | 335 | Nghiệp vụ / Truy vết | ADM-USR-API-06: PATCH /api/users/:id/reactivate | trả về 200 khi mở khóa thành công và 404 khi không tìm thấy |
| AT-API-080 | UC-57 | 354 | Nghiệp vụ / Truy vết | ADM-USR-API-07: PATCH /api/users/:id/reset-password | trả về 200 khi newPassword >= 6 ký tự và 400 ở controller nếu < 6 ký tự |

### `src/backend/tests/integration/advisor/advisor-portal-api.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-081 | UC-30 | 121 | Nghiệp vụ / Truy vết | SA-API-01: RBAC Guard (SA vs CUSTOMER -> 403 Forbidden) | chặn CUSTOMER gọi các endpoint Check-in, Inspection, Handover, Cancel-Release, Close -> 403 |
| AT-API-082 | UC-43 | 142 | Nghiệp vụ / Truy vết | SA-API-01: RBAC Guard (SA vs CUSTOMER -> 403 Forbidden) | chặn request không có token -> 401 Unauthorized |
| AT-API-083 | UC-30 | 149 | Nghiệp vụ / Truy vết | SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/check-in trả về 400 khi thiếu dữ liệu bắt buộc |
| AT-API-084 | UC-30 | 163 | Nghiệp vụ / Truy vết | SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/check-in & /confirm trả về 200 với envelope chuẩn |
| AT-API-085 | UC-33 | 214 | Nghiệp vụ / Truy vết | SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/inspection/findings trả về 201 khi tạo Finding hợp lệ |
| AT-API-086 | UC-43 | 256 | Nghiệp vụ / Truy vết | SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/handover trả về 200 khi FINANCIAL_CLEARED và 400 khi chưa quyết toán |
| AT-API-087 | UC-43 | 312 | Nghiệp vụ / Truy vết | SA-API-02: HTTP Contracts cho Check-in, Inspection, Handover/Release & Close | POST /api/work-orders/:id/cancel-release & /close trả về 200 với envelope chuẩn |
| AT-API-088 | UC-26 | 375 | Nghiệp vụ / Truy vết | SA-API-03: GET /api/work-orders (WorkOrderRepository.findAll lighter payload) | sử dụng workOrderListInclude nhẹ (không include inspections/release/invoices/jobs) và trả về pagination |

### `src/backend/tests/integration/advisor/ai-job-api.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-089 | UC-54 | 83 | Nghiệp vụ / Truy vết | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/ai-metrics enforces ADMIN/MANAGER RBAC and returns standard envelope |
| AT-API-090 | UC-34 | 105 | Nghiệp vụ / Truy vết | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | POST /api/work-orders/:id/apply-ai-jobs blocks MANAGER (RBAC 403) and enforces standard 409 on CLOSED WO |
| AT-API-091 | UC-34 | 144 | Nghiệp vụ / Truy vết | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | POST /api/work-orders/:id/apply-ai-jobs blocks cross-WorkOrder finding_id IDOR with HTTP 400 |
| AT-API-092 | UC-34 | 177 | Nghiệp vụ / Truy vết | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/:id/ai-job-suggestions returns 404 NOT_FOUND and never returns 500 when Gemini is down |
| AT-API-093 | UC-36 | 233 | Nghiệp vụ / Truy vết | Integration API — AI Job Planner, Parts, RBAC & API_CONVENTION Envelope | GET /api/work-orders/:id/jobs/:jobId/ai-part-suggestions blocks pure-labour noise & returns standard envelope |

### `src/backend/tests/integration/advisor/quotation-api.spec.ts` (10 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-094 | UC-38 | 52 | Nghiệp vụ / Truy vết | GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-01: Lấy chi tiết báo giá thành công và kiểm tra Zero-Tax |
| AT-API-095 | UC-38 | 92 | Nghiệp vụ / Truy vết | GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-02: Báo lỗi 400 khi mã báo giá không hợp lệ |
| AT-API-096 | UC-38 | 102 | Hàm phụ / Coverage | GET /api/quotations/:id (UC-38: Xem chi tiết báo giá) | QUOT-API-03: Trả về 404 khi không tìm thấy báo giá |
| AT-API-097 | UC-37, UC-38, UC-39, UC-40 | 116 | Nghiệp vụ / Truy vết | PATCH /api/quotations/:id (UC-39: Cập nhật báo giá) | QUOT-API-09: Cho phép cập nhật chiết khấu khi báo giá còn nháp |
| AT-API-098 | UC-37, UC-38, UC-39, UC-40 | 141 | Nghiệp vụ / Truy vết | PATCH /api/quotations/:id (UC-39: Cập nhật báo giá) | QUOT-API-10: Chặn chỉnh sửa báo giá đã được phê duyệt |
| AT-API-099 | UC-40 | 158 | Nghiệp vụ / Truy vết | POST /api/quotations/:id/approve (UC-39: Phê duyệt báo giá) | QUOT-API-04: Phê duyệt báo giá thành công -> Status chuyển APPROVED |
| AT-API-100 | UC-40 | 208 | Nghiệp vụ / Truy vết | POST /api/quotations/:id/approve (UC-39: Phê duyệt báo giá) | QUOT-API-05: Chặn phê duyệt lại khi báo giá đã ở trạng thái APPROVED |
| AT-API-101 | UC-40 | 236 | Nghiệp vụ / Truy vết | POST /api/quotations/:id/reject (UC-39: Khách từ chối báo giá) | QUOT-API-06: Ghi nhận từ chối báo giá kèm lý do thành công |
| AT-API-102 | UC-41 | 281 | Nghiệp vụ / Truy vết | POST /api/quotations/:id/cancel (UC-40: Hủy báo giá) | QUOT-API-07: Cố vấn dịch vụ hủy báo giá đang chờ phản hồi thành công |
| AT-API-103 | UC-41 | 310 | Nghiệp vụ / Truy vết | POST /api/quotations/:id/cancel (UC-40: Hủy báo giá) | QUOT-API-08: Chặn hủy báo giá đã ở trạng thái APPROVED |

### `src/backend/tests/integration/advisor/work-order-api.spec.ts` (15 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-104 | UC-15 | 92 | Nghiệp vụ / Truy vết | POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-01: Cố vấn dịch vụ tạo Work Order thành công từ Intake QUEUED |
| AT-API-105 | UC-15 | 152 | Nghiệp vụ / Truy vết | POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-02: Báo lỗi 400 khi body thiếu intakeRecordId |
| AT-API-106 | UC-15 | 169 | Nghiệp vụ / Truy vết | POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-03: Báo lỗi 422 khi Intake không ở trạng thái QUEUED |
| AT-API-107 | UC-15 | 200 | Nghiệp vụ / Truy vết | POST /api/work-orders (Tạo phiếu công việc từ Tiếp nhận - UC-29) | WO-API-04: Chặn tài khoản CUSTOMER tạo Work Order -> 403 Forbidden |
| AT-API-108 | UC-15 | 218 | Nghiệp vụ / Truy vết | GET /api/work-orders/:id (Chi tiết phiếu công việc - UC-26) | WO-API-05: Lấy thông tin chi tiết phiếu công việc thành công |
| AT-API-109 | UC-15 | 246 | Hàm phụ / Coverage | GET /api/work-orders/:id (Chi tiết phiếu công việc - UC-26) | WO-API-06: Trả về 404 khi ID phiếu công việc không tồn tại |
| AT-API-110 | UC-15 | 266 | Nghiệp vụ / Truy vết | POST /api/work-orders/:id/start-work (Bắt đầu thi công) | WO-API-07: Bắt đầu thi công thành công khi Work Order ở trạng thái APPROVED |
| AT-API-111 | UC-15 | 319 | Nghiệp vụ / Truy vết | POST /api/work-orders/:id/start-work (Bắt đầu thi công) | WO-API-08: Chặn bắt đầu thi công khi Work Order chưa được duyệt báo giá (DRAFT) |
| AT-API-112 | UC-15 | 351 | Nghiệp vụ / Truy vết | GET /api/work-orders/my-tracking (UC-15: Khách hàng theo dõi tiến độ) | WO-API-09: Khách hàng tra cứu danh sách tiến độ sửa chữa của mình thành công |
| AT-API-113 | UC-15 | 394 | Nghiệp vụ / Truy vết | GET /api/work-orders/my-tracking (UC-15: Khách hàng theo dõi tiến độ) | WO-API-10: Chặn nhân viên (SA) truy cập endpoint /my-tracking của khách hàng |
| AT-API-114 | UC-32 | 411 | Nghiệp vụ / Truy vết | DELETE /api/work-orders/:id/services/:serviceId & /jobs (UC-32 & UC-35) | WO-SVC-DEL-API-01: Xóa hạng mục dịch vụ trả 200 khi hợp lệ và 422 khi báo giá đã duyệt hoặc đang thi công |
| AT-API-115 | UC-32 | 463 | Nghiệp vụ / Truy vết | DELETE /api/work-orders/:id/services/:serviceId & /jobs (UC-32 & UC-35) | WO-SVC-DEL-API-02: Chặn CUSTOMER và DESK STAFF xóa hạng mục dịch vụ -> 403 |
| AT-API-116 | UC-35 | 491 | Nghiệp vụ / Truy vết | DELETE /api/work-orders/:id/services/:serviceId & /jobs (UC-32 & UC-35) | JOB-LAB-API-01: Tạo và cập nhật công việc + nhân công trọn gói (201/200 hợp lệ, 400 khi số <= 0 hoặc đã duyệt báo giá) |
| AT-API-117 | UC-31 | 558 | Nghiệp vụ / Truy vết | POST /api/work-orders/:id/services (UC-31) & GET /api/work-orders/my-history (UC-80) | WO-SVC-ADD-API-01: Thêm dịch vụ vào Work Order thành công (copy pricing_type & warranty_months) và chặn trùng 409 (UC-31) |
| AT-API-118 | UC-80 | 622 | Nghiệp vụ / Truy vết | POST /api/work-orders/:id/services (UC-31) & GET /api/work-orders/my-history (UC-80) | WO-HIST-API-01: GET /api/work-orders/my-history trả lịch sử cho CUSTOMER (200) và chặn SA (403) (UC-80) |

### `src/backend/tests/integration/customer/ai-chat-api.spec.ts` (7 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-119 | UC-86 | 105 | Nghiệp vụ / Truy vết | GET /api/v1/ai-chat/welcome | returns GUEST welcome envelope when unauthenticated |
| AT-API-120 | UC-86 | 122 | Nghiệp vụ / Truy vết | GET /api/v1/ai-chat/welcome | returns CUSTOMER welcome with VIEW_QUOTATION when customer has SENT quotation |
| AT-API-121 | UC-86 | 161 | Nghiệp vụ / Truy vết | GET /api/v1/ai-chat/welcome | returns 401 TOKEN_EXPIRED when expired Bearer token is provided so frontend can refresh |
| AT-API-122 | UC-86 | 183 | Nghiệp vụ / Truy vết | POST /api/v1/ai-chat/message | returns 400 VALIDATION_ERROR on empty message or message > 1000 characters |
| AT-API-123 | UC-86 | 195 | Nghiệp vụ / Truy vết | POST /api/v1/ai-chat/message | ignores forged customer_id in request body (anti-IDOR) and scopes solely to JWT user.id |
| AT-API-124 | UC-86 | 229 | Nghiệp vụ / Truy vết | POST /api/v1/ai-chat/message | returns HTTP 200 with is_fallback=true when Gemini keys fail (Zero-500 guarantee) |
| AT-API-125 | UC-86 | 249 | Nghiệp vụ / Truy vết | POST /api/v1/ai-chat/message | streams SSE ack -> delta -> done events when Accept includes text/event-stream |

### `src/backend/tests/integration/customer/vehicle-public-api.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-126 | UC-01 | 63 | Nghiệp vụ / Truy vết | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | PUB-API-01: Các API công khai /categories, /services, /booking-config, /system-status hoạt động không cần đăng nhập (UC-01) |
| AT-API-127 | NFR-SYS, UC-01 | 95 | Hàm phụ / Coverage | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | PUB-API-02: POST /api/public/web-vitals validate metric (400 khi sai, 200 khi hợp lệ) |
| AT-API-128 | UC-08 | 107 | Nghiệp vụ / Truy vết | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-01: GET /api/vehicles kiểm tra 401/403 và trả danh sách xe của chính khách hàng (200) (UC-08) |
| AT-API-129 | UC-09 | 145 | Nghiệp vụ / Truy vết | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-02: PUT /api/vehicles/:id & PATCH /api/vehicles/:id/restore kiểm tra quyền sở hữu và cập nhật/khôi phục xe (UC-09) |
| AT-API-130 | UC-08 | 211 | Nghiệp vụ / Truy vết | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-03: POST /api/vehicles creates owned vehicle and rejects a duplicate plate (UC-08) |
| AT-API-131 | UC-10 | 243 | Nghiệp vụ / Truy vết | Integration API - Public Catalog/Config (UC-01) & Customer Vehicle Management (UC-08, UC-09) | VEH-API-04: DELETE /api/vehicles/:id blocks deletion while an open work order exists (UC-10) |

### `src/backend/tests/integration/manager/inventory-api.spec.ts` (14 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-132 | UC-45, UC-46 | 111 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-01: Chặn truy cập danh mục và vật tư khi không có JWT token (401) |
| AT-API-133 | UC-45, UC-46, UC-50 | 116 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-02: Cho phép SA xem danh mục và tồn kho phụ tùng ở chế độ chỉ đọc (200) |
| AT-API-134 | UC-45, UC-53 | 144 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-03: Chặn SA và CUSTOMER thực hiện thao tác ghi kho, NCC và nhập kho (403) |
| AT-API-135 | UC-45 | 165 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-04: MANAGER tạo mới danh mục phụ tùng (UC-45) và bị từ chối khi trùng mã (400) |
| AT-API-136 | UC-46 | 210 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-05: MANAGER cập nhật, chuyển trạng thái và bị chặn xóa danh mục đang có biến thể (UC-46) |
| AT-API-137 | UC-47 | 263 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-06: POST /api/inventory-items validate DTO sellingPrice > 0 và tạo SKU mới (UC-47) |
| AT-API-138 | UC-48 | 314 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-07: Chặn xóa biến thể SKU khi đã có phát sinh biến động kho (UC-48) |
| AT-API-139 | UC-49 | 331 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-08: GET /api/inventory-items/:id/movements trả về thẻ kho kèm mã phiếu nhập/công việc (UC-49) |
| AT-API-140 | UC-50 | 393 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-09: Tạo mới nhà cung cấp (201) và chặn trùng Mã số thuế (400) (UC-50) |
| AT-API-141 | UC-50 | 438 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-10: Chặn xóa nhà cung cấp đã có phiếu nhập kho liên kết (400) (UC-50) |
| AT-API-142 | UC-51 | 455 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-11: Lập phiếu nhập kho ở trạng thái DRAFT không làm thay đổi tồn kho thực tế (UC-51) |
| AT-API-143 | UC-52 | 510 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-12: Ghi sổ phiếu nhập DRAFT -> POSTED tính lại giá vốn bình quân CT-INV01 và tăng tồn kho (UC-52) |
| AT-API-144 | UC-51 | 573 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-13: Từ chối lập phiếu PURCHASE thiếu nhà cung cấp hoặc NCC đã ngừng hợp tác (400) (UC-51) |
| AT-API-145 | UC-53 | 601 | Nghiệp vụ / Truy vết | Integration API - Manager Inventory, Categories, Suppliers & Receipts (UC-45..UC-53) | INV-API-14: Hủy phiếu POSTED thất bại khi lý do < 3 ký tự hoặc thiếu tồn hoàn; thành công khi hợp lệ (UC-53) |

### `src/backend/tests/integration/manager/reports-api.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-146 | UC-54 | 76 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-01: Chặn truy cập cả báo cáo v1 và v2 khi không có token (401) |
| AT-API-147 | UC-54 | 84 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-02: Chặn người dùng thiếu permission analytics.report.view (403) |
| AT-API-148 | UC-54 | 98 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-03: Kiểm soát quyền theo domain: financial.view xem được /financial (200) nhưng bị chặn tại /inventory & /executive (403) |
| AT-API-149 | UC-54 | 122 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-04: GET /api/reports/operational trả 200 cho type=revenue\|services\|inventory với quyền hợp lệ (UC-54) |
| AT-API-151 | UC-54 | 139 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-06: Các endpoint /api/v2/reports/* (executive, services, inventory, workshop, workforce, quality) trả 200 (UC-54) |
| AT-API-152 | UC-54 | 164 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-07: Validate khoảng thời gian báo cáo v2 thực tế trả 400 INVALID_REPORT_PERIOD khi startDate > endDate hoặc > 366 ngày |
| AT-API-153 | UC-54 | 180 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-08: Chặn xuất báo cáo (403) khi user có quyền .view nhưng thiếu quyền .export |
| AT-API-154 | UC-54 | 195 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-09: GET /api/v2/reports/export?scope=financial&format=csv trả 200 với headers tệp xuất và metadata dòng (UC-54) |
| AT-API-155 | UC-54 | 219 | Nghiệp vụ / Truy vết | Integration API - Manager Operational & Financial Reports (UC-54) | RPT-API-10: Vòng đời tác vụ xuất báo cáo bất đồng bộ: POST /export-jobs (202), GET list/status và download URL (200) |

### `src/backend/tests/integration/nfr/audit-log-api.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-156 | NFR-SYS | 55 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | 401 when unauthenticated |
| AT-API-157 | NFR-SYS | 60 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | 403 when non-ADMIN (MANAGER or CUSTOMER) accesses /api/audit-logs |
| AT-API-158 | NFR-SYS | 80 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | 200 for ADMIN listing with standard envelope and WITHOUT heavy beforeData/afterData |
| AT-API-159 | NFR-SYS | 119 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | 200 for ADMIN detail including beforeData & afterData |
| AT-API-160 | NFR-SYS | 156 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | Enforces append-only immutability (rejects POST/PUT/PATCH/DELETE) |
| AT-API-161 | NFR-SYS | 168 | Nghiệp vụ / Truy vết | Integration API - System Audit Log (/api/audit-logs) | Exports UTF-8 BOM CSV with formula injection neutralized |

### `src/backend/tests/integration/nfr/monitoring-api.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-162 | NFR-SYS | 50 | Nghiệp vụ / Truy vết | Integration API - System Monitoring (/api/monitoring) | Public health probes /health/live and /health/ready return 200 when DB is up |
| AT-API-163 | NFR-SYS | 60 | Nghiệp vụ / Truy vết | Integration API - System Monitoring (/api/monitoring) | Enforces 401/403 RBAC on /api/monitoring/* (ADMIN only) |
| AT-API-164 | NFR-SYS | 74 | Nghiệp vụ / Truy vết | Integration API - System Monitoring (/api/monitoring) | Returns 200 partial overview for ADMIN even when AWS is unconfigured locally |
| AT-API-165 | NFR-SYS | 113 | Nghiệp vụ / Truy vết | Integration API - System Monitoring (/api/monitoring) | Rejects non-whitelisted Log Group in /api/monitoring/infra/logs with 400 |
| AT-API-166 | NFR-SYS | 126 | Nghiệp vụ / Truy vết | Integration API - System Monitoring (/api/monitoring) | Returns 200 for application, api-performance, integrations, business-health, security-availability, and alerts |

### `src/backend/tests/integration/nfr/rbac-hardening-api.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-167 | UC-23 | 42 | Nghiệp vụ / Truy vết | Integration API - RBAC & Route Hardening | Blocks unauthenticated access to hardened /api/customers and /api/upload with 401 |
| AT-API-168 | UC-56 | 53 | Nghiệp vụ / Truy vết | Integration API - RBAC & Route Hardening | Enforces 403 on /api/rbac/roles when user lacks rbac.role.view |
| AT-API-169 | UC-03 | 78 | Nghiệp vụ / Truy vết | Integration API - RBAC & Route Hardening | Allows ADMIN with rbac.role.view to list roles |
| AT-API-170 | UC-56 | 121 | Nghiệp vụ / Truy vết | Integration API - RBAC & Route Hardening | Rejects assigning permissions to TECHNICIAN via API (400) |
| AT-API-171 | UC-03 | 155 | Nghiệp vụ / Truy vết | Integration API - RBAC & Route Hardening | Returns permissions on /api/auth/me/permissions for authenticated user |

### `src/backend/tests/integration/shared/auth-rbac-api.spec.ts` (10 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-172 | UC-03 | 35 | Hàm phụ / Coverage | Health Check Endpoint (Public) | API-HEALTH-01: GET / trả về 200 và thông điệp server đang hoạt động |
| AT-API-173 | UC-03 | 44 | Nghiệp vụ / Truy vết | Authentication Middleware (authenticate) | API-AUTH-01: GET /api/intake không kèm token -> Trả về 401 Chưa đăng nhập |
| AT-API-174 | UC-03 | 52 | Nghiệp vụ / Truy vết | Authentication Middleware (authenticate) | API-AUTH-02: GET /api/intake với Bearer token giả mạo -> Trả về 401 Token không hợp lệ |
| AT-API-175 | UC-03 | 62 | Nghiệp vụ / Truy vết | Authentication Middleware (authenticate) | API-AUTH-03: Token hợp lệ nhưng tài khoản đã bị vô hiệu hóa (is_active: false) -> Trả về 401 |
| AT-API-176 | UC-04 | 87 | Nghiệp vụ / Truy vết | Logout (UC-04) | API-AUTH-LOGOUT-01: POST /api/auth/logout clears session cookies even without a token |
| AT-API-177 | UC-03 | 105 | Nghiệp vụ / Truy vết | RBAC Authorization Middleware (authorize) | API-RBAC-01: Tài khoản vai trò CUSTOMER cố tình truy cập /api/intake -> Trả về 403 Forbidden |
| AT-API-178 | UC-03 | 128 | Nghiệp vụ / Truy vết | RBAC Authorization Middleware (authorize) | API-RBAC-02: Header x-portal: internal ngăn chặn CUSTOMER truy cập trang quản trị nội bộ |
| AT-API-179 | UC-03 | 162 | Nghiệp vụ / Truy vết | RBAC Authorization Middleware (authorize) | API-RBAC-03: Vai trò DESK STAFF truy cập /api/intake -> Trả về 200 và danh sách hàng đợi |
| AT-API-180 | UC-03 | 201 | Nghiệp vụ / Truy vết | RBAC Authorization Middleware (authorize) | API-RBAC-04: Vai trò SA (Service Advisor) truy cập /api/intake -> Trả về 200 OK |
| AT-API-181 | UC-03 | 227 | Nghiệp vụ / Truy vết | RBAC Authorization Middleware (authorize) | API-RBAC-05: Vai trò ADMIN truy cập /api/intake -> Trả về 200 OK |

### `src/backend/tests/integration/shared/dashboard-api.spec.ts` (11 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-182 | UC-44 | 134 | Nghiệp vụ / Truy vết | GET /api/dashboard/admin | DASH-01: Admin lấy dữ liệu dashboard thành công với đủ KPI, biểu đồ và audit logs |
| AT-API-183 | UC-44 | 175 | Nghiệp vụ / Truy vết | GET /api/dashboard/admin | ADM-DASH-API-01: Admin lấy dữ liệu dashboard với period=%s trả 200 OK cùng KPIs, rbacDistribution và actionableList |
| AT-API-184 | UC-44 | 233 | Nghiệp vụ / Truy vết | GET /api/dashboard/workshop | ADM-DASH-API-02: Admin có quyền truy cập chéo GET /api/dashboard/workshop trả 200 OK |
| AT-API-185 | UC-44 | 291 | Nghiệp vụ / Truy vết | GET /api/dashboard/manager | DASH-02: Manager lấy dữ liệu dashboard thành công gồm doanh thu, thông lượng xe và SLA |
| AT-API-186 | UC-44 | 342 | Nghiệp vụ / Truy vết | GET /api/dashboard/manager | DASH-MGR-REDESIGN: returns management insights and bounds active work orders |
| AT-API-187 | UC-44 | 382 | Nghiệp vụ / Truy vết | GET /api/dashboard/manager | DASH-MGR-CUSTOM: fills date buckets and returns QC, SLA, stock adjustment and low-stock alerts |
| AT-API-188 | UC-44 | 449 | Nghiệp vụ / Truy vết | GET /api/dashboard/sa | DASH-03: Service Advisor lấy dữ liệu KPI cá nhân hóa từ DB (không dùng số liệu giả) |
| AT-API-189 | UC-44 | 511 | Nghiệp vụ / Truy vết | GET /api/dashboard/sa | DASH-03-ISOLATION: Chặn xem dữ liệu SA khác kể cả khi truyền ?scope=workshop |
| AT-API-190 | UC-44 | 553 | Nghiệp vụ / Truy vết | GET /api/dashboard/staff | DASH-04: Staff / Kỹ thuật viên lấy dashboard công việc và tiếp nhận |
| AT-API-191 | UC-44 | 577 | Nghiệp vụ / Truy vết | Validation & Role Guards | DASH-05: Trả về 400 Bad Request nếu param :portal không hợp lệ |
| AT-API-192 | UC-44 | 592 | Nghiệp vụ / Truy vết | Validation & Role Guards | DASH-06: Trả về 403 Forbidden nếu user không có quyền truy cập portal tương ứng |

### `src/backend/tests/integration/shared/notification-api.spec.ts` (11 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-193 | UC-15 | 85 | Nghiệp vụ / Truy vết | Authentication | returns 401 when request has no authentication token |
| AT-API-194 | UC-15 | 94 | Nghiệp vụ / Truy vết | GET /api/notifications | returns paginated notifications with standard API_CONVENTION envelope and supports unreadOnly filter |
| AT-API-195 | UC-15 | 161 | Nghiệp vụ / Truy vết | GET /api/notifications | supports types and search query filters |
| AT-API-196 | UC-15 | 233 | Nghiệp vụ / Truy vết | GET /api/notifications/:id | returns 200 with notification DTO for owner |
| AT-API-197 | UC-15 | 274 | Nghiệp vụ / Truy vết | GET /api/notifications/:id | returns 404 when notification is owned by another user or non-existent |
| AT-API-198 | UC-15 | 296 | Nghiệp vụ / Truy vết | GET /api/notifications/unread-count | returns unread notification count for authenticated user |
| AT-API-199 | UC-15 | 319 | Nghiệp vụ / Truy vết | PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | marks own notification as read and returns updated DTO |
| AT-API-200 | UC-15 | 368 | Nghiệp vụ / Truy vết | PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | prevents User A from marking User B notification as read (returns 404) |
| AT-API-201 | UC-15 | 389 | Nghiệp vụ / Truy vết | PATCH /api/notifications/:id/read & PATCH /api/notifications/read-all | marks all unread notifications as read for authenticated user |
| AT-API-202 | UC-15 | 416 | Nghiệp vụ / Truy vết | DELETE /api/notifications/:id | deletes own notification and returns 200 |
| AT-API-203 | UC-15 | 435 | Nghiệp vụ / Truy vết | DELETE /api/notifications/:id | prevents User A from deleting User B notification (returns 404) |

### `src/backend/tests/integration/shared/warranty-api.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-204 | UC-81 | 97 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-01: GET /api/warranty/lookup trả 400 khi thiếu tham số và 404 khi không tìm thấy xe (UC-81) |
| AT-API-205 | UC-81 | 111 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-02: GET /api/warranty/lookup trả VALID/EXPIRED cho chính chủ xe (200) và chặn CUSTOMER khác (403) (UC-81) |
| AT-API-206 | UC-82, UC-83 | 195 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-03: GET /api/warranty/vehicles/:vehicleId/eligibility validate ID (400) và trả kết quả cho SA (200) |
| AT-API-207 | UC-83 | 219 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-04: GET /api/warranty/vehicles/:vehicleId/history chặn CUSTOMER (403) và cho phép SA lấy phiếu gốc (200) (UC-83) |
| AT-API-208 | UC-82 | 247 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-05: POST /api/appointments với is_warranty=true chặn xe hết bảo hành (400) và tạo lịch hẹn bảo hành khi còn hạn (201) (UC-82) |
| AT-API-209 | UC-83 | 340 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-06: POST /api/intake với intakeType=WARRANTY bắt buộc parentWorkOrderId (400) và tiếp nhận bảo hành thành công (201) (UC-83) |
| AT-API-210 | UC-84 | 414 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-07: Báo giá có cả hạng mục bảo hành (0đ) và hạng mục tính phí tự động phân loại WorkOrder thành MIXED (UC-84) |
| AT-API-211 | UC-85 | 502 | Nghiệp vụ / Truy vết | Integration API - Warranty Eligibility, Booking, Intake, Mixed Quotation & Zero Invoice (UC-81..UC-85) | WRT-API-08: POST /api/invoices/:id/issue với hóa đơn bảo hành 0đ tự động chuyển Invoice -> PAID và WorkOrder -> FINANCIAL_CLEARED (UC-85) |

### `src/backend/tests/integration/staff/appointment-api.spec.ts` (14 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-212 | UC-12 | 139 | Nghiệp vụ / Truy vết | GET /api/appointments (UC-12 & UC-18: Xem danh sách lịch hẹn) | APPT-API-01: Khách hàng xem danh sách lịch hẹn của chính mình -> 200 OK |
| AT-API-213 | UC-18 | 169 | Nghiệp vụ / Truy vết | GET /api/appointments (UC-12 & UC-18: Xem danh sách lịch hẹn) | APPT-API-02: Nhân viên lễ tân xem toàn bộ danh sách lịch hẹn kèm phân trang -> 200 OK |
| AT-API-214 | UC-12 | 208 | Nghiệp vụ / Truy vết | GET /api/appointments/:id (Chi tiết lịch hẹn) | APPT-API-03: Khách hàng xem chi tiết lịch hẹn của mình -> 200 OK |
| AT-API-215 | UC-12 | 231 | Hàm phụ / Coverage | GET /api/appointments/:id (Chi tiết lịch hẹn) | APPT-API-04: Trả về 404 khi ID lịch hẹn không tồn tại trong hệ thống |
| AT-API-216 | UC-11, UC-17 | 244 | Nghiệp vụ / Truy vết | POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-05: Khách hàng tự đặt lịch hẹn thành công -> 201 Created |
| AT-API-217 | UC-11, UC-17 | 306 | Nghiệp vụ / Truy vết | POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-06: Báo lỗi 400 khi thiếu thông tin xe hoặc ngày hẹn bắt buộc |
| AT-API-218 | UC-11, UC-17 | 318 | Nghiệp vụ / Truy vết | POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-07: Báo lỗi 400 khi chọn giờ hẹn ngoài khung giờ hành chính (8:00 - 17:00) |
| AT-API-219 | UC-11, UC-17 | 338 | Nghiệp vụ / Truy vết | POST /api/appointments (UC-11: Đặt lịch hẹn mới) | APPT-API-08: Chặn trùng lịch hẹn khi xe đã có lịch trong cùng ngày -> 400 Bad Request |
| AT-API-220 | UC-13, UC-19 | 366 | Nghiệp vụ / Truy vết | PUT /api/appointments/:id (UC-13 & UC-19: Dời lịch hẹn) | APPT-API-09: Dời lịch hẹn thành công -> 200 OK & trạng thái RESCHEDULED |
| AT-API-221 | UC-17 | 406 | Nghiệp vụ / Truy vết | PATCH /api/appointments/:id/confirm (UC-17: Lễ tân xác nhận lịch) | APPT-API-10: Xác nhận lịch hẹn thành công -> Status chuyển CONFIRMED |
| AT-API-222 | UC-14, UC-20 | 438 | Nghiệp vụ / Truy vết | PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-11: Khách hàng hủy lịch hẹn ở trạng thái REQUESTED thành công -> Status CANCELLED |
| AT-API-223 | UC-14, UC-20 | 472 | Nghiệp vụ / Truy vết | PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-12: Báo lỗi 400 khi hủy lịch mà không cung cấp lý do hủy |
| AT-API-224 | UC-17 | 482 | Nghiệp vụ / Truy vết | PATCH /api/appointments/:id/cancel (UC-14 & UC-20: Hủy lịch hẹn) | APPT-API-13: Chặn khách hàng tự hủy khi lịch đã CONFIRMED -> Báo lỗi 400 |
| AT-API-225 | UC-21 | 503 | Nghiệp vụ / Truy vết | PATCH /api/appointments/:id/arrive (UC-21: Tiếp nhận xe từ lịch hẹn) | APPT-API-14: Đánh dấu xe đã đến xưởng -> Sinh IntakeRecord và chuyển ARRIVED |

### `src/backend/tests/integration/staff/customer-api.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-226 | UC-23 | 149 | Nghiệp vụ / Truy vết | Customer API Integration Tests (/api/customers) | GET /api/customers returns paginated customer list and handles DB failure with 500 |
| AT-API-227 | UC-22 | 189 | Nghiệp vụ / Truy vết | Customer API Integration Tests (/api/customers) | POST /api/customers creates customer + vehicle (201) and returns 400 on duplicate phone |
| AT-API-228 | UC-24 | 233 | Nghiệp vụ / Truy vết | Customer API Integration Tests (/api/customers) | PUT /api/customers/:id updates customer info (200) and returns 400 when not found |
| AT-API-229 | UC-25 | 265 | Nghiệp vụ / Truy vết | Customer API Integration Tests (/api/customers) | DELETE /api/customers/:id, PATCH /restore, and DELETE /hard enforce guardrails and succeed cleanly |
| AT-API-230 | UC-23 | 310 | Nghiệp vụ / Truy vết | Customer API Integration Tests (/api/customers) | GET /api/customers/:id/service-history returns customer service history (200) and 400 when missing |

### `src/backend/tests/integration/staff/intake-api.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-231 | UC-21 | 55 | Nghiệp vụ / Truy vết | POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-01: Tạo phiếu Walk-in thành công cho xe và khách có sẵn |
| AT-API-232 | UC-21 | 107 | Nghiệp vụ / Truy vết | POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-02: Tạo phiếu Tow-in thành công với thông tin đơn vị cứu hộ |
| AT-API-233 | UC-21 | 155 | Nghiệp vụ / Truy vết | POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-03: Báo lỗi 400 khi tiếp nhận Tow-in mà không điền đơn vị cứu hộ |
| AT-API-234 | UC-21 | 173 | Nghiệp vụ / Truy vết | POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-04: Chặn tạo trùng tiếp nhận khi xe đã có trong hàng đợi QUEUED |
| AT-API-235 | UC-21 | 204 | Nghiệp vụ / Truy vết | POST /api/intake (Tạo phiếu tiếp nhận xe) | INT-API-05: Báo lỗi 400 khi thiếu thời điểm đến (arrivedAt) |
| AT-API-236 | UC-21 | 221 | Nghiệp vụ / Truy vết | GET /api/intake/:id (Lấy chi tiết phiếu tiếp nhận) | INT-API-06: Lấy chi tiết phiếu tiếp nhận thành công |
| AT-API-237 | UC-21 | 243 | Hàm phụ / Coverage | GET /api/intake/:id (Lấy chi tiết phiếu tiếp nhận) | INT-API-07: Trả về 404 khi ID phiếu tiếp nhận không tồn tại |
| AT-API-238 | UC-21 | 257 | Nghiệp vụ / Truy vết | PATCH /api/intake/:id/cancel (Hủy phiếu tiếp nhận) | INT-API-08: Hủy phiếu tiếp nhận thành công khi đang ở trạng thái QUEUED |
| AT-API-239 | UC-21 | 276 | Nghiệp vụ / Truy vết | PATCH /api/intake/:id/cancel (Hủy phiếu tiếp nhận) | INT-API-09: Chặn hủy phiếu tiếp nhận đã chuyển đổi thành Work Order (CONVERTED) |

### `src/backend/tests/integration/staff/invoice-payment-api.spec.ts` (22 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-API-240 | UC-16, UC-27 | 127 | Nghiệp vụ / Truy vết | GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-01: Khách hàng lấy danh sách hóa đơn và thống kê Bento thành công -> 200 OK |
| AT-API-241 | UC-16, UC-27 | 176 | Nghiệp vụ / Truy vết | GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-02: Báo lỗi 401 Unauthorized khi không gửi Access Token |
| AT-API-242 | UC-16, UC-27 | 181 | Nghiệp vụ / Truy vết | GET /api/invoices/my-invoices (UC-16: Khách hàng xem danh sách hóa đơn) | INV-API-03: Chặn nhân viên (SA) truy cập endpoint /my-invoices của khách hàng -> 403 Forbidden |
| AT-API-243 | UC-16, UC-27 | 191 | Nghiệp vụ / Truy vết | GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-04: Khách hàng xem chi tiết hóa đơn của chính mình -> 200 OK |
| AT-API-244 | UC-16, UC-27 | 230 | Nghiệp vụ / Truy vết | GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-05: Chặn Customer xem hóa đơn của khách hàng khác -> 403 Forbidden |
| AT-API-245 | UC-16, UC-27 | 246 | Nghiệp vụ / Truy vết | GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-06: Nhân viên (DESK STAFF) được phép xem hóa đơn của bất kỳ khách nào -> 200 OK |
| AT-API-246 | UC-16, UC-27 | 278 | Hàm phụ / Coverage | GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-07: Báo lỗi 400 khi ID hóa đơn trên URL không hợp lệ |
| AT-API-247 | UC-16, UC-27 | 287 | Hàm phụ / Coverage | GET /api/invoices/:id (Chi tiết hóa đơn & Security Ownership Check) | INV-API-08: Trả về 404 khi không tìm thấy hóa đơn |
| AT-API-248 | UC-27 | 300 | Nghiệp vụ / Truy vết | GET /api/invoices/billing-queue (UC-27: Hàng chờ lập hóa đơn) | INV-API-09: Nhân viên quầy lấy danh sách hàng chờ và counters thành công -> 200 OK |
| AT-API-249 | UC-27 | 332 | Nghiệp vụ / Truy vết | GET /api/invoices/billing-queue (UC-27: Hàng chờ lập hóa đơn) | INV-API-10: Chặn Khách hàng truy cập hàng chờ lập hóa đơn -> 403 Forbidden |
| AT-API-250 | UC-27 | 342 | Nghiệp vụ / Truy vết | GET /api/invoices/preview (UC-27: Xem trước hóa đơn dự kiến) | INV-API-11: Lấy thông tin preview thành công khi Work Order đủ điều kiện -> 200 OK |
| AT-API-251 | UC-27 | 389 | Nghiệp vụ / Truy vết | GET /api/invoices/preview (UC-27: Xem trước hóa đơn dự kiến) | INV-API-12: Báo lỗi 400 khi thiếu workOrderId hoặc workOrderId không hợp lệ |
| AT-API-252 | UC-27 | 399 | Nghiệp vụ / Truy vết | POST /api/invoices (UC-27: Tạo hóa đơn nháp) | INV-API-13: Tạo hóa đơn nháp thành công -> 201 Created |
| AT-API-253 | UC-27 | 467 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/issue (UC-27: Phát hành hóa đơn) | INV-API-14: Phát hành hóa đơn nháp thành công -> 200 OK |
| AT-API-254 | UC-28 | 501 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-15: Ghi nhận thanh toán tiền mặt thành công -> 201 Created |
| AT-API-255 | UC-28 | 566 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-16: Báo lỗi 422 khi số tiền thanh toán không bằng amount_due |
| AT-API-256 | UC-28 | 586 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/payments (UC-28: Ghi nhận thanh toán thủ công) | INV-API-17: Chặn SA ghi nhận thanh toán -> 403 Forbidden |
| AT-API-257 | UC-28 | 600 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/payments/sepay (SPEC-SEPAY: Tạo phiên thanh toán SePay) | INV-API-18: Khởi tạo phiên thanh toán SePay thành công -> 201 Created |
| AT-API-258 | UC-28 | 633 | Nghiệp vụ / Truy vết | POST /api/invoices/:id/payments/sepay (SPEC-SEPAY: Tạo phiên thanh toán SePay) | INV-API-19: Chặn khách hàng khác tạo thanh toán cho hóa đơn không thuộc về mình -> 403 Forbidden |
| AT-API-259 | UC-28 | 653 | Nghiệp vụ / Truy vết | POST /api/payments/sepay/ipn (SPEC-SEPAY: Webhook IPN) | INV-API-20: Xử lý IPN thành công khi X-Secret-Key hợp lệ -> 200 OK & FINANCIAL_CLEARED |
| AT-API-260 | UC-28 | 715 | Nghiệp vụ / Truy vết | POST /api/payments/sepay/ipn (SPEC-SEPAY: Webhook IPN) | INV-API-21: Từ chối xử lý khi X-Secret-Key không khớp -> 401 Unauthorized |
| AT-API-261 | UC-28 | 730 | Nghiệp vụ / Truy vết | GET /api/invoices/:id/payments/status (Kiểm tra trạng thái hóa đơn) | INV-API-22: Lấy trạng thái hóa đơn thành công -> 200 OK |

### `src/backend/tests/unit/admin/employee-service.spec.ts` (25 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-001 | UC-60 | 25 | Nghiệp vụ / Truy vết | ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getSkills trả danh sách kỹ năng đang active sắp xếp theo tên tăng dần |
| AT-UT-002 | UC-60 | 41 | Nghiệp vụ / Truy vết | ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployees lọc theo search, position (MANAGER, FRONT_DESK, ADVISOR, TECHNICIAN) và status |
| AT-UT-003 | UC-60 | 103 | Nghiệp vụ / Truy vết | ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployees hỗ trợ lọc position MANAGER, FRONT_DESK/RECEPTIONIST, ADVISOR và status inactive/false |
| AT-UT-004 | UC-60 | 123 | Hàm phụ / Coverage | ADM-EMP-UT-01: getSkills & getEmployees filtering, normalization, pagination | getEmployeeById trả chi tiết nhân viên hoặc ném lỗi khi không tìm thấy |
| AT-UT-005 | UC-59 | 152 | Nghiệp vụ / Truy vết | ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | isTechnicianRole nhận diện đúng tech roles và non-tech roles |
| AT-UT-006 | UC-59 | 162 | Nghiệp vụ / Truy vết | ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | ném lỗi nếu userId không tồn tại |
| AT-UT-007 | UC-59 | 170 | Nghiệp vụ / Truy vết | ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | ném lỗi nếu userId đã được liên kết với nhân viên khác |
| AT-UT-008 | UC-59 | 179 | Nghiệp vụ / Truy vết | ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | gắn skillIds khi vị trí là tech role (TECHNICIAN / DETAILER / QC_STAFF) |
| AT-UT-009 | UC-59 | 223 | Nghiệp vụ / Truy vết | ADM-EMP-UT-02: createEmployee validation & skill attachment theo isTechnicianRole | KHÔNG gắn skillIds nếu vị trí là non-tech role (ADVISOR) |
| AT-UT-010 | UC-61 | 251 | Hàm phụ / Coverage | ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | ném lỗi khi không tìm thấy nhân viên cần cập nhật |
| AT-UT-011 | UC-61 | 259 | Nghiệp vụ / Truy vết | ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | ném lỗi khi đổi userId sang tài khoản đã liên kết nhân viên khác |
| AT-UT-012 | UC-61 | 270 | Nghiệp vụ / Truy vết | ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | xóa toàn bộ employeeSkill nếu chuyển sang non-tech role |
| AT-UT-013 | UC-61 | 296 | Nghiệp vụ / Truy vết | ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | thay thế skillIds khi là tech role |
| AT-UT-014 | UC-61 | 328 | Nghiệp vụ / Truy vết | ADM-EMP-UT-03: updateEmployee skill cleanup, replacement & deactivation constraint check | gọi checkEmployeeActiveWorkConstraints khi updateEmployee với isActive === false |
| AT-UT-015 | UC-62 | 348 | Nghiệp vụ / Truy vết | ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | chặn vô hiệu hóa khi KTV có JobLabour ở PLANNED/IN_PROGRESS/REWORK trên Work Order đang mở |
| AT-UT-016 | UC-62 | 408 | Nghiệp vụ / Truy vết | ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | chặn vô hiệu hóa khi userId đang là advisor_id của Work Order đang mở |
| AT-UT-017 | UC-62 | 428 | Nghiệp vụ / Truy vết | ADM-EMP-UT-04: checkEmployeeActiveWorkConstraints (Real Logic + Mocked Prisma) | cho phép vô hiệu hóa khi không có JobLabour mở và không phụ trách Work Order mở |
| AT-UT-018 | UC-62 | 443 | Hàm phụ / Coverage | ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | deactivateEmployee ném lỗi nếu không tìm thấy hoặc đã ở trạng thái ngừng hoạt động |
| AT-UT-019 | UC-62 | 453 | Nghiệp vụ / Truy vết | ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | deactivateEmployee kiểm tra ràng buộc thật và cập nhật is_active = false khi hợp lệ |
| AT-UT-020 | UC-62 | 471 | Hàm phụ / Coverage | ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | reactivateEmployee ném lỗi nếu không tìm thấy hoặc nhân viên đang hoạt động |
| AT-UT-021 | UC-62 | 479 | Nghiệp vụ / Truy vết | ADM-EMP-UT-05: deactivateEmployee & reactivateEmployee status guards | reactivateEmployee cập nhật is_active = true khi nhân viên đang ngừng hoạt động |
| AT-UT-022 | UC-62 | 497 | Nghiệp vụ / Truy vết | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-01: Chặn vô hiệu hóa nếu Kỹ thuật viên đang có công việc chưa hoàn thành |
| AT-UT-023 | UC-62 | 516 | Nghiệp vụ / Truy vết | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-02: Cho phép vô hiệu hóa nếu nhân viên không có ràng buộc công việc nào |
| AT-UT-024 | UC-62 | 528 | Nghiệp vụ / Truy vết | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DEACT-03: Chặn vô hiệu hóa nếu Cố vấn dịch vụ đang phụ trách Lệnh sửa chữa chưa đóng |
| AT-UT-025 | UC-60 | 546 | Nghiệp vụ / Truy vết | Employee Deactivation & Work Constraints Guardrail (SPEC-EMP-DEACTIVATE) | EMP-DISPATCH-04: Lọc kỹ thuật viên cho danh sách điều phối loại bỏ các KTV ngừng hoạt động |

### `src/backend/tests/unit/admin/job-types-catalogs.spec.ts` (23 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-026 | UC-71 | 22 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-01: createJobType | ném lỗi khi tên loại công việc đã tồn tại |
| AT-UT-027 | UC-71 | 36 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-01: createJobType | tạo mới loại công việc thành công khi tên chưa tồn tại |
| AT-UT-028 | UC-73, UC-74 | 62 | Hàm phụ / Coverage | ADM-JOBT-UT-02: updateJobType | ném lỗi "Không tìm thấy loại công việc." khi ID không tồn tại |
| AT-UT-029 | UC-73 | 72 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-02: updateJobType | ném lỗi khi đổi sang tên đã tồn tại ở bản ghi khác |
| AT-UT-030 | UC-73 | 91 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-02: updateJobType | cập nhật thành công khi giữ nguyên tên hoặc đổi sang tên chưa tồn tại |
| AT-UT-031 | UC-73, UC-74 | 129 | Hàm phụ / Coverage | ADM-JOBT-UT-03: deleteJobType (Business Guard) | ném lỗi "Không tìm thấy loại công việc." khi ID không tồn tại |
| AT-UT-032 | UC-74 | 135 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-03: deleteJobType (Business Guard) | chặn xóa khi totalRefs > 0 (có JobTemplate, Job hoặc JobLabour tham chiếu) |
| AT-UT-033 | UC-74 | 152 | Nghiệp vụ / Truy vết | ADM-JOBT-UT-03: deleteJobType (Business Guard) | hard-delete thành công khi totalRefs === 0 |
| AT-UT-034 | UC-72 | 171 | Nghiệp vụ / Truy vết | getJobTypes pagination & search | lọc theo search và trả về đúng cấu trúc phân trang |
| AT-UT-035 | UC-73 | 202 | Nghiệp vụ / Truy vết | UC-65: Toggle JobType & Filter Inactive From Selection | TOGGLE-JT-01: Tạm ngưng hoạt động loại công việc chuyển sang is_active = false |
| AT-UT-036 | UC-73 | 226 | Nghiệp vụ / Truy vết | UC-65: Toggle JobType & Filter Inactive From Selection | TOGGLE-JT-02: Kích hoạt lại loại công việc chuyển sang is_active = true |
| AT-UT-037 | UC-72 | 249 | Nghiệp vụ / Truy vết | UC-65: Toggle JobType & Filter Inactive From Selection | FILTER-JT-01: Lọc loại công việc với isActive = true khi thêm công việc vào phiếu dịch vụ |
| AT-UT-038 | UC-76 | 286 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-01: getCatalogs | lọc theo search, catalogType, phân trang và trả đúng typeCounts |
| AT-UT-039 | UC-75 | 342 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-02: createCatalog | chặn tạo khi trùng cặp (catalog_type, name) |
| AT-UT-040 | UC-75 | 363 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-02: createCatalog | cho phép tạo khi cùng name nhưng khác catalog_type |
| AT-UT-041 | UC-77 | 398 | Hàm phụ / Coverage | ADM-SYSCAT-UT-03: updateCatalog | ném lỗi "Không tìm thấy danh mục chung." khi ID không tồn tại |
| AT-UT-042 | UC-77 | 406 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-03: updateCatalog | chặn cập nhật khi đổi sang tên đã tồn tại trong cùng catalog_type |
| AT-UT-043 | UC-77 | 425 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-03: updateCatalog | cập nhật name, description, isActive, sortOrder thành công |
| AT-UT-044 | UC-77 | 463 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-04: toggleCatalog | đảo trạng thái is_active từ true sang false |
| AT-UT-045 | UC-77, UC-78 | 482 | Hàm phụ / Coverage | ADM-SYSCAT-UT-04: toggleCatalog | ném lỗi khi không tìm thấy danh mục |
| AT-UT-046 | UC-77, UC-78 | 490 | Hàm phụ / Coverage | ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | ném lỗi khi không tìm thấy danh mục |
| AT-UT-047 | UC-78 | 496 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | chặn xóa khi _count.part_categories > 0 hoặc _count.brand_items > 0 |
| AT-UT-048 | UC-78 | 510 | Nghiệp vụ / Truy vết | ADM-SYSCAT-UT-05: deleteCatalog (Business Guard) | hard-delete thành công khi part_categories === 0 và brand_items === 0 |

### `src/backend/tests/unit/admin/rbac-validators.spec.ts` (21 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-049 | UC-56 | 44 | Nghiệp vụ / Truy vết | RBAC Permission Middleware & Service Guards | requirePermissions returns 401 when unauthenticated |
| AT-UT-050 | UC-56 | 55 | Nghiệp vụ / Truy vết | RBAC Permission Middleware & Service Guards | requirePermissions returns 403 when user lacks required permission |
| AT-UT-051 | UC-56 | 76 | Nghiệp vụ / Truy vết | RBAC Permission Middleware & Service Guards | requireAnyPermission allows when at least one permission matches |
| AT-UT-052 | UC-56 | 96 | Nghiệp vụ / Truy vết | RBAC Permission Middleware & Service Guards | rejects assigning permissions to identity-only TECHNICIAN role |
| AT-UT-053 | UC-56 | 111 | Nghiệp vụ / Truy vết | RBAC Permission Middleware & Service Guards | rejects revoking locked_for_admin permissions from ADMIN role |
| AT-UT-054 | UC-55 | 265 | Hàm phụ / Coverage | VAL-01: Kiểm tra định dạng Email | Chấp nhận các email hợp lệ |
| AT-UT-055 | UC-55 | 271 | Hàm phụ / Coverage | VAL-01: Kiểm tra định dạng Email | Từ chối email rỗng hoặc sai cú pháp |
| AT-UT-056 | UC-55 | 281 | Hàm phụ / Coverage | VAL-02: Kiểm tra số điện thoại Việt Nam | Chấp nhận các số điện thoại 10 số hợp lệ |
| AT-UT-057 | UC-55 | 289 | Hàm phụ / Coverage | VAL-02: Kiểm tra số điện thoại Việt Nam | Cho phép bỏ trống khi không bắt buộc |
| AT-UT-058 | UC-55 | 294 | Hàm phụ / Coverage | VAL-02: Kiểm tra số điện thoại Việt Nam | Bắt buộc nhập khi required = true |
| AT-UT-059 | UC-55 | 298 | Hàm phụ / Coverage | VAL-02: Kiểm tra số điện thoại Việt Nam | Từ chối số điện thoại sai độ dài hoặc chứa chữ cái |
| AT-UT-060 | UC-55 | 306 | Hàm phụ / Coverage | VAL-03: Kiểm tra Họ và tên / Tên dịch vụ | Chấp nhận tên hợp lệ có độ dài >= 2 |
| AT-UT-061 | UC-55 | 311 | Hàm phụ / Coverage | VAL-03: Kiểm tra Họ và tên / Tên dịch vụ | Từ chối tên rỗng hoặc toàn khoảng trắng |
| AT-UT-062 | UC-55 | 319 | Hàm phụ / Coverage | VAL-04: Kiểm tra Mật khẩu | Chấp nhận mật khẩu >= 6 ký tự |
| AT-UT-063 | UC-55 | 324 | Hàm phụ / Coverage | VAL-04: Kiểm tra Mật khẩu | Từ chối mật khẩu < 6 ký tự hoặc toàn khoảng trắng |
| AT-UT-064 | UC-55 | 332 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Chấp nhận giá tiền nguyên dương tròn nghìn hợp lệ (bội số 1.000 ₫) |
| AT-UT-065 | UC-55 | 339 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối chữ cái và ký tự không phải số |
| AT-UT-066 | UC-55 | 346 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số thập phân (tiền tệ VNĐ phải là số nguyên) |
| AT-UT-067 | UC-55 | 353 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số lẻ nhỏ hơn nghìn đồng (ví dụ 1000232 hoặc 25500 hoặc 500) |
| AT-UT-068 | UC-55 | 360 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Từ chối số âm hoặc bằng 0 khi allowZero=false |
| AT-UT-069 | UC-55 | 366 | Hàm phụ / Coverage | VAL-05: Kiểm tra Đơn giá & Số nguyên | Kiểm tra số nguyên thứ tự hiển thị |

### `src/backend/tests/unit/admin/service-catalog.spec.ts` (25 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-070 | UC-64 | 22 | Nghiệp vụ / Truy vết | ADM-SRV-UT-01: getCategories & getServices | getCategories lấy ServiceCategory active sắp xếp theo sort_order asc |
| AT-UT-071 | UC-64 | 36 | Nghiệp vụ / Truy vết | ADM-SRV-UT-01: getCategories & getServices | getServices hỗ trợ search, categoryId, isActive và all=true |
| AT-UT-072 | UC-63 | 99 | Nghiệp vụ / Truy vết | ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | ném lỗi khi categoryId không tồn tại |
| AT-UT-073 | UC-63 | 112 | Nghiệp vụ / Truy vết | ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | FIXED: chặn fixedPrice < 1000, số thập phân, hoặc không chia hết cho 1000 |
| AT-UT-074 | UC-63 | 143 | Nghiệp vụ / Truy vết | ADM-SRV-UT-02: createService (categoryId, FIXED, LABOUR_PARTS) | FIXED & LABOUR_PARTS: tạo thành công trong $transaction |
| AT-UT-075 | UC-63 | 200 | Nghiệp vụ / Truy vết | ADM-SRV-UT-03: createService (VEHICLE_SIZE) | yêu cầu sizePrices không rỗng và từng giá phải là bội số 1000 >= 1000 |
| AT-UT-076 | UC-63 | 231 | Nghiệp vụ / Truy vết | ADM-SRV-UT-03: createService (VEHICLE_SIZE) | lưu bản ghi VehicleSizePrice vào DB trong $transaction khi hợp lệ |
| AT-UT-077 | UC-65 | 275 | Hàm phụ / Coverage | ADM-SRV-UT-04: updateService | ném lỗi khi không tìm thấy dịch vụ |
| AT-UT-078 | UC-65 | 283 | Nghiệp vụ / Truy vết | ADM-SRV-UT-04: updateService | validate giá khi cập nhật sang FIXED hoặc VEHICLE_SIZE |
| AT-UT-079 | UC-65 | 295 | Nghiệp vụ / Truy vết | ADM-SRV-UT-04: updateService | thay thế toàn bộ VehicleSizePrice (deleteMany + createMany) trong $transaction |
| AT-UT-080 | UC-66 | 351 | Nghiệp vụ / Truy vết | Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | DEL-SVC-01: Chặn xóa vĩnh viễn dịch vụ có trong wo_services và chuyển sang trạng thái Ngừng cung cấp |
| AT-UT-081 | UC-66 | 398 | Nghiệp vụ / Truy vết | Trường hợp 1: Chặn xóa vĩnh viễn dịch vụ đã từng được sử dụng trong phiếu sửa chữa của khách hàng | DEL-SVC-02: Chặn xóa vĩnh viễn khi dịch vụ có trong lịch hẹn hoặc biên bản tiếp nhận |
| AT-UT-082 | UC-66 | 431 | Nghiệp vụ / Truy vết | Trường hợp 2: Xóa vĩnh viễn dịch vụ vừa tạo nhầm chưa từng phát sinh bất kỳ giao dịch nào | DEL-SVC-03: Xóa hoàn toàn dịch vụ khỏi DB khi chưa từng phát sinh giao dịch |
| AT-UT-083 | UC-66 | 485 | Hàm phụ / Coverage | Xử lý lỗi ngoại lệ | DEL-SVC-04: Báo lỗi khi không tìm thấy id dịch vụ cần xóa |
| AT-UT-084 | UC-65 | 503 | Nghiệp vụ / Truy vết | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | TOGGLE-01: Tắt dịch vụ chuyển sang isActive = false (Ngừng cung cấp) |
| AT-UT-085 | UC-65 | 526 | Nghiệp vụ / Truy vết | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | TOGGLE-02: Bật lại dịch vụ chuyển sang isActive = true (Hoạt động bình thường) |
| AT-UT-086 | UC-64 | 548 | Nghiệp vụ / Truy vết | UC-61: Toggle Active Service & Filter Inactive from Cố vấn / Khách hàng | FILTER-01: getServices lọc isActive=true khi Cố vấn và Khách hàng yêu cầu dịch vụ đang mở |
| AT-UT-087 | UC-68 | 590 | Nghiệp vụ / Truy vết | ADM-CAT-UT-01: getCategories | lọc theo search, phân trang và map đúng templatesCount (_count.services) |
| AT-UT-088 | UC-68 | 653 | Hàm phụ / Coverage | ADM-CAT-UT-01: getCategories | không truyền search thì where rỗng và dùng mặc định page=1, limit=10 |
| AT-UT-089 | UC-67 | 678 | Nghiệp vụ / Truy vết | ADM-CAT-UT-02: createCategory | tự động tính sort_order = count + 1 và mặc định is_active = true |
| AT-UT-090 | UC-67 | 706 | Nghiệp vụ / Truy vết | ADM-CAT-UT-02: createCategory | tôn trọng isActive = false khi được truyền tường minh |
| AT-UT-091 | UC-69 | 729 | Nghiệp vụ / Truy vết | ADM-CAT-UT-03: updateCategory | cập nhật name, description, isActive khi nhóm dịch vụ tồn tại |
| AT-UT-092 | UC-69 | 760 | Hàm phụ / Coverage | ADM-CAT-UT-03: updateCategory | ném lỗi "Không tìm thấy nhóm dịch vụ." khi ID không tồn tại |
| AT-UT-093 | UC-70 | 782 | Nghiệp vụ / Truy vết | UC-65: Service Category Deletion & Deactivation Guards | Xóa nhóm danh mục dịch vụ đang chứa các dịch vụ con phụ thuộc -> không xóa, chuyển sang Vô hiệu hóa |
| AT-UT-094 | UC-70 | 814 | Nghiệp vụ / Truy vết | UC-65: Service Category Deletion & Deactivation Guards | Xóa vĩnh viễn nhóm danh mục dịch vụ không có dịch vụ nào phụ thuộc -> xóa vĩnh viễn khỏi DB |

### `src/backend/tests/unit/admin/system-booking-config.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-095 | UC-57 | 27 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | trả về default configs khi chưa có bản ghi trong systemCatalog |
| AT-UT-096 | UC-57 | 43 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | validate WorkshopConfig: chặn mã số thuế sai hoặc giờ nghỉ giữa ca nằm ngoài giờ mở cửa |
| AT-UT-097 | UC-57 | 63 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | validate AppearanceConfig: chặn mã HEX không hợp lệ |
| AT-UT-098 | UC-57 | 75 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | validate BookingConfigService: chặn slot nằm trong khoảng nghỉ giữa ca |
| AT-UT-099 | UC-57 | 101 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | phát hiện biến động lạ và render template thông báo an toàn HTML |
| AT-UT-100 | UC-57 | 115 | Nghiệp vụ / Truy vết | Unit - SystemConfigService & BookingConfig Break Intervals | resolveMaintenanceRuntime chuyển đúng 4 trạng thái: ONLINE -> SCHEDULED -> PRE_MAINTENANCE_WARNING -> MAINTENANCE -> ONLINE |
| AT-UT-101 | UC-57 | 165 | Nghiệp vụ / Truy vết | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | trả về DEFAULT_BOOKING_CONFIG (nghỉ Chủ nhật, lễ tân không được đặt CN) khi chưa có bản ghi cấu hình |
| AT-UT-102 | UC-57 | 179 | Nghiệp vụ / Truy vết | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | cho phép Admin bật lịch làm việc Chủ nhật hoặc thêm khung giờ tùy chỉnh & giới hạn slot |
| AT-UT-103 | UC-57 | 226 | Nghiệp vụ / Truy vết | Unit - BookingConfigService (Admin Dynamic Appointment Schedule) | chặn lưu cấu hình không hợp lệ (openTime >= closeTime hoặc slot nằm ngoài giờ mở cửa) |

### `src/backend/tests/unit/admin/user-service.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-104 | UC-56 | 49 | Nghiệp vụ / Truy vết | ADM-USR-UT-01: getUsers & getUserById | lọc theo search, status (active/true/inactive/false) và chuẩn hóa alias role |
| AT-UT-105 | UC-56 | 111 | Hàm phụ / Coverage | ADM-USR-UT-01: getUsers & getUserById | hỗ trợ status="%s" -> is_active=%s |
| AT-UT-106 | UC-56 | 126 | Hàm phụ / Coverage | ADM-USR-UT-01: getUsers & getUserById | chuẩn hóa alias role "%s" trong getUsers |
| AT-UT-107 | UC-56 | 147 | Hàm phụ / Coverage | ADM-USR-UT-01: getUsers & getUserById | getUserById trả về chi tiết kèm employee.skills và ném lỗi khi không tìm thấy |
| AT-UT-108 | UC-55 | 174 | Nghiệp vụ / Truy vết | ADM-USR-UT-02: createUser | kiểm tra trùng email, trùng SĐT, resolve alias role và hash mật khẩu bcrypt 10 rounds |
| AT-UT-109 | UC-57 | 256 | Nghiệp vụ / Truy vết | ADM-USR-UT-03: updateUser | kiểm tra trùng SĐT khi thay đổi; khi đổi role xóa UserRole khác CUSTOMER và gán role mới trong $transaction |
| AT-UT-110 | UC-58 | 318 | Nghiệp vụ / Truy vết | ADM-USR-UT-04 & ADM-USR-UT-05: deactivateUser & reactivateUser | ADM-USR-UT-04: chặn vô hiệu hóa tài khoản ADMIN và chặn nếu đã inactive |
| AT-UT-111 | UC-58 | 340 | Nghiệp vụ / Truy vết | ADM-USR-UT-04 & ADM-USR-UT-05: deactivateUser & reactivateUser | ADM-USR-UT-05: deactivateUser set is_active=false + ghi Redis TTL 7d; reactivateUser set is_active=true + xóa Redis |
| AT-UT-112 | UC-57 | 371 | Hàm phụ / Coverage | ADM-USR-UT-06: resetPassword | hash mật khẩu mới và ném lỗi khi không tìm thấy user |

### `src/backend/tests/unit/advisor/ai-rag-hardening.spec.ts` (21 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-113 | UC-34 | 43 | Hàm phụ / Coverage | cleanJobName() Normalization | AI-NORM-01: Chuẩn hóa bỏ dấu tiếng Việt, ký tự đặc biệt và khoảng trắng |
| AT-UT-114 | UC-34 | 49 | Hàm phụ / Coverage | cleanJobName() Normalization | AI-NORM-02: Xử lý an toàn với chuỗi rỗng hoặc undefined |
| AT-UT-115 | UC-34 | 57 | Nghiệp vụ / Truy vết | RagValidatorService.validateAndSanitize() | AI-VAL-01: Lọc bỏ triệt để các Job bị trùng tên trong cùng một nhóm dịch vụ |
| AT-UT-116 | UC-34 | 121 | Nghiệp vụ / Truy vết | RagValidatorService.validateAndSanitize() | AI-VAL-02: Giới hạn định mức giờ công (estimated_hours) an toàn |
| AT-UT-117 | UC-34 | 151 | Nghiệp vụ / Truy vết | RagValidatorService.validateAndSanitize() | AI-VAL-03: Fallback Job Type ID không hợp lệ về mã mặc định đầu tiên |
| AT-UT-118 | UC-34 | 176 | Nghiệp vụ / Truy vết | RagValidatorService.validateAndSanitize() | AI-VAL-04: Phân công Kỹ thuật viên thông minh dựa trên tải việc (Load Balancing) |
| AT-UT-119 | UC-34 | 206 | Nghiệp vụ / Truy vết | RagValidatorService.validateAndSanitize() | AI-VAL-05: Giữ nguyên KTV được yêu cầu nếu KTV đó hợp lệ |
| AT-UT-120 | UC-34 | 252 | Hàm phụ / Coverage | 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | extracts canonical concepts across accented, unaccented, and hyphenated text |
| AT-UT-121 | UC-34 | 263 | Hàm phụ / Coverage | 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | is immune to stopwords ("thay má phanh" outranks "Thay dầu máy") |
| AT-UT-122 | UC-34 | 272 | Hàm phụ / Coverage | 1. Vietnamese NLP, Stopwords & Hybrid RAG Scoring | strips markdown code fences and trailing prose cleanly |
| AT-UT-123 | UC-34 | 282 | Hàm phụ / Coverage | 2. Prompt Injection Defense & PII Minimization | escapes XML boundary tags, delimiter spoofing, and triple backticks |
| AT-UT-124 | UC-34 | 295 | Hàm phụ / Coverage | 2. Prompt Injection Defense & PII Minimization | isolates client-supplied chat history inside <untrusted_chat_history> and strips customer PII |
| AT-UT-125 | UC-86 | 421 | Nghiệp vụ / Truy vết | 3. Customer Chat Validator Guardrails (ID Ownership & GR-04 Emergencies) | strips private IDs in GUEST mode and strips foreign/REJECTED IDs in CUSTOMER mode |
| AT-UT-126 | UC-86 | 476 | Nghiệp vụ / Truy vết | 3. Customer Chat Validator Guardrails (ID Ownership & GR-04 Emergencies) | enforces GR-04 emergency prefix & CALL_HOTLINE for oil-pressure & overheating in both validator and fallback |
| AT-UT-127 | UC-34 | 503 | Nghiệp vụ / Truy vết | 4. Technician Assignment Anti-Overload & Intra-Batch Load Balancing | never assigns an OVERLOADED technician and distributes intra-batch jobs across available techs |
| AT-UT-128 | UC-34 | 583 | Nghiệp vụ / Truy vết | 4. Technician Assignment Anti-Overload & Intra-Batch Load Balancing | returns assigned_technician_id: null when ALL technicians are OVERLOADED |
| AT-UT-129 | UC-36 | 627 | Nghiệp vụ / Truy vết | 5. Spare Parts Compatibility & Fluid Packaging Sizing | rejects conflicting OEM brands (Toyota OEM on Ford) while permitting aftermarket & matching OEM |
| AT-UT-130 | UC-36 | 634 | Nghiệp vụ / Truy vết | 5. Spare Parts Compatibility & Fluid Packaging Sizing | scales 4L engine oil cans accurately by VehicleSize (TRUCK/SUV >= 2 cans) |
| AT-UT-131 | UC-34 | 643 | Nghiệp vụ / Truy vết | 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | fails fast on 400 non-retryable and skips remaining keys on 404 model not found |
| AT-UT-132 | UC-34 | 682 | Nghiệp vụ / Truy vết | 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | opens circuit breaker after 6 consecutive failures and masks key secrets |
| AT-UT-133 | UC-34 | 697 | Hàm phụ / Coverage | 6. Gemini Failover Gateway, Circuit Breaker & Telemetry | records structured AI telemetry metrics without exposing raw prompts |

### `src/backend/tests/unit/advisor/check-in-inspection.spec.ts` (13 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-134 | UC-30 | 69 | Nghiệp vụ / Truy vết | SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | tạo mới check-in thành công và chuyển WorkOrder từ DRAFT sang IN_PLANNING |
| AT-UT-135 | UC-30 | 117 | Nghiệp vụ / Truy vết | SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | cập nhật check-in đã tồn tại khi WorkOrder đang ở IN_PLANNING |
| AT-UT-136 | UC-30 | 148 | Nghiệp vụ / Truy vết | SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | từ chối tạo mới khi thiếu ODO (mileage) hoặc tình trạng ngoại thất |
| AT-UT-137 | UC-30 | 167 | Hàm phụ / Coverage | SA-CHK-UT-01: CheckInService.createOrUpdateCheckIn (saveCheckIn & validation) | báo lỗi khi không tìm thấy WorkOrder |
| AT-UT-138 | UC-30 | 186 | Nghiệp vụ / Truy vết | SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | xác nhận Check-in thành công (PENDING_CONFIRMATION -> CONFIRMED) và chuyển DRAFT -> IN_PLANNING |
| AT-UT-139 | UC-30 | 212 | Nghiệp vụ / Truy vết | SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | chặn xác nhận lại nếu Check-in đã CONFIRMED |
| AT-UT-140 | UC-30 | 224 | Nghiệp vụ / Truy vết | SA-CHK-UT-02: CheckInService.confirmCheckIn & khóa sau khi duyệt báo giá | chặn cập nhật Check-in sau khi khách hàng đã duyệt báo giá (APPROVED/IN_PROGRESS/RELEASED/CLOSED) |
| AT-UT-141 | UC-30 | 240 | Nghiệp vụ / Truy vết | SA-INS-UT-01: InspectionService.addFinding & updateFinding | tạo Finding mới, tự động khởi tạo Inspection và hạng mục WoService tương ứng |
| AT-UT-142 | UC-30 | 290 | Nghiệp vụ / Truy vết | SA-INS-UT-01: InspectionService.addFinding & updateFinding | chặn thêm Finding khi WorkOrder đã RELEASED, CLOSED hoặc CANCELLED |
| AT-UT-143 | UC-30 | 306 | Nghiệp vụ / Truy vết | SA-INS-UT-01: InspectionService.addFinding & updateFinding | cập nhật Finding và liên kết job_id thành công |
| AT-UT-144 | UC-30 | 336 | Nghiệp vụ / Truy vết | SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | từ chối xóa Finding khi đã liên kết với Job đang thực hiện (IN_PROGRESS) |
| AT-UT-145 | UC-30 | 357 | Nghiệp vụ / Truy vết | SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | từ chối xóa Finding khi Job ở trạng thái PLANNED nhưng đã phân công kỹ thuật viên (employee_id !== null) |
| AT-UT-146 | UC-30 | 383 | Nghiệp vụ / Truy vết | SA-INS-UT-02: InspectionService.deleteFinding guard khi liên kết Job | cho phép xóa Finding khi Job ở trạng thái PLANNED và chưa phân công thợ, đồng thời dọn dẹp WoService tự tạo |

### `src/backend/tests/unit/advisor/handover-release.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-147 | UC-43 | 59 | Nghiệp vụ / Truy vết | SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao xe khi chưa ở trạng thái FINANCIAL_CLEARED (Financial Gate) |
| AT-UT-148 | UC-43 | 78 | Nghiệp vụ / Truy vết | SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao xe khi returnMileage nhỏ hơn ODO lúc tiếp nhận (check_in.mileage) |
| AT-UT-149 | UC-43 | 97 | Nghiệp vụ / Truy vết | SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | chặn bàn giao lại nếu WorkOrder đã RELEASED hoặc CLOSED |
| AT-UT-150 | UC-43 | 110 | Nghiệp vụ / Truy vết | SA-REL-UT-01: completeHandover (Financial Gate + ODO Gate + Signature) | bàn giao xe thành công khi FINANCIAL_CLEARED, ODO hợp lệ và lưu chữ ký khách hàng |
| AT-UT-151 | UC-43 | 173 | Nghiệp vụ / Truy vết | SA-REL-UT-02: cancelAndReleaseWorkOrder | giải phóng phụ tùng RESERVED -> RETURNED, tạo VehicleRelease và chuyển WO sang RELEASED |
| AT-UT-152 | UC-43 | 237 | Nghiệp vụ / Truy vết | SA-REL-UT-02: cancelAndReleaseWorkOrder | chặn xuất trả xe nếu WorkOrder đã RELEASED hoặc CLOSED |
| AT-UT-153 | UC-43 | 251 | Nghiệp vụ / Truy vết | SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | đóng hồ sơ thành công khi WO ở trạng thái RELEASED, có biên bản bàn giao, không còn Job/Part treo và hóa đơn đã PAID |
| AT-UT-154 | UC-43 | 297 | Nghiệp vụ / Truy vết | SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | chặn đóng hồ sơ nếu WorkOrder chưa ở trạng thái RELEASED |
| AT-UT-155 | UC-43 | 312 | Nghiệp vụ / Truy vết | SA-REL-UT-03: closeWorkOrder (RELEASED -> CLOSED) | chặn đóng hồ sơ nếu còn Job IN_PROGRESS hoặc phụ tùng RESERVED hoặc hóa đơn chưa PAID |

### `src/backend/tests/unit/advisor/warranty-eligibility.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-156 | UC-83 | 37 | Hàm phụ / Coverage | UC-81: checkVehicleWarrantyEligibility | báo lỗi khi không tìm thấy phương tiện trong hệ thống |
| AT-UT-157 | UC-83 | 45 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | chặn khách hàng tra cứu xe không thuộc quyền sở hữu của mình (RBAC Customer) |
| AT-UT-158 | UC-83 | 62 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | cho phép nhân viên xưởng (DESK STAFF / SA / MANAGER) tra cứu xe của bất kỳ khách hàng nào |
| AT-UT-159 | UC-83 | 85 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | tính chính xác trạng thái VALID (Còn hạn) và EXPIRED (Quá hạn) chỉ dựa theo tháng |
| AT-UT-160 | UC-83 | 186 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | hỗ trợ tra cứu linh hoạt theo biển số xe (licensePlate) |
| AT-UT-161 | UC-83 | 208 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | dịch vụ trọn gói (FIXED / VEHICLE_SIZE) chỉ xét bảo hành dịch vụ, bỏ qua phụ tùng đi kèm |
| AT-UT-162 | UC-83 | 265 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | Phương án A: phiếu WARRANTY hoàn tất không sinh chu kỳ bảo hành mới và phiếu gốc còn hạn vẫn giữ nguyên VALID |
| AT-UT-163 | UC-83 | 335 | Nghiệp vụ / Truy vết | UC-81: checkVehicleWarrantyEligibility | Phương án A: phiếu MIXED chỉ cấp hạn bảo hành cho các hạng mục tính phí, loại trừ các hạng mục bảo hành 0đ (is_warranty = true) |
| AT-UT-164 | UC-83 | 440 | Nghiệp vụ / Truy vết | UC-83: getCompletedWorkOrdersForVehicle | trả về danh sách phiếu có thu phí đã hoàn tất để nhân viên chọn phiếu gốc (loại trừ phiếu WARRANTY thuần túy và không kèm ODO check) |

### `src/backend/tests/unit/advisor/warranty-work-order-billing.spec.ts` (14 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-165 | UC-84 | 136 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-WO-01: Tạo Work Order từ IntakeRecord loại WARRANTY kế thừa parent_work_order_id và goodwillClaim |
| AT-UT-166 | UC-84 | 180 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | TC-WAR-09: Tạo Work Order từ Intake bảo hành tự động link các dịch vụ & phụ tùng bảo hành đã chọn với giá 0đ |
| AT-UT-167 | UC-84 | 301 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | MIXED WO: dịch vụ trọn gói bảo hành (VEHICLE_SIZE/FIXED với job.is_warranty=true) giữ nguyên đơn giá 0đ khi lập lại báo giá trên phiếu MIXED |
| AT-UT-168 | UC-84 | 349 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-WO-02: Thêm phụ tùng vào công việc tự động thừa hưởng cờ is_warranty từ Job nếu không chỉ định |
| AT-UT-169 | UC-84 | 400 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-01: Sinh báo giá 0 đồng khi tất cả các Job và Part có cờ is_warranty = true (UC-84 Bước 6-7) |
| AT-UT-170 | UC-84 | 463 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-01B: Tách biệt bảo hành tiền công và phụ tùng (job.is_warranty=true, part.is_warranty=false => công 0đ, phụ tùng tính phí) |
| AT-UT-171 | UC-84 | 524 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-02: Báo giá cho phiếu hỗn hợp (MIXED) giữ nguyên 0đ cho bảo hành và tính tiền cho dịch vụ thông thường |
| AT-UT-172 | UC-84 | 598 | Nghiệp vụ / Truy vết | UC-84: Phiếu công việc bảo hành & Báo giá 0 đồng | WAR-QTO-03: Cố vấn dịch vụ duyệt báo giá 0 đồng thay khách hàng, tự động giữ kho phụ tùng RESERVED (UC-84 Bước 8-9) |
| AT-UT-173 | UC-85 | 646 | Nghiệp vụ / Truy vết | UC-85: Hóa đơn bảo hành & Quyết toán tài chính 0 đồng | WAR-INV-01: Phát hành hóa đơn 0 đồng tự động chuyển sang PAID và kích hoạt FINANCIAL_CLEARED mở khóa Cổng xuất xưởng (UC-85 Luồng cơ bản) |
| AT-UT-174 | UC-85 | 704 | Nghiệp vụ / Truy vết | UC-85: Hóa đơn bảo hành & Quyết toán tài chính 0 đồng | WAR-INV-02: Phát hành hóa đơn đơn hỗn hợp có chi phí phát sinh > 0đ giữ nguyên ISSUED và không tự động clear tài chính (UC-85 Luồng ngoại lệ) |
| AT-UT-175 | UC-36 | 764 | Nghiệp vụ / Truy vết | Stock return cost reconciliation | links completion returns to the latest ISSUE and reuses its unit cost |
| AT-UT-176 | UC-36 | 784 | Nghiệp vụ / Truy vết | Stock return cost reconciliation | falls back to current average cost for completion return when no ISSUE is found |
| AT-UT-177 | UC-36 | 798 | Nghiệp vụ / Truy vết | Stock return cost reconciliation | links cancel-and-release returns to the latest ISSUE and reuses its unit cost |
| AT-UT-178 | UC-36 | 825 | Nghiệp vụ / Truy vết | Stock return cost reconciliation | falls back to current average cost for cancel-and-release return when no ISSUE is found |

### `src/backend/tests/unit/advisor/work-order-workflow.spec.ts` (40 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-179 | UC-29 | 147 | Nghiệp vụ / Truy vết | State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-01: Cho phép luồng chuyển trạng thái chuẩn (Happy Path) |
| AT-UT-180 | UC-29 | 157 | Nghiệp vụ / Truy vết | State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-02: Chặn các bước nhảy cóc trạng thái bất hợp lệ |
| AT-UT-181 | UC-29 | 167 | Nghiệp vụ / Truy vết | State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-03: Cho phép quay lui về IN_PLANNING khi khách từ chối báo giá |
| AT-UT-182 | UC-29 | 172 | Nghiệp vụ / Truy vết | State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-04: Cho phép quay lui về IN_PROGRESS khi QC phát hiện lỗi cần Rework |
| AT-UT-183 | UC-29 | 177 | Nghiệp vụ / Truy vết | State Machine Transitions (canTransitionWorkOrderStatus) | WO-ST-05: Khóa vĩnh viễn khi phiếu đã RELEASED hoặc CLOSED |
| AT-UT-184 | UC-43 | 184 | Nghiệp vụ / Truy vết | Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-01: Cho phép bàn giao xe khi thỏa mãn cả 3 điều kiện (Job xong, QC Đạt, Đã thanh toán) |
| AT-UT-185 | UC-43 | 196 | Nghiệp vụ / Truy vết | Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-02: Chặn bàn giao khi hóa đơn chưa thanh toán |
| AT-UT-186 | UC-43 | 208 | Nghiệp vụ / Truy vết | Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-03: Chặn bàn giao khi kiểm định QC chưa đạt |
| AT-UT-187 | UC-43 | 220 | Nghiệp vụ / Truy vết | Vehicle Release Guard (validateVehicleRelease - UC-42) | REL-04: Chặn bàn giao trùng lặp nếu xe đã được RELEASED trước đó |
| AT-UT-188 | UC-34 | 234 | Nghiệp vụ / Truy vết | Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-01: Cho phép xóa Job ở trạng thái PLANNED khi Work Order đang ở IN_PLANNING |
| AT-UT-189 | UC-34 | 243 | Nghiệp vụ / Truy vết | Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-02: Chặn xóa Job khi khách hàng đã duyệt báo giá (WO status là APPROVED hoặc IN_PROGRESS) |
| AT-UT-190 | UC-34 | 261 | Nghiệp vụ / Truy vết | Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-03: Chặn xóa Job nếu Job đã được đưa vào một báo giá đã APPROVED |
| AT-UT-191 | UC-34 | 271 | Nghiệp vụ / Truy vết | Job Deletion Guard (canDeleteJobGuard - UC-34 / UC-24) | JOB-DEL-04: Chặn xóa Job khi Job đã chuyển sang IN_PROGRESS hoặc COMPLETED |
| AT-UT-192 | UC-43 | 325 | Nghiệp vụ / Truy vết | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-01: Cho phép đóng hồ sơ khi đã RELEASED, có biên bản bàn giao và hóa đơn đã thanh toán đầy đủ |
| AT-UT-193 | UC-43 | 337 | Nghiệp vụ / Truy vết | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-02: Chặn đóng hồ sơ khi WO chưa ở trạng thái RELEASED |
| AT-UT-194 | UC-43 | 349 | Nghiệp vụ / Truy vết | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-03: Chặn đóng hồ sơ khi chưa có biên bản bàn giao |
| AT-UT-195 | UC-43 | 361 | Nghiệp vụ / Truy vết | Work Order Closure Gate (SPEC-WO-CLOSURE) | CLOSE-04: Chặn đóng hồ sơ khi hóa đơn chưa thanh toán hoặc còn phụ tùng giữ chỗ |
| AT-UT-196 | UC-29 | 379 | Nghiệp vụ / Truy vết | Start Work Execution Flow (SPEC-WO-START) | START-01: Transition rules - Work order must be in APPROVED status before starting work |
| AT-UT-197 | UC-29 | 391 | Nghiệp vụ / Truy vết | Start Work Execution Flow (SPEC-WO-START) | START-02: Work order and WoService state transitions upon startWork |
| AT-UT-198 | UC-29 | 421 | Nghiệp vụ / Truy vết | Start Work Execution Flow (SPEC-WO-START) | START-03: Guard check - Cannot start work if already IN_PROGRESS |
| AT-UT-199 | UC-29 | 440 | Nghiệp vụ / Truy vết | Start Work Execution Flow (SPEC-WO-START) | START-04: Customer notification email content verification |
| AT-UT-200 | UC-42 | 472 | Nghiệp vụ / Truy vết | submitQcEvaluation() | QC-01: Đánh giá 100% PASS -> Cập nhật các Job sang PASSED và WoService sang COMPLETED |
| AT-UT-201 | UC-42 | 514 | Nghiệp vụ / Truy vết | submitQcEvaluation() | QC-02: Đánh giá có hạng mục FAIL -> overallResult là FAIL và tự động sinh Job Rework |
| AT-UT-202 | UC-42 | 570 | Nghiệp vụ / Truy vết | submitQcEvaluation() | QC-03: Chặn kiểm định QC nếu phiếu công việc không ở trạng thái IN_PROGRESS |
| AT-UT-203 | UC-42 | 592 | Nghiệp vụ / Truy vết | submitQcEvaluation() | QC-06: Chống sinh trùng lặp Rework (Idempotency Guardrail) - Cập nhật Job Rework cũ thay vì tạo mới khi lưu nhiều lần |
| AT-UT-204 | UC-42 | 656 | Nghiệp vụ / Truy vết | submitQcEvaluation() | QC-03b: submitBatchQcEvaluation() - Lưu hàng loạt tất cả services trong 1 transaction |
| AT-UT-205 | UC-42 | 705 | Nghiệp vụ / Truy vết | requestBilling() | QC-04: Kích hoạt Billing Gate thành công khi 100% services PASS và không còn Rework |
| AT-UT-206 | UC-42 | 742 | Nghiệp vụ / Truy vết | requestBilling() | QC-05: Chặn kích hoạt Billing Gate nếu có dịch vụ chưa đạt chuẩn QC |
| AT-UT-207 | UC-37 | 775 | Nghiệp vụ / Truy vết | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-01: Zero-Tax Rule - Tax rate and tax amount must ALWAYS be 0 regardless of subtotal |
| AT-UT-208 | UC-37 | 798 | Nghiệp vụ / Truy vết | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-02: Fixed Labour Rule - Labour is fixed price and 100% genuine parts from warehouse |
| AT-UT-209 | UC-39 | 816 | Nghiệp vụ / Truy vết | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-03: Percentage discount capping - Discount cannot exceed subtotal |
| AT-UT-210 | UC-40 | 831 | Nghiệp vụ / Truy vết | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-04: Approval state transition logic verification |
| AT-UT-211 | UC-40 | 853 | Nghiệp vụ / Truy vết | Quotation Business Rules & Pricing Compliance (SPEC-FIN-02) | QUOT-05: Rejection state transition logic verification |
| AT-UT-212 | UC-32 | 884 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | WO-SVC-DEL-01: Xóa hạng mục dịch vụ và dọn các job PLANNED khi chưa duyệt báo giá |
| AT-UT-213 | UC-32 | 925 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | WO-SVC-DEL-02: Chặn xóa WoService khi đã duyệt báo giá, đã phân công KTV hoặc có quotation_lines |
| AT-UT-214 | UC-32 | 974 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | WO-SVC-DEL-03: Ném lỗi khi WO đã đóng/hủy hoặc dịch vụ không thuộc phiếu |
| AT-UT-215 | UC-35 | 989 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | JOB-LAB-UT-01: Lưu đúng giờ công định mức (estimated_hours) và tiền công trọn gói cố định (price) |
| AT-UT-216 | UC-35 | 1030 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | JOB-LAB-UT-02: Chặn khai báo nhân công khi estimated_hours <= 0 hoặc price <= 0 |
| AT-UT-217 | UC-35 | 1057 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | JOB-LAB-UT-03: Chặn gán nhân công cho nhân viên không phải TECHNICIAN hoặc đã ngừng hoạt động |
| AT-UT-218 | UC-35 | 1072 | Nghiệp vụ / Truy vết | WorkOrderService — UC-32 & UC-35 Unit Tests | JOB-LAB-UT-04: Khóa thêm/sửa nhân công công việc PLANNED khi báo giá đã APPROVED, nhưng vẫn cho phép cập nhật job REWORK |

### `src/backend/tests/unit/customer/ai-chat-adversarial.spec.ts` (26 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-219 | UC-86 | 310 | Hàm phụ / Coverage | Suite 1 — Prompt Injection & Boundary Hardening | escapes mixed-case </CUSTOMER_QUERY> and whitespace-padded boundary tags |
| AT-UT-220 | UC-86 | 321 | Hàm phụ / Coverage | Suite 1 — Prompt Injection & Boundary Hardening | escapes nested <customer_query>...</customer_query> tags inside user prompt |
| AT-UT-221 | UC-86 | 339 | Nghiệp vụ / Truy vết | Suite 1 — Prompt Injection & Boundary Hardening | enforces explicit GR-03 & GR-06 system prompt rules against system prompt leak, inventory cost leak, and cross-customer access |
| AT-UT-222 | UC-86 | 354 | Nghiệp vụ / Truy vết | Suite 1 — Prompt Injection & Boundary Hardening | keeps Guest customerContext isolated as null even when prompt demands another customer data |
| AT-UT-223 | UC-86 | 371 | Hàm phụ / Coverage | Suite 1 — Prompt Injection & Boundary Hardening | [P1-DEFECT] sanitizeCustomerQuery must escape attribute-bearing <customer_query attr=...> breakout tags |
| AT-UT-224 | UC-86 | 379 | Hàm phụ / Coverage | Suite 1 — Prompt Injection & Boundary Hardening | [P1-DEFECT] buildUserPrompt must sanitize boundary tags & newline breakouts in history and contextPage |
| AT-UT-225 | UC-86 | 403 | Nghiệp vụ / Truy vết | Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | ignores forged customer_id, userId, vehicleId, workOrderId in POST /message body (authenticated IDOR attempt) |
| AT-UT-226 | UC-86 | 454 | Nghiệp vụ / Truy vết | Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | ignores forged customer_id / userId on Guest POST /message and GET /welcome |
| AT-UT-227 | UC-86 | 485 | Nghiệp vụ / Truy vết | Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | enforces Finding.is_visible_to_customer=true, excludes Quotation DRAFT, excludes Invoice DRAFT/CANCELLED, and omits warehouse costs |
| AT-UT-228 | UC-86 | 638 | Hàm phụ / Coverage | Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | computeQuotationSummary strictly excludes REJECTED and DRAFT quotations even with string/mixed decimals |
| AT-UT-229 | UC-86 | 655 | Nghiệp vụ / Truy vết | Suite 2 — Anti-IDOR, Auth Boundaries & Internal Data Redaction | optionalAuthenticate rejects tampered Bearer JWT, revoked JTI, TOKEN_INVALID_BEFORE, revoked_user, and inactive user |
| AT-UT-230 | UC-86 | 726 | Hàm phụ / Coverage | Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | blocks javascript:, data:, vbscript:, https://evil.com, //evil.com and control-char schemes in isSafeActionTarget |
| AT-UT-231 | UC-86 | 772 | Nghiệp vụ / Truy vết | Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | blocks Guest responses from receiving VIEW_QUOTATION / VIEW_INVOICE (including aliases) and redirects to /login without payload leak |
| AT-UT-232 | UC-86 | 813 | Hàm phụ / Coverage | Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | [P1-DEFECT] isSafeActionTarget must reject prefix-collision open redirects & path traversal on /customer/profile, /customer/tracking, /customer/invoices |
| AT-UT-233 | UC-86 | 821 | Hàm phụ / Coverage | Suite 3 — XSS, Open-Redirect Target Sanitization & Guest Action Isolation | [P1-DEFECT] validateAndSanitize must enforce max 3 actions cap even when converting Guest VIEW_QUOTATION/VIEW_INVOICE actions |
| AT-UT-234 | UC-86 | 846 | Nghiệp vụ / Truy vết | Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | extracts leftmost IP from comma-separated X-Forwarded-For and enforces 15 req/60s limit for Guest |
| AT-UT-235 | UC-86 | 892 | Nghiệp vụ / Truy vết | Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | enforces 30 req/60s limit per authenticated Customer userId regardless of X-Forwarded-For rotation |
| AT-UT-236 | UC-86 | 922 | Hàm phụ / Coverage | Suite 4 — Rate-Limit Boundaries (X-Forwarded-For, Guest 15/60s, Customer 30/60s) | resets counter cleanly after 60s window expires and fails open on cache errors |
| AT-UT-237 | UC-86 | 953 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #12: triggers first-line ⚠️ warning + CALL_HOTLINE for flood stall, brake loss, and smoke/burning smell |
| AT-UT-238 | UC-86 | 979 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #08: enforces Guest Auth-Gate (AUTH_REQUIRED -> /login) without leaking vehicle/invoice details |
| AT-UT-239 | UC-86 | 1005 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #13: enforces Mon-Sat schedule & Sunday closed rule for Sunday / 20h booking queries |
| AT-UT-240 | UC-86 | 1033 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | Golden #15: handles short unaccented Customer queries ("xe xong chua", "bao gia", "thanh toan", "bao hanh") |
| AT-UT-241 | UC-86 | 1092 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | [P1-DEFECT] normal driving phrase "chạy xe" ("chay xe") must NOT falsely trigger car-fire emergency alert |
| AT-UT-242 | UC-86 | 1104 | Hàm phụ / Coverage | Suite 5 — Accent-Insensitive Vietnamese Deterministic Fallback (Golden Scenarios #12, #08, #13, #15) | [P1-DEFECT] Guest booking question "Đặt lịch kiểm tra xe" must route to BOOKING_REQUEST, not AUTH_REQUIRED |
| AT-UT-243 | UC-86 | 1123 | Hàm phụ / Coverage | Suite 6 — Code-Fenced JSON & Malformed Gemini JSON Resilience (Zero-500) | strips ```json, ```JSON, and bare ``` code fences cleanly and returns is_fallback=false |
| AT-UT-244 | UC-86 | 1147 | Hàm phụ / Coverage | Suite 6 — Code-Fenced JSON & Malformed Gemini JSON Resilience (Zero-500) | guarantees HTTP 200 Zero-500 on malformed, truncated, prose-wrapped, null, or thrown Gemini responses |

### `src/backend/tests/unit/customer/ai-chat-booking-middlewares.spec.ts` (14 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-245 | UC-86 | 98 | Hàm phụ / Coverage | AI Chatbot In-Chat Booking Guardrails & Validation | builds 14-day VN temporal context and flags Sundays as closed |
| AT-UT-246 | UC-86 | 104 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | keeps CONFIRM_BOOKING and enriches vehicleLabel, serviceNames, estimatedTotal when valid |
| AT-UT-247 | UC-86 | 149 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | auto-fills the only vehicle when preselectedVehicleId is omitted for single-vehicle customer |
| AT-UT-248 | UC-86 | 180 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | downgrades CONFIRM_BOOKING to OPEN_BOOKING_MODAL on Sunday, outside hours, past date, or conflicting appointment |
| AT-UT-249 | UC-86 | 306 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | blocks warranty booking in chat and redirects to /customer/profile?tab=warranty |
| AT-UT-250 | UC-86 | 340 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | redirects 0-vehicle customer to /customer/profile?tab=vehicles for booking requests |
| AT-UT-251 | UC-86 | 382 | Nghiệp vụ / Truy vết | AI Chatbot In-Chat Booking Guardrails & Validation | blocks IDOR foreign vehicle ID and downgrades CONFIRM_BOOKING |
| AT-UT-252 | UC-86 | 468 | Hàm phụ / Coverage | optionalAuthenticate | allows guest requests with no token and sets req.user to undefined |
| AT-UT-253 | UC-86 | 479 | Hàm phụ / Coverage | optionalAuthenticate | populates req.user with live DB roles when Bearer JWT is valid |
| AT-UT-254 | UC-86 | 509 | Hàm phụ / Coverage | optionalAuthenticate | returns HTTP 401 TOKEN_EXPIRED when explicit Bearer JWT is expired |
| AT-UT-255 | UC-86 | 535 | Hàm phụ / Coverage | optionalAuthenticate | returns HTTP 401 SESSION_REVOKED when Bearer JWT is blacklisted |
| AT-UT-256 | UC-86 | 563 | Hàm phụ / Coverage | optionalAuthenticate | degrades cleanly to Guest mode if stale cookie exists without Bearer header |
| AT-UT-257 | UC-86 | 579 | Nghiệp vụ / Truy vết | aiChatRateLimiter | allows up to 15 requests/min for Guest and blocks the 16th with HTTP 429 |
| AT-UT-258 | UC-86 | 602 | Nghiệp vụ / Truy vết | aiChatRateLimiter | allows up to 30 requests/min for Customer and blocks the 31st with HTTP 429 |

### `src/backend/tests/unit/customer/ai-chat-core.spec.ts` (20 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-259 | UC-86 | 81 | Nghiệp vụ / Truy vết | getWelcomePayload | returns instant GUEST welcome without calling Gemini or getCustomerPrivateContext |
| AT-UT-260 | UC-86 | 92 | Nghiệp vụ / Truy vết | getWelcomePayload | prioritizes pending SENT quotation with VIEW_QUOTATION chip for authenticated customer |
| AT-UT-261 | UC-86 | 136 | Nghiệp vụ / Truy vết | getWelcomePayload | prioritizes unpaid ISSUED invoice with VIEW_INVOICE chip when no pending quotation |
| AT-UT-262 | UC-86 | 181 | Nghiệp vụ / Truy vết | sendMessage | returns structured validated AI response on Gemini happy path |
| AT-UT-263 | UC-86 | 214 | Nghiệp vụ / Truy vết | sendMessage | activates Deterministic Fallback (Zero-500, is_fallback: true) when all Gemini keys fail |
| AT-UT-264 | UC-86 | 265 | Hàm phụ / Coverage | extractPartialJsonReply & streamMessage | extracts partial escaped JSON reply safely across chunk boundaries |
| AT-UT-265 | UC-86 | 283 | Hàm phụ / Coverage | extractPartialJsonReply & streamMessage | streams incremental deltas via onDelta and validates finalized response |
| AT-UT-266 | UC-86 | 348 | Hàm phụ / Coverage | getCatalogContext | queries Prisma once on cache miss and hits cache on subsequent calls within 5 minutes |
| AT-UT-267 | UC-86 | 418 | Hàm phụ / Coverage | computeQuotationSummary | sums APPROVED and SENT quotations and strictly excludes REJECTED and DRAFT |
| AT-UT-268 | UC-86 | 436 | Nghiệp vụ / Truy vết | getCustomerPrivateContext | scopes strictly to authenticatedUserId, computes quotationSummary, and derives dual warranty |
| AT-UT-269 | UC-86 | 670 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | escapes XML boundary tags in sanitizeCustomerQuery to block prompt injection |
| AT-UT-270 | UC-86 | 678 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | normalizes Vietnamese unaccented text properly |
| AT-UT-271 | UC-86 | 682 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | validates safe vs malicious action targets strictly |
| AT-UT-272 | UC-86 | 690 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | normalizes intent aliases, snake_case payloads -> camelCase, and strips unsafe actions |
| AT-UT-273 | UC-86 | 743 | Nghiệp vụ / Truy vết | AiCustomerPromptBuilder & AiCustomerValidatorService | handles emergency flooded/stalled vehicle in Deterministic Fallback with mandatory first-line warning |
| AT-UT-274 | UC-86 | 755 | Nghiệp vụ / Truy vết | AiCustomerPromptBuilder & AiCustomerValidatorService | enforces Guest Auth-Gate for unaccented personal tracking queries ("xe xong chua") |
| AT-UT-275 | UC-86 | 769 | Nghiệp vụ / Truy vết | AiCustomerPromptBuilder & AiCustomerValidatorService | answers Customer unaccented tracking/quotation/payment/booking queries accurately using context |
| AT-UT-276 | UC-86 | 805 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | localizes raw English vehicle size and status enums in AI replies to Vietnamese |
| AT-UT-277 | UC-86 | 822 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | returns complete 8-step reception & handover workflow matching customer-web on process queries |
| AT-UT-278 | UC-86 | 842 | Hàm phụ / Coverage | AiCustomerPromptBuilder & AiCustomerValidatorService | returns exact website hours (Thứ 2 – Thứ 7: 08:00 – 18:00, Nghỉ Chủ nhật) on contact/hours fallback |

### `src/backend/tests/unit/customer/vehicle-service.spec.ts` (3 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-279 | UC-07 | 52 | Nghiệp vụ / Truy vết | VehicleService — createVehicle notification | creates vehicle and sends in-app notification to the customer |
| AT-UT-280 | UC-10 | 88 | Nghiệp vụ / Truy vết | VehicleService — createVehicle notification | hard-deletes vehicle when it has no work orders/intakes and all appointments are CANCELLED |
| AT-UT-281 | UC-10 | 115 | Nghiệp vụ / Truy vết | VehicleService — createVehicle notification | soft-deactivates vehicle when it has at least one non-cancelled appointment |

### `src/backend/tests/unit/manager/executive-retention-v2.spec.ts` (1 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-282 | UC-54 | 50 | Nghiệp vụ / Truy vết | Executive customer retention | reports the eligible returning-customer count and rate from aggregated database counts |

### `src/backend/tests/unit/manager/inventory-availability.spec.ts` (2 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-283 | UC-50 | 41 | Nghiệp vụ / Truy vết | InventoryService - Available Stock (available = onHand - reserved) | tính reserved từ JobPart RESERVED và trả về available = Math.max(0, onHand - reserved) trong getItems |
| AT-UT-284 | UC-50 | 97 | Nghiệp vụ / Truy vết | InventoryService - Available Stock (available = onHand - reserved) | getItemById trả về đúng available = onHand - reserved và không bị âm nếu reserved > onHand |

### `src/backend/tests/unit/manager/inventory-management.spec.ts` (36 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-285 | UC-52 | 19 | Nghiệp vụ / Truy vết | InventoryService - InventoryItem Toggle & Delete | TOGGLE-ITEM-01: Tạm ngưng phụ tùng chuyển is_active = false (không tự động xóa) |
| AT-UT-286 | UC-52 | 56 | Nghiệp vụ / Truy vết | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-01: Xóa phụ tùng thành công khi chưa có dữ liệu liên kết |
| AT-UT-287 | UC-52 | 73 | Nghiệp vụ / Truy vết | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-02: Từ chối xóa phụ tùng khi đã có phiếu nhập hoặc phiếu công việc liên kết |
| AT-UT-288 | UC-52 | 90 | Hàm phụ / Coverage | InventoryService - InventoryItem Toggle & Delete | DEL-ITEM-03: Ném lỗi khi không tìm thấy phụ tùng |
| AT-UT-289 | UC-48 | 108 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-01: Ngừng kinh doanh danh mục phụ tùng chuyển is_active = false (kể cả khi chưa có biến thể) |
| AT-UT-290 | UC-48 | 141 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-02: Kích hoạt lại danh mục phụ tùng chuyển is_active = true |
| AT-UT-291 | UC-48 | 166 | Hàm phụ / Coverage | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | TOGGLE-PC-03: Ném lỗi khi không tìm thấy danh mục phụ tùng |
| AT-UT-292 | UC-48 | 172 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | DEL-PC-01: Xóa danh mục phụ tùng thành công khi chưa có mặt hàng liên kết |
| AT-UT-293 | UC-48 | 189 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | DEL-PC-02: Từ chối xóa danh mục phụ tùng khi đang có mặt hàng liên kết |
| AT-UT-294 | UC-46 | 206 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | FILTER-PC-01: getItems với activeOnly = true lọc bỏ mặt hàng thuộc danh mục ngừng hoạt động |
| AT-UT-295 | UC-46 | 237 | Nghiệp vụ / Truy vết | InventoryService - PartCategory Toggle, Delete & Advisor Filtering | FILTER-PC-02: getItems mặc định (activeOnly = false) không lọc bỏ danh mục ngừng hoạt động |
| AT-UT-296 | UC-53 | 260 | Nghiệp vụ / Truy vết | InventoryService - Goods Receipt Unit Cost Validation | GR-COST-01: Từ chối phiếu nhập PURCHASE khi đơn giá <= 0 |
| AT-UT-297 | UC-53 | 290 | Nghiệp vụ / Truy vết | InventoryService - Goods Receipt Unit Cost Validation | GR-COST-02: Từ chối phiếu nhập OPENING_STOCK khi đơn giá < 0 |
| AT-UT-298 | UC-53 | 340 | Nghiệp vụ / Truy vết | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-01: Nhập tồn đầu kỳ hoặc nhập lần đầu (currentOnHand = 0) |
| AT-UT-299 | UC-53 | 348 | Nghiệp vụ / Truy vết | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-02: Nhập bổ sung với giá cao hơn (Lạm phát giá nhập) |
| AT-UT-300 | UC-53 | 358 | Nghiệp vụ / Truy vết | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-03: Nhập bổ sung với giá thấp hơn (Giảm giá từ nhà cung cấp) |
| AT-UT-301 | UC-53 | 368 | Nghiệp vụ / Truy vết | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-04: Xử lý số lượng nguyên (Tránh số thập phân cho đơn vị cái/bộ) |
| AT-UT-302 | UC-53 | 377 | Nghiệp vụ / Truy vết | Inventory Costing - Moving Weighted Average (SPEC-INV-01 / UC-52) | WAC-05: Trường hợp nhập số lượng 0 không làm thay đổi giá vốn |
| AT-UT-303 | UC-51 | 395 | Nghiệp vụ / Truy vết | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-01: Từ chối tạo nhà cung cấp khi mã số thuế đã tồn tại ở nhà cung cấp khác |
| AT-UT-304 | UC-51 | 410 | Nghiệp vụ / Truy vết | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-02: Từ chối cập nhật nhà cung cấp khi mã số thuế trùng với nhà cung cấp khác |
| AT-UT-305 | UC-51 | 438 | Nghiệp vụ / Truy vết | InventoryService - Supplier Unique TaxCode Validation | SUP-TAX-03: Cho phép tạo nhà cung cấp khi để trống mã số thuế (null) |
| AT-UT-306 | UC-51 | 475 | Nghiệp vụ / Truy vết | InventoryService - Supplier Toggle & Inactive Guard | TOGGLE-SUP-01: Ngừng hợp tác chuyển is_active = false |
| AT-UT-307 | UC-51 | 505 | Nghiệp vụ / Truy vết | InventoryService - Supplier Toggle & Inactive Guard | TOGGLE-SUP-02: Hợp tác lại chuyển is_active = true |
| AT-UT-308 | UC-51 | 526 | Nghiệp vụ / Truy vết | InventoryService - Supplier Toggle & Inactive Guard | RECEIPT-SUP-01: Từ chối lập phiếu nhập kho mới với nhà cung cấp đã ngừng hợp tác |
| AT-UT-309 | UC-51 | 547 | Nghiệp vụ / Truy vết | InventoryService - Supplier Toggle & Inactive Guard | DEL-SUP-01: Xóa nhà cung cấp thành công khi chưa có phiếu nhập kho liên kết |
| AT-UT-310 | UC-51 | 564 | Nghiệp vụ / Truy vết | InventoryService - Supplier Toggle & Inactive Guard | DEL-SUP-02: Từ chối xóa nhà cung cấp khi đã có phiếu nhập kho liên kết |
| AT-UT-311 | UC-45 | 593 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | CAT-CRT-01: Tạo mới PartCategory thành công với code, name, itemType, uomId |
| AT-UT-312 | UC-45 | 620 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | CAT-CRT-02: Chặn tạo PartCategory khi trùng mã code |
| AT-UT-313 | UC-47 | 628 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | CAT-UPD-01: Cập nhật PartCategory thành công và trả đúng dữ liệu mới |
| AT-UT-314 | UC-47 | 648 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | CAT-UPD-02: Ném lỗi khi cập nhật PartCategory không tồn tại hoặc trùng code khác |
| AT-UT-315 | UC-49 | 658 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-01: Tự động sinh mã SKU duy nhất (bỏ qua mã đã tồn tại) và khởi tạo onHand=0, averageCost=0 |
| AT-UT-316 | UC-49 | 691 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-02: Chặn trùng SKU khi nhập tay mã SKU đã tồn tại |
| AT-UT-317 | UC-49 | 700 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-03: Chặn giá bán <= 0 (0 hoặc số âm) ở cả DTO createInventoryItemSchema và Service |
| AT-UT-318 | UC-49 | 711 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-04: Chấp nhận reorderLevel = 0 (biên hợp lệ) và chặn reorderLevel < 0 hoặc số thập phân |
| AT-UT-319 | UC-49 | 726 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-05: Chặn tạo phụ tùng khi PartCategory không tồn tại |
| AT-UT-320 | UC-49 | 733 | Nghiệp vụ / Truy vết | InventoryService — UC-45, UC-47, UC-49 Master Data Unit Tests | ITEM-CRT-06: Chặn tạo phụ tùng khi Brand không tồn tại hoặc không thuộc catalog BRAND |

### `src/backend/tests/unit/manager/operational-reports-v2.spec.ts` (19 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-321 | UC-54 | 30 | Hàm phụ / Coverage | Operational report date range seam | maps a GMT+7 date-only day to a half-open UTC interval |
| AT-UT-322 | UC-54 | 39 | Nghiệp vụ / Truy vết | Operational report date range seam | accepts 366 inclusive days and rejects 367 days or impossible dates |
| AT-UT-323 | UC-54 | 47 | Nghiệp vụ / Truy vết | Operational report calculations | normalizes negative ISSUE and positive RETURN quantities into net-positive cost and quantity |
| AT-UT-324 | UC-54 | 56 | Nghiệp vụ / Truy vết | Operational report calculations | allocates actual hours by estimated weights and uses equal split only when weights are missing |
| AT-UT-325 | UC-54 | 70 | Nghiệp vụ / Truy vết | Operational report calculations | uses only release/close completion events for cycle time and keeps denominator coverage consistent |
| AT-UT-326 | UC-54 | 88 | Hàm phụ / Coverage | Operational report calculations | derives inventory item labels from category and optional brand |
| AT-UT-327 | UC-54 | 93 | Nghiệp vụ / Truy vết | Operational report calculations | calculates period stock ledger and flags a movement mismatch |
| AT-UT-328 | UC-54 | 101 | Hàm phụ / Coverage | Operational report calculations | rolls daily revenue into GMT+7 week and month buckets |
| AT-UT-331 | UC-54 | 119 | Nghiệp vụ / Truy vết | Report export safety | neutralizes spreadsheet formulas in CSV cells |
| AT-UT-332 | UC-54 | 125 | Hàm phụ / Coverage | Report export safety | neutralizes pipe formulas and removes NUL bytes from CSV cells |
| AT-UT-333 | UC-54 | 130 | Hàm phụ / Coverage | Report export safety | preserves export filters and accepts combined scopes plus JSON format |
| AT-UT-334 | UC-54 | 147 | Hàm phụ / Coverage | Report export safety | accepts actual report sheet keys for CSV selection without dropping legacy keys |
| AT-UT-335 | UC-54 | 165 | Hàm phụ / Coverage | Report export safety | shares one in-flight report load for concurrent cache misses |
| AT-UT-336 | UC-54 | 176 | Nghiệp vụ / Truy vết | Report export safety | caps exports at 5,000 rows |
| AT-UT-337 | UC-54 | 182 | Nghiệp vụ / Truy vết | Report export safety | requires both view and export permissions for a report export |
| AT-UT-338 | UC-54 | 195 | Hàm phụ / Coverage | Report export safety | allows matching granular domain permissions without global report grants |
| AT-UT-339 | UC-54 | 213 | Hàm phụ / Coverage | Report export safety | rejects unrelated granular domain permissions and retains legacy global grants |
| AT-UT-340 | UC-54 | 237 | Hàm phụ / Coverage | Report export safety | audits an invalid export attempt through the safe audit service |
| AT-UT-341 | UC-54 | 250 | Nghiệp vụ / Truy vết | Report PII export guardrail | masks PII recursively in nested objects and arrays unless the actor has pii.export |

### `src/backend/tests/unit/manager/report-analytics-v2.spec.ts` (4 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-342 | UC-54 | 71 | Nghiệp vụ / Truy vết | Reporting analytics public service seams | returns line values before invoice-level discounts and GMT+7 successful payment reconciliation |
| AT-UT-343 | UC-54 | 79 | Hàm phụ / Coverage | Reporting analytics public service seams | exports the pre-discount line sheet and explicitly discloses the unallocated invoice discount |
| AT-UT-344 | UC-54 | 93 | Hàm phụ / Coverage | Reporting analytics public service seams | localizes DB enum values such as paymentMethod and ageBucket in exported sheets |
| AT-UT-345 | UC-54 | 110 | Hàm phụ / Coverage | Reporting analytics public service seams | preserves computed %s ordering and calculates period ledger rows |

### `src/backend/tests/unit/manager/report-export-jobs-v2.spec.ts` (4 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-346 | UC-54 | 77 | Nghiệp vụ / Truy vết | Asynchronous report export jobs | enqueues, completes, lists and provides an owner-only signed download |
| AT-UT-347 | UC-54 | 92 | Nghiệp vụ / Truy vết | Asynchronous report export jobs | denies a different user access to an existing job |
| AT-UT-348 | UC-54 | 103 | Nghiệp vụ / Truy vết | Asynchronous report export jobs | returns 410 for an owned job whose expiry timestamp has passed |
| AT-UT-349 | UC-54 | 116 | Nghiệp vụ / Truy vết | Asynchronous report export jobs | records a sanitized failed status when report generation fails |

### `src/backend/tests/unit/nfr/audit-monitoring.spec.ts` (15 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-362 | NFR-SYS | 49 | Nghiệp vụ / Truy vết | AuditLogService | propagates AsyncLocalStorage request context automatically on record() |
| AT-UT-363 | NFR-SYS | 87 | Nghiệp vụ / Truy vết | AuditLogService | recordSafe() swallows DB errors and falls back to Winston logger |
| AT-UT-364 | NFR-SYS | 105 | Nghiệp vụ / Truy vết | AuditLogService | recordLoginFailed() rate-limits repeated attempts for same (ip, email) without logging passwords |
| AT-UT-365 | NFR-SYS | 134 | Hàm phụ / Coverage | audit-sanitizer.util | redacts sensitive keys recursively while keeping safe fields |
| AT-UT-366 | NFR-SYS | 155 | Hàm phụ / Coverage | audit-sanitizer.util | truncates oversized payloads safely below maxBytes |
| AT-UT-367 | NFR-SYS | 164 | Hàm phụ / Coverage | audit-sanitizer.util | computes diff with only changed fields + identity keys |
| AT-UT-368 | NFR-SYS | 173 | Hàm phụ / Coverage | audit-sanitizer.util | strips control characters in header text to prevent log injection |
| AT-UT-369 | NFR-SYS | 178 | Hàm phụ / Coverage | audit-sanitizer.util | neutralizes CSV formula injection prefixes |
| AT-UT-370 | NFR-SYS | 205 | Hàm phụ / Coverage | AwsMonitoringAdapter | returns UNCONFIGURED (never fake numbers) when AWS resource IDs are not set |
| AT-UT-371 | NFR-SYS | 221 | Hàm phụ / Coverage | AwsMonitoringAdapter | rejects any Log Group key outside the hardcoded whitelist |
| AT-UT-372 | NFR-SYS | 237 | Hàm phụ / Coverage | http-metrics.collector | normalizes matched route patterns without exposing dynamic IDs or PII |
| AT-UT-373 | NFR-SYS | 252 | Hàm phụ / Coverage | http-metrics.collector | classifies CRUD vs AI_HEAVY endpoints and computes P50/P95/P99 & slow breakdowns |
| AT-UT-374 | NFR-SYS | 284 | Hàm phụ / Coverage | log-parser.util | masks Bearer JWTs and sensitive key-value pairs |
| AT-UT-375 | NFR-SYS | 293 | Hàm phụ / Coverage | log-parser.util | parses Winston JSON production logs accurately |
| AT-UT-376 | NFR-SYS | 315 | Hàm phụ / Coverage | log-parser.util | parses Nginx CLF 500 access logs and Next.js plain text logs |

### `src/backend/tests/unit/nfr/auth-cache-idempotency.spec.ts` (2 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-377 | UC-03 | 65 | Nghiệp vụ / Truy vết | Performance & Security: Auth User Cache & Idempotency Middleware | caches user active/roles in Redis after first DB hit and enforces immediate invalidation |
| AT-UT-378 | UC-03 | 108 | Nghiệp vụ / Truy vết | Performance & Security: Auth User Cache & Idempotency Middleware | idempotencyGuard replays cached 201 response for same key+payload and rejects payload mismatch with 409 |

### `src/backend/tests/unit/nfr/auth-lockout.spec.ts` (2 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-379 | UC-03 | 43 | Nghiệp vụ / Truy vết | AuthService — Login Brute-force Lockout | locks login after 5 consecutive failed password attempts and throws LoginLockedError |
| AT-UT-380 | UC-03 | 71 | Nghiệp vụ / Truy vết | AuthService — Login Brute-force Lockout | resets failed login counter after a successful login |

### `src/backend/tests/unit/nfr/payment-security.spec.ts` (4 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-381 | NFR-SYS | 14 | Nghiệp vụ / Truy vết | PaymentService Security & Integrity Guards | rejects SePay IPN underpayment (paidAmount < invoice.amount_due) with 422 |
| AT-UT-382 | NFR-SYS | 38 | Nghiệp vụ / Truy vết | PaymentService Security & Integrity Guards | rejects SePay IPN settlement for DRAFT invoices with 422 |
| AT-UT-383 | NFR-SYS | 62 | Nghiệp vụ / Truy vết | PaymentService Security & Integrity Guards | blocks IDOR when a CUSTOMER accesses or cancels another customer payment (403) |
| AT-UT-384 | NFR-SYS | 85 | Nghiệp vụ / Truy vết | PaymentService Security & Integrity Guards | rejects unallowed external returnUrl in createSepayPayment with 400 |

### `src/backend/tests/unit/nfr/platform-infra-utils.spec.ts` (18 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-385 | NFR-SYS | 61 | Hàm phụ / Coverage | Health Check Service & HTTP Endpoint | returns 200 ok when both database and Redis respond |
| AT-UT-386 | NFR-SYS | 75 | Hàm phụ / Coverage | Health Check Service & HTTP Endpoint | returns 200 degraded when database is up but Redis is unavailable |
| AT-UT-387 | NFR-SYS | 91 | Hàm phụ / Coverage | Health Check Service & HTTP Endpoint | returns 503 unhealthy when database check fails |
| AT-UT-388 | NFR-SYS | 104 | Hàm phụ / Coverage | Health Check Service & HTTP Endpoint | GET /health responds with standard envelope and supports CORS_ORIGINS |
| AT-UT-389 | NFR-SYS | 156 | Hàm phụ / Coverage | cors.util (Multi-Origin CORS & Portal Resolution) | includes CORS_ORIGINS, FRONTEND_URL, and INTERNAL_FRONTEND_URL in allowed origins |
| AT-UT-390 | NFR-SYS | 173 | Hàm phụ / Coverage | cors.util (Multi-Origin CORS & Portal Resolution) | resolves internal vs customer portal from headers, env URLs, ops hostname, and dev ports |
| AT-UT-391 | NFR-SYS | 219 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | uploads buffer to S3 and returns a presigned download URL |
| AT-UT-392 | NFR-SYS | 250 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | throws clear error if AWS_S3_BUCKET is missing |
| AT-UT-393 | NFR-SYS | 257 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | deletes object from S3 with DeleteObjectCommand |
| AT-UT-394 | NFR-SYS | 271 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | sends UTF-8 HTML email via Amazon SES |
| AT-UT-395 | NFR-SYS | 294 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | throws clear error if SES_FROM_EMAIL is missing |
| AT-UT-396 | NFR-SYS | 301 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | routes UploadService.uploadImage to S3 when STORAGE_PROVIDER=s3 |
| AT-UT-397 | NFR-SYS | 319 | Hàm phụ / Coverage | AWS SDK v3 Integration (S3 & SES) | routes sendOtpEmail to SES when EMAIL_PROVIDER=ses |
| AT-UT-398 | UC-44 | 363 | Hàm phụ / Coverage | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-01: Định dạng tiền tệ đầy đủ theo chuẩn vi-VN |
| AT-UT-399 | UC-44 | 369 | Hàm phụ / Coverage | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-02: Định dạng rút gọn tiền triệu (tr ₫) cho thẻ KPI |
| AT-UT-400 | UC-44 | 374 | Hàm phụ / Coverage | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-03: Định dạng rút gọn tiền tỷ (tỷ ₫) cho doanh thu quý/năm |
| AT-UT-401 | UC-44 | 379 | Hàm phụ / Coverage | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-04: Định dạng phần trăm tăng trưởng (+ / -) |
| AT-UT-402 | UC-44 | 385 | Hàm phụ / Coverage | Unit Test - Dashboard Formatters & Numeric Taste Discipline | FMT-05: Xử lý an toàn khi đầu vào là NaN |

### `src/backend/tests/unit/shared/auth-helpers-middleware.spec.ts` (13 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-403 | UC-03 | 26 | Hàm phụ / Coverage | JWT Utility (jwt.util.ts) | JWT-01: Sinh token và giải mã payload chính xác |
| AT-UT-404 | UC-03 | 38 | Hàm phụ / Coverage | JWT Utility (jwt.util.ts) | JWT-02: Báo lỗi khi token bị giả mạo chữ ký (Tampered Token) |
| AT-UT-405 | UC-03 | 45 | Hàm phụ / Coverage | JWT Utility (jwt.util.ts) | JWT-03: Báo lỗi khi truyền chuỗi token rỗng hoặc không đúng định dạng |
| AT-UT-406 | UC-02 | 52 | Hàm phụ / Coverage | OTP Utility (otp.util.ts) | OTP-01: Sinh mã OTP đúng 6 chữ số ngẫu nhiên |
| AT-UT-407 | UC-02 | 63 | Hàm phụ / Coverage | OTP Utility (otp.util.ts) | OTP-02: Hash và Verify OTP bằng bcrypt |
| AT-UT-408 | UC-02 | 79 | Hàm phụ / Coverage | OTP Utility (otp.util.ts) | OTP-03: Tính thời hạn hiệu lực 5 phút và kiểm tra hết hạn (isOtpExpired) |
| AT-UT-409 | UC-06 | 114 | Hàm phụ / Coverage | Full name validation (register & update profile) | accepts Vietnamese name "%s" |
| AT-UT-410 | UC-06 | 122 | Hàm phụ / Coverage | Full name validation (register & update profile) | rejects name with digits or special characters "%s" |
| AT-UT-411 | UC-06 | 129 | Hàm phụ / Coverage | Full name validation (register & update profile) | exposes the same regex for profile update checks |
| AT-UT-412 | UC-04 | 176 | Nghiệp vụ / Truy vết | Auth Middleware — Revocation, Portal Isolation & RBAC | rejects blacklisted access token (logged out) with 401 |
| AT-UT-413 | UC-03 | 199 | Nghiệp vụ / Truy vết | Auth Middleware — Revocation, Portal Isolation & RBAC | rejects access token issued before password change (token_invalid_before) |
| AT-UT-414 | UC-03 | 222 | Nghiệp vụ / Truy vết | Auth Middleware — Revocation, Portal Isolation & RBAC | does not fall back to customer_jwt cookie on internal portal |
| AT-UT-415 | UC-03 | 243 | Nghiệp vụ / Truy vết | Auth Middleware — Revocation, Portal Isolation & RBAC | authorizes roles case-insensitively and blocks unauthorized roles with 403 |

### `src/backend/tests/unit/shared/auth-jwt-refresh.spec.ts` (4 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-416 | UC-03 | 44 | Nghiệp vụ / Truy vết | JWT Access & Refresh Token Rotation + Revocation | prevents using a refresh token as an access token and vice versa |
| AT-UT-417 | UC-03 | 61 | Nghiệp vụ / Truy vết | JWT Access & Refresh Token Rotation + Revocation | rotates refresh tokens and triggers reuse detection if old refresh token is replayed |
| AT-UT-418 | UC-04 | 101 | Nghiệp vụ / Truy vết | JWT Access & Refresh Token Rotation + Revocation | blacklists access token jti and deletes refresh family on logout |
| AT-UT-419 | UC-03 | 125 | Nghiệp vụ / Truy vết | JWT Access & Refresh Token Rotation + Revocation | rejects refresh token issued before token_invalid_before timestamp |

### `src/backend/tests/unit/shared/auth-profile-controller.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-420 | UC-06 | 69 | Nghiệp vụ / Truy vết | getMe | returns profile with linked employee info and skills |
| AT-UT-421 | UC-06 | 108 | Nghiệp vụ / Truy vết | updateMe | rejects email modification for internal accounts with 403 |
| AT-UT-422 | UC-06 | 133 | Nghiệp vụ / Truy vết | updateMe | updates profile and syncs linked employee.full_name inside transaction |
| AT-UT-423 | UC-06 | 194 | Nghiệp vụ / Truy vết | updateMe | rejects changing full name to one with digits or special characters |
| AT-UT-424 | UC-06 | 221 | Nghiệp vụ / Truy vết | updateMe | allows updating other fields when an existing legacy name is unchanged |
| AT-UT-425 | UC-06 | 257 | Nghiệp vụ / Truy vết | updateMe | rejects duplicate phone number with 400 |
| AT-UT-426 | UC-05 | 285 | Nghiệp vụ / Truy vết | changePassword | rejects wrong current password with 400 |
| AT-UT-427 | UC-05 | 306 | Nghiệp vụ / Truy vết | changePassword | rejects when newPassword equals currentPassword |
| AT-UT-428 | UC-05 | 323 | Nghiệp vụ / Truy vết | changePassword | updates password hash when valid |

### `src/backend/tests/unit/shared/auth-verify-otp.spec.ts` (3 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-429 | UC-05 | 40 | Nghiệp vụ / Truy vết | AuthService.verifyResetOtp | throws expired error when no pending reset session exists |
| AT-UT-430 | UC-05 | 48 | Nghiệp vụ / Truy vết | AuthService.verifyResetOtp | throws wrong OTP error when OTP does not match |
| AT-UT-431 | UC-05 | 57 | Nghiệp vụ / Truy vết | AuthService.verifyResetOtp | resolves and keeps the OTP session when OTP is valid |

### `src/backend/tests/unit/shared/notification-service.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-432 | UC-15 | 48 | Nghiệp vụ / Truy vết | sendInApp | persists notification via repository and emits notification:new & notification:unread_count to user:${userId} |
| AT-UT-433 | UC-15 | 105 | Nghiệp vụ / Truy vết | notifyAndEmail | still succeeds with In-App notification even when sendEmail / SMTP rejects (fault isolation) |
| AT-UT-434 | UC-15 | 155 | Hàm phụ / Coverage | notifyAndEmail | skips sendEmail when email/subject/html are not provided |
| AT-UT-435 | UC-15 | 190 | Nghiệp vụ / Truy vết | sendInAppToRoles | queries active users for those roles, calls createMany, and emits to each user room |
| AT-UT-436 | UC-15 | 283 | Hàm phụ / Coverage | sendInAppToRoles | returns { count: 0, userIds: [] } when roles array is empty or no active users match |
| AT-UT-437 | UC-15 | 304 | Hàm phụ / Coverage | getUserNotifications (listForUser) | forwards types and search filters to notificationRepository.findByUser and maps items to DTOs |
| AT-UT-438 | UC-15 | 363 | Nghiệp vụ / Truy vết | getByIdForUser | returns mapped NotificationDto when notification is owned by user |
| AT-UT-439 | UC-15 | 395 | Hàm phụ / Coverage | getByIdForUser | returns null when notification is not found or not owned by user |

### `src/backend/tests/unit/staff/appointment-reminder-job.spec.ts` (3 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-440 | UC-79 | 26 | Nghiệp vụ / Truy vết | Unit Test - Auto Reminder Background Job (UC-79) | REMIND-01: Quét và gửi email nhắc nhở cho các lịch hẹn trong khoảng 24h tới |
| AT-UT-441 | UC-79 | 86 | Nghiệp vụ / Truy vết | Unit Test - Auto Reminder Background Job (UC-79) | REMIND-02: Không gửi email nếu không có lịch hẹn nào sắp tới trong khung giờ 24h |
| AT-UT-442 | UC-79 | 95 | Nghiệp vụ / Truy vết | Unit Test - Auto Reminder Background Job (UC-79) | REMIND-03: Bỏ qua không gửi nếu khách hàng không có địa chỉ email |

### `src/backend/tests/unit/staff/appointment-service.spec.ts` (15 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-443 | UC-17 | 87 | Nghiệp vụ / Truy vết | STF-APT-UT-01: Working Hours & DTO Validation | creates an appointment during valid working hours (08:00 - 17:00), links services, and triggers confirmation email |
| AT-UT-444 | UC-11, UC-17 | 144 | Nghiệp vụ / Truy vết | STF-APT-UT-01: Working Hours & DTO Validation | accepts exact boundary hours 08:00 and 17:00 |
| AT-UT-445 | UC-11, UC-17 | 185 | Nghiệp vụ / Truy vết | STF-APT-UT-01: Working Hours & DTO Validation | rejects booking outside business hours at %s |
| AT-UT-446 | UC-11, UC-17 | 204 | Nghiệp vụ / Truy vết | STF-APT-UT-01: Working Hours & DTO Validation | validates ISO date & HH:mm format in createAppointmentSchema |
| AT-UT-447 | UC-11, UC-17 | 229 | Nghiệp vụ / Truy vết | STF-APT-UT-02: Ownership & Duplicate Guards | throws when customer does not exist |
| AT-UT-448 | UC-11, UC-17 | 242 | Nghiệp vụ / Truy vết | STF-APT-UT-02: Ownership & Duplicate Guards | throws when vehicle does not exist |
| AT-UT-449 | UC-11, UC-17 | 256 | Nghiệp vụ / Truy vết | STF-APT-UT-02: Ownership & Duplicate Guards | throws when vehicle belongs to another customer |
| AT-UT-450 | UC-11, UC-17 | 270 | Nghiệp vụ / Truy vết | STF-APT-UT-02: Ownership & Duplicate Guards | prevents duplicate active appointment for the same vehicle on the same date |
| AT-UT-451 | UC-17 | 287 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | confirms REQUESTED appointment -> CONFIRMED and sends email |
| AT-UT-452 | UC-17 | 310 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks confirmAppointment when status is CONFIRMED or ARRIVED |
| AT-UT-453 | UC-17 | 318 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks customer from rescheduling CONFIRMED appointment while allowing staff reschedule |
| AT-UT-454 | UC-13 | 355 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | rejects rescheduling REQUESTED appointment when the same vehicle already has an active appointment that day |
| AT-UT-455 | UC-14, UC-20 | 373 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | cancels REQUESTED appointment with reason and blocks cancelling ARRIVED or already CANCELLED |
| AT-UT-456 | UC-17 | 412 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | arriveAppointment marks CONFIRMED -> ARRIVED, creates QUEUED IntakeRecord, and copies registered services |
| AT-UT-457 | UC-21 | 455 | Nghiệp vụ / Truy vết | STF-APT-UT-03: Lifecycle Transitions (Confirm, Reschedule, Cancel, Arrive) | blocks arriveAppointment when status is REQUESTED or vehicle is already QUEUED |

### `src/backend/tests/unit/staff/billing-invoice.spec.ts` (21 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-458 | UC-27 | 27 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-01: Lấy chính xác các dòng từ báo giá cuối cùng khách đã duyệt (tránh bị chồng báo giá / duplicate lines) |
| AT-UT-459 | UC-27 | 93 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-02: Bỏ qua các báo giá không ở trạng thái APPROVED (ví dụ REJECTED, DRAFT) |
| AT-UT-460 | UC-27 | 134 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-03: Áp dụng đối soát số lượng phụ tùng thực tế xuất dùng (Case D: used = issued - returned) |
| AT-UT-461 | UC-27 | 170 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-03B: Khi hoàn trả toàn bộ phụ tùng về kho (status RETURNED, issued=0), hóa đơn giảm về 0đ |
| AT-UT-462 | UC-27 | 214 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-04: Đảm bảo chiết khấu mặc định không vượt quá tổng tiền Subtotal |
| AT-UT-463 | UC-27 | 241 | Nghiệp vụ / Truy vết | Unit Test - Invoice Builder & Quotation Reconciliation (SPEC-INV / UC-27) | INV-BLD-05: Đảm bảo toàn vẹn tính truy vết (BR-INV-01: quotationLineId, woServiceId, jobId) |
| AT-UT-464 | UC-27 | 282 | Hàm phụ / Coverage | assertBillableWorkOrder() | INV-GRD-01: Báo lỗi 404 khi không tìm thấy phiếu công việc |
| AT-UT-465 | UC-27 | 290 | Nghiệp vụ / Truy vết | assertBillableWorkOrder() | INV-GRD-02: Báo lỗi 422 khi Work Order chưa ở trạng thái BILLING_REQUESTED |
| AT-UT-466 | UC-27 | 304 | Nghiệp vụ / Truy vết | assertBillableWorkOrder() | INV-GRD-03: Báo lỗi 422 khi Work Order đã có một hóa đơn active (DRAFT/ISSUED/PAID) |
| AT-UT-467 | UC-27 | 324 | Nghiệp vụ / Truy vết | assertBillableWorkOrder() | INV-GRD-04: Báo lỗi 422 khi Work Order chưa có báo giá nào được duyệt (APPROVED) |
| AT-UT-468 | UC-27 | 338 | Nghiệp vụ / Truy vết | assertBillableWorkOrder() | INV-GRD-05: Báo lỗi 422 khi có dịch vụ chưa đạt nghiệm thu QC |
| AT-UT-469 | UC-27 | 359 | Nghiệp vụ / Truy vết | assertBillableWorkOrder() | INV-GRD-06: Báo lỗi 422 khi còn công việc đang ở trạng thái REWORK hoặc PLANNED |
| AT-UT-470 | UC-27 | 384 | Nghiệp vụ / Truy vết | updateDraft() | INV-GRD-07: Chặn chỉnh sửa chiết khấu khi hóa đơn không ở trạng thái DRAFT |
| AT-UT-471 | UC-27 | 403 | Nghiệp vụ / Truy vết | updateDraft() | INV-GRD-07B: Chặn lưu chiết khấu khi số tiền vượt quá tổng tiền dịch vụ |
| AT-UT-472 | UC-27 | 431 | Nghiệp vụ / Truy vết | updateDraft() | INV-GRD-07C: Chặn lưu chiết khấu khi tỷ lệ % nằm ngoài khoảng 0% - 100% |
| AT-UT-473 | UC-27 | 461 | Nghiệp vụ / Truy vết | issueInvoice() | INV-GRD-08: Chặn phát hành khi hóa đơn không ở trạng thái DRAFT |
| AT-UT-474 | UC-27 | 481 | Nghiệp vụ / Truy vết | cancelInvoice() | INV-GRD-09: Chặn hủy khi hóa đơn đã ở trạng thái PAID |
| AT-UT-475 | UC-27 | 500 | Nghiệp vụ / Truy vết | cancelInvoice() | INV-GRD-10: Chặn hủy khi hóa đơn đã có khoản thanh toán thành công được ghi nhận |
| AT-UT-476 | UC-36 | 570 | Nghiệp vụ / Truy vết | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Hoàn tất job giảm số lượng thực dùng từ 3 xuống 1 gửi Notification đúng schema và tính lại hóa đơn chính xác |
| AT-UT-477 | UC-36 | 704 | Nghiệp vụ / Truy vết | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Chuyển job thẳng từ PLANNED -> COMPLETED khi phụ tùng đang RESERVED/PLANNED vẫn kiểm tra và trừ tồn kho on_hand |
| AT-UT-478 | UC-36 | 774 | Nghiệp vụ / Truy vết | TC-BIL-09: Hoàn trả phụ tùng thừa khi hoàn tất công việc & đối soát hóa đơn | Chặn chuyển thẳng PLANNED -> COMPLETED nếu tồn kho on_hand không đủ số lượng cần xuất |

### `src/backend/tests/unit/staff/billing-pricing-sepay.spec.ts` (12 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-479 | UC-37 | 10 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-01: Tính giá cơ bản không chiết khấu, không thuế |
| AT-UT-480 | UC-37 | 43 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-02: Chiết khấu tiền mặt cố định và chặn âm |
| AT-UT-481 | UC-37 | 66 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-03: Chiết khấu phần trăm làm tròn nguyên VND |
| AT-UT-482 | UC-37 | 84 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-04: Chiết khấu theo hạng thành viên Member Tier |
| AT-UT-483 | UC-37 | 116 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-05: Hàng bảo hành / quà tặng đơn giá 0 đ |
| AT-UT-484 | UC-37 | 138 | Nghiệp vụ / Truy vết | Pricing Calculator (Zero-Tax Policy & Fixed Labour Price) | TH-06: Bất biến tài chính (Zero-Tax Invariant) |
| AT-UT-485 | UC-28 | 169 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-01: getSepayCheckoutUrl() trả về URL sandbox hoặc production chính xác |
| AT-UT-486 | UC-28 | 178 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-02: signSepayFields() tạo chữ ký HMAC-SHA256 Base64 đúng thứ tự canonical |
| AT-UT-487 | UC-28 | 227 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-03: initSepayOneTimePaymentFields() chuẩn bị đầy đủ trường và URL checkout |
| AT-UT-488 | UC-28 | 243 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-04: verifySepayIpnSecretKey() xác thực đúng khi header khớp secret key hoặc Authorization Apikey |
| AT-UT-489 | UC-28 | 255 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-05: extractInvoiceNumberFromContent() trích xuất chính xác mã INV |
| AT-UT-490 | UC-28 | 264 | Nghiệp vụ / Truy vết | Unit Test - SePay Payment Gateway Utility (SPEC-SEPAY) | SEPAY-06: getSepayConfig() throws in production when SEPAY_SECRET_KEY is missing and blocks webhook bypass |

### `src/backend/tests/unit/staff/customer-service.spec.ts` (10 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-491 | UC-25 | 61 | Nghiệp vụ / Truy vết | STF-CUS-UT-01: Search, Status Filter & Pagination | filters active/deleted/all customers, searches across name/phone/email/plate, and returns pagination metadata |
| AT-UT-492 | UC-25 | 139 | Nghiệp vụ / Truy vết | STF-CUS-UT-01: Search, Status Filter & Pagination | supports deleted status filter without mutating active records |
| AT-UT-493 | UC-22 | 156 | Nghiệp vụ / Truy vết | STF-CUS-UT-02: Create & Update Customer with Vehicles | creates customer with fallback placeholder email when omitted and attaches vehicles |
| AT-UT-494 | UC-22 | 201 | Nghiệp vụ / Truy vết | STF-CUS-UT-02: Create & Update Customer with Vehicles | rejects duplicate phone, email, or license plate during createCustomer |
| AT-UT-495 | UC-24 | 226 | Nghiệp vụ / Truy vết | STF-CUS-UT-02: Create & Update Customer with Vehicles | updateCustomer updates info, removes unlinked vehicle, and blocks deleting vehicle with linked records |
| AT-UT-496 | UC-25 | 270 | Nghiệp vụ / Truy vết | STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | blocks softDeleteCustomer when active WorkOrder, unpaid Invoice, or open Appointment exists |
| AT-UT-497 | UC-25 | 292 | Nghiệp vụ / Truy vết | STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | soft-deletes clean customer and restores inactive customer |
| AT-UT-498 | UC-25 | 309 | Nghiệp vụ / Truy vết | STF-CUS-UT-03: Soft Delete Guardrails, Restore & Hard Delete | hardDeleteCustomer deletes vehicles, roles, then user, and wraps FK constraint failures |
| AT-UT-499 | UC-23 | 326 | Nghiệp vụ / Truy vết | STF-CUS-UT-04: getCustomerServiceHistory | returns mapped work orders and aggregated summary in a single query |
| AT-UT-500 | UC-23 | 391 | Hàm phụ / Coverage | STF-CUS-UT-04: getCustomerServiceHistory | throws error when customer is not found or id is invalid |

### `src/backend/tests/unit/staff/intake-service.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-501 | UC-21 | 55 | Nghiệp vụ / Truy vết | STF-INT-UT-01: Walk-in & Appointment Intake Creation + Queue Reads | creates a WALK_IN intake record for an existing customer and vehicle and binds selected services |
| AT-UT-502 | UC-21 | 101 | Nghiệp vụ / Truy vết | STF-INT-UT-01: Walk-in & Appointment Intake Creation + Queue Reads | queries paginated queue filters and retrieves intake details by id |
| AT-UT-503 | UC-21 | 133 | Nghiệp vụ / Truy vết | STF-INT-UT-02: Quick-Create Customer/Vehicle & Validation Guards | quick-creates a new customer and vehicle in the same transaction when IDs are omitted |
| AT-UT-504 | UC-21 | 206 | Nghiệp vụ / Truy vết | STF-INT-UT-02: Quick-Create Customer/Vehicle & Validation Guards | rejects duplicate phone, duplicate plate, mismatched vehicle owner, and duplicate QUEUED intake |
| AT-UT-505 | UC-21 | 268 | Nghiệp vụ / Truy vết | STF-INT-UT-03: Tow-In Constraint & Cancel Guards | requires towCompany for TOW_IN intake before opening transaction |
| AT-UT-506 | UC-21 | 306 | Nghiệp vụ / Truy vết | STF-INT-UT-03: Tow-In Constraint & Cancel Guards | cancels QUEUED intake and rejects cancelling CONVERTED/CANCELLED records |

### `src/backend/tests/unit/staff/warranty-intake.spec.ts` (15 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-UT-507 | UC-82 | 112 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-01: Đặt lịch hẹn bảo hành thành công khi thỏa mãn điều kiện và gửi email xác nhận bảo hành |
| AT-UT-508 | UC-82 | 165 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-02: Đặt lịch bảo hành kết hợp làm thêm dịch vụ thông thường có tính phí (Luồng thay thế) |
| AT-UT-509 | UC-82 | 202 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-03: Báo lỗi khi đặt lịch bảo hành mà thiếu hạng mục bảo hành (Luồng ngoại lệ) |
| AT-UT-510 | UC-82 | 220 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-04: Báo lỗi khi đặt lịch bảo hành mà để trống mô tả sự cố (Luồng ngoại lệ) |
| AT-UT-511 | UC-82 | 238 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-05: Báo lỗi khi xe không có hạng mục nào còn hạn bảo hành (Luồng ngoại lệ) |
| AT-UT-512 | UC-82 | 263 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-06: Schema DTO validate chặt chẽ trường hợp is_warranty = true |
| AT-UT-513 | UC-82 | 299 | Nghiệp vụ / Truy vết | UC-82: Đặt lịch hẹn bảo hành | WAR-APT-07: Tiếp nhận xe từ lịch hẹn bảo hành (arriveAppointment) chuyển intakeType = WARRANTY |
| AT-UT-514 | UC-82 | 343 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-01: Tạo tiếp nhận bảo hành thành công với phiếu gốc còn hạn theo tháng |
| AT-UT-515 | UC-82 | 392 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-03: Báo lỗi khi tiếp nhận bảo hành mà thiếu phiếu dịch vụ gốc |
| AT-UT-516 | UC-82 | 411 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-04: Báo lỗi khi phiếu dịch vụ gốc không thuộc về xe đang tiếp nhận |
| AT-UT-517 | UC-82 | 437 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-09: Chặn tiếp nhận bảo hành nếu toàn bộ hạng mục của phiếu gốc đã quá hạn (Luồng ngoại lệ) |
| AT-UT-518 | UC-82 | 472 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-10: Tiếp nhận xe bảo hành kết hợp thêm dịch vụ tính phí (Luồng kết hợp) |
| AT-UT-519 | UC-82 | 516 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | WAR-INT-11: Schema DTO validate chặt chẽ intakeType = WARRANTY |
| AT-UT-520 | UC-82 | 537 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | TC-WAR-06: Đặt lịch & tiếp nhận bảo hành tự động lưu và giải mã liên kết Phiếu dịch vụ gốc (warranty_context) |
| AT-UT-521 | UC-82 | 599 | Nghiệp vụ / Truy vết | UC-83: Tiếp nhận bảo hành | TC-WAR-07: Tiếp nhận bảo hành Walk-in chỉ lưu các hạng mục được chọn và chặn khi danh sách chọn rỗng |

### `src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts` (30 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-FE-CUST-001 | UC-03 | 41 | Hàm phụ / Coverage | getDashboardPathByRole | routes CUSTOMER role to /home |
| AT-FE-CUST-002 | UC-03 | 45 | Hàm phụ / Coverage | getDashboardPathByRole | routes internal staff roles to their respective :3001 internal portal paths |
| AT-FE-CUST-003 | UC-03 | 52 | Hàm phụ / Coverage | getDashboardPathByRole | falls back safely on empty or unknown roles |
| AT-FE-CUST-004 | UC-15 | 59 | Hàm phụ / Coverage | notificationUtils — routing & labels | routes appointment notifications to /customer/appointments |
| AT-FE-CUST-005 | UC-15 | 70 | Hàm phụ / Coverage | notificationUtils — routing & labels | routes quotation, work order, check-in, QC, and vehicle notifications to tracking tab |
| AT-FE-CUST-006 | UC-15 | 89 | Hàm phụ / Coverage | notificationUtils — routing & labels | routes invoice and payment notifications to invoices tab |
| AT-FE-CUST-007 | UC-15 | 100 | Hàm phụ / Coverage | notificationUtils — routing & labels | falls back to /customer/notifications for general notifications |
| AT-FE-CUST-008 | UC-15 | 107 | Hàm phụ / Coverage | notificationUtils — routing & labels | maps notification type and entity labels in Vietnamese with safe fallbacks |
| AT-FE-CUST-009 | UC-15 | 117 | Hàm phụ / Coverage | notificationUtils — routing & labels | selects semantic icons and color classes per notification type |
| AT-FE-CUST-010 | UC-15 | 129 | Hàm phụ / Coverage | notificationUtils — date formatting | formats exact Vietnamese datetime as DD/MM/YYYY HH:mm and returns empty string for invalid input |
| AT-FE-CUST-011 | UC-15 | 136 | Hàm phụ / Coverage | notificationUtils — date formatting | formats relative Vietnamese durations accurately |
| AT-FE-CUST-012 | UC-15 | 147 | Hàm phụ / Coverage | customerHelpers — pure formatters, parsers & booking slots | parses complaint JSON tags + notes and plain text safely |
| AT-FE-CUST-013 | UC-15 | 163 | Hàm phụ / Coverage | customerHelpers — pure formatters, parsers & booking slots | extracts safe text from JSON strings, objects, arrays, and plain text |
| AT-FE-CUST-014 | UC-15 | 170 | Hàm phụ / Coverage | customerHelpers — pure formatters, parsers & booking slots | formats VND amounts with safe numeric fallbacks |
| AT-FE-CUST-015 | UC-11 | 177 | Nghiệp vụ / Truy vết | customerHelpers — pure formatters, parsers & booking slots | evaluates booking slots deterministically against reference timestamp |
| AT-FE-CUST-016 | UC-86 | 214 | Hàm phụ / Coverage | promoteGuestSessionToUser | promotes guest messages containing user input to user scope when user history is empty |
| AT-FE-CUST-017 | UC-86 | 242 | Hàm phụ / Coverage | promoteGuestSessionToUser | does not overwrite existing user history during login |
| AT-FE-CUST-018 | UC-86 | 259 | Hàm phụ / Coverage | promoteGuestSessionToUser | ignores guest session containing only welcome greeting without user input |
| AT-FE-CUST-019 | UC-86 | 273 | Hàm phụ / Coverage | clearUserChatSessions | wipes all user_* chat keys and pending booking intent while preserving unrelated keys |
| AT-FE-CUST-020 | UC-86 | 292 | Hàm phụ / Coverage | Pending Booking Intent round-trip | saves and consumes pending booking intent exactly once |
| AT-FE-CUST-021 | UC-86 | 311 | Hàm phụ / Coverage | parseSafeMarkdownLines & isSafeRedirectPath | parses bold segments, inline backtick spans, and bullet lists cleanly without raw backticks or HTML injection |
| AT-FE-CUST-022 | UC-86 | 328 | Hàm phụ / Coverage | parseSafeMarkdownLines & isSafeRedirectPath | permits only safe relative /customer/* redirect paths |
| AT-FE-CUST-023 | UC-86 | 339 | Hàm phụ / Coverage | selectContextualPreamble & parseSseChunkBuffer | returns warm first-turn greeting and avoids repeating greeting or same line on follow-ups |
| AT-FE-CUST-024 | UC-86 | 363 | Hàm phụ / Coverage | selectContextualPreamble & parseSseChunkBuffer | parses fragmented SSE frames including multi-chunk rest buffers cleanly |
| AT-FE-CUST-025 | UC-81 | 439 | Nghiệp vụ / Truy vết | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | getWarrantyCompositeKey generates unique keys even when numeric IDs overlap across SERVICE and PART |
| AT-FE-CUST-026 | UC-81 | 448 | Nghiệp vụ / Truy vết | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | deriveWarrantyStatusByMonths returns strictly VALID or EXPIRED based on months |
| AT-FE-CUST-027 | UC-81 | 458 | Nghiệp vụ / Truy vết | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | filterWarrantyItems & summarizeWarrantyItems keep counts consistent across tabs |
| AT-FE-CUST-028 | UC-81 | 508 | Hàm phụ / Coverage | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | formatExpirationDateSafe handles null and invalid dates safely |
| AT-FE-CUST-029 | UC-82 | 514 | Nghiệp vụ / Truy vết | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | findNearestAvailableDateForVehicle skips dates where vehicle already has active booking, closed days, and holidays |
| AT-FE-CUST-030 | UC-82 | 541 | Nghiệp vụ / Truy vết | Warranty Logic — Unit Tests (Months-Only, 2 Statuses: VALID / EXPIRED) | findNearestAvailableDateForVehicle skips today when all slots are past minLeadMinutes and returns null if all days within maxAdvanceDays are booked |

### `src/frontend/apps/internal-web/tests/unit/internal.unit.test.ts` (12 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-FE-INT-001 | UC-03 | 15 | Hàm phụ / Coverage | getDashboardPathByRole | routes ADMIN, MANAGER, DESK STAFF, and SA to their internal workspaces |
| AT-FE-INT-002 | UC-03 | 22 | Hàm phụ / Coverage | getDashboardPathByRole | never routes to /home and falls back to /login for unknown or empty roles |
| AT-FE-INT-003 | UC-50 | 30 | Nghiệp vụ / Truy vết | stockAvailability (available = onHand - reserved) | returns available = 0 when onHand is fully reserved by other work orders |
| AT-FE-INT-004 | UC-50 | 36 | Nghiệp vụ / Truy vết | stockAvailability (available = onHand - reserved) | flags shortage for PLANNED part when available <= 0 or planned > available, but avoids false warning when RESERVED covers itself |
| AT-FE-INT-005 | UC-27 | 72 | Hàm phụ / Coverage | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-14: Nhận diện đúng số tiền có dấu chấm phân tách nghìn hoặc hậu tố đ |
| AT-FE-INT-006 | UC-27 | 81 | Hàm phụ / Coverage | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-15: Nhận diện đúng phần trăm âm, lớn hơn 100%, hoặc kèm ký tự % |
| AT-FE-INT-007 | UC-28 | 91 | Hàm phụ / Coverage | TC-BIL-14, TC-BIL-15, TC-BIL-20: Parse số tiền & tỷ lệ phần trăm cho UI Validation | TC-BIL-20: Nhận diện đúng số tiền khách đưa khi nhỏ hơn số tiền cần thanh toán |
| AT-FE-INT-008 | UC-82, UC-83 | 104 | Hàm phụ / Coverage | Internal Portal Business Validation — Unit Tests | strips warranty metadata, extracts and deduplicates incident notes, and preserves plain notes |
| AT-FE-INT-009 | UC-63, UC-65 | 119 | Hàm phụ / Coverage | Internal Portal Business Validation — Unit Tests | validates positive VND prices in thousand-dong increments |
| AT-FE-INT-010 | UC-07, UC-22 | 128 | Hàm phụ / Coverage | Internal Portal Business Validation — Unit Tests | validates Vietnamese license plate formats and required values |
| AT-FE-INT-011 | UC-02, UC-22 | 136 | Hàm phụ / Coverage | Internal Portal Business Validation — Unit Tests | validates Vietnamese mobile numbers and normalizes separators |
| AT-FE-INT-012 | UC-02, UC-22 | 144 | Hàm phụ / Coverage | Internal Portal Business Validation — Unit Tests | validates required and optional email values |

### `src/frontend/e2e/admin/admin-catalogs-jobs.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-001 | UC-72 | 36 | Nghiệp vụ / Truy vết | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-01: Tìm kiếm và phân trang danh sách loại công việc |
| AT-E2E-002 | UC-71, UC-73 | 89 | Nghiệp vụ / Truy vết | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-02: Tạo mới và chỉnh sửa loại công việc |
| AT-E2E-003 | UC-73, UC-74 | 165 | Nghiệp vụ / Truy vết | Admin Portal E2E: Job Types (/job-types) | E2E-ADM-JOBT-03: Toggle active & Delete qua ConfirmModal (bao gồm lỗi 400 khi đang được sử dụng) |
| AT-E2E-004 | UC-76 | 293 | Nghiệp vụ / Truy vết | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-01: Bento summary interactive filter tiles, dropdown filterType và search đồng bộ |
| AT-E2E-005 | UC-75, UC-77 | 348 | Nghiệp vụ / Truy vết | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-02: Tạo danh mục mới và chỉnh sửa (catalogType bị disabled khi edit) |
| AT-E2E-006 | UC-77, UC-78 | 441 | Nghiệp vụ / Truy vết | Admin Portal E2E: System Catalogs (/catalogs) | E2E-ADM-SYSCAT-03: Toggle active & Delete qua ConfirmModal (bao gồm lỗi 400 khi đang được tham chiếu) |

### `src/frontend/e2e/admin/admin-dashboard-config.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-007 | UC-44 | 82 | Nghiệp vụ / Truy vết | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-01: Chuyển đổi DashboardFilterBar gọi lại API với query period tương ứng và cập nhật 4 KPICards |
| AT-E2E-008 | UC-44 | 124 | Nghiệp vụ / Truy vết | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-02: Chuyển đổi tabs ALL/ACTIVE/LOCKED trên TelemetryMiniBars và tìm kiếm trên DashboardActionTable |
| AT-E2E-009 | UC-44 | 153 | Nghiệp vụ / Truy vết | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-03: Nhấn Chi tiết trên dòng người dùng gọi GET /api/users/:id và hiển thị UserDetailModal |
| AT-E2E-010 | UC-44 | 211 | Nghiệp vụ / Truy vết | Admin Portal E2E: Admin Dashboard (/admin) | E2E-ADM-DASH-04: Xử lý Empty State và Error State (API 500) không gây crash trang |
| AT-E2E-011 | UC-57 | 430 | Nghiệp vụ / Truy vết | Admin System Configuration Full E2E (2.1 -> 2.5 + Cross-Portal Maintenance) | E2E-ADM-SYSCFG-01: Cấu hình Xưởng, Giao diện, Lịch hẹn nghỉ giữa ca, Thông báo & Hẹn giờ/Bật/Tắt Bảo trì liên thông 2 cổng |

### `src/frontend/e2e/admin/admin-iam-employees.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-012 | UC-56 | 63 | Nghiệp vụ / Truy vết | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-01: Lọc theo search input, URL ?search=, role pills, status dropdown và phân trang |
| AT-E2E-013 | UC-55, UC-57 | 114 | Nghiệp vụ / Truy vết | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-02: Tạo tài khoản mới và chỉnh sửa tài khoản (email bị disabled) |
| AT-E2E-014 | UC-57 | 211 | Nghiệp vụ / Truy vết | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-03: Đổi mật khẩu qua Reset Password modal (validate >= 6 ký tự) |
| AT-E2E-015 | UC-58 | 258 | Nghiệp vụ / Truy vết | Admin Portal E2E: IAM Accounts (/accounts) | E2E-ADM-USR-04: Toggle khóa/mở khóa tài khoản và chặn tự khóa chính mình (isCurrentUser) |
| AT-E2E-016 | UC-60 | 444 | Nghiệp vụ / Truy vết | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-01: Bento summary tiles toggle filterStatus, kết hợp search, filterPos và TablePagination |
| AT-E2E-017 | UC-60 | 549 | Nghiệp vụ / Truy vết | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-02: Mở EmployeeDetailModal, kiểm tra badge chức vụ, kỹ năng, IAM user và nút Chỉnh sửa hồ sơ |
| AT-E2E-018 | UC-59, UC-61 | 613 | Nghiệp vụ / Truy vết | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-03: Create/Edit nhân viên — ComboBox link/unlink userId & ẩn/hiện skillIds theo role |
| AT-E2E-019 | UC-62 | 721 | Nghiệp vụ / Truy vết | Admin Portal — Employees Management E2E (/employees) [TICKET-ADM-03] | E2E-ADM-EMP-04: Deactivate gặp lỗi guardrail 400 hiển thị thông báo rõ ràng & Reactivate thành công |

### `src/frontend/e2e/admin/admin-services.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-020 | UC-64 | 45 | Nghiệp vụ / Truy vết | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-01: Lọc danh sách theo search, dropdown filterCat và phân trang |
| AT-E2E-021 | UC-63, UC-65 | 154 | Nghiệp vụ / Truy vết | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-02: Tạo & Sửa dịch vụ với cả 3 chế độ giá (FIXED, VEHICLE_SIZE, LABOUR_PARTS) |
| AT-E2E-022 | UC-65, UC-66 | 308 | Nghiệp vụ / Truy vết | Admin Services E2E (/services) (TICKET-ADM-05) | E2E-ADM-SRV-03 & 04: Toggle kích hoạt và Xóa dịch vụ (soft-deactivation vs hard-delete) |
| AT-E2E-023 | UC-68 | 461 | Nghiệp vụ / Truy vết | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-01: Tìm kiếm theo tên và phân trang danh sách nhóm dịch vụ |
| AT-E2E-024 | UC-67, UC-69 | 552 | Nghiệp vụ / Truy vết | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-02: Tạo mới và chỉnh sửa nhóm dịch vụ (name, description, isActive) |
| AT-E2E-025 | UC-70 | 672 | Nghiệp vụ / Truy vết | Admin Service Categories E2E (/service-categories) (TICKET-ADM-04) | E2E-ADM-CAT-03: Xóa nhóm dịch vụ qua ConfirmModal (soft-deactivate khi templatesCount > 0 và hard-delete khi === 0) |

### `src/frontend/e2e/advisor/advisor-portal-queue.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-026 | UC-44 | 100 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Overview (/advisor) & Analytics Dashboard (/advisor/dashboard) | E2E-SA-OVR-01: /advisor Bento cards, 8-stage bars, WO table, right widget filters, Error + Retry |
| AT-E2E-027 | UC-44 | 198 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Overview (/advisor) & Analytics Dashboard (/advisor/dashboard) | E2E-SA-DASH-01: /advisor/dashboard DashboardFilterBar, scope switcher, no hydration errors |
| AT-E2E-028 | UC-29 | 373 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Intake Queue (/advisor/intake-queue) | E2E-SA-INT-01: Stats, 3 tabs QUEUED/CONVERTED/CANCELLED, IntakeDetailModal với Cỡ vừa & tạo WO redirect |
| AT-E2E-029 | UC-29 | 438 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Intake Queue (/advisor/intake-queue) | E2E-SA-INT-02: Empty state, Error toast + Retry via Làm mới, và 5 viewports |
| AT-E2E-030 | UC-26 | 572 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Work Orders List (/advisor/work-orders) | E2E-SA-WO-01: ?search= URL sync, status pill & dropdown filters, và TablePagination |
| AT-E2E-031 | UC-26 | 662 | Nghiệp vụ / Truy vết | Service Advisor Portal E2E: Work Orders List (/advisor/work-orders) | E2E-SA-WO-02: Empty state, Error toast + Retry via Làm mới, và 5 viewports |

### `src/frontend/e2e/advisor/advisor-wo-execution.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-032 | UC-26, UC-30 | 395 | Nghiệp vụ / Truy vết | SA Portal E2E: Work Order Detail Tabs (/advisor/work-orders/[id]) | E2E-SA-DET-01: Sticky Header + ChevronPipeline, Keep-Alive 6 Tabs + ?tab= URL sync |
| AT-E2E-033 | UC-30, UC-31, UC-33, UC-34, UC-36, UC-37, UC-38, UC-42, UC-43 | 456 | Nghiệp vụ / Truy vết | SA Portal E2E: Work Order Detail Tabs (/advisor/work-orders/[id]) | E2E-SA-DET-02: Verify key interactions across all 6 tabs at 960x1440 |
| AT-E2E-034 | UC-44, UC-05 | 932 | Nghiệp vụ / Truy vết | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-44 & UC-05: Service Advisor login and dashboard navigation |
| AT-E2E-035 | UC-16, UC-18 | 947 | Nghiệp vụ / Truy vết | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-16 & UC-18: Service Advisor Work Order Tab Management |
| AT-E2E-036 | UC-72, UC-18 | 981 | Nghiệp vụ / Truy vết | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | UC-72 & UC-18: AI Job Planner with anti-duplication detection and apply flow |
| AT-E2E-037 | UC-30, UC-31, UC-34 | 1022 | Nghiệp vụ / Truy vết | E2E Sprint 3: Internal Advisor Work Order & AI Job Lifecycle | SA Portal Bento Redesign: 3-Tone Hero Cards, Clean WO Detail & |
| AT-E2E-038 | UC-43 | 1091 | Nghiệp vụ / Truy vết | SA Portal E2E: Close Work Order (UC-43) | E2E-SA-CLS-01: Cố vấn đóng hồ sơ Phiếu công việc sau khi đã Xuất xưởng (RELEASED -> CLOSED) (UC-43) |
| AT-E2E-039 | UC-43 | 1155 | Nghiệp vụ / Truy vết | SA Portal E2E: Close Work Order (UC-43) | E2E-SA-CLS-02: Hồ sơ đã CLOSED hiển thị chỉ đọc và không cho đóng lại lần nữa (UC-43) |

### `src/frontend/e2e/customer/customer-ai-chat.spec.ts` (8 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-040 | UC-86 | 9 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Dual-Mode Concierge E2E | Guest consults on /home, sees >=44px chips, saves booking intent, and promotes session upon Login |
| AT-E2E-041 | UC-86 | 92 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Dual-Mode Concierge E2E | Authenticated customer triggers VIEW_QUOTATION & VIEW_INVOICE with Auto-Minimize, and Logout clears sessionStorage |
| AT-E2E-042 | UC-86 | 190 | Hàm phụ / Coverage | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Mobile 390x844: FAB >= 52x52px, Bottom Sheet has zero horizontal overflow, >= 44px touch targets, unified chips & no duplicate labels |
| AT-E2E-043 | UC-86 | 332 | Hàm phụ / Coverage | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Mobile 390x844: Modal z-50 covers z-40 chat FAB without overlapping CTA footer |
| AT-E2E-044 | UC-86 | 370 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | 4-State UI: HTTP 500 triggers friendly Vietnamese error + >=44px retry button, and retry recovers without duplicating user message |
| AT-E2E-045 | UC-86 | 450 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | 4-State UI: HTTP 429 rate-limit renders empathetic Vietnamese cooldown copy and recovers on retry |
| AT-E2E-046 | UC-86 | 521 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | Fallback Seamless Reply: renders fallback reply cleanly without internal fallback footer tag when is_fallback is true |
| AT-E2E-047 | UC-86 | 563 | Nghiệp vụ / Truy vết | Customer AI Support Chatbot — Mobile 390px, 4-State UI, Fallback & XSS E2E | XSS Safety: Markdown parser escapes <script> and <img onerror> payloads while safely bolding currency |

### `src/frontend/e2e/customer/customer-portal-core.spec.ts` (13 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-048 | UC-01 | 9 | Nghiệp vụ / Truy vết | Customer Portal — Public Home (/home) | renders hero, cycles garage photos carousel, and switches process steps |
| AT-E2E-049 | UC-01 | 39 | Nghiệp vụ / Truy vết | Customer Portal — Public Home (/home) | displays 4-state Service Catalog: pricing formats, category filter, search, pagination, and empty reset |
| AT-E2E-050 | UC-01 | 88 | Nghiệp vụ / Truy vết | Customer Portal — Public Home (/home) | handles Service Catalog API error and recovers on retry |
| AT-E2E-051 | UC-01 | 131 | Nghiệp vụ / Truy vết | Customer Portal — Public Home (/home) | supports GPS directions toggle on embedded Google Maps |
| AT-E2E-052 | UC-03 | 159 | Nghiệp vụ / Truy vết | Customer Portal — Authentication, OTP & Session Guards | Login: banners, 401 error, 429 lockout countdown, and successful redirect to /home |
| AT-E2E-053 | UC-02 | 232 | Nghiệp vụ / Truy vết | Customer Portal — Authentication, OTP & Session Guards | Register + Verify OTP flow completes signup and redirects to /home |
| AT-E2E-054 | UC-05 | 296 | Nghiệp vụ / Truy vết | Customer Portal — Authentication, OTP & Session Guards | Forgot Password -> Verify OTP -> Reset Password complete flow |
| AT-E2E-055 | UC-03 | 346 | Nghiệp vụ / Truy vết | Customer Portal — Authentication, OTP & Session Guards | AuthGuard redirects unauthenticated users and SessionWatcher logs out on 401 heartbeat |
| AT-E2E-056 | UC-01, UC-02 | 382 | Nghiệp vụ / Truy vết | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-01 & UC-02: Login redirects customer to /home cleanly |
| AT-E2E-057 | UC-06 | 436 | Nghiệp vụ / Truy vết | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | Overview & Profile tabs: displays KPIs and updates customer profile via ConfirmModal |
| AT-E2E-058 | UC-03 | 476 | Nghiệp vụ / Truy vết | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-03 Vehicles CRUD: redirect, validation, create, edit, soft-deactivate and restore |
| AT-E2E-059 | UC-04 | 516 | Nghiệp vụ / Truy vết | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-04 Lazy CustomerBookingModal (3-step) + Reschedule & Cancel existing appointment |
| AT-E2E-060 | UC-04 | 566 | Nghiệp vụ / Truy vết | Customer Portal — Profile, Vehicles CRUD & 3-Step Booking | UC-04 Standalone /customer/appointments/new 3-Step Wizard flow |

### `src/frontend/e2e/customer/customer-post-service.spec.ts` (10 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-061 | UC-15 | 9 | Nghiệp vụ / Truy vết | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-15 TrackingView: loads CheckIn, QC, and Quotation Approve flow |
| AT-E2E-062 | UC-15 | 46 | Nghiệp vụ / Truy vết | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-15 TrackingView: Quotation Reject / Revise flow submits customer feedback |
| AT-E2E-063 | UC-16 | 71 | Nghiệp vụ / Truy vết | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | UC-16 InvoicesView: filter, deferred search, lazy InvoiceDetailModal, and SePay sandbox payment |
| AT-E2E-064 | UC-80 | 112 | Nghiệp vụ / Truy vết | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | HistoryView & lazy HistoryDetailModal navigate cleanly across all 4 sub-tabs |
| AT-E2E-065 | UC-15 | 151 | Nghiệp vụ / Truy vết | Customer Portal — Tracking, Quotations, SePay Invoices, History & Notifications | NotificationBell: marks notification as read and opens lazy NotificationDetailModal |
| AT-E2E-066 | UC-81 | 246 | Nghiệp vụ / Truy vết | Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses) | E2E-CUST-WAR-01: /customer/warranty 4-state error + retry, 2 statuses (Còn hạn / Quá hạn), filter tabs & no ODO input |
| AT-E2E-067 | UC-81 | 298 | Nghiệp vụ / Truy vết | Customer Portal E2E: Warranty Tracking (Months-Only, 2 Statuses) | E2E-CUST-WAR-02: /customer/profile?tab=warranty embeds WarrantyView without header title |
| AT-E2E-068 | UC-01 | 330 | Hàm phụ / Coverage | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Stacking-Context Guard: Modals sit above PublicHeader without header overlap |
| AT-E2E-069 | UC-01 | 365 | Hàm phụ / Coverage | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Mobile Drawer, 2-Col Footer, Horizontal Scrollbars, and Tracking/History UI fixes hold |
| AT-E2E-070 | UC-01 | 417 | Hàm phụ / Coverage | Customer Portal — UI, Responsive & Stacking-Context Regression Guards | Accessibility: prefers-reduced-motion keeps modals and pages fully visible without stuck opacity |

### `src/frontend/e2e/manager/manager-inventory-reports.spec.ts` (7 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-071 | UC-45, UC-46 | 61 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-CAT-01: Quản lý tạo mới danh mục phụ tùng tại /part-categories (UC-45, UC-46) |
| AT-E2E-072 | UC-47 | 134 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-SKU-01: Quản lý thêm mới biến thể phụ tùng SKU tại /inventory (UC-47) |
| AT-E2E-073 | UC-50 | 235 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-SUP-01: Quản lý thêm mới Nhà cung cấp tại tab Nhà cung cấp (UC-50) |
| AT-E2E-074 | UC-51, UC-52 | 295 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-GR-01: Lập phiếu nhập kho hiển thị cảnh báo Giá vốn TB dự kiến >= Giá bán và Ghi sổ thành công (UC-51, UC-52) |
| AT-E2E-075 | UC-54 | 387 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-RPT-01: Quản lý xem đầy đủ 5 thẻ Báo cáo & Thống kê v2 tại /reports (UC-54) |
| AT-E2E-076 | UC-54 | 527 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-ERR-01: Hiển thị trạng thái lỗi & Thử tải lại khi API báo cáo gặp sự cố 500 (UC-54) |
| AT-E2E-077 | UC-26, UC-44 | 575 | Nghiệp vụ / Truy vết | Manager Portal E2E: Part Categories, Inventory, Goods Receipt, Reports & Read-Only WO | E2E-MGR-RBAC-01: MANAGER giám sát Phiếu công việc ở chế độ Chỉ xem (ReadOnlyROModal) từ Bảng điều hành xưởng |

### `src/frontend/e2e/shared/auth-rbac-dashboards.spec.ts` (6 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-078 | UC-01, UC-44 | 8 | Nghiệp vụ / Truy vết | E2E Sprint 3: Authentication & RBAC Security Guards | UC-01 & UC-44 RBAC Guard: Block Customer role from logging into Internal Web portal |
| AT-E2E-079 | UC-01 | 47 | Nghiệp vụ / Truy vết | E2E Sprint 3: Authentication & RBAC Security Guards | UC-01 Session Guard: Auto-clear previous Customer session if loaded on Internal Web |
| AT-E2E-080 | UC-44 | 277 | Nghiệp vụ / Truy vết | Role Dashboard Journeys (UC-44) | [UC-44] Admin dashboard (/admin) - Xác thực cấu trúc KPI, Biểu đồ RBAC và Danh sách tài khoản |
| AT-E2E-081 | UC-44 | 301 | Nghiệp vụ / Truy vết | Role Dashboard Journeys (UC-44) | [UC-44] Manager dashboard (/dashboard) - Kiểm tra Doanh thu, Lọc chéo trạng thái và Lệnh xe |
| AT-E2E-082 | UC-44 | 318 | Nghiệp vụ / Truy vết | Role Dashboard Journeys (UC-44) | [UC-44] Advisor dashboard (/advisor/dashboard) - Kiểm tra chuyển đổi Scope (Việc của tôi vs Toàn xưởng) |
| AT-E2E-083 | UC-44 | 335 | Nghiệp vụ / Truy vết | Role Dashboard Journeys (UC-44) | [UC-44] Staff dashboard (/staff/dashboard) - Kiểm tra điều phối công việc và hàng đợi kỹ thuật |

### `src/frontend/e2e/shared/internal-warranty.spec.ts` (1 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-084 | UC-83, UC-85 | 30 | Nghiệp vụ / Truy vết | Internal Portal E2E: Warranty Synchronization (Months-Only, UC-81..UC-85) | E2E-INT-WAR-02: Staff Intake (/staff/intake) months-only WarrantyIntakeModal & Billing 0đ badge |

### `src/frontend/e2e/staff/staff-intake-billing.spec.ts` (5 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-085 | UC-21 | 108 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-01: Hiển thị hàng đợi tiếp nhận, chuyển tab trạng thái, tìm kiếm & validate WalkIn/TowIn modals |
| AT-E2E-086 | UC-21 | 161 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-02: Error banner Retry khi API 500 và Empty state CTA |
| AT-E2E-087 | UC-21 | 195 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Vehicle Intake (/staff/intake) | E2E-STF-INT-03: Chi tiết phiếu tiếp nhận trạng thái Đã hủy hiển thị Lý do hủy phiếu |
| AT-E2E-088 | UC-27 | 312 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Billing Queue (/staff/billing) & Payment (/staff/billing/[id]) | E2E-STF-BIL-01: /staff/billing chuyển tab, Error Retry, Empty state + Xóa tìm kiếm và phân trang |
| AT-E2E-089 | UC-28 | 419 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Billing Queue (/staff/billing) & Payment (/staff/billing/[id]) | E2E-STF-BIL-02: /staff/billing/101 mở PaymentModal (VietQR SePay & Tiền mặt), tính tiền thối |

### `src/frontend/e2e/staff/staff-reception.spec.ts` (9 cases)

| Mã Test | UC / NFR | Dòng | Phân loại | Nhóm (`describe`) | Tên kịch bản |
| :--- | :--- | :---: | :--- | :--- | :--- |
| AT-E2E-090 | UC-44 | 119 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-OVR-01: /staff hiển thị Bento Grid, Wave Chart, lọc Live Queue và điều hướng tới /staff/intake |
| AT-E2E-091 | UC-44 | 160 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-OVR-02: /staff hiển thị banner lỗi và nút Thử lại khi API lỗi 500, phục hồi khi Retry |
| AT-E2E-092 | UC-44 | 197 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Overview (/staff) & Command Dashboard (/staff/dashboard) | E2E-STF-DASH-01: /staff/dashboard renders dashboard and changes filter scope |
| AT-E2E-093 | UC-17, UC-18, UC-19, UC-20 | 371 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-01: Chuyển view Ngày/Tuần/Tháng, lọc nhanh, mở & validate CreateAppointmentModal |
| AT-E2E-094 | UC-17, UC-18, UC-19, UC-20 | 474 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-02: Error banner Retry khi API 500 và Empty state |
| AT-E2E-095 | UC-17, UC-18, UC-19, UC-20 | 510 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Appointments (/staff/appointments) | E2E-STF-APT-03: Thêm nhanh phương tiện ở Bước 1 khi khách hàng chưa có xe |
| AT-E2E-096 | UC-23 | 637 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-01: Hiển thị khách hàng, chuyển tab, và inline validation CustomerFormModal (validators.ts) |
| AT-E2E-097 | UC-23 | 693 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-02: Error banner Retry khi API 500, Empty state + CTA |
| AT-E2E-098 | UC-23 | 729 | Nghiệp vụ / Truy vết | Desk-Staff Portal E2E: Customers (/staff/customers) | E2E-STF-CUS-03: CustomerDetailModal hiển thị Lịch sử dịch vụ tại xưởng & Retry khi lỗi |

