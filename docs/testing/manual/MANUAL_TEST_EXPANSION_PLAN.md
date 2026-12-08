# KẾ HOẠCH BỔ SUNG TEST CASE THỦ CÔNG (MANUAL TEST EXPANSION PLAN)
## DỰ ÁN: HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Ngày lập:** 2026-12-08  
> **Cơ sở lập kế hoạch:** Khoảng trống độ phủ trong [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) (Mục 3) và các Tiêu chí Chấp nhận bổ sung trong [`ACCEPTANCE_CRITERIA.md`](../ACCEPTANCE_CRITERIA.md)  
> **Bộ dữ liệu đích:** [`Test_Cases_V2.xlsx`](../Test_Cases_V2.xlsx)

---

## 1. MỤC TIÊU BỔ SUNG

Theo phân tích tại Mục 3 của [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md), hiện có **8 Use Case** đang có Automated Test Case nhưng **chưa có kịch bản kiểm thử thủ công (`TC-*`) riêng** trong [`Test_Cases_V2.xlsx`](../Test_Cases_V2.xlsx):
- **Quản lý Kho (Manager):** `UC-46` (Xem danh mục phụ tùng)
- **Quản trị Hệ thống (Admin):** `UC-64` (Xem dịch vụ), `UC-68` (Xem danh mục dịch vụ), `UC-72` (Xem loại công việc), `UC-76` (Xem danh mục chung), `UC-78` (Xóa danh mục chung)
- **Hệ thống tự động (Background Job):** `UC-79` (Gửi email nhắc hẹn tự động trước 24 giờ)
- **Quản lý Bảo hành (Manager / Admin):** `UC-86` (Xem báo cáo bảo hành)

Ngoài ra, cần bổ sung kịch bản kiểm chứng cho các **Acceptance Criteria mới được tách/bổ sung** (`AC-08.2`, `AC-16.2`, `AC-84.2`, `AC-NFR.2`) để đảm bảo độ phủ UI/UX thủ công đạt **88/88** Use Case & nhóm NFR.

---

## 2. TỔNG HỢP KẾ HOẠCH BỔ SUNG THEO SHEET (`18` KỊCH BẢN MỚI ĐỀ XUẤT)

| Sheet đích trong `Test_Cases_V2.xlsx` | Dải ID hiện tại | Dải ID bổ sung đề xuất | Số lượng thêm | Use Case được lấp khoảng trống |
| :--- | :---: | :---: | :---: | :--- |
| `TC_Manager_Process` | `TC-MGR-01..51` | `TC-MGR-52` → `TC-MGR-53` | `2` | `UC-46` |
| `TC_Admin` | `TC-ADM-01..50` | `TC-ADM-51` → `TC-ADM-60` | `10` | `UC-64`, `UC-68`, `UC-72`, `UC-76`, `UC-78` |
| `TC_Appointment_Intake` | `TC-APT-01..31` | `TC-APT-32` → `TC-APT-33` | `2` | `UC-79` |
| `TC_Warranty` | `TC-WAR-01..22` | `TC-WAR-23` → `TC-WAR-26` | `4` | `UC-86` |
| **Tổng cộng** | **`334` TCs** | **`+18` TCs** | **`18`** | **Lấp 100% 8 UC thiếu Manual TC** |

---

## 3. DANH MỤC CHI TIẾT 18 MANUAL TEST CASES CẦN BỔ SUNG

### 3.1. Sheet `TC_Manager_Process` — Lấp khoảng trống `UC-46`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Tiền điều kiện & Dữ liệu mẫu | Kết quả kỳ vọng (Expected Result) | Kỹ thuật / Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-MGR-52` | `UC-46` (`AC-46.1`) | Quản lý Kho / Danh mục phụ tùng | Quản lý tìm kiếm, lọc trạng thái và xem danh sách Danh mục phụ tùng trong kho | Có >= 5 danh mục (`Đang hoạt động` & `Ngừng hoạt động`). Tìm theo từ khóa `'Lọc'`. | Bảng hiển thị đúng danh mục khớp từ khóa/trạng thái; khi không có kết quả hiển thị trạng thái rỗng rõ ràng. | Tìm kiếm & Lọc / Trung bình |
| `TC-MGR-53` | `UC-46` (`AC-46.2`) | Quản lý Kho / Danh mục phụ tùng | Lọc ẩn phụ tùng thuộc Danh mục đã `Ngừng hoạt động` khi Cố vấn chọn phụ tùng cho công việc | Danh mục `'Phụ kiện trang trí'` đang `Ngừng hoạt động` có 2 mã phụ tùng con. Cố vấn mở chọn phụ tùng trên Phiếu công việc. | Danh sách phụ tùng khả dụng cho Cố vấn không hiển thị các mã thuộc danh mục `Ngừng hoạt động`, nhưng vẫn giữ trong báo cáo lịch sử kho của Quản lý. | Quy tắc nghiệp vụ / Cao |

### 3.2. Sheet `TC_Admin` — Lấp khoảng trống `UC-64, UC-68, UC-72, UC-76, UC-78`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Tiền điều kiện & Dữ liệu mẫu | Kết quả kỳ vọng (Expected Result) | Kỹ thuật / Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-ADM-51` | `UC-64` (`AC-64.1`, `AC-64.2`) | Quản trị / Dữ liệu gốc Dịch vụ | Quản trị viên tìm kiếm, lọc danh sách Dịch vụ theo nhóm dịch vụ, trạng thái và phân trang | Hệ thống có >= 12 dịch vụ thuộc nhiều nhóm (`Bảo dưỡng`, `Sửa chữa`) ở cả 2 trạng thái. | Hiển thị đúng bảng dịch vụ theo bộ lọc kết hợp & phân trang; khi từ khóa không khớp hiển thị trạng thái rỗng và nút xóa bộ lọc. | Tìm kiếm & Lọc / Trung bình |
| `TC-ADM-52` | `UC-64` (`AC-64.2`) | Quản trị / Dữ liệu gốc Dịch vụ | Dịch vụ đã tắt kích hoạt (`Ngừng cung cấp`) không xuất hiện trong danh sách đặt lịch của Khách hàng và Cố vấn | Dịch vụ `'Vệ sinh khoang máy'` đang ở trạng thái `Ngừng cung cấp`. | Khách hàng trên Cổng Khách hàng và Cố vấn khi thêm dịch vụ vào Phiếu công việc không nhìn thấy dịch vụ này. | Quy tắc nghiệp vụ / Cao |
| `TC-ADM-53` | `UC-68` (`AC-68.1`) | Quản trị / Danh mục Dịch vụ | Quản trị viên xem danh sách Nhóm danh mục dịch vụ, tìm kiếm theo tên và kiểm tra số lượng dịch vụ con | Có >= 3 nhóm danh mục, mỗi nhóm có số dịch vụ trực thuộc khác nhau (`0`, `3`, `5`). | Danh sách hiển thị đúng tên, mô tả, thứ tự, trạng thái và cột đếm số lượng dịch vụ con khớp thực tế; lọc tìm kiếm chính xác. | Phân vùng tương đương / Trung bình |
| `TC-ADM-54` | `UC-72` (`AC-72.1`) | Quản trị / Loại công việc | Quản trị viên tìm kiếm, phân trang danh sách Loại công việc và lọc Loại công việc đang hoạt động khi lập kế hoạch | Có >= 12 loại công việc gồm cả `Đang hoạt động` và `Tạm ngưng`. | Tìm kiếm, lọc trạng thái và chuyển trang hoạt động chính xác; chỉ các loại công việc `Đang hoạt động` xuất hiện trong dropdown lập kế hoạch công việc. | Tìm kiếm & Lọc / Trung bình |
| `TC-ADM-55` | `UC-76` (`AC-76.1`) | Quản trị / Danh mục chung | Quản trị viên xem danh sách Danh mục chung và lọc nhanh bằng các thẻ đếm theo loại (`Đơn vị tính`, `Thương hiệu`, `Lý do hủy`, `Lý do điều chỉnh`, `Điều khoản`) | Danh mục chung đã có dữ liệu ở đủ các loại cấu hình. | Các thẻ thống kê hiển thị đúng số lượng từng loại; nhấp vào thẻ hoặc dropdown lọc đồng bộ danh sách tương ứng. | Tìm kiếm & Lọc / Trung bình |
| `TC-ADM-56` | `UC-76` (`AC-76.1`) | Quản trị / Danh mục chung | Kiểm tra trạng thái rỗng khi tìm kiếm từ khóa không tồn tại trong Danh mục chung | Đang ở màn hình Danh mục chung, nhập từ khóa `'XYZ_KHONG_CO'`. | Hiển thị thông báo không tìm thấy dữ liệu phù hợp, không gây lỗi trang. | Phân vùng tương đương (Biên) / Thấp |
| `TC-ADM-57` | `UC-78` (`AC-78.1`) | Quản trị / Danh mục chung | Quản trị viên xóa vĩnh viễn mục Danh mục chung chưa từng được tham chiếu ở kho hoặc phiếu | Tạo mới mục Danh mục chung `'Hộp nhựa'` chưa gán cho danh mục/phụ tùng nào. Nhấn Xóa và xác nhận. | Mục `'Hộp nhựa'` bị xóa khỏi danh sách và CSDL, hiển thị thông báo xóa thành công. | Phân vùng tương đương (Hợp lệ) / Cao |
| `TC-ADM-58` | `UC-78` (`AC-78.1`) | Quản trị / Danh mục chung | Hệ thống chặn xóa mục Danh mục chung đang được Danh mục phụ tùng hoặc Mặt hàng phụ tùng tham chiếu | Mục Thương hiệu `'Bosch'` đang gắn với mặt hàng `'Thảm lót sàn (bộ)'`. Nhấn Xóa và xác nhận. | Hệ thống từ chối xóa, giữ nguyên bản ghi và hiển thị thông báo rõ nguyên nhân đang được tham chiếu. | Quy tắc nghiệp vụ / Cao |
| `TC-ADM-59` | `UC-57` (`AC-57.2`) | Quản trị / Cấu hình đặt lịch | Quản trị viên cấu hình khung giờ nghỉ giữa ca và giới hạn số xe mỗi khung giờ, kiểm chứng phản ánh lên Cổng Khách hàng | Đặt giờ nghỉ trưa `12:00 - 13:00` và giới hạn `2 xe/slot` cho khung `09:00`. | Cổng Khách hàng ẩn/khóa khung giờ nghỉ trưa và khóa slot `09:00` ngay khi đủ `2` lịch hẹn hợp lệ. | Quy tắc nghiệp vụ / Cao |
| `TC-ADM-60` | `NFR-SYS` (`AC-NFR.2`) | Quản trị / Nhật ký & Giám sát | Kiểm tra Nhật ký hệ thống ghi nhận đầy đủ thao tác nhạy cảm (đăng nhập sai, khóa tài khoản, đổi quyền) và không lộ mật khẩu | Thực hiện đăng nhập sai mật khẩu và cập nhật vai trò 1 tài khoản, sau đó mở Nhật ký hệ thống. | Nhật ký ghi nhận đúng actor, hành động, đối tượng, thời gian; mật khẩu/token được che giấu hoàn toàn và xuất CSV không lỗi công thức. | Bảo mật & Nghiệp vụ / Cao |

### 3.3. Sheet `TC_Appointment_Intake` — Lấp khoảng trống `UC-79`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Tiền điều kiện & Dữ liệu mẫu | Kết quả kỳ vọng (Expected Result) | Kỹ thuật / Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-APT-32` | `UC-79` (`AC-79.1`) | Hệ thống tự động / Nhắc lịch hẹn | Tiến trình nhắc lịch hẹn tự động gửi email nhắc khách hàng trước giờ hẹn khoảng 24 giờ | Có lịch hẹn trạng thái `Đã xác nhận` diễn ra sau `24 giờ` thuộc tài khoản khách hàng có email hợp lệ. | Khách hàng nhận được email nhắc hẹn HTML đúng biển số xe, ngày giờ hẹn, địa chỉ trung tâm; cờ đã nhắc được cập nhật để không gửi lặp lại. | Quy tắc nghiệp vụ / Cao |
| `TC-APT-33` | `UC-79` (`AC-79.1`) | Hệ thống tự động / Nhắc lịch hẹn | Tiến trình nhắc lịch hẹn bỏ qua an toàn khi lịch đã hủy, ngoài cửa sổ 24 giờ hoặc khách hàng không có email | Có 1 lịch `Đã hủy` trong 24h tới và 1 lịch `Đã xác nhận` của khách vãng lai chưa có email. | Không gửi email cho lịch `Đã hủy`; lịch thiếu email được bỏ qua an toàn không làm gián đoạn việc gửi cho các khách hàng khác. | Ngoại lệ / Trung bình |

### 3.4. Sheet `TC_Warranty` — Lấp khoảng trống `UC-86`

| Test ID | UC & AC mục tiêu | Module | Kịch bản kiểm thử (Test Scenario) | Tiền điều kiện & Dữ liệu mẫu | Kết quả kỳ vọng (Expected Result) | Kỹ thuật / Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-WAR-23` | `UC-86` (`AC-86.1`) | Bảo hành / Báo cáo quản trị | Quản lý dịch vụ xem Báo cáo Bảo hành và lọc thống kê theo khoảng thời gian (`Từ ngày` – `Đến ngày`) | Có dữ liệu phiếu công việc bảo hành đã xuất phụ tùng trong tháng. Đăng nhập vai trò `Quản lý dịch vụ`. | Hiển thị đầy đủ các chỉ số: tỷ lệ bảo hành (%), tổng số lệnh bảo hành, tổng chi phí vốn phụ tùng bảo hành (tính theo giá vốn MWA), biểu đồ nhóm lỗi và danh sách KTV phiếu gốc. | Phân vùng tương đương / Cao |
| `TC-WAR-24` | `UC-86` (`AC-86.1`) | Bảo hành / Báo cáo quản trị | Kiểm tra chặn khoảng thời gian không hợp lệ (`Từ ngày > Đến ngày`) trên màn hình Báo cáo Bảo hành | Đang ở màn hình Báo cáo Bảo hành, chọn `Từ ngày = 20/12/2026`, `Đến ngày = 01/12/2026`. | Hệ thống hiển thị thông báo lỗi ngày không hợp lệ và không thực hiện truy vấn sai lệch. | Giá trị biên (Không hợp lệ) / Trung bình |
| `TC-WAR-25` | `UC-86` (`AC-86.1`) | Bảo hành / Báo cáo quản trị | Kiểm tra phân quyền truy cập mật Báo cáo Bảo hành (chặn Lễ tân, Cố vấn dịch vụ, Khách hàng) | Đăng nhập bằng tài khoản `Cố vấn dịch vụ` hoặc `Lễ tân` và thử điều hướng vào mục/URL Báo cáo Bảo hành. | Giao diện ẩn menu Báo cáo Bảo hành; nếu truy cập trực tiếp URL sẽ bị chặn quyền (`403`) và không lộ số liệu chi phí vốn bảo hành. | Phân quyền (RBAC) / Cao |
| `TC-WAR-26` | `UC-86` (`AC-86.1`) | Bảo hành / Báo cáo quản trị | Kiểm tra xuất/tải dữ liệu Báo cáo Bảo hành và đối chiếu phiếu hỗn hợp (`MIXED`) | Xưởng có 1 phiếu hỗn hợp (`MIXED`) gồm hạng mục bảo hành 0đ và hạng mục tính phí. Xem báo cáo bảo hành. | Báo cáo chỉ tính chi phí vốn MWA cho các công việc/phụ tùng có gắn cờ bảo hành (`0đ`), không cộng nhầm chi phí hạng mục tính phí thông thường. | Quy tắc nghiệp vụ / Cao |

---

## 4. LỘ TRÌNH THỰC HIỆN ĐỀ XUẤT

1. **Bước 1 (Ưu tiên cao):** Thực hiện chạy & bổ sung trước **10** kịch bản nhóm Quản lý & Bảo hành + Ngoại lệ cốt lõi (`TC-MGR-52..53`, `TC-ADM-52, 57, 58, 59, 60`, `TC-WAR-23..26`).
2. **Bước 2 (Ưu tiên trung bình):** Thực hiện chạy & bổ sung **8** kịch bản tra cứu/lọc còn lại (`TC-ADM-51, 53, 54, 55, 56`, `TC-APT-32, 33`).
3. **Bước 3:** Cập nhật trực tiếp 18 dòng mới vào [`Test_Cases_V2.xlsx`](../Test_Cases_V2.xlsx) (nâng tổng lên **352** kịch bản thủ công) và cập nhật lại [`TRACEABILITY_MATRIX.md`](../TRACEABILITY_MATRIX.md) trước khi chốt **Báo cáo độ phủ**.

