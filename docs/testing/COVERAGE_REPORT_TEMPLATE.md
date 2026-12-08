# BÁO CÁO ĐỘ PHỦ KIỂM THỬ (TEST COVERAGE REPORT)
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Phiên bản báo cáo:** `[v1.0]`  
> **Ngày lập báo cáo:** `[YYYY-MM-DD]`  
> **Phạm vi đánh giá:** Toàn hệ thống (`UC-01` → `UC-87` + `NFR-SYS`, `AC-01` → `AC-10`)  
> **Tài liệu đối chiếu:**
> - Đặc tả yêu cầu & Use Case: [`Requirement v3.md`](../requirements/Requirement%20v3.md), [`UseCase V2.md`](../requirements/UseCase%20V2.md)
> - Bộ Tiêu chí Chấp nhận: [`ACCEPTANCE_CRITERIA.md`](./ACCEPTANCE_CRITERIA.md)
> - Ma trận truy vết: [`TRACEABILITY_MATRIX.md`](./TRACEABILITY_MATRIX.md)
> - Dữ liệu kiểm thử thủ công: [`Test_Cases_V2.xlsx`](./Test_Cases_V2.xlsx)
> - Dữ liệu kiểm thử tự động: [`AUTOMATED_TEST_CASES.md`](./automatic/AUTOMATED_TEST_CASES.md)

---

## 1. TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

| Chỉ số độ phủ / Chất lượng | Mục tiêu | Thực tế đạt được | Đánh giá |
| :--- | :---: | :---: | :---: |
| **Độ phủ Use Case (ít nhất 1 Test Case)** | `100%` (`88/88`) | `[XX / 88] ([XX]%)` | `[Đạt / Chưa đạt]` |
| **Độ phủ Use Case (đủ cả Manual + Automated)** | `>= 95%` | `[XX / 88] ([XX]%)` | `[Đạt / Cần bổ sung]` |
| **Độ phủ Acceptance Criteria chi tiết (`AC-XX.Y`)** | `100%` | `[XXX / YYY] ([XX]%)` | `[Đạt / Chưa đạt]` |
| **Độ phủ Tiêu chí Nghiệm thu Hệ thống (`AC-01` → `AC-10`)** | `10/10` | `[X / 10]` | `[Đạt / Chưa đạt]` |
| **Tỷ lệ Pass — Kiểm thử Thủ công (`Test_Cases_V2.xlsx`)** | `>= 95%` | `[Pass] / [Total] ([XX]%)` | `[Đạt / Cần xử lý Fail]` |
| **Tỷ lệ Pass — Kiểm thử Tự động (5 bộ test)** | `100%` | `[Pass] / [Total] ([XX]%)` | `[Đạt / Cần đồng bộ]` |
| **Số lỗi nghiêm trọng / Blocker còn mở (`ISSUE`)** | `0` | `[X]` | `[Đạt / Có rủi ro]` |

> **Nhận xét tổng quan:** `[Tóm tắt 2–4 câu về mức độ sẵn sàng phát hành/nghiệm thu, điểm mạnh và các điểm còn cần hoàn thiện trước khi chốt báo cáo cuối cùng.]`

---

## 2. ĐỘ PHỦ THEO TIÊU CHÍ NGHIỆM THU HỆ THỐNG (`AC-01` → `AC-10`)

| Mã AC | Tiêu chí nghiệm thu cốt lõi (`Requirement v3.md`) | Các Use Case liên quan | Số TC Thủ công | Số TC Tự động | Trạng thái kiểm chứng | Ghi chú |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| **AC-01** | Luồng E2E trọn vẹn (Đặt lịch → Tiếp nhận → Khám xe → Báo giá → Thi công → QC → Hóa đơn → Bàn giao → Đóng hồ sơ) | `UC-01..UC-32`, `UC-43`, `UC-55..UC-62` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-02** | Khám xe 2D tạo `Finding` và liên kết `Finding` → `Job` → `Part` | `UC-33..UC-36`, `UC-71..UC-74` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-03** | Kiểm soát tồn kho khả dụng (`On-hand - Reserved`), giữ chỗ và không xuất âm | `UC-36`, `UC-40`, `UC-50` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-04** | Định giá 3 mô hình, chính sách thuế 0% (`Zero-Tax`) & đóng băng đơn giá duyệt | `UC-27`, `UC-31`, `UC-35`, `UC-37..UC-41`, `UC-63..UC-78` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-05** | Nhập kho (Nháp/Ghi sổ/Hủy) tính giá vốn bình quân di động & xuất/trả theo `Job` | `UC-36`, `UC-45..UC-54` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-06** | Các cổng kiểm soát quy trình (Check-in, Quotation, StartWork, QC, Financial, Release, Closure) | `UC-11`, `UC-15`, `UC-21`, `UC-27..UC-30`, `UC-32`, `UC-34`, `UC-40..UC-44` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-07** | Phân hệ Bảo hành theo tháng (`Còn hạn` / `Quá hạn`), báo giá/hóa đơn 0đ & báo cáo vốn bảo hành | `UC-54`, `UC-81..UC-86` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-08** | Sổ bảo dưỡng điện tử 4 phần, lịch sử sửa chữa & xuất PDF Hóa đơn / Biên bản bàn giao | `UC-16`, `UC-27`, `UC-38`, `UC-43`, `UC-80` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-09** | Background Job nhắc hẹn trước 24 giờ & Trợ lý AI Chatbot hỗ trợ Guest/Customer | `UC-01`, `UC-79`, `UC-87` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |
| **AC-10** | Bộ kiểm thử tự động (Unit, FE Unit, Infra, Integration, E2E) chạy độc lập & an toàn hệ thống | `UC-03`, `UC-34`, `UC-44`, `UC-53`, `UC-55..UC-58`, `UC-87`, `NFR-SYS` | `[ ]` | `[ ]` | `[Đạt / Chưa đạt]` | `[...]` |

---

## 3. ĐỘ PHỦ THEO PHÂN HỆ & NHÓM USE CASE (`UC-01` → `UC-87` & `NFR-SYS`)

| STT | Phân hệ / Vai trò | Phạm vi UC | Tổng UC | UC có Manual | UC có Auto | Manual TC (`Pass/Fail/Pending`) | Auto TC (`UT / FE / INFRA / API / E2E`) | Tỷ lệ phủ (%) |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Xác thực & Hồ sơ Khách hàng | `UC-01` → `UC-10`, `UC-80` | `11` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 2 | Đặt lịch & Tiếp nhận xe (Khách / Quầy) | `UC-11` → `UC-25`, `UC-79` | `16` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 3 | Phiếu công việc, Khám xe, Báo giá, QC & Bàn giao | `UC-26`, `UC-29` → `UC-43` | `16` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 4 | Hóa đơn & Thanh toán (Thu ngân) | `UC-27`, `UC-28` | `2` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 5 | Điều hành xưởng, Kho phụ tùng & Báo cáo | `UC-44` → `UC-54` | `11` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 6 | Quản trị hệ thống & Dữ liệu gốc (Admin) | `UC-55` → `UC-78` | `24` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 7 | Quản lý Bảo hành sau sửa chữa | `UC-81` → `UC-86` | `6` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 8 | Trợ lý AI Chatbot | `UC-87` | `1` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| 9 | Hạ tầng, Giám sát & An ninh nền tảng | `NFR-SYS` | `1` | `[ ]` | `[ ]` | `[ / / ]` | `[ / / / / ]` | `[XX%]` |
| **Tổng** | | **`UC-01..UC-87` + `NFR-SYS`** | **`88`** | **`[ ]`** | **`[ ]`** | **`[ / / ]`** | **`[ / / / / ]`** | **`[XX%]`** |

---

## 4. KẾT QUẢ THỰC THI KIỂM THỬ TỰ ĐỘNG & ĐỘ PHỦ MÃ NGUỒN

### 4.1. Kết quả theo 5 bộ kiểm thử tự động

| Tầng kiểm thử | Công cụ | Lệnh thực thi | Số file | Số kịch bản | Pass | Fail | Skipped / Not Run | Thời gian chạy |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Backend Unit | Vitest | `cd src/backend && npm run test:unit` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ s]` |
| Frontend Unit | Node Test Runner | `cd src/frontend && npm run test:unit` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ms]` |
| Infrastructure Unit | Vitest + AWS CDK | `cd infra && npm test` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ s]` |
| Backend Integration / API | Vitest + Supertest | `cd src/backend && npm run test:integration` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ s]` |
| Frontend E2E | Playwright Chromium | `cd src/frontend && npm run test:e2e` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ s]` |
| **Tổng cộng** | | | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]`** |

### 4.2. Chỉ số Code Coverage (nếu chạy `npx vitest run --coverage`)

| Phạm vi mã nguồn | Statements (%) | Branches (%) | Functions (%) | Lines (%) | Ghi chú |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `src/backend/src/services/**` | `[ ]%` | `[ ]%` | `[ ]%` | `[ ]%` | `[Chạy npx vitest run --coverage để điền số thực tế]` |
| `src/backend/src/controllers/**` | `[ ]%` | `[ ]%` | `[ ]%` | `[ ]%` | `[...]` |
| `src/backend/src/middlewares/**` | `[ ]%` | `[ ]%` | `[ ]%` | `[ ]%` | `[...]` |
| `src/backend/src/utils/**` | `[ ]%` | `[ ]%` | `[ ]%` | `[ ]%` | `[...]` |

---

## 5. KẾT QUẢ THỰC THI KIỂM THỬ THỦ CÔNG (THEO `Test_Cases_V2.xlsx`)

| Sheet / Phân hệ | Tổng TC | Pass | Fail | Fixed | Not start | Tỷ lệ Pass / Đạt (%) | Lỗi / Vấn đề nổi bật |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `TC_Auth` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Profile` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Admin` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Appointment_Intake` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Advisor_WorkOrder` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Manager_Process` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Warranty` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Billing_Invoice_Process` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| `TC_Dashboard_Report` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]%` | `[...]` |
| **Tổng cộng** | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]`** | **`[ ]%`** | |

---

## 6. PHÂN TÍCH KHOẢNG TRỐNG ĐỘ PHỦ & RỦI RO TỒN ĐỌNG

1. **Use Case chưa có Automated Test Case:** `[Liệt kê từ TRACEABILITY_MATRIX.md & đối chiếu với MANUAL_TEST_EXPANSION_PLAN.md / AUTOMATED_TEST_EXPANSION_PLAN.md]`
2. **Use Case chưa có Manual Test Case:** `[Liệt kê từ TRACEABILITY_MATRIX.md]`
3. **Test case đang Fail / Lỗi tồn đọng (`ISSUE` & Backend Vitest Fails):**
   - `[Liệt kê từng mã TC/AT Fail, nguyên nhân, mức độ ảnh hưởng và kế hoạch khắc phục]`
4. **Rủi ro & Hạn chế phạm vi:**
   - `[Ví dụ: E2E dùng route mocking; Load/Performance & Penetration test nằm ngoài phạm vi MVP]`

---

## 7. KẾT LUẬN & XÁC NHẬN NGHIỆM THU

- **Kết luận mức độ sẵn sàng:** `[ĐẠT ĐIỀU KIỆN NGHIỆM THU / CẦN BỔ SUNG TRƯỚC NGHIỆM THU]`
- **Điều kiện cần hoàn tất trước khi chốt bản cuối:**
  1. `[...]`
  2. `[...]`
- **Người lập báo cáo:** `[Họ tên — Vai trò]` — Ngày `[YYYY-MM-DD]`
- **Người phê duyệt:** `[Họ tên — Vai trò]` — Ngày `[YYYY-MM-DD]`

