# KẾ HOẠCH BỔ SUNG TEST CASE THỦ CÔNG (MANUAL TEST EXPANSION PLAN)
## DỰ ÁN: HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Ngày lập:** 2026-12-08  
> **Ngày hoàn tất & rà soát:** 2026-12-12  
> **Cơ sở lập kế hoạch:** Khoảng trống độ phủ trong [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) và các Tiêu chí Chấp nhận bổ sung trong [`ACCEPTANCE_CRITERIA.md`](../ACCEPTANCE_CRITERIA.md)  
> **Tệp tổng hợp kết quả:** [`TC_Manual_Expansion_Cases.md`](./TC_Manual_Expansion_Cases.md) (**Đã đồng bộ `14/14` kịch bản bổ sung lưu hành vào cả 5 tệp TC `.md` lẫn [`Test_Cases_V2.xlsx`](./Test_Cases_V2.xlsx); tổng bộ thủ công đạt `345` kịch bản, đạt `91/91` UC/NFR**)

---

## 1. MỤC TIÊU BỔ SUNG

Theo phân tích khoảng trống độ phủ từ [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md), cần bổ sung kịch bản kiểm thử thủ công (`TC-*`) cho các Use Case chưa có test case giao diện riêng (`UC-64`, `UC-68`, `UC-72`, `UC-76`, `UC-78`, `UC-79`, `UC-88`) và các tiêu chí chấp nhận tách mới (`AC-08.2`, `AC-16.2`, `AC-NFR.2`).

**Kết quả rà soát đối chiếu [`Test_Cases_V2.xlsx`](./Test_Cases_V2.xlsx) (2026-12-12):**
- Giữ lại & bổ sung **14 kịch bản cốt lõi** không trùng lặp: `TC-MGR-43`, `TC-MGR-44` (`UC-88`), `TC-ADM-50` → `TC-ADM-58`, `TC-INT-20`, `TC-CUS-38`, `TC-BIL-31`.
- Loại bỏ **9 kịch bản dư thừa hoặc thuộc tính năng đã bỏ**:
  - `TC-MGR-52`, `TC-MGR-53` (`UC-46`): đã được bao phủ bởi `TC-MGR-41`, `TC-MGR-42` trong `TC_Manager_Process`.
  - `TC-ADM-59` đề xuất ban đầu (`UC-57` cấu hình slot/giờ nghỉ): đã được bao phủ bởi `TC-INT-19`; kịch bản Nhật ký hệ thống (`NFR-SYS` / `AC-NFR.2`, thay đề xuất `TC-ADM-60`) mang mã **`TC-ADM-58`** sau khi đánh lại số thứ tự liên tục.
  - `TC-APT-33` (`UC-79` ngoại lệ gửi mail): tinh gọn gộp kiểm tra qua `TC-INT-20`.
  - `TC-WAR-25..29`: đã loại bỏ do chức năng Xem báo cáo Bảo hành bị gỡ bỏ khỏi phạm vi hệ thống và phiếu bảo hành kết hợp (`AC-84.2`) đã được bao phủ bởi `TC-WAR-11`, `TC-WAR-12`.

---

## 2. TỔNG HỢP PHÂN BỔ BỔ SUNG THEO FILE / SHEET (`14` KỊCH BẢN GIỮ LẠI & BỔ SUNG)

| Tệp `.md` / Sheet đích | Dải ID bổ sung giữ lại | Số lượng giữ lại | Tổng số trong tệp/sheet | Use Case & AC được bổ sung |
| :--- | :---: | :---: | :---: | :--- |
| `TC_Manager_Process.md` (`TC_Manager_Process`) | `TC-MGR-43` → `TC-MGR-44` | `2` | `44` | `UC-88` (`AC-88.1`) |
| `TC_Admin_Process.md` (`TC_Admin`) | `TC-ADM-50` → `TC-ADM-58` | `9` | `58` | `UC-64`, `UC-68`, `UC-72`, `UC-76`, `UC-78`, `NFR-SYS` (`AC-NFR.2`) |
| `TC_Appointment_Intake_Process.md` (`TC_Appointment_Intake`) | `TC-INT-20` | `1` | `49` | `UC-79` (`AC-79.1`) |
| `TC_Customer_Profile_Process.md` (`TC_Profile`) | `TC-CUS-38` | `1` | `38` | `UC-08` (`AC-08.2`) |
| `TC_Billing_Invoice_Process.md` (`TC_Billing_Invoice_Process`) | `TC-BIL-31` | `1` | `31` | `UC-16` (`AC-16.2`) |
| **Tổng cộng (toàn bộ 9 tệp/sheets)** | **`14` mã bổ sung** | **`14`** | **`345` TCs** | **Đồng bộ 100% với [`Test_Cases_V2.xlsx`](./Test_Cases_V2.xlsx) (`91/91` UC/NFR)** |

---

## 3. DANH MỤC 14 MANUAL TEST CASES BỔ SUNG LƯU HÀNH

### 3.0. Sheet `TC_Manager_Process` — Lấp khoảng trống `UC-88`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Trạng thái (`2026-12-12`) | Kỹ thuật |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-MGR-43` | `UC-88` (`AC-88.1`) | Quản lý Đối tác / Nhà cung cấp | Quản lý xem danh sách Nhà cung cấp và mở xem thông tin chi tiết kèm thống kê nhập kho | `Pass` | Phân vùng tương đương (Hợp lệ) |
| `TC-MGR-44` | `UC-88` (`AC-88.1`) | Quản lý Đối tác / Nhà cung cấp | Quản lý tìm kiếm và lọc danh sách Nhà cung cấp theo từ khóa và trạng thái hợp tác | `Pass` | Tìm kiếm & Lọc |

### 3.1. Sheet `TC_Admin` — Lấp khoảng trống `UC-64, UC-68, UC-72, UC-76, UC-78` & `NFR-SYS`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Trạng thái (`2026-12-09`) | Kỹ thuật |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-ADM-50` | `UC-64` (`AC-64.1`) | Quản trị / Dữ liệu gốc Dịch vụ | Quản trị viên tìm kiếm, lọc danh sách Dịch vụ theo nhóm dịch vụ, trạng thái và phân trang | `Pass` | Tìm kiếm & Lọc |
| `TC-ADM-51` | `UC-64` (`AC-64.1`) | Quản trị / Dữ liệu gốc Dịch vụ | Dịch vụ ở trạng thái Ngừng cung cấp bị ẩn khỏi danh sách đặt lịch của Khách hàng và thêm dịch vụ của Cố vấn | `Pass` | Quy tắc nghiệp vụ |
| `TC-ADM-52` | `UC-68` (`AC-68.1`) | Quản trị / Danh mục Dịch vụ | Quản trị viên xem danh sách Nhóm danh mục dịch vụ, tìm kiếm theo tên và đối chiếu số lượng dịch vụ con | `Pass` | Phân vùng tương đương (Hợp lệ) |
| `TC-ADM-53` | `UC-72` (`AC-72.1`) | Quản trị / Loại công việc | Quản trị viên tìm kiếm, phân trang danh sách Loại công việc và chỉ hiển thị loại Đang hoạt động khi lập kế hoạch | `Pass` | Tìm kiếm & Lọc |
| `TC-ADM-54` | `UC-76` (`AC-76.1`) | Quản trị / Danh mục chung | Quản trị viên xem danh sách Danh mục chung và lọc nhanh bằng thẻ đếm theo từng nhóm phân loại | `Fail` | Tìm kiếm & Lọc |
| `TC-ADM-55` | `UC-76` (`AC-76.1`) | Quản trị / Danh mục chung | Kiểm tra hiển thị trạng thái rỗng an toàn khi tìm kiếm từ khóa không tồn tại trong Danh mục chung | `Pass` | Phân tích giá trị biên (Không hợp lệ) |
| `TC-ADM-56` | `UC-78` (`AC-78.1`) | Quản trị / Danh mục chung | Quản trị viên xóa vĩnh viễn mục Danh mục chung chưa từng được tham chiếu trong kho hoặc phiếu | `Pass` | Phân vùng tương đương (Hợp lệ) |
| `TC-ADM-57` | `UC-78` (`AC-78.1`) | Quản trị / Danh mục chung | Hệ thống chặn xóa mục Danh mục chung đang được Danh mục phụ tùng hoặc Mặt hàng phụ tùng tham chiếu | `Pass` | Quy tắc nghiệp vụ |
| `TC-ADM-58` | `NFR-SYS` (`AC-NFR.2`) | Quản trị / Nhật ký & Giám sát | Kiểm tra Nhật ký hệ thống ghi nhận thao tác nhạy cảm, che giấu mật khẩu/dữ liệu mật và xuất CSV an toàn | `Fail` | Bảo mật & Nghiệp vụ |

### 3.2. Sheet `TC_Appointment_Intake` — Lấp khoảng trống `UC-79`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Trạng thái (`2026-12-09`) | Kỹ thuật |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-INT-20` | `UC-79` (`AC-79.1`) | Hệ thống tự động / Nhắc lịch hẹn | Tiến trình nhắc lịch hẹn tự động gửi hộp thư điện tử nhắc khách hàng trước giờ hẹn khoảng 24 giờ và không gửi lặp lại | `Pass` | Quy tắc nghiệp vụ |

### 3.3. Sheet `TC_Profile` & `TC_Billing_Invoice_Process` — Bổ sung `AC-08.2`, `AC-16.2`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Trạng thái (`2026-12-09`) | Kỹ thuật |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-CUS-38` | `UC-08` (`AC-08.2`) | Quản lý xe / Khách hàng | Khách hàng chưa có phương tiện mở mục 'Xe của tôi' thấy trạng thái rỗng kèm nút '+ Thêm xe ngay' và không lẫn xe người khác | `Pass` | Phân tích giá trị biên & Cô lập dữ liệu |
| `TC-BIL-31` | `UC-16` (`AC-16.2`) | Hóa đơn / Cổng Khách hàng | Khách hàng chưa có hóa đơn thấy trạng thái rỗng và bị chặn khi cố mở xem hoặc thanh toán hóa đơn của khách hàng khác | `Pass` | Phân quyền & Giá trị biên |
