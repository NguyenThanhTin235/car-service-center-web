# MA TRẬN TRUY VẾT USE CASE — ACCEPTANCE CRITERIA — TEST CASE
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

- **Ngày cập nhật:** 2026-12-12
- **Tài liệu nguồn:**
  - Đặc tả Use Case & AC: [`UseCase V2.md`](../requirements/UseCase%20V2.md) (`UC-01` → `UC-90`), [`Requirement v3.md`](../requirements/Requirement%20v3.md) (`AC-01` → `AC-10`) & [`ACCEPTANCE_CRITERIA.md`](./ACCEPTANCE_CRITERIA.md) (**136** tiêu chí chi tiết)
  - Bộ Test Case Thủ công: [`Test_Cases_V2.xlsx`](./manual/Test_Cases_V2.xlsx) (**345** kịch bản `TC-*`, đồng bộ 100% với 9 tệp `.md` trong `docs/testing/manual/`)
  - Bộ Test Case Tự động: [`AUTOMATED_TEST_CASES.md`](./automatic/AUTOMATED_TEST_CASES.md) (Tổng **913** block kiểm thử trong CI trên **79** file) và danh mục tinh gọn [`TRACEABLE_AUTOMATED_TEST_CASES.md`](./automatic/TRACEABLE_AUTOMATED_TEST_CASES.md) (**706** ca `Nghiệp vụ / Truy vết` trên **78** file ánh xạ vào bảng dưới, giữ **207** ca `Hàm phụ / Coverage` cho kiểm thử hồi quy kỹ thuật và đo độ phủ mã nguồn)
- **Độ phủ truy vết:**
  - Tổng Use Case / Nhóm NFR: **91** (`90` Use Cases trong `UseCase V2.md` + `NFR-SYS` hạ tầng & giám sát)
  - Có cả Manual & Automated: **91/91** (`UC-01` → `UC-90`, `NFR-SYS` — đạt **100%** bao phủ 2 chiều)
  - Chỉ có Automated Test Case: **0**
  - Chỉ có Manual Test Case: **0**
  - Tổng số Test Case ánh xạ trong ma trận: **345/345** Manual TCs và **706/913** Automated TCs gắn trực tiếp với nghiệp vụ/cổng kiểm soát/API contract/E2E *(trong mã nguồn, nhóm Nhà cung cấp `UC-87..UC-90` hiện vẫn gắn nhãn kế thừa `UC-50`/`UC-51`)*.

### Nguyên tắc chọn lọc & giải thích phạm vi Test Case Tự động (Phương án 1)
Để ma trận truy vết tập trung vào giá trị kiểm chứng yêu cầu nghiệp vụ mà không bị phình to bởi các hàm kiểm thử cấp tiểu tiết lập trình, hệ thống áp dụng nguyên tắc phân tầng sau:
- **Đưa vào Ma trận Truy vết (`706` ca):** Giữ toàn bộ **E2E nghiệp vụ** (`93` ca), **API Contract & RBAC** (`229` ca), **Hạ tầng CDK Stack** (`6` ca) và các **Unit Test quy tắc nghiệp vụ cốt lõi / tính giá / máy trạng thái / cổng kiểm soát / chốt chặn bảo mật** (`378` ca).
- **Tách khỏi Ma trận, giữ lại cho Code Coverage & CI Regression (`207` ca):** Không liệt kê từng mã đơn lẻ cho các test hàm phụ trợ thuần kỹ thuật dưới đây; các test này vẫn chạy đầy đủ trong pipeline CI và đóng góp trực tiếp vào chỉ số Code Coverage tại [`COVERAGE_REPORT_TEMPLATE.md`](./COVERAGE_REPORT_TEMPLATE.md):

| Nhóm hàm phụ / kỹ thuật | Quy mô loại trừ | Lý do không đưa vào Ma trận Truy vết & Đóng góp | Danh sách mã (chi tiết tại `AUTOMATED_TEST_CASES.md`) |
| :--- | :---: | :--- | :--- |
| Nhóm 1 — Tiện ích giao diện thuần, định dạng chuỗi & validate trường đơn lẻ | 64 ca (`34` FE Unit, `30` BE Unit) | Hàm format tiền/ngày, parse JSON/SSE/markdown, regex SĐT/biển số/email/tên tiếng Việt, điều hướng route, check field đơn lẻ `rbac-validators`, `jwt.util`, `otp.util`. Không đại diện cho một kịch bản Use Case đầu-cuối độc lập; các ràng buộc nghiệp vụ liên quan đã được kiểm chứng ở tầng Service/API/E2E. | `AT-FE-CUST-001..014, 016..024, 028`; `AT-FE-INT-001..002, 005..012`; `AT-UT-054..069`, `AT-UT-398..411` |
| Nhóm 2 — Micro-sanitization, chuẩn hóa NLP & fallback chi tiết nội bộ AI | 42 ca (`42` BE Unit) | Thoát thẻ XML `<customer_query>`, strip markdown fence ````json`, alias `snake_case`, bỏ dấu/stopwords RAG, cache hit 5m, chuỗi giờ làm việc fallback. Giữ vai trò phòng thủ hồi quy chi tiết cho module AI; các luồng chính (`UC-34`, `UC-36`, `UC-86`) đã có các ca bảo mật, anti-IDOR, overload, API & E2E đại diện trong ma trận. | `AT-UT-113..114, 120..124, 133`; `AT-UT-219..220, 223..224, 228, 230, 232..233, 236..245, 252..256, 264..267, 269..272, 276..278` |
| Nhóm 3 — Tiện ích hạ tầng, parse log, metrics & SDK/Health wrapper chi tiết | 26 ca (`25` BE Unit, `1` BE API) | Test hàm nội bộ `audit-sanitizer.util`, `log-parser.util` (Winston/Nginx), `http-metrics.collector`, `AwsMonitoringAdapter`, `cors.util`, wrapper mock S3/SES & endpoint telemetry `web-vitals`. Đã được đại diện ở tầng nền tảng `NFR-SYS` qua `AT-INFRA-001..006`, `AT-API-156..166` và `AT-UT-362..364, 381..384`. | `AT-UT-365..376, 385..397`; `AT-API-127` |
| Nhóm 4 — Kiểm thử lặp HTTP 404/500, ID không tồn tại/sai định dạng & tham số mặc định CRUD | 70 ca (`40` BE Unit, `30` BE API) | Các ca lặp lại thuần kỹ thuật qua từng endpoint/service (trả 404 khi không thấy ID, trả 500 khi lỗi DB, alias URL, tham số mặc định `page=1, limit=10`, internal report seams trùng lặp) nhằm bảo vệ xử lý ngoại lệ ở code coverage mà không bổ sung giá trị truy vết nghiệp vụ mới. | `AT-UT-004, 010, 018, 020, 028, 031, 041, 045..046, 077, 083, 088, 092, 105..107, 112, 137, 156, 288, 291, 321, 326, 328, 332..335, 338..340, 343..345, 434, 436..437, 439, 464, 500`; `AT-API-003, 008, 010, 013, 015..016, 021, 023, 026, 029, 031, 037, 040, 043, 046, 051, 053, 056, 058, 062, 065, 070, 072, 096, 109, 172, 215, 237, 246..247` |
| Nhóm 5 — E2E kiểm tra CSS, Stacking-Context, Touch Target & Accessibility thuần UI | 5 ca (`5` FE E2E) | Kiểm tra kích thước vùng chạm `>= 44px`/`52px`, `z-40`/`z-50` stacking context, `mobile drawer`, `prefers-reduced-motion`. Đây là kiểm thử hồi quy giao diện (UI regression), không gắn với nghiệp vụ chức năng của Use Case. | `AT-E2E-042..043`, `AT-E2E-068..070` |

### Quy ước ký hiệu Test Case
- `TC-*`: Kịch bản kiểm thử thủ công trong [`Test_Cases_V2.xlsx`](./manual/Test_Cases_V2.xlsx) (`TC-AUTH`, `TC-CUS`, `TC-ADM`, `TC-APT`, `TC-INT`, `TC-WO`, `TC-MGR`, `TC-WAR`, `TC-BIL`, `TC-DSH`).
- `AT-UT-*`: Backend Unit Test (Vitest) kiểm chứng quy tắc nghiệp vụ & chốt chặn logic.
- `AT-FE-CUST-*` / `AT-FE-INT-*`: Frontend Unit Test (Node Test Runner) cho logic lịch hẹn, bảo hành và tồn khả dụng.
- `AT-INFRA-*`: Infrastructure Unit Test (Vitest + AWS CDK).
- `AT-API-*`: Backend Integration / API Test (Vitest + Supertest).
- `AT-E2E-*`: Frontend E2E Test (Playwright Chromium).

---

## 1. BẢNG TRUY VẾT USE CASE — ACCEPTANCE CRITERIA — TEST CASE
 USE CASE — ACCEPTANCE CRITERIA — TEST CASE

| Use case | Acceptance criteria | Test case |
| :--- | :--- | :--- |
| UC-01 | AC-01.1, AC-01.2 | TC-AUTH-27, AT-API-126, AT-E2E-048, AT-E2E-049, AT-E2E-050, AT-E2E-051, AT-E2E-056, AT-E2E-078, AT-E2E-079 |
| UC-02 | AC-02.1, AC-02.2 | TC-AUTH-01, TC-AUTH-02, TC-AUTH-03, TC-AUTH-04, TC-AUTH-05, TC-AUTH-06, TC-AUTH-07, TC-AUTH-08, TC-AUTH-15, TC-AUTH-16, TC-AUTH-17, TC-AUTH-18, TC-AUTH-19, TC-AUTH-20, TC-AUTH-21, TC-AUTH-22, AT-E2E-053, AT-E2E-056 |
| UC-03 | AC-03.1, AC-03.2 | TC-AUTH-09, TC-AUTH-10, TC-AUTH-11, TC-AUTH-23, TC-AUTH-24, TC-AUTH-25, AT-API-169, AT-API-171, AT-API-173, AT-API-174, AT-API-175, AT-API-177, AT-API-178, AT-API-179, AT-API-180, AT-API-181, AT-UT-377, AT-UT-378, AT-UT-379, AT-UT-380, AT-UT-413, AT-UT-414, AT-UT-415, AT-UT-416, AT-UT-417, AT-UT-419, AT-E2E-052, AT-E2E-055, AT-E2E-058 |
| UC-04 | AC-04.1 | TC-AUTH-12, AT-API-176, AT-UT-412, AT-UT-418, AT-E2E-059, AT-E2E-060 |
| UC-05 | AC-05.1, AC-05.2 | TC-AUTH-13, TC-AUTH-14, TC-AUTH-26, AT-UT-426, AT-UT-427, AT-UT-428, AT-UT-429, AT-UT-430, AT-UT-431, AT-E2E-034, AT-E2E-054 |
| UC-06 | AC-06.1, AC-06.2 | TC-CUS-01, TC-CUS-02, TC-CUS-03, TC-CUS-04, TC-CUS-05, TC-CUS-06, AT-UT-420, AT-UT-421, AT-UT-422, AT-UT-423, AT-UT-424, AT-UT-425, AT-E2E-057 |
| UC-07 | AC-07.1, AC-07.2 | TC-CUS-08, TC-CUS-09, TC-CUS-10, AT-UT-279 |
| UC-08 | AC-08.1, AC-08.2 | TC-CUS-07, TC-CUS-38, AT-API-128, AT-API-130 |
| UC-09 | AC-09.1, AC-09.2 | TC-CUS-11, TC-CUS-37, AT-API-129 |
| UC-10 | AC-10.1 | TC-CUS-12, TC-CUS-13, TC-WO-12, AT-API-131, AT-UT-280, AT-UT-281 |
| UC-11 | AC-11.1, AC-11.2 | TC-APT-01, TC-APT-02, TC-APT-03, TC-APT-04, TC-APT-05, TC-APT-06, TC-APT-07, TC-INT-19, AT-API-216, AT-API-217, AT-API-218, AT-API-219, AT-UT-444, AT-UT-445, AT-UT-446, AT-UT-447, AT-UT-448, AT-UT-449, AT-UT-450, AT-FE-CUST-015 |
| UC-12 | AC-12.1 | TC-APT-14, AT-API-212, AT-API-214 |
| UC-13 | AC-13.1, AC-13.2 | TC-APT-20, TC-APT-21, AT-API-220, AT-UT-454 |
| UC-14 | AC-14.1 | TC-APT-25, AT-API-222, AT-API-223, AT-UT-455 |
| UC-15 | AC-15.1, AC-15.2 | TC-WO-09, TC-WO-10, TC-WO-11, TC-WO-48, TC-WO-53, TC-DSH-01, TC-DSH-02, AT-API-104, AT-API-105, AT-API-106, AT-API-107, AT-API-108, AT-API-110, AT-API-111, AT-API-112, AT-API-113, AT-API-193, AT-API-194, AT-API-195, AT-API-196, AT-API-197, AT-API-198, AT-API-199, AT-API-200, AT-API-201, AT-API-202, AT-API-203, AT-UT-432, AT-UT-433, AT-UT-435, AT-UT-438, AT-E2E-061, AT-E2E-062, AT-E2E-065 |
| UC-16 | AC-16.1, AC-16.2 | TC-WO-56, TC-BIL-31, AT-API-240, AT-API-241, AT-API-242, AT-API-243, AT-API-244, AT-API-245, AT-E2E-035, AT-E2E-063 |
| UC-17 | AC-17.1, AC-17.2 | TC-APT-08, TC-APT-09, TC-APT-10, TC-APT-11, TC-APT-12, TC-APT-13, TC-APT-18, TC-APT-19, AT-API-216, AT-API-217, AT-API-218, AT-API-219, AT-API-221, AT-API-224, AT-UT-443, AT-UT-444, AT-UT-445, AT-UT-446, AT-UT-447, AT-UT-448, AT-UT-449, AT-UT-450, AT-UT-451, AT-UT-452, AT-UT-453, AT-UT-456, AT-E2E-093, AT-E2E-094, AT-E2E-095 |
| UC-18 | AC-18.1 | TC-APT-15, TC-APT-16, TC-APT-17, AT-API-213, AT-E2E-035, AT-E2E-036, AT-E2E-093, AT-E2E-094, AT-E2E-095 |
| UC-19 | AC-19.1 | TC-APT-22, TC-APT-23, TC-APT-24, AT-API-220, AT-E2E-093, AT-E2E-094, AT-E2E-095 |
| UC-20 | AC-20.1 | TC-APT-26, TC-APT-27, TC-APT-28, TC-APT-29, AT-API-222, AT-API-223, AT-UT-455, AT-E2E-093, AT-E2E-094, AT-E2E-095 |
| UC-21 | AC-21.1, AC-21.2 | TC-INT-01, TC-INT-02, TC-INT-03, TC-INT-04, TC-INT-05, TC-INT-06, TC-INT-07, TC-INT-08, TC-INT-09, TC-INT-10, TC-INT-11, TC-INT-12, TC-INT-13, TC-INT-14, TC-INT-17, TC-INT-18, AT-API-225, AT-API-231, AT-API-232, AT-API-233, AT-API-234, AT-API-235, AT-API-236, AT-API-238, AT-API-239, AT-UT-457, AT-UT-501, AT-UT-502, AT-UT-503, AT-UT-504, AT-UT-505, AT-UT-506, AT-E2E-085, AT-E2E-086, AT-E2E-087 |
| UC-22 | AC-22.1, AC-22.2 | TC-CUS-14, TC-CUS-15, TC-CUS-16, TC-CUS-17, TC-CUS-18, TC-CUS-19, AT-API-227, AT-UT-493, AT-UT-494 |
| UC-23 | AC-23.1 | TC-CUS-20, TC-CUS-21, TC-CUS-22, TC-CUS-23, TC-CUS-24, TC-CUS-25, TC-CUS-26, AT-API-167, AT-API-226, AT-API-230, AT-UT-499, AT-E2E-096, AT-E2E-097, AT-E2E-098 |
| UC-24 | AC-24.1 | TC-CUS-27, TC-CUS-28, TC-CUS-29, TC-CUS-30, AT-API-228, AT-UT-495 |
| UC-25 | AC-25.1, AC-25.2 | TC-CUS-31, TC-CUS-32, TC-CUS-33, TC-CUS-34, TC-CUS-35, AT-API-229, AT-UT-491, AT-UT-492, AT-UT-496, AT-UT-497, AT-UT-498 |
| UC-26 | AC-26.1, AC-26.2 | TC-WO-01, AT-API-088, AT-E2E-030, AT-E2E-031, AT-E2E-032, AT-E2E-077 |
| UC-27 | AC-27.1, AC-27.2 | TC-BIL-01, TC-BIL-02, TC-BIL-03, TC-BIL-04, TC-BIL-05, TC-BIL-06, TC-BIL-07, TC-BIL-08, TC-BIL-09, TC-BIL-10, TC-BIL-11, TC-BIL-12, TC-BIL-13, TC-BIL-14, TC-BIL-15, TC-BIL-16, TC-BIL-17, TC-BIL-18, TC-BIL-26, TC-BIL-27, TC-BIL-29, AT-API-240, AT-API-241, AT-API-242, AT-API-243, AT-API-244, AT-API-245, AT-API-248, AT-API-249, AT-API-250, AT-API-251, AT-API-252, AT-API-253, AT-UT-458, AT-UT-459, AT-UT-460, AT-UT-461, AT-UT-462, AT-UT-463, AT-UT-465, AT-UT-466, AT-UT-467, AT-UT-468, AT-UT-469, AT-UT-470, AT-UT-471, AT-UT-472, AT-UT-473, AT-UT-474, AT-UT-475, AT-E2E-088 |
| UC-28 | AC-28.1, AC-28.2 | TC-WO-55, TC-BIL-19, TC-BIL-20, TC-BIL-21, TC-BIL-22, TC-BIL-23, TC-BIL-24, TC-BIL-25, TC-BIL-28, AT-API-254, AT-API-255, AT-API-256, AT-API-257, AT-API-258, AT-API-259, AT-API-260, AT-API-261, AT-UT-485, AT-UT-486, AT-UT-487, AT-UT-488, AT-UT-489, AT-UT-490, AT-E2E-089 |
| UC-29 | AC-29.1, AC-29.2 | TC-INT-15, TC-INT-16, TC-WO-02, TC-WO-03, TC-WO-04, TC-WO-45, TC-WO-46, AT-UT-179, AT-UT-180, AT-UT-181, AT-UT-182, AT-UT-183, AT-UT-196, AT-UT-197, AT-UT-198, AT-UT-199, AT-E2E-028, AT-E2E-029 |
| UC-30 | AC-30.1, AC-30.2 | TC-WO-05, TC-WO-06, TC-WO-07, TC-WO-08, AT-API-081, AT-API-083, AT-API-084, AT-UT-134, AT-UT-135, AT-UT-136, AT-UT-138, AT-UT-139, AT-UT-140, AT-UT-141, AT-UT-142, AT-UT-143, AT-UT-144, AT-UT-145, AT-UT-146, AT-E2E-032, AT-E2E-033, AT-E2E-037 |
| UC-31 | AC-31.1, AC-31.2 | TC-WO-13, TC-WO-14, AT-API-117, AT-E2E-033, AT-E2E-037 |
| UC-32 | AC-32.1 | TC-WO-15, TC-WO-16, AT-API-114, AT-API-115, AT-UT-212, AT-UT-213, AT-UT-214 |
| UC-33 | AC-33.1, AC-33.2 | TC-WO-17, TC-WO-18, TC-WO-19, TC-WO-20, TC-WO-21, AT-API-085, AT-E2E-033 |
| UC-34 | AC-34.1, AC-34.2 | TC-WO-22, TC-WO-23, TC-WO-24, TC-WO-26, TC-WO-27, TC-WO-62, AT-API-090, AT-API-091, AT-API-092, AT-UT-115, AT-UT-116, AT-UT-117, AT-UT-118, AT-UT-119, AT-UT-127, AT-UT-128, AT-UT-131, AT-UT-132, AT-UT-188, AT-UT-189, AT-UT-190, AT-UT-191, AT-E2E-033, AT-E2E-037 |
| UC-35 | AC-35.1, AC-35.2 | TC-WO-25, AT-API-116, AT-UT-215, AT-UT-216, AT-UT-217, AT-UT-218 |
| UC-36 | AC-36.1, AC-36.2 | TC-WO-28, TC-WO-29, TC-WO-30, TC-WO-31, TC-WO-32, TC-WO-47, TC-WO-63, TC-MGR-24, TC-MGR-25, TC-MGR-26, TC-MGR-27, TC-MGR-28, AT-API-093, AT-UT-129, AT-UT-130, AT-UT-175, AT-UT-176, AT-UT-177, AT-UT-178, AT-UT-476, AT-UT-477, AT-UT-478, AT-E2E-033 |
| UC-37 | AC-37.1, AC-37.2 | TC-WO-33, TC-WO-34, TC-WO-35, AT-API-097, AT-API-098, AT-UT-207, AT-UT-208, AT-UT-479, AT-UT-480, AT-UT-481, AT-UT-482, AT-UT-483, AT-UT-484, AT-E2E-033 |
| UC-38 | AC-38.1, AC-38.2 | TC-WO-41, AT-API-094, AT-API-095, AT-API-097, AT-API-098, AT-E2E-033 |
| UC-39 | AC-39.1 | TC-WO-36, TC-WO-37, TC-WO-39, AT-API-097, AT-API-098, AT-UT-209 |
| UC-40 | AC-40.1, AC-40.2 | TC-WO-40, TC-WO-42, TC-WO-43, TC-WO-44, AT-API-097, AT-API-098, AT-API-099, AT-API-100, AT-API-101, AT-UT-210, AT-UT-211 |
| UC-41 | AC-41.1, AC-41.2 | TC-WO-38, AT-API-102, AT-API-103 |
| UC-42 | AC-42.1, AC-42.2 | TC-WO-49, TC-WO-50, TC-WO-51, TC-WO-52, TC-WO-54, AT-UT-200, AT-UT-201, AT-UT-202, AT-UT-203, AT-UT-204, AT-UT-205, AT-UT-206, AT-E2E-033 |
| UC-43 | AC-43.1, AC-43.2 | TC-WO-57, TC-WO-58, TC-WO-59, AT-API-082, AT-API-086, AT-API-087, AT-UT-147, AT-UT-148, AT-UT-149, AT-UT-150, AT-UT-151, AT-UT-152, AT-UT-153, AT-UT-154, AT-UT-155, AT-UT-184, AT-UT-185, AT-UT-186, AT-UT-187, AT-UT-192, AT-UT-193, AT-UT-194, AT-UT-195, AT-E2E-033, AT-E2E-038, AT-E2E-039 |
| UC-44 | AC-44.1, AC-44.2 | TC-WO-61, TC-MGR-33, TC-MGR-34, TC-MGR-35, TC-MGR-36, TC-MGR-37, TC-DSH-03, TC-DSH-04, TC-DSH-05, TC-DSH-06, TC-DSH-07, TC-DSH-08, TC-DSH-09, TC-DSH-10, TC-DSH-11, TC-DSH-12, TC-DSH-13, TC-DSH-14, TC-DSH-15, TC-DSH-16, TC-DSH-17, TC-DSH-18, AT-API-182, AT-API-183, AT-API-184, AT-API-185, AT-API-186, AT-API-187, AT-API-188, AT-API-189, AT-API-190, AT-API-191, AT-API-192, AT-E2E-007, AT-E2E-008, AT-E2E-009, AT-E2E-010, AT-E2E-026, AT-E2E-027, AT-E2E-034, AT-E2E-077, AT-E2E-078, AT-E2E-080, AT-E2E-081, AT-E2E-082, AT-E2E-083, AT-E2E-090, AT-E2E-091, AT-E2E-092 |
| UC-45 | AC-45.1 | TC-MGR-01, TC-MGR-02, AT-API-132, AT-API-133, AT-API-134, AT-API-135, AT-UT-311, AT-UT-312, AT-E2E-071 |
| UC-46 | AC-46.1, AC-46.2 | TC-MGR-41, TC-MGR-42, AT-API-132, AT-API-133, AT-API-136, AT-UT-294, AT-UT-295, AT-E2E-071 |
| UC-47 | AC-47.1 | TC-MGR-03, AT-API-137, AT-UT-313, AT-UT-314, AT-E2E-072 |
| UC-48 | AC-48.1 | TC-MGR-04, TC-MGR-05, TC-MGR-06, AT-API-138, AT-UT-289, AT-UT-290, AT-UT-292, AT-UT-293 |
| UC-49 | AC-49.1 | TC-MGR-07, TC-MGR-08, TC-MGR-09, TC-MGR-10, AT-API-139, AT-UT-315, AT-UT-316, AT-UT-317, AT-UT-318, AT-UT-319, AT-UT-320 |
| UC-50 | AC-50.1, AC-50.2 | TC-MGR-29, TC-MGR-30, TC-MGR-31, TC-MGR-32, AT-API-133, AT-UT-283, AT-UT-284, AT-FE-INT-003, AT-FE-INT-004 |
| UC-51 | AC-51.1 | TC-MGR-11, AT-API-142, AT-API-144, AT-UT-306, AT-UT-307, AT-UT-308, AT-E2E-074 |
| UC-52 | AC-52.1 | TC-MGR-12, TC-MGR-13, AT-API-143, AT-UT-285, AT-UT-286, AT-UT-287, AT-E2E-074 |
| UC-53 | AC-53.1, AC-53.2 | TC-MGR-18, TC-MGR-19, TC-MGR-20, TC-MGR-21, TC-MGR-22, TC-MGR-23, TC-MGR-38, TC-MGR-39, TC-MGR-40, AT-API-134, AT-API-145, AT-UT-296, AT-UT-297, AT-UT-298, AT-UT-299, AT-UT-300, AT-UT-301, AT-UT-302 |
| UC-54 | AC-54.1, AC-54.2 | TC-DSH-19, TC-DSH-20, AT-API-089, AT-API-146, AT-API-147, AT-API-148, AT-API-149, AT-API-151, AT-API-152, AT-API-153, AT-API-154, AT-API-155, AT-UT-282, AT-UT-322, AT-UT-323, AT-UT-324, AT-UT-325, AT-UT-327, AT-UT-331, AT-UT-336, AT-UT-337, AT-UT-341, AT-UT-342, AT-UT-346, AT-UT-347, AT-UT-348, AT-UT-349, AT-E2E-075, AT-E2E-076 |
| UC-55 | AC-55.1, AC-55.2 | TC-ADM-01, TC-ADM-02, TC-ADM-08, TC-ADM-09, TC-ADM-10, AT-API-073, AT-API-074, AT-UT-108, AT-E2E-013 |
| UC-56 | AC-56.1 | TC-ADM-11, TC-ADM-45, TC-ADM-46, AT-API-069, AT-API-071, AT-API-168, AT-API-170, AT-UT-049, AT-UT-050, AT-UT-051, AT-UT-052, AT-UT-053, AT-UT-104, AT-E2E-012 |
| UC-57 | AC-57.1, AC-57.2 | TC-ADM-03, TC-ADM-06, TC-ADM-07, TC-ADM-47, TC-ADM-48, AT-API-066, AT-API-067, AT-API-068, AT-API-075, AT-API-076, AT-API-080, AT-UT-095, AT-UT-096, AT-UT-097, AT-UT-098, AT-UT-099, AT-UT-100, AT-UT-101, AT-UT-102, AT-UT-103, AT-UT-109, AT-E2E-011, AT-E2E-013, AT-E2E-014 |
| UC-58 | AC-58.1 | TC-ADM-04, TC-ADM-05, TC-ADM-12, AT-API-077, AT-API-078, AT-API-079, AT-UT-110, AT-UT-111, AT-E2E-015 |
| UC-59 | AC-59.1, AC-59.2 | TC-ADM-13, TC-ADM-14, TC-ADM-15, AT-API-032, AT-API-033, AT-API-034, AT-UT-005, AT-UT-006, AT-UT-007, AT-UT-008, AT-UT-009, AT-E2E-018 |
| UC-60 | AC-60.1 | TC-ADM-19, AT-API-027, AT-API-028, AT-API-030, AT-UT-001, AT-UT-002, AT-UT-003, AT-UT-025, AT-E2E-016, AT-E2E-017 |
| UC-61 | AC-61.1 | TC-ADM-16, AT-API-035, AT-API-036, AT-UT-011, AT-UT-012, AT-UT-013, AT-UT-014, AT-E2E-018 |
| UC-62 | AC-62.1 | TC-ADM-17, TC-ADM-18, AT-API-038, AT-API-039, AT-API-041, AT-API-042, AT-UT-015, AT-UT-016, AT-UT-017, AT-UT-019, AT-UT-021, AT-UT-022, AT-UT-023, AT-UT-024, AT-E2E-019 |
| UC-63 | AC-63.1, AC-63.2 | TC-ADM-20, TC-ADM-21, TC-ADM-22, TC-ADM-23, AT-API-047, AT-API-048, AT-UT-072, AT-UT-073, AT-UT-074, AT-UT-075, AT-UT-076, AT-E2E-021 |
| UC-64 | AC-64.1 | TC-ADM-50, TC-ADM-51, AT-API-044, AT-API-045, AT-UT-070, AT-UT-071, AT-UT-086, AT-E2E-020 |
| UC-65 | AC-65.1 | TC-ADM-24, TC-ADM-27, TC-ADM-44, AT-API-049, AT-API-050, AT-API-052, AT-UT-078, AT-UT-079, AT-UT-084, AT-UT-085, AT-E2E-021, AT-E2E-022 |
| UC-66 | AC-66.1 | TC-ADM-25, TC-ADM-26, AT-API-054, AT-API-055, AT-UT-080, AT-UT-081, AT-UT-082, AT-E2E-022 |
| UC-67 | AC-67.1 | TC-ADM-28, TC-ADM-29, AT-API-059, AT-API-060, AT-UT-089, AT-UT-090, AT-E2E-024 |
| UC-68 | AC-68.1 | TC-ADM-52, AT-API-057, AT-UT-087, AT-E2E-023 |
| UC-69 | AC-69.1 | TC-ADM-30, AT-API-006, AT-API-019, AT-API-061, AT-UT-091, AT-E2E-024 |
| UC-70 | AC-70.1 | TC-ADM-31, TC-ADM-32, AT-API-063, AT-API-064, AT-UT-093, AT-UT-094, AT-E2E-025 |
| UC-71 | AC-71.1 | TC-ADM-33, TC-ADM-34, AT-API-004, AT-API-005, AT-UT-026, AT-UT-027, AT-E2E-002 |
| UC-72 | AC-72.1 | TC-ADM-53, AT-API-001, AT-API-002, AT-UT-034, AT-UT-037, AT-E2E-001, AT-E2E-036 |
| UC-73 | AC-73.1 | TC-ADM-35, TC-ADM-38, AT-API-006, AT-API-007, AT-API-009, AT-API-019, AT-API-061, AT-UT-029, AT-UT-030, AT-UT-035, AT-UT-036, AT-E2E-002, AT-E2E-003 |
| UC-74 | AC-74.1 | TC-ADM-36, TC-ADM-37, AT-API-011, AT-API-012, AT-UT-032, AT-UT-033, AT-E2E-003 |
| UC-75 | AC-75.1 | TC-ADM-39, TC-ADM-40, TC-ADM-41, TC-ADM-42, AT-API-017, AT-API-018, AT-UT-039, AT-UT-040, AT-E2E-005 |
| UC-76 | AC-76.1 | TC-ADM-54, TC-ADM-55, AT-API-014, AT-UT-038, AT-E2E-004 |
| UC-77 | AC-77.1 | TC-ADM-43, AT-API-006, AT-API-019, AT-API-020, AT-API-022, AT-API-061, AT-UT-042, AT-UT-043, AT-UT-044, AT-E2E-005, AT-E2E-006 |
| UC-78 | AC-78.1 | TC-ADM-56, TC-ADM-57, AT-API-024, AT-API-025, AT-UT-047, AT-UT-048, AT-E2E-006 |
| UC-79 | AC-79.1 | TC-INT-20, AT-UT-440, AT-UT-441, AT-UT-442 |
| UC-80 | AC-80.1 | TC-WO-60, AT-API-118, AT-E2E-064 |
| UC-81 | AC-81.1 | TC-WAR-01, TC-WAR-02, AT-API-204, AT-API-205, AT-FE-CUST-025, AT-FE-CUST-026, AT-FE-CUST-027, AT-E2E-066, AT-E2E-067 |
| UC-82 | AC-82.1 | TC-WAR-03, TC-WAR-04, TC-WAR-05, AT-API-206, AT-API-208, AT-UT-507, AT-UT-508, AT-UT-509, AT-UT-510, AT-UT-511, AT-UT-512, AT-UT-513, AT-UT-514, AT-UT-515, AT-UT-516, AT-UT-517, AT-UT-518, AT-UT-519, AT-UT-520, AT-UT-521, AT-FE-CUST-029, AT-FE-CUST-030 |
| UC-83 | AC-83.1 | TC-WAR-06, TC-WAR-07, TC-WAR-08, AT-API-206, AT-API-207, AT-API-209, AT-UT-157, AT-UT-158, AT-UT-159, AT-UT-160, AT-UT-161, AT-UT-162, AT-UT-163, AT-UT-164, AT-E2E-084 |
| UC-84 | AC-84.1, AC-84.2 | TC-WAR-09, TC-WAR-10, TC-WAR-11, TC-WAR-12, TC-WAR-13, AT-API-210, AT-UT-165, AT-UT-166, AT-UT-167, AT-UT-168, AT-UT-169, AT-UT-170, AT-UT-171, AT-UT-172 |
| UC-85 | AC-85.1 | TC-WAR-14, TC-WAR-15, TC-BIL-30, AT-API-211, AT-UT-173, AT-UT-174, AT-E2E-084 |
| UC-86 | AC-86.1, AC-86.2 | TC-CUS-36, AT-API-119, AT-API-120, AT-API-121, AT-API-122, AT-API-123, AT-API-124, AT-API-125, AT-UT-125, AT-UT-126, AT-UT-221, AT-UT-222, AT-UT-225, AT-UT-226, AT-UT-227, AT-UT-229, AT-UT-231, AT-UT-234, AT-UT-235, AT-UT-246, AT-UT-247, AT-UT-248, AT-UT-249, AT-UT-250, AT-UT-251, AT-UT-257, AT-UT-258, AT-UT-259, AT-UT-260, AT-UT-261, AT-UT-262, AT-UT-263, AT-UT-268, AT-UT-273, AT-UT-274, AT-UT-275, AT-E2E-040, AT-E2E-041, AT-E2E-044, AT-E2E-045, AT-E2E-046, AT-E2E-047 |
| UC-87 | AC-87.1 | TC-MGR-14, TC-MGR-15, AT-API-140, AT-UT-303, AT-UT-305, AT-E2E-073 |
| UC-88 | AC-88.1 | TC-MGR-43, TC-MGR-44, AT-E2E-073 |
| UC-89 | AC-89.1 | TC-MGR-16, AT-UT-304 |
| UC-90 | AC-90.1 | TC-MGR-17, AT-API-141, AT-UT-309, AT-UT-310 |
| NFR-SYS | AC-NFR.1, AC-NFR.2, AC-NFR.3 | TC-ADM-49, TC-ADM-58, AT-INFRA-001, AT-INFRA-002, AT-INFRA-003, AT-INFRA-004, AT-INFRA-005, AT-INFRA-006, AT-API-156, AT-API-157, AT-API-158, AT-API-159, AT-API-160, AT-API-161, AT-API-162, AT-API-163, AT-API-164, AT-API-165, AT-API-166, AT-UT-362, AT-UT-363, AT-UT-364, AT-UT-381, AT-UT-382, AT-UT-383, AT-UT-384 |

---
## 2. ĐẶC TẢ CHI TIẾT ACCEPTANCE CRITERIA THEO USE CASE

*(Đồng bộ với [`ACCEPTANCE_CRITERIA.md`](./ACCEPTANCE_CRITERIA.md))*: 

| Use case | Tên Use Case | Tiêu chí hệ thống | Mã AC | Nội dung tiêu chí chấp nhận (Acceptance Criteria) |
| :--- | :--- | :---: | :--- | :--- |
| UC-01 | Xem thông tin website | AC-01, AC-09 | AC-01.1 | Hiển thị trang chủ, giới thiệu xưởng, quy trình 8 bước và bản đồ chỉ đường. |
| UC-01 | Xem thông tin website | AC-01, AC-09 | AC-01.2 | Tra cứu, tìm kiếm, lọc theo nhóm và phân trang danh sách dịch vụ cùng bảng giá tham khảo; hiển thị chế độ bảo trì nếu Admin bật. |
| UC-02 | Đăng ký tài khoản (Register) | AC-01 | AC-02.1 | Đăng ký tài khoản khách hàng hợp lệ (họ tên, SĐT Việt Nam, email, mật khẩu >= 6 ký tự) và xác thực OTP 6 chữ số trong 5 phút. |
| UC-02 | Đăng ký tài khoản (Register) | AC-01 | AC-02.2 | Chặn trùng email/SĐT, từ chối OTP sai/hết hạn và áp dụng giới hạn gửi lại mã 60 giây. |
| UC-03 | Đăng nhập (Login) | AC-01, AC-10 | AC-03.1 | Đăng nhập bằng email/mật khẩu, cấp JWT Access/Refresh Token và điều hướng đúng Cổng Khách hàng hoặc Cổng Nội bộ theo vai trò. |
| UC-03 | Đăng nhập (Login) | AC-01, AC-10 | AC-03.2 | Từ chối tài khoản sai mật khẩu/bị vô hiệu hóa, khóa tạm thời sau 5 lần sai (rate limit) và cô lập phiên giữa 2 cổng. |
| UC-04 | Đăng xuất (Logout) | AC-01 | AC-04.1 | Đăng xuất hủy phiên làm việc (blacklist JWT / xóa refresh family), xóa dữ liệu phiên chat riêng tư và chặn quay lại trang bảo vệ. |
| UC-05 | Khôi phục mật khẩu | AC-01 | AC-05.1 | Gửi OTP khôi phục mật khẩu cho email hợp lệ, xác minh OTP còn hạn 5 phút và cập nhật mật khẩu mới (>= 6 ký tự, khác mật khẩu cũ). |
| UC-05 | Khôi phục mật khẩu | AC-01 | AC-05.2 | Vô hiệu hóa các token phiên cũ sau khi đổi mật khẩu và từ chối email chưa đăng ký hoặc OTP sai. |
| UC-06 | Cập nhật hồ sơ cá nhân (Update Profile) | AC-01 | AC-06.1 | Khách hàng/nhân viên xem và cập nhật thông tin hồ sơ cá nhân (họ tên, SĐT, địa chỉ) đồng bộ DB. |
| UC-06 | Cập nhật hồ sơ cá nhân (Update Profile) | AC-01 | AC-06.2 | Kiểm tra bắt buộc họ tên/SĐT hợp lệ, chặn trùng SĐT/email người khác và khóa đổi email tài khoản nội bộ. |
| UC-07 | Thêm phương tiện (Create Vehicle) | AC-01 | AC-07.1 | Khách hàng thêm phương tiện mới hợp lệ (hãng, dòng, năm, kích thước xe, biển số) và gửi thông báo. |
| UC-07 | Thêm phương tiện (Create Vehicle) | AC-01 | AC-07.2 | Chặn trùng biển số xe trên toàn hệ thống và kiểm tra đủ trường bắt buộc. |
| UC-08 | Xem phương tiện (View Vehicle) | AC-01 | AC-08.1 | Hiển thị danh sách phương tiện thuộc sở hữu của khách hàng tại mục Xe của tôi và chi tiết từng xe. |
| UC-08 | Xem phương tiện (View Vehicle) | AC-01 | AC-08.2 | Hiển thị trạng thái rỗng kèm nút gợi ý '+ Thêm xe ngay' khi chưa có xe và không lẫn xe của khách hàng khác. |
| UC-09 | Cập nhật phương tiện (Update Vehicle) | AC-01 | AC-09.1 | Cập nhật thông tin phương tiện hiện có (hãng, dòng, năm, kích thước xe) với trường biển số được khóa cố định. |
| UC-09 | Cập nhật phương tiện (Update Vehicle) | AC-01 | AC-09.2 | Hỗ trợ kích hoạt lại phương tiện đang ở trạng thái Tạm dừng về Hoạt động và giữ nguyên dữ liệu cũ nếu nhập sai. |
| UC-10 | Xóa phương tiện (Delete Vehicle) | AC-01 | AC-10.1 | Cho phép xóa vĩnh viễn xe chưa phát sinh lịch sử dịch vụ hoặc vô hiệu hóa mềm khi có lịch hẹn cũ; chặn xóa xe đang có lịch hẹn/phiếu công việc mở. |
| UC-11 | Đặt lịch hẹn (Create Appointment) | AC-01, AC-06 | AC-11.1 | Khách hàng đặt lịch hẹn trực tuyến (chọn xe/thêm nhanh xe, chọn dịch vụ hoặc mô tả triệu chứng, ngày giờ hợp lệ 08:00–17:00). |
| UC-11 | Đặt lịch hẹn (Create Appointment) | AC-01, AC-06 | AC-11.2 | Chặn ngày giờ quá khứ, ngoài giờ làm việc, ngày nghỉ/đủ slot và chặn đặt trùng 2 lịch trong cùng ngày cho một xe. |
| UC-12 | Xem lịch hẹn (View Appointment) | AC-01 | AC-12.1 | Khách hàng xem danh sách và chi tiết các lịch hẹn cá nhân theo phạm vi sở hữu. |
| UC-13 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | AC-13.1 | Cho phép khách hàng tự dời lịch hẹn khi ở trạng thái Chờ xác nhận với khung giờ hợp lệ. |
| UC-13 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | AC-13.2 | Chặn khách hàng tự dời lịch khi lịch đã được Lễ tân xác nhận hoặc dời trùng ngày xe đã có lịch khác. |
| UC-14 | Hủy lịch hẹn (Cancel Appointment) | AC-01 | AC-14.1 | Cho phép khách hàng hủy lịch hẹn ở trạng thái Chờ xác nhận kèm lý do hủy (>= 3 ký tự) và chặn hủy khi đã xác nhận/đến xưởng. |
| UC-15 | Theo dõi tiến độ sửa chữa (Track Repair Progress) | AC-01, AC-06 | AC-15.1 | Khách hàng theo dõi tiến độ sửa chữa theo thời gian thực (8 giai đoạn, đa xe, biên bản tiếp nhận, báo giá, kết quả kiểm tra chất lượng) trên Cổng Khách hàng. |
| UC-15 | Theo dõi tiến độ sửa chữa (Track Repair Progress) | AC-01, AC-06 | AC-15.2 | Nhận thông báo thời gian thực (In-App / Email) về thay đổi tiến độ/lịch hẹn/hóa đơn và bảo vệ cô lập chỉ xem phiếu thuộc sở hữu cá nhân. |
| UC-16 | Xem hóa đơn (View Invoice) | AC-01, AC-08 | AC-16.1 | Khách hàng xem danh sách hóa đơn cá nhân, chi tiết hóa đơn (Zero-Tax) và tải tệp PDF hóa đơn/biên lai. |
| UC-16 | Xem hóa đơn (View Invoice) | AC-01, AC-08 | AC-16.2 | Chặn khách hàng xem hoặc thanh toán hóa đơn của khách hàng khác (403) và hiển thị trạng thái rỗng khi chưa có hóa đơn. |
| UC-17 | Đặt lịch hẹn (Create Appointment) | AC-01 | AC-17.1 | Lễ tân tạo lịch hẹn tại quầy/qua điện thoại (tìm khách, chọn/thêm nhanh xe) và xác nhận lịch Chờ xác nhận -> Đã xác nhận. |
| UC-17 | Đặt lịch hẹn (Create Appointment) | AC-01 | AC-17.2 | Chặn trùng lịch trong ngày, ngoài khung giờ xưởng, và chặn xác nhận lịch đã hủy/đã đến. |
| UC-18 | Xem lịch hẹn (View Appointment) | AC-01 | AC-18.1 | Lễ tân xem lịch hẹn toàn xưởng theo chế độ Ngày/Tuần/Tháng, tìm kiếm theo biển số/tên khách/trạng thái và xem chi tiết thẻ lịch. |
| UC-19 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | AC-19.1 | Lễ tân hỗ trợ dời lịch hẹn (kể cả lịch Đã xác nhận), kiểm tra chống trùng ngày và chặn dời lịch đã đến xưởng/đã hủy. |
| UC-20 | Hủy lịch hẹn (Cancel Appointment) | AC-01 | AC-20.1 | Lễ tân hủy lịch hẹn kèm lý do bắt buộc và chặn hủy lịch đã đến xưởng hoặc đã hủy trước đó. |
| UC-21 | Tiếp nhận xe (Receive Vehicle) | AC-01, AC-06 | AC-21.1 | Lễ tân tiếp nhận xe từ lịch hẹn Đã xác nhận, khách vãng lai (tạo nhanh khách/xe) hoặc xe cứu hộ (bắt buộc đơn vị bàn giao) vào Hàng đợi tiếp nhận. |
| UC-21 | Tiếp nhận xe (Receive Vehicle) | AC-01, AC-06 | AC-21.2 | Chặn tiếp nhận trùng vào hàng đợi, chặn tiếp nhận lịch Chờ xác nhận/Đã hủy và cho phép hủy phiếu tiếp nhận khi chưa tạo lệnh sửa chữa. |
| UC-22 | Thêm hồ sơ khách hàng (Create Customer Profile) | AC-01 | AC-22.1 | Lễ tân tạo hồ sơ khách hàng mới tại quầy (cho phép không nhập email, hỗ trợ thêm 1 hoặc nhiều xe) với dữ liệu hợp lệ. |
| UC-22 | Thêm hồ sơ khách hàng (Create Customer Profile) | AC-01 | AC-22.2 | Chặn tạo mới khi trùng SĐT, email hoặc biển số xe trong hệ thống. |
| UC-23 | Xem hồ sơ khách hàng (View Customer Profile) | AC-01 | AC-23.1 | Lễ tân tra cứu danh sách khách hàng phân trang, tìm kiếm tức thì theo tên/SĐT/biển số, xem chi tiết/lịch sử và xuất tệp Excel. |
| UC-24 | Cập nhật hồ sơ khách hàng (Update Customer Profile) | AC-01 | AC-24.1 | Lễ tân cập nhật thông tin liên lạc, thêm/sửa phương tiện của khách hàng hiện có và chặn trùng SĐT/email/biển số. |
| UC-25 | Xóa hồ sơ khách hàng (Delete Customer Profile) | AC-01 | AC-25.1 | Cho phép vô hiệu hóa (xóa mềm) và khôi phục khách hàng không vướng dịch vụ dở dang; hỗ trợ xóa cứng theo quyền Admin khi không có ràng buộc. |
| UC-25 | Xóa hồ sơ khách hàng (Delete Customer Profile) | AC-01 | AC-25.2 | Chặn vô hiệu hóa khách hàng đang có Phiếu công việc mở, Hóa đơn chưa thanh toán hoặc Lịch hẹn chưa hoàn tất. |
| UC-26 | Xem phiếu công việc (View Work Order) | AC-01 | AC-26.1 | Nhân viên nội bộ (SA/Quầy/Quản lý/Admin) xem danh sách phân trang, lọc trạng thái/tìm kiếm và xem chi tiết Phiếu công việc với payload tối ưu. |
| UC-26 | Xem phiếu công việc (View Work Order) | AC-01 | AC-26.2 | Chỉ cho phép vai trò nội bộ có quyền truy cập; chặn tài khoản Khách hàng truy cập API phiếu công việc nội bộ. |
| UC-27 | Xử lý hóa đơn (Process Invoice) | AC-01, AC-04, AC-06, AC-08 | AC-27.1 | Thu ngân xem hàng đợi thanh toán, khởi tạo hóa đơn nháp đối soát đúng số lượng phụ tùng thực dùng + đơn giá báo giá duyệt (Zero-Tax), áp dụng chiết khấu hợp lệ kèm lý do. |
| UC-27 | Xử lý hóa đơn (Process Invoice) | AC-01, AC-04, AC-06, AC-08 | AC-27.2 | Chặn tạo hóa đơn khi chưa đạt QC hoặc tạo trùng; phát hành hóa đơn (khóa bất biến, đồng bộ Cổng Khách hàng), hủy hóa đơn chưa thanh toán kèm lý do và xuất PDF. |
| UC-28 | Xử lý thanh toán (Process Payment) | AC-01, AC-06 | AC-28.1 | Ghi nhận thanh toán tiền mặt (tính tiền thối, chặn thiếu tiền), thẻ POS (mã tham chiếu), thanh toán từng phần và chuyển khoản VietQR / SePay IPN. |
| UC-28 | Xử lý thanh toán (Process Payment) | AC-01, AC-06 | AC-28.2 | Khi hóa đơn thanh toán đủ 100%, tự động kích hoạt xác nhận tài chính mở khóa Cổng bàn giao xe và chặn hủy hóa đơn đã thanh toán. |
| UC-29 | Tạo phiếu công việc | AC-01, AC-06 | AC-29.1 | Cố vấn dịch vụ xem hàng đợi tiếp nhận và khởi tạo Phiếu công việc từ phiếu tiếp nhận hợp lệ (chặn tạo trùng khi xe đang có phiếu mở). |
| UC-29 | Tạo phiếu công việc | AC-01, AC-06 | AC-29.2 | Điều khiển luồng bắt đầu thi công khi báo giá đã duyệt, chỉnh sửa nhanh thông tin khách/xe trên phiếu và kiểm soát chuyển trạng thái máy trạng thái. |
| UC-30 | Ghi nhận tình trạng xe | AC-01, AC-06 | AC-30.1 | Ghi nhận & xác nhận thông tin tiếp nhận xe ban đầu (ODO > 0, mức nhiên liệu, ngoại thất, triệu chứng, đồ đạc, ảnh hiện trường). |
| UC-30 | Ghi nhận tình trạng xe | AC-01, AC-06 | AC-30.2 | Chặn thiếu ODO/tình trạng ngoại thất, cho phép hủy nhập dở và khóa chỉnh sửa tiếp nhận sau khi báo giá đã duyệt. |
| UC-31 | Thêm và cập nhật hạng mục dịch vụ | AC-01, AC-04 | AC-31.1 | Thêm/cập nhật hạng mục dịch vụ chuẩn vào phiếu công việc với đơn giá chính xác theo 3 mô hình (FIXED, VEHICLE_SIZE, LABOUR_PARTS) và đồng bộ giữa các tab. |
| UC-31 | Thêm và cập nhật hạng mục dịch vụ | AC-01, AC-04 | AC-31.2 | Cảnh báo hoặc ẩn dịch vụ đã tồn tại trong phiếu để chống thêm trùng lặp. |
| UC-32 | Xóa hạng mục dịch vụ | AC-01, AC-06 | AC-32.1 | Cho phép xóa hạng mục dịch vụ và công việc phụ thuộc khi chưa duyệt báo giá; khóa xóa khi báo giá đã duyệt hoặc đang thi công. |
| UC-33 | Kiểm tra xe | AC-02 | AC-33.1 | Khám xe trên sơ đồ 2D 4 góc nhìn, đánh dấu điểm lỗi kèm loại khuyết tật/mô tả/ảnh và tạo công việc trực tiếp (+ Tạo công việc). |
| UC-33 | Kiểm tra xe | AC-02 | AC-33.2 | Cho phép xóa điểm lỗi chưa gắn việc; chặn xóa điểm lỗi đã liên kết công việc đang thực hiện hoặc đã phân công KTV. |
| UC-34 | Lên kế hoạch công việc | AC-02, AC-06, AC-10 | AC-34.1 | Thêm/sửa/xóa công việc kỹ thuật thủ công và sử dụng AI gợi ý công việc (toàn phiếu hoặc từng hạng mục) có lọc trùng lặp, chống quá tải thợ và fallback khi Gemini lỗi. |
| UC-34 | Lên kế hoạch công việc | AC-02, AC-06, AC-10 | AC-34.2 | Khóa thêm/sửa/xóa công việc sau khi báo giá đã được duyệt hoặc công việc đang thi công/hoàn tất. |
| UC-35 | Khai báo nhân công | AC-02, AC-04 | AC-35.1 | Khai báo nhân công (phân công KTV, giờ công định mức, đơn giá giờ công) và tự động tính thành tiền nhân công vào kế hoạch. |
| UC-35 | Khai báo nhân công | AC-02, AC-04 | AC-35.2 | Chặn lưu khi giờ công định mức hoặc đơn giá nhân công <= 0 và khóa chỉnh sửa khi báo giá đã được duyệt. |
| UC-36 | Khai báo phụ tùng | AC-02, AC-03, AC-05 | AC-36.1 | Khai báo/điều chỉnh phụ tùng dự kiến cho công việc (kèm AI gợi ý phụ tùng phù hợp, hiển thị tồn khả dụng và cảnh báo thiếu kho khi vượt tồn). |
| UC-36 | Khai báo phụ tùng | AC-02, AC-03, AC-05 | AC-36.2 | Chặn số lượng <= 0, chặn xóa phụ tùng đã xuất kho, tự động giữ chỗ/xuất kho khi thi công và hoàn trả phụ tùng dư về kho khi hoàn thành. |
| UC-37 | Tạo báo giá | AC-04 | AC-37.1 | Tạo báo giá từ kế hoạch chi phí hiện tại với chính sách Zero-Tax (VAT 0%) và snapshot đơn giá cố định. |
| UC-37 | Tạo báo giá | AC-04 | AC-37.2 | Chặn tạo báo giá 0đ (không có hạng mục chi phí đối với phiếu thường) và chống tạo báo giá trùng khi kế hoạch chưa đổi. |
| UC-38 | Xem báo giá | AC-04, AC-08 | AC-38.1 | Xem chi tiết bảng chiết tính báo giá và lịch sử các phiên bản báo giá (trên Cổng Nội bộ và Khách hàng, hỗ trợ tải PDF). |
| UC-38 | Xem báo giá | AC-04, AC-08 | AC-38.2 | Chỉ hiển thị báo giá đã gửi/được duyệt cho khách hàng, ẩn báo giá nháp. |
| UC-39 | Cập nhật báo giá | AC-04 | AC-39.1 | Cập nhật chiết khấu (VNĐ/%) kèm lý do giải trình trong giới hạn <= Subtotal (0%–100%) và khóa cập nhật sau khi báo giá đã duyệt. |
| UC-40 | Duyệt báo giá | AC-03, AC-04, AC-06 | AC-40.1 | Gửi báo giá cho khách hàng và ghi nhận phê duyệt báo giá (trực tuyến hoặc SA duyệt theo ủy quyền) kèm tự động giữ chỗ tồn kho phụ tùng. |
| UC-40 | Duyệt báo giá | AC-03, AC-04, AC-06 | AC-40.2 | Ghi nhận từ chối báo giá kèm lý do (quay về lập kế hoạch hoặc xuất trả xe sớm giải phóng giữ chỗ) và chặn duyệt lặp lại. |
| UC-41 | Hủy báo giá | AC-04, AC-06 | AC-41.1 | Hủy báo giá đang ở trạng thái Bản nháp / Chờ duyệt để quay lại chỉnh sửa kế hoạch sửa chữa. |
| UC-41 | Hủy báo giá | AC-04, AC-06 | AC-41.2 | Chặn hủy báo giá đã ở trạng thái Đã duyệt (APPROVED). |
| UC-42 | Kiểm định chất lượng | AC-06 | AC-42.1 | Chặn nghiệm thu QC khi công việc chưa hoàn thành; đánh giá QC ĐẠT mở khóa nút Gửi yêu cầu lập hóa đơn. |
| UC-42 | Kiểm định chất lượng | AC-06 | AC-42.2 | Đánh giá QC LỖI (bắt buộc mô tả lỗi) tự động sinh công việc Sửa lại (Rework, chống sinh trùng lặp) và khóa thanh toán. |
| UC-43 | Bàn giao xe | AC-06, AC-08 | AC-43.1 | Kiểm soát Release Gate (đủ việc xong, QC Đạt, đã thanh toán đủ), ODO xuất xưởng >= ODO tiếp nhận và lưu chữ ký số khách hàng khi bàn giao. |
| UC-43 | Bàn giao xe | AC-06, AC-08 | AC-43.2 | Hỗ trợ xuất trả xe sớm (giải phóng giữ chỗ kho) và đóng hồ sơ vĩnh viễn sau bàn giao (khóa bất biến chỉ đọc). |
| UC-44 | Theo dõi hoạt động xưởng (Monitor Workshop) | AC-06, AC-10 | AC-44.1 | Hiển thị Bảng điều hành và Dashboard theo vai trò (Quản lý, Cố vấn, Lễ tân, Quản trị viên, Khách hàng) đúng số liệu thời gian thực và lọc trạng thái/kỳ. |
| UC-44 | Theo dõi hoạt động xưởng (Monitor Workshop) | AC-06, AC-10 | AC-44.2 | Cảnh báo công việc quá hạn thời gian định mức, xe chờ lâu, tồn kho thấp và bảo vệ cách ly dữ liệu theo quyền vai trò. |
| UC-45 | Thêm danh mục phụ tùng (Create Part Category) | AC-05 | AC-45.1 | Tạo mới danh mục phụ tùng vào Master Data và chặn trùng mã nhóm danh mục trong kho. |
| UC-46 | Xem danh mục phụ tùng (View Part Category) | AC-05 | AC-46.1 | Tra cứu, tìm kiếm, lọc trạng thái và xem danh sách danh mục phụ tùng trong kho (hiển thị trạng thái rỗng khi không khớp). |
| UC-46 | Xem danh mục phụ tùng (View Part Category) | AC-05 | AC-46.2 | Lọc ẩn các phụ tùng thuộc danh mục Ngừng hoạt động khỏi lựa chọn của Cố vấn dịch vụ trên Phiếu công việc. |
| UC-47 | Cập nhật danh mục phụ tùng (Update Part Category) | AC-05 | AC-47.1 | Cập nhật thông tin danh mục phụ tùng hiện có trong kho. |
| UC-48 | Xóa danh mục phụ tùng (Delete Part Category) | AC-05 | AC-48.1 | Tạm ngừng/kích hoạt lại hoặc xóa danh mục phụ tùng rỗng; chặn xóa danh mục đang chứa mặt hàng phụ tùng con. |
| UC-49 | Thêm phụ tùng (Create Inventory Item) | AC-05 | AC-49.1 | Khai báo mã phụ tùng theo hãng mới (tự cấp mã duy nhất, tồn & giá vốn ban đầu = 0, mức cảnh báo an toàn >= 0) và chặn giá bán <= 0. |
| UC-50 | Xem phụ tùng (View Inventory Item) | AC-03, AC-05 | AC-50.1 | Tra cứu phụ tùng theo mã/tên/hãng, lọc phụ tùng dưới mức cảnh báo an toàn, xem tồn khả dụng (On-hand - Reserved) và Thẻ kho chi tiết. |
| UC-50 | Xem phụ tùng (View Inventory Item) | AC-03, AC-05 | AC-50.2 | Nghiêm cấm chỉnh sửa trực tiếp số lượng tồn kho trên giao diện nếu không thông qua chứng từ hợp lệ. |
| UC-51 | Cập nhật phụ tùng (Update Inventory Item) | AC-05 | AC-51.1 | Cập nhật thông tin mã phụ tùng (giá bán > 0, mức cảnh báo an toàn, thông số) và lưu thông tin liên kết danh mục/thương hiệu. |
| UC-52 | Ngừng kinh doanh/Xóa phụ tùng (Delete/Deactivate Inventory Item) | AC-05 | AC-52.1 | Xóa hoàn toàn phụ tùng chưa phát sinh giao dịch nhập/xuất; ngừng kinh doanh (chặn xóa cứng) phụ tùng đã có giao dịch để bảo toàn lịch sử. |
| UC-53 | Nhập kho (Receive Inventory) | AC-05, AC-10 | AC-53.1 | Lưu bản nháp phiếu nhập kho để kiểm đếm trước khi ghi sổ; cảnh báo trực quan khi đơn giá nhập >= giá bán niêm yết và chặn số lượng/đơn giá <= 0 hoặc phiếu rỗng. |
| UC-53 | Nhập kho (Receive Inventory) | AC-05, AC-10 | AC-53.2 | Xác nhận ghi sổ tăng tồn thực tế & tính lại giá vốn bình quân di động (Moving WAC); hỗ trợ hủy phiếu đã ghi sổ kèm lý do hoàn tác tồn kho & giá vốn. |
| UC-54 | Xem báo cáo vận hành (View Operational Report) | AC-05, AC-07 | AC-54.1 | Xem 5 mục báo cáo vận hành (Tổng quan, Tài chính, Điều hành xưởng, Tồn kho, Chất lượng), lọc khoảng ngày GMT+7, kiểm tra quyền & che PII khi export. |
| UC-54 | Xem báo cáo vận hành (View Operational Report) | AC-05, AC-07 | AC-54.2 | Xuất tệp Excel/CSV tồn kho và phụ tùng xuất ròng (an toàn chống CSV injection, giới hạn dòng, hàng đợi export bất đồng bộ). |
| UC-87 | Thêm nhà cung cấp | AC-05 | AC-87.1 | Tạo mới nhà cung cấp (mã tự sinh hoặc nhập tay duy nhất, bắt buộc tên, chặn trùng mã số thuế khác null) ở trạng thái Đang hợp tác. |
| UC-88 | Xem nhà cung cấp | AC-05 | AC-88.1 | Tra cứu, tìm kiếm, lọc trạng thái hợp tác và xem chi tiết thống kê số phiếu nhập, tổng giá trị đã nhập của từng nhà cung cấp. |
| UC-89 | Cập nhật nhà cung cấp | AC-05 | AC-89.1 | Cập nhật thông tin liên hệ, mã số thuế, địa chỉ của nhà cung cấp hiện có và chặn trùng mã NCC hoặc mã số thuế với NCC khác. |
| UC-90 | Xóa nhà cung cấp | AC-05 | AC-90.1 | Xóa vĩnh viễn nhà cung cấp chưa phát sinh phiếu nhập kho; chặn xóa vĩnh viễn khi đã có phiếu liên kết và hỗ trợ chuyển đổi Ngừng hợp tác / Đang hợp tác. |
| UC-55 | Thêm tài khoản (Create Account) | AC-01, AC-10 | AC-55.1 | Quản trị viên tạo mới tài khoản nội bộ, gán vai trò, hash mật khẩu bcrypt (>= 6 ký tự) và kiểm tra tính hợp lệ email/SĐT. |
| UC-55 | Thêm tài khoản (Create Account) | AC-01, AC-10 | AC-55.2 | Chặn trùng email/SĐT và bỏ trống trường bắt buộc. |
| UC-56 | Xem tài khoản (View Account) | AC-01, AC-10 | AC-56.1 | Tra cứu, tìm kiếm, lọc danh sách tài khoản theo vai trò/trạng thái, xem chi tiết và quản trị ma trận vai trò/quyền (RBAC). |
| UC-57 | Cập nhật tài khoản (Update Account) | AC-01, AC-10 | AC-57.1 | Cập nhật thông tin/vai trò tài khoản, đặt lại mật khẩu tạm thời (>= 6 ký tự) cho nhân viên. |
| UC-57 | Cập nhật tài khoản (Update Account) | AC-01, AC-10 | AC-57.2 | Cấu hình thông tin xưởng, giao diện, lịch làm việc/nghỉ giữa ca/giới hạn slot đặt lịch và chế độ bảo trì liên thông 2 cổng. |
| UC-58 | Xóa tài khoản (Delete Account) | AC-01, AC-10 | AC-58.1 | Vô hiệu hóa (ghi Redis thu hồi phiên) và kích hoạt lại tài khoản nhân viên; chặn khóa tài khoản ADMIN hoặc tự khóa chính mình. |
| UC-59 | Thêm nhân viên (Create Employee) | AC-01 | AC-59.1 | Tạo hồ sơ nhân viên xưởng, gắn kỹ năng chuyên môn cho vai trò kỹ thuật (KTV/Detailer/QC) và liên kết tài khoản chưa gán. |
| UC-59 | Thêm nhân viên (Create Employee) | AC-01 | AC-59.2 | Chặn liên kết tài khoản đã gán cho nhân viên khác. |
| UC-60 | Xem nhân viên (View Employee) | AC-01 | AC-60.1 | Xem danh sách, lọc theo chức danh/trạng thái, xem chi tiết hồ sơ + kỹ năng nhân viên và lọc KTV đang hoạt động cho điều phối. |
| UC-61 | Cập nhật nhân viên (Update Employee) | AC-01 | AC-61.1 | Cập nhật chức danh, kỹ năng chuyên môn (tự dọn kỹ năng khi đổi sang vai trò phi kỹ thuật) và thông tin nhân viên. |
| UC-62 | Xóa nhân viên (Delete Employee) | AC-01 | AC-62.1 | Vô hiệu hóa và kích hoạt lại hồ sơ nhân viên; chặn vô hiệu hóa KTV/SA đang có công việc hoặc phiếu công việc mở. |
| UC-63 | Thêm dịch vụ (Create Service) | AC-04 | AC-63.1 | Tạo dịch vụ mới hỗ trợ cả 3 mô hình giá (FIXED bội số 1000 >= 1000, VEHICLE_SIZE 4 cỡ xe, LABOUR_PARTS) và thời hạn bảo hành theo tháng. |
| UC-63 | Thêm dịch vụ (Create Service) | AC-04 | AC-63.2 | Chặn đơn giá <= 0, số thập phân hoặc không tròn nghìn đồng. |
| UC-64 | Xem dịch vụ (View Service) | AC-04 | AC-64.1 | Xem danh sách, tìm kiếm, lọc theo nhóm dịch vụ/trạng thái kích hoạt và lọc dịch vụ đang mở cho Cố vấn/Khách hàng. |
| UC-65 | Cập nhật dịch vụ (Update Service) | AC-04 | AC-65.1 | Cập nhật thông tin, bảng giá phân khúc xe, thời hạn bảo hành và bật/tắt trạng thái kinh doanh của dịch vụ. |
| UC-66 | Xóa dịch vụ (Delete Service) | AC-04 | AC-66.1 | Xóa vĩnh viễn dịch vụ chưa phát sinh giao dịch; chặn xóa cứng và chuyển sang Ngừng cung cấp nếu đã có trong lịch hẹn/tiếp nhận/phiếu công việc. |
| UC-67 | Thêm danh mục dịch vụ (Create Service Category) | AC-04 | AC-67.1 | Tạo mới nhóm danh mục dịch vụ và kiểm tra bắt buộc nhập tên nhóm. |
| UC-68 | Xem danh mục dịch vụ (View Service Category) | AC-04 | AC-68.1 | Xem danh sách nhóm danh mục dịch vụ kèm số lượng dịch vụ con và tìm kiếm/phân trang. |
| UC-69 | Cập nhật danh mục dịch vụ (Update Service Category) | AC-04 | AC-69.1 | Cập nhật tên, mô tả, trạng thái và thứ tự hiển thị của nhóm danh mục dịch vụ. |
| UC-70 | Xóa danh mục dịch vụ (Delete Service Category) | AC-04 | AC-70.1 | Xóa vĩnh viễn nhóm danh mục dịch vụ rỗng; chặn xóa cứng và chuyển sang Vô hiệu hóa khi còn dịch vụ con phụ thuộc. |
| UC-71 | Thêm loại công việc (Create Job Type) | AC-02, AC-04 | AC-71.1 | Tạo mới loại công việc kỹ thuật chuẩn và chặn trùng tên loại công việc. |
| UC-72 | Xem loại công việc (View Job Type) | AC-02, AC-04 | AC-72.1 | Xem danh sách, tìm kiếm, phân trang và lọc loại công việc đang hoạt động khi lập kế hoạch. |
| UC-73 | Cập nhật loại công việc (Update Job Type) | AC-02, AC-04 | AC-73.1 | Cập nhật tên, mô tả và bật/tắt trạng thái hoạt động của loại công việc. |
| UC-74 | Xóa loại công việc (Delete Job Type) | AC-02, AC-04 | AC-74.1 | Xóa vĩnh viễn loại công việc chưa tham chiếu; chặn xóa khi đang được dùng trong JobTemplate, Job hoặc JobLabour. |
| UC-75 | Thêm danh mục chung (Create System Catalog) | AC-04 | AC-75.1 | Tạo mới danh mục chung (UoM, Thương hiệu, Lý do hủy/điều chỉnh...) chặn trùng tên trong cùng nhóm nhưng cho phép trùng tên khác nhóm. |
| UC-76 | Xem danh mục chung (View System Catalog) | AC-04 | AC-76.1 | Xem danh sách danh mục chung theo bộ lọc loại danh mục, tìm kiếm và bộ đếm theo từng nhóm. |
| UC-77 | Cập nhật danh mục chung (Update System Catalog) | AC-04 | AC-77.1 | Cập nhật tên, mô tả, trạng thái, thứ tự hiển thị (khóa đổi loại danh mục khi sửa) và bật/tắt trạng thái danh mục chung. |
| UC-78 | Xóa danh mục chung (Delete System Catalog) | AC-04 | AC-78.1 | Xóa vĩnh viễn danh mục chung chưa tham chiếu; chặn xóa khi còn liên kết với danh mục hoặc mặt hàng phụ tùng. |
| UC-79 | Gửi email nhắc hẹn tự động (Auto Reminder) | AC-09 | AC-79.1 | Tiến trình nền tự động quét lịch hẹn diễn ra trong 24 giờ tới, gửi email nhắc hẹn HTML và bỏ qua an toàn khi không có lịch hoặc khách thiếu email. |
| UC-80 | Xem lịch sử sửa chữa (View Repair History) | AC-08 | AC-80.1 | Khách hàng xem lịch sử sửa chữa trọn đời & Sổ bảo dưỡng điện tử 4 phần cho các phiếu đã đóng hồ sơ, kèm xem chi tiết và tải chứng từ. |
| UC-81 | Tra cứu thông tin bảo hành | AC-07 | AC-81.1 | Khách hàng & nhân viên tra cứu thời hạn bảo hành theo tháng (2 trạng thái Còn hạn / Quá hạn, lọc loại/trạng thái) và kiểm soát quyền sở hữu xe. |
| UC-82 | Đặt lịch hẹn bảo hành | AC-07 | AC-82.1 | Khách hàng đặt lịch hẹn bảo hành trực tuyến cho hạng mục còn hạn (cho phép kèm dịch vụ tính phí và tự chọn ngày khả dụng gần nhất), chặn hạng mục quá hạn hoặc thiếu mô tả sự cố. |
| UC-83 | Tiếp nhận bảo hành | AC-07 | AC-83.1 | Lễ tân tiếp nhận xe bảo hành (theo lịch hẹn hoặc vãng lai), đối chiếu phiếu dịch vụ gốc còn hạn theo tháng và chặn khi toàn bộ hạng mục đã quá hạn. |
| UC-84 | Tạo phiếu công việc bảo hành | AC-07 | AC-84.1 | Cố vấn tạo phiếu công việc bảo hành liên kết phiếu gốc, lập báo giá bảo hành 0 đồng và duyệt giữ chỗ kho phụ tùng. |
| UC-84 | Tạo phiếu công việc bảo hành | AC-07 | AC-84.2 | Hỗ trợ phiếu kết hợp (MIXED) giữ nguyên 0đ cho hạng mục bảo hành và tính đúng giá hạng mục ngoài bảo hành; cảnh báo thiếu kho khi tồn = 0. |
| UC-85 | Xử lý hóa đơn bảo hành | AC-07 | AC-85.1 | Thu ngân phát hành hóa đơn bảo hành 0 đồng tự động hoàn tất thanh toán (Financial Cleared) mở khóa bàn giao xe; giữ nguyên Chờ thanh toán nếu có phát sinh phí > 0đ. |
| UC-86 | Tương tác Trợ lý AI Chatbot | AC-09, AC-10 | AC-86.1 | Khách vãng lai & Khách hàng tương tác Trợ lý AI Chatbot đa ngữ cảnh (tư vấn triệu chứng, bảng giá, quy trình 8 bước, cảnh báo khẩn cấp, đặt lịch nhanh, chuyển phiên khi login). |
| UC-86 | Tương tác Trợ lý AI Chatbot | AC-09, AC-10 | AC-86.2 | Đảm bảo an toàn chống Prompt Injection/IDOR/XSS, giới hạn tần suất (15/30 req/phút), SSE streaming và Zero-500 fallback khi Gemini lỗi. |
| NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | AC-NFR.1 | Đảm bảo hạ tầng AWS CDK (VPC, RDS, S3, ECR/OIDC, Compute, DNS, Observability) và cấu hình cảnh báo vận hành. |
| NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | AC-NFR.2 | Đảm bảo Nhật ký hệ thống (Audit Log) bất biến append-only, che giấu mật khẩu/token/PII và chống CSV injection khi xuất file. |
| NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | AC-NFR.3 | Đảm bảo cổng kiểm tra sức khỏe (/health/live, /health/ready), lưu trữ S3, gửi mail SES và phân giải Multi-Origin CORS. |

---

## 3. PHÂN TÍCH ĐỘ PHỦ & KHOẢNG TRỐNG KIỂM THỬ (COVERAGE GAPS)

1. **Tổng quan độ phủ (`91` mục gồm `90` Use Cases + `NFR-SYS`; `91/91` mục đạt 100% cả Manual & Auto):**
   - Toàn bộ **91/91 mục** (`UC-01` → `UC-90` và `NFR-SYS`) đã có đầy đủ cả kịch bản kiểm thử Thủ công (`TC-*`) lẫn Tự động (`AT-*`); đã bổ sung `TC-MGR-43`, `TC-MGR-44` cho `UC-88` (*Xem nhà cung cấp*).
2. **Đồng bộ kiểm thử thủ công theo `Test_Cases_V2.xlsx` (2026-12-12):**
   - Toàn bộ 9 tệp Markdown trong `docs/testing/manual/` đã đồng bộ khớp `345` kịch bản từ [`Test_Cases_V2.xlsx`](./manual/Test_Cases_V2.xlsx); [`TC_Manual_Expansion_Cases.md`](./manual/TC_Manual_Expansion_Cases.md) ghi nhận `14` kịch bản bổ sung lưu hành (`TC-MGR-43..50`, `TC-ADM-50..59`, `TC-INT-20`, `TC-CUS-38`, `TC-BIL-31`).
3. **Đồng bộ kiểm thử tự động & gỡ bỏ Báo cáo Bảo hành (`UC-86`) (2026-12-12):**
   - Đã gỡ bỏ hoàn toàn các ca kiểm thử của chức năng **Xem báo cáo Bảo hành (`UC-86`)**: `warranty-report.spec.ts` (`AT-UT-350..361`), `AT-UT-329..330` trong `operational-reports-v2.spec.ts` và `AT-API-150` trong `reports-api.spec.ts`.
   - Đã bổ sung `AT-FE-CUST-029`, `AT-FE-CUST-030` (`UC-82`) vào [`customer.unit.test.ts`](../../src/frontend/apps/customer-web/tests/unit/customer.unit.test.ts) cho logic tự động chọn ngày khả dụng gần nhất khi đặt lịch bảo hành.
   - **Quy mô hiện hành:** `79` file / `913` khai báo `AT-*` (trong đó `706` ca `Nghiệp vụ / Truy vết` được ánh xạ tại Mục 1 theo Phương án 1, và `207` ca `Hàm phụ / Coverage` duy trì trong CI để đo Code Coverage). Kết quả chạy xác minh ngày `2026-12-12`: Frontend Customer Unit `30/30` pass, Frontend Internal Unit `12/12` pass, Infra `6/6` pass, Playwright E2E `98/98` pass lần chạy T4, Backend `npm test` `780/782` pass với 2 ca pre-existing fail tại `inventory-management.spec.ts` `AT-UT-317`, `AT-UT-318`. Chi tiết tại [`AUTOMATED_TEST_CASES.md`](./automatic/AUTOMATED_TEST_CASES.md) và [`testingReport.md`](./testingReport.md).
