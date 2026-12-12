# TỔNG HỢP TIÊU CHÍ CHẤP NHẬN (ACCEPTANCE CRITERIA)
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

- **Ngày cập nhật:** 2026-12-12
- **Tài liệu tham chiếu:** [`Requirement v3.md`](../requirements/Requirement%20v3.md), [`UseCase V2.md`](../requirements/UseCase%20V2.md), [`TestPlan.md`](./TestPlan.md), [`TRACEABILITY_MATRIX.md`](./TRACEABILITY_MATRIX.md)
- **Quy mô:** **10** Tiêu chí Nghiệm thu Hệ thống (`AC-01` → `AC-10`) và **136** Tiêu chí Chấp nhận Chi tiết theo Use Case (`AC-01.1` → `AC-89.1` + `AC-NFR.1..3`).
- **Các tiêu chí rà soát (2026-12-12):** Đánh số lại liên tục `UC-01` → `UC-89` sau khi gỡ bỏ chức năng Xem báo cáo Bảo hành; Trợ lý AI Chatbot mang mã `UC-86` (`AC-86.1`, `AC-86.2`) và nhóm Quản lý Nhà cung cấp mang mã `UC-86` → `UC-89` (`AC-86.1` → `AC-89.1`) theo [`UseCase V2.md`](../requirements/UseCase%20V2.md).
- **Kiểm thử tự động:** Tham chiếu ma trận [`TRACEABILITY_MATRIX.md`](./TRACEABILITY_MATRIX.md) và danh mục [`AUTOMATED_TEST_CASES.md`](./automatic/AUTOMATED_TEST_CASES.md). Tại `2026-12-12`, toàn hệ thống có **913** khai báo `AT-*` trên **79** file (trong đó **706** ca `Nghiệp vụ / Truy vết` được ánh xạ vào bảng truy vết Use Case theo Phương án 1 để tránh nhiễu bởi hàm phụ, và **207** ca `Hàm phụ / Coverage` được duy trì trong CI để đo Code Coverage; nhóm Nhà cung cấp `UC-87..UC-90` hiện sử dụng nhãn kế thừa `UC-50`/`UC-51` trong source code).

---

## 1. TIÊU CHÍ NGHIỆM THU CẤP HỆ THỐNG (`AC-01` → `AC-10`)

| Mã AC Hệ thống | Nội dung Tiêu chí Nghiệm thu Cốt lõi | Nhóm Use Case trực thuộc |
| :---: | :--- | :--- |
| **AC-01** | Luồng E2E trọn vẹn từ Đặt hẹn / Tiếp nhận xe -> Khám xe chẩn đoán -> Báo giá & Phê duyệt -> Thi công & Nghiệm thu QC -> Quyết toán hóa đơn Zero-Tax -> Bàn giao xe xuất xưởng -> Đóng hồ sơ Work Order. | `UC-01..UC-32, UC-43, UC-55..UC-62` |
| **AC-02** | Khám xe trực quan trên sơ đồ 2D mô phỏng và tạo Điểm lỗi phát hiện (Finding); liên kết đa chiều linh hoạt giữa Finding -> Công việc (Job) -> Phụ tùng. | `UC-33..UC-36, UC-71..UC-74` |
| **AC-03** | Duy trì tính toàn vẹn chuỗi truy vết Finding -> Job -> Part; kiểm soát tồn kho khả dụng (On-hand - Reserved), giữ chỗ khi duyệt báo giá và không cho xuất âm kho. | `UC-36, UC-40, UC-50` |
| **AC-04** | Tính đúng đơn giá theo 3 mô hình định giá dịch vụ (FIXED, VEHICLE_SIZE, LABOUR_PARTS), thực thi chính sách Zero-Tax (GrandTotal = Subtotal - Discount) và khóa cứng snapshot đơn giá khi duyệt báo giá. | `UC-27, UC-31, UC-35, UC-37..UC-41, UC-63..UC-78` |
| **AC-05** | Nhập kho (Bản nháp / Ghi sổ / Hủy) cập nhật đúng tồn thực tế và tính lại giá vốn bình quân di động (Moving WAC); kiểm soát xuất/nhập trả phụ tùng theo định mức Job và quản lý Nhà cung cấp. | `UC-36, UC-45..UC-54, UC-87..UC-90` |
| **AC-06** | Hoạt động chính xác các cổng kiểm soát quy trình (Gates): Check-in Gate, Quotation Gate, Execution Gate, QC Gate, Financial Gate, Release Gate và Closure Gate. | `UC-11, UC-15, UC-21, UC-27..UC-30, UC-32, UC-34, UC-40..UC-44` |
| **AC-07** | Hoàn chỉnh Phân hệ Quản lý Bảo hành: tra cứu hạn theo tháng (Còn hạn / Quá hạn), đặt lịch/tiếp nhận bảo hành theo phiếu gốc, phiếu công việc & hóa đơn bảo hành 0đ hoặc kết hợp tính phí. | `UC-81..UC-85` |
| **AC-08** | Cung cấp Sổ bảo dưỡng điện tử 4 phần, tra cứu lịch sử sửa chữa trọn đời và hỗ trợ xuất/tải tệp PDF Biên bản bàn giao xe, Hóa đơn dịch vụ chuẩn. | `UC-16, UC-27, UC-38, UC-43, UC-80` |
| **AC-09** | Tích hợp tiến trình chạy ngầm (Background Job) tự động quét và gửi email nhắc hẹn trước 24 giờ (UC-79), kèm Trợ lý AI Chatbot hỗ trợ Khách vãng lai và Khách hàng (UC-86). | `UC-01, UC-79, UC-86` |
| **AC-10** | Hệ thống vượt qua bộ kiểm thử tự động (Backend Unit, Frontend Unit, AWS CDK Infra, Backend Integration, Playwright E2E) chạy độc lập không phát sinh chi phí ngoài và đảm bảo an toàn bảo mật/giám sát. | `UC-03, UC-34, UC-44, UC-53, UC-55..UC-58, UC-86, NFR-SYS` |

---

## 2. TIÊU CHÍ CHẤP NHẬN CHI TIẾT THEO USE CASE (136 TIÊU CHÍ)

### 2.1. Khách vãng lai & Khách hàng — Xác thực, Hồ sơ & Phương tiện (19 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-01.1` | UC-01 | Xem thông tin website | AC-01, AC-09 | Hiển thị trang chủ, giới thiệu xưởng, quy trình 8 bước và bản đồ chỉ đường. | Manual + Auto |
| `AC-01.2` | UC-01 | Xem thông tin website | AC-01, AC-09 | Tra cứu, tìm kiếm, lọc theo nhóm và phân trang danh sách dịch vụ cùng bảng giá tham khảo; hiển thị chế độ bảo trì nếu Admin bật. | Manual + Auto |
| `AC-02.1` | UC-02 | Đăng ký tài khoản (Register) | AC-01 | Đăng ký tài khoản khách hàng hợp lệ (họ tên, SĐT Việt Nam, email, mật khẩu >= 6 ký tự) và xác thực OTP 6 chữ số trong 5 phút. | Manual + Auto |
| `AC-02.2` | UC-02 | Đăng ký tài khoản (Register) | AC-01 | Chặn trùng email/SĐT, từ chối OTP sai/hết hạn và áp dụng giới hạn gửi lại mã 60 giây. | Manual + Auto |
| `AC-03.1` | UC-03 | Đăng nhập (Login) | AC-01, AC-10 | Đăng nhập bằng email/mật khẩu, cấp JWT Access/Refresh Token và điều hướng đúng Cổng Khách hàng hoặc Cổng Nội bộ theo vai trò. | Manual + Auto |
| `AC-03.2` | UC-03 | Đăng nhập (Login) | AC-01, AC-10 | Từ chối tài khoản sai mật khẩu/bị vô hiệu hóa, khóa tạm thời sau 5 lần sai (rate limit) và cô lập phiên giữa 2 cổng. | Manual + Auto |
| `AC-04.1` | UC-04 | Đăng xuất (Logout) | AC-01 | Đăng xuất hủy phiên làm việc (blacklist JWT / xóa refresh family), xóa dữ liệu phiên chat riêng tư và chặn quay lại trang bảo vệ. | Manual + Auto |
| `AC-05.1` | UC-05 | Khôi phục mật khẩu | AC-01 | Gửi OTP khôi phục mật khẩu cho email hợp lệ, xác minh OTP còn hạn 5 phút và cập nhật mật khẩu mới (>= 6 ký tự, khác mật khẩu cũ). | Manual + Auto |
| `AC-05.2` | UC-05 | Khôi phục mật khẩu | AC-01 | Vô hiệu hóa các token phiên cũ sau khi đổi mật khẩu và từ chối email chưa đăng ký hoặc OTP sai. | Manual + Auto |
| `AC-06.1` | UC-06 | Cập nhật hồ sơ cá nhân (Update Profile) | AC-01 | Khách hàng/nhân viên xem và cập nhật thông tin hồ sơ cá nhân (họ tên, SĐT, địa chỉ) đồng bộ DB. | Manual + Auto |
| `AC-06.2` | UC-06 | Cập nhật hồ sơ cá nhân (Update Profile) | AC-01 | Kiểm tra bắt buộc họ tên/SĐT hợp lệ, chặn trùng SĐT/email người khác và khóa đổi email tài khoản nội bộ. | Manual + Auto |
| `AC-07.1` | UC-07 | Thêm phương tiện (Create Vehicle) | AC-01 | Khách hàng thêm phương tiện mới hợp lệ (hãng, dòng, năm, kích thước xe, biển số) và gửi thông báo. | Manual + Auto |
| `AC-07.2` | UC-07 | Thêm phương tiện (Create Vehicle) | AC-01 | Chặn trùng biển số xe trên toàn hệ thống và kiểm tra đủ trường bắt buộc. | Manual + Auto |
| `AC-08.1` | UC-08 | Xem phương tiện (View Vehicle) | AC-01 | Hiển thị danh sách phương tiện thuộc sở hữu của khách hàng tại mục Xe của tôi và chi tiết từng xe. | Manual + Auto |
| `AC-08.2` | UC-08 | Xem phương tiện (View Vehicle) | AC-01 | Hiển thị trạng thái rỗng kèm nút gợi ý '+ Thêm xe ngay' khi chưa có xe và không lẫn xe của khách hàng khác. | Manual + Auto |
| `AC-09.1` | UC-09 | Cập nhật phương tiện (Update Vehicle) | AC-01 | Cập nhật thông tin phương tiện hiện có (hãng, dòng, năm, kích thước xe) với trường biển số được khóa cố định. | Manual + Auto |
| `AC-09.2` | UC-09 | Cập nhật phương tiện (Update Vehicle) | AC-01 | Hỗ trợ kích hoạt lại phương tiện đang ở trạng thái Tạm dừng về Hoạt động và giữ nguyên dữ liệu cũ nếu nhập sai. | Manual + Auto |
| `AC-10.1` | UC-10 | Xóa phương tiện (Delete Vehicle) | AC-01 | Cho phép xóa vĩnh viễn xe chưa phát sinh lịch sử dịch vụ hoặc vô hiệu hóa mềm khi có lịch hẹn cũ; chặn xóa xe đang có lịch hẹn/phiếu công việc mở. | Manual + Auto |
| `AC-80.1` | UC-80 | Xem lịch sử sửa chữa (View Repair History) | AC-08 | Khách hàng xem lịch sử sửa chữa trọn đời & Sổ bảo dưỡng điện tử 4 phần cho các phiếu đã đóng hồ sơ, kèm xem chi tiết và tải chứng từ. | Manual + Auto |

### 2.2. Đặt lịch hẹn & Tiếp nhận xe (Khách hàng & Lễ tân) (20 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-11.1` | UC-11 | Đặt lịch hẹn (Create Appointment) | AC-01, AC-06 | Khách hàng đặt lịch hẹn trực tuyến (chọn xe/thêm nhanh xe, chọn dịch vụ hoặc mô tả triệu chứng, ngày giờ hợp lệ 08:00–17:00). | Manual + Auto |
| `AC-11.2` | UC-11 | Đặt lịch hẹn (Create Appointment) | AC-01, AC-06 | Chặn ngày giờ quá khứ, ngoài giờ làm việc, ngày nghỉ/đủ slot và chặn đặt trùng 2 lịch trong cùng ngày cho một xe. | Manual + Auto |
| `AC-12.1` | UC-12 | Xem lịch hẹn (View Appointment) | AC-01 | Khách hàng xem danh sách và chi tiết các lịch hẹn cá nhân theo phạm vi sở hữu. | Manual + Auto |
| `AC-13.1` | UC-13 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | Cho phép khách hàng tự dời lịch hẹn khi ở trạng thái Chờ xác nhận với khung giờ hợp lệ. | Manual + Auto |
| `AC-13.2` | UC-13 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | Chặn khách hàng tự dời lịch khi lịch đã được Lễ tân xác nhận hoặc dời trùng ngày xe đã có lịch khác. | Manual + Auto |
| `AC-14.1` | UC-14 | Hủy lịch hẹn (Cancel Appointment) | AC-01 | Cho phép khách hàng hủy lịch hẹn ở trạng thái Chờ xác nhận kèm lý do hủy (>= 3 ký tự) và chặn hủy khi đã xác nhận/đến xưởng. | Manual + Auto |
| `AC-17.1` | UC-17 | Đặt lịch hẹn (Create Appointment) | AC-01 | Lễ tân tạo lịch hẹn tại quầy/qua điện thoại (tìm khách, chọn/thêm nhanh xe) và xác nhận lịch Chờ xác nhận -> Đã xác nhận. | Manual + Auto |
| `AC-17.2` | UC-17 | Đặt lịch hẹn (Create Appointment) | AC-01 | Chặn trùng lịch trong ngày, ngoài khung giờ xưởng, và chặn xác nhận lịch đã hủy/đã đến. | Manual + Auto |
| `AC-18.1` | UC-18 | Xem lịch hẹn (View Appointment) | AC-01 | Lễ tân xem lịch hẹn toàn xưởng theo chế độ Ngày/Tuần/Tháng, tìm kiếm theo biển số/tên khách/trạng thái và xem chi tiết thẻ lịch. | Manual + Auto |
| `AC-19.1` | UC-19 | Dời lịch hẹn (Reschedule Appointment) | AC-01 | Lễ tân hỗ trợ dời lịch hẹn (kể cả lịch Đã xác nhận), kiểm tra chống trùng ngày và chặn dời lịch đã đến xưởng/đã hủy. | Manual + Auto |
| `AC-20.1` | UC-20 | Hủy lịch hẹn (Cancel Appointment) | AC-01 | Lễ tân hủy lịch hẹn kèm lý do bắt buộc và chặn hủy lịch đã đến xưởng hoặc đã hủy trước đó. | Manual + Auto |
| `AC-21.1` | UC-21 | Tiếp nhận xe (Receive Vehicle) | AC-01, AC-06 | Lễ tân tiếp nhận xe từ lịch hẹn Đã xác nhận, khách vãng lai (tạo nhanh khách/xe) hoặc xe cứu hộ (bắt buộc đơn vị bàn giao) vào Hàng đợi tiếp nhận. | Manual + Auto |
| `AC-21.2` | UC-21 | Tiếp nhận xe (Receive Vehicle) | AC-01, AC-06 | Chặn tiếp nhận trùng vào hàng đợi, chặn tiếp nhận lịch Chờ xác nhận/Đã hủy và cho phép hủy phiếu tiếp nhận khi chưa tạo lệnh sửa chữa. | Manual + Auto |
| `AC-22.1` | UC-22 | Thêm hồ sơ khách hàng (Create Customer Profile) | AC-01 | Lễ tân tạo hồ sơ khách hàng mới tại quầy (cho phép không nhập email, hỗ trợ thêm 1 hoặc nhiều xe) với dữ liệu hợp lệ. | Manual + Auto |
| `AC-22.2` | UC-22 | Thêm hồ sơ khách hàng (Create Customer Profile) | AC-01 | Chặn tạo mới khi trùng SĐT, email hoặc biển số xe trong hệ thống. | Manual + Auto |
| `AC-23.1` | UC-23 | Xem hồ sơ khách hàng (View Customer Profile) | AC-01 | Lễ tân tra cứu danh sách khách hàng phân trang, tìm kiếm tức thì theo tên/SĐT/biển số, xem chi tiết/lịch sử và xuất tệp Excel. | Manual + Auto |
| `AC-24.1` | UC-24 | Cập nhật hồ sơ khách hàng (Update Customer Profile) | AC-01 | Lễ tân cập nhật thông tin liên lạc, thêm/sửa phương tiện của khách hàng hiện có và chặn trùng SĐT/email/biển số. | Manual + Auto |
| `AC-25.1` | UC-25 | Xóa hồ sơ khách hàng (Delete Customer Profile) | AC-01 | Cho phép vô hiệu hóa (xóa mềm) và khôi phục khách hàng không vướng dịch vụ dở dang; hỗ trợ xóa cứng theo quyền Admin khi không có ràng buộc. | Manual + Auto |
| `AC-25.2` | UC-25 | Xóa hồ sơ khách hàng (Delete Customer Profile) | AC-01 | Chặn vô hiệu hóa khách hàng đang có Phiếu công việc mở, Hóa đơn chưa thanh toán hoặc Lịch hẹn chưa hoàn tất. | Manual + Auto |
| `AC-79.1` | UC-79 | Gửi email nhắc hẹn tự động (Auto Reminder) | AC-09 | Tiến trình nền tự động quét lịch hẹn diễn ra trong 24 giờ tới, gửi email nhắc hẹn HTML và bỏ qua an toàn khi không có lịch hoặc khách thiếu email. | Manual + Auto |

### 2.3. Theo dõi tiến độ, Phiếu công việc, Khám xe, Báo giá, QC & Bàn giao (32 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-15.1` | UC-15 | Theo dõi tiến độ sửa chữa (Track Repair Progress) | AC-01, AC-06 | Khách hàng theo dõi tiến độ sửa chữa theo thời gian thực (8 giai đoạn, đa xe, biên bản tiếp nhận, báo giá, kết quả kiểm tra chất lượng) trên Cổng Khách hàng. | Manual + Auto |
| `AC-15.2` | UC-15 | Theo dõi tiến độ sửa chữa (Track Repair Progress) | AC-01, AC-06 | Nhận thông báo thời gian thực (In-App / Email) về thay đổi tiến độ/lịch hẹn/hóa đơn và bảo vệ cô lập chỉ xem phiếu thuộc sở hữu cá nhân. | Manual + Auto |
| `AC-26.1` | UC-26 | Xem phiếu công việc (View Work Order) | AC-01 | Nhân viên nội bộ (SA/Quầy/Quản lý/Admin) xem danh sách phân trang, lọc trạng thái/tìm kiếm và xem chi tiết Phiếu công việc với payload tối ưu. | Manual + Auto |
| `AC-26.2` | UC-26 | Xem phiếu công việc (View Work Order) | AC-01 | Chỉ cho phép vai trò nội bộ có quyền truy cập; chặn tài khoản Khách hàng truy cập API phiếu công việc nội bộ. | Manual + Auto |
| `AC-29.1` | UC-29 | Tạo phiếu công việc | AC-01, AC-06 | Cố vấn dịch vụ xem hàng đợi tiếp nhận và khởi tạo Phiếu công việc từ phiếu tiếp nhận hợp lệ (chặn tạo trùng khi xe đang có phiếu mở). | Manual + Auto |
| `AC-29.2` | UC-29 | Tạo phiếu công việc | AC-01, AC-06 | Điều khiển luồng bắt đầu thi công khi báo giá đã duyệt, chỉnh sửa nhanh thông tin khách/xe trên phiếu và kiểm soát chuyển trạng thái máy trạng thái. | Manual + Auto |
| `AC-30.1` | UC-30 | Ghi nhận tình trạng xe | AC-01, AC-06 | Ghi nhận & xác nhận thông tin tiếp nhận xe ban đầu (ODO > 0, mức nhiên liệu, ngoại thất, triệu chứng, đồ đạc, ảnh hiện trường). | Manual + Auto |
| `AC-30.2` | UC-30 | Ghi nhận tình trạng xe | AC-01, AC-06 | Chặn thiếu ODO/tình trạng ngoại thất, cho phép hủy nhập dở và khóa chỉnh sửa tiếp nhận sau khi báo giá đã duyệt. | Manual + Auto |
| `AC-31.1` | UC-31 | Thêm và cập nhật hạng mục dịch vụ | AC-01, AC-04 | Thêm/cập nhật hạng mục dịch vụ chuẩn vào phiếu công việc với đơn giá chính xác theo 3 mô hình (FIXED, VEHICLE_SIZE, LABOUR_PARTS) và đồng bộ giữa các tab. | Manual + Auto |
| `AC-31.2` | UC-31 | Thêm và cập nhật hạng mục dịch vụ | AC-01, AC-04 | Cảnh báo hoặc ẩn dịch vụ đã tồn tại trong phiếu để chống thêm trùng lặp. | Manual + Auto |
| `AC-32.1` | UC-32 | Xóa hạng mục dịch vụ | AC-01, AC-06 | Cho phép xóa hạng mục dịch vụ và công việc phụ thuộc khi chưa duyệt báo giá; khóa xóa khi báo giá đã duyệt hoặc đang thi công. | Chỉ Manual |
| `AC-33.1` | UC-33 | Kiểm tra xe | AC-02 | Khám xe trên sơ đồ 2D 4 góc nhìn, đánh dấu điểm lỗi kèm loại khuyết tật/mô tả/ảnh và tạo công việc trực tiếp (+ Tạo công việc). | Manual + Auto |
| `AC-33.2` | UC-33 | Kiểm tra xe | AC-02 | Cho phép xóa điểm lỗi chưa gắn việc; chặn xóa điểm lỗi đã liên kết công việc đang thực hiện hoặc đã phân công KTV. | Manual + Auto |
| `AC-34.1` | UC-34 | Lên kế hoạch công việc | AC-02, AC-06, AC-10 | Thêm/sửa/xóa công việc kỹ thuật thủ công và sử dụng AI gợi ý công việc (toàn phiếu hoặc từng hạng mục) có lọc trùng lặp, chống quá tải thợ và fallback khi Gemini lỗi. | Manual + Auto |
| `AC-34.2` | UC-34 | Lên kế hoạch công việc | AC-02, AC-06, AC-10 | Khóa thêm/sửa/xóa công việc sau khi báo giá đã được duyệt hoặc công việc đang thi công/hoàn tất. | Manual + Auto |
| `AC-35.1` | UC-35 | Khai báo nhân công | AC-02, AC-04 | Khai báo nhân công (phân công KTV, giờ công định mức, đơn giá giờ công) và tự động tính thành tiền nhân công vào kế hoạch. | Chỉ Manual |
| `AC-35.2` | UC-35 | Khai báo nhân công | AC-02, AC-04 | Chặn lưu khi giờ công định mức hoặc đơn giá nhân công <= 0 và khóa chỉnh sửa khi báo giá đã được duyệt. | Chỉ Manual |
| `AC-36.1` | UC-36 | Khai báo phụ tùng | AC-02, AC-03, AC-05 | Khai báo/điều chỉnh phụ tùng dự kiến cho công việc (kèm AI gợi ý phụ tùng phù hợp, hiển thị tồn khả dụng và cảnh báo thiếu kho khi vượt tồn). | Manual + Auto |
| `AC-36.2` | UC-36 | Khai báo phụ tùng | AC-02, AC-03, AC-05 | Chặn số lượng <= 0, chặn xóa phụ tùng đã xuất kho, tự động giữ chỗ/xuất kho khi thi công và hoàn trả phụ tùng dư về kho khi hoàn thành. | Manual + Auto |
| `AC-37.1` | UC-37 | Tạo báo giá | AC-04 | Tạo báo giá từ kế hoạch chi phí hiện tại với chính sách Zero-Tax (VAT 0%) và snapshot đơn giá cố định. | Manual + Auto |
| `AC-37.2` | UC-37 | Tạo báo giá | AC-04 | Chặn tạo báo giá 0đ (không có hạng mục chi phí đối với phiếu thường) và chống tạo báo giá trùng khi kế hoạch chưa đổi. | Manual + Auto |
| `AC-38.1` | UC-38 | Xem báo giá | AC-04, AC-08 | Xem chi tiết bảng chiết tính báo giá và lịch sử các phiên bản báo giá (trên Cổng Nội bộ và Khách hàng, hỗ trợ tải PDF). | Manual + Auto |
| `AC-38.2` | UC-38 | Xem báo giá | AC-04, AC-08 | Chỉ hiển thị báo giá đã gửi/được duyệt cho khách hàng, ẩn báo giá nháp. | Manual + Auto |
| `AC-39.1` | UC-39 | Cập nhật báo giá | AC-04 | Cập nhật chiết khấu (VNĐ/%) kèm lý do giải trình trong giới hạn <= Subtotal (0%–100%) và khóa cập nhật sau khi báo giá đã duyệt. | Manual + Auto |
| `AC-40.1` | UC-40 | Duyệt báo giá | AC-03, AC-04, AC-06 | Gửi báo giá cho khách hàng và ghi nhận phê duyệt báo giá (trực tuyến hoặc SA duyệt theo ủy quyền) kèm tự động giữ chỗ tồn kho phụ tùng. | Manual + Auto |
| `AC-40.2` | UC-40 | Duyệt báo giá | AC-03, AC-04, AC-06 | Ghi nhận từ chối báo giá kèm lý do (quay về lập kế hoạch hoặc xuất trả xe sớm giải phóng giữ chỗ) và chặn duyệt lặp lại. | Manual + Auto |
| `AC-41.1` | UC-41 | Hủy báo giá | AC-04, AC-06 | Hủy báo giá đang ở trạng thái Bản nháp / Chờ duyệt để quay lại chỉnh sửa kế hoạch sửa chữa. | Manual + Auto |
| `AC-41.2` | UC-41 | Hủy báo giá | AC-04, AC-06 | Chặn hủy báo giá đã ở trạng thái Đã duyệt (APPROVED). | Manual + Auto |
| `AC-42.1` | UC-42 | Kiểm định chất lượng | AC-06 | Chặn nghiệm thu QC khi công việc chưa hoàn thành; đánh giá QC ĐẠT mở khóa nút Gửi yêu cầu lập hóa đơn. | Manual + Auto |
| `AC-42.2` | UC-42 | Kiểm định chất lượng | AC-06 | Đánh giá QC LỖI (bắt buộc mô tả lỗi) tự động sinh công việc Sửa lại (Rework, chống sinh trùng lặp) và khóa thanh toán. | Manual + Auto |
| `AC-43.1` | UC-43 | Bàn giao xe | AC-06, AC-08 | Kiểm soát Release Gate (đủ việc xong, QC Đạt, đã thanh toán đủ), ODO xuất xưởng >= ODO tiếp nhận và lưu chữ ký số khách hàng khi bàn giao. | Manual + Auto |
| `AC-43.2` | UC-43 | Bàn giao xe | AC-06, AC-08 | Hỗ trợ xuất trả xe sớm (giải phóng giữ chỗ kho) và đóng hồ sơ vĩnh viễn sau bàn giao (khóa bất biến chỉ đọc). | Manual + Auto |

### 2.4. Hóa đơn & Thanh toán (Khách hàng & Thu ngân) (6 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-16.1` | UC-16 | Xem hóa đơn (View Invoice) | AC-01, AC-08 | Khách hàng xem danh sách hóa đơn cá nhân, chi tiết hóa đơn (Zero-Tax) và tải tệp PDF hóa đơn/biên lai. | Manual + Auto |
| `AC-16.2` | UC-16 | Xem hóa đơn (View Invoice) | AC-01, AC-08 | Chặn khách hàng xem hoặc thanh toán hóa đơn của khách hàng khác (403) và hiển thị trạng thái rỗng khi chưa có hóa đơn. | Manual + Auto |
| `AC-27.1` | UC-27 | Xử lý hóa đơn (Process Invoice) | AC-01, AC-04, AC-06, AC-08 | Thu ngân xem hàng đợi thanh toán, khởi tạo hóa đơn nháp đối soát đúng số lượng phụ tùng thực dùng + đơn giá báo giá duyệt (Zero-Tax), áp dụng chiết khấu hợp lệ kèm lý do. | Manual + Auto |
| `AC-27.2` | UC-27 | Xử lý hóa đơn (Process Invoice) | AC-01, AC-04, AC-06, AC-08 | Chặn tạo hóa đơn khi chưa đạt QC hoặc tạo trùng; phát hành hóa đơn (khóa bất biến, đồng bộ Cổng Khách hàng), hủy hóa đơn chưa thanh toán kèm lý do và xuất PDF. | Manual + Auto |
| `AC-28.1` | UC-28 | Xử lý thanh toán (Process Payment) | AC-01, AC-06 | Ghi nhận thanh toán tiền mặt (tính tiền thối, chặn thiếu tiền), thẻ POS (mã tham chiếu), thanh toán từng phần và chuyển khoản VietQR / SePay IPN. | Manual + Auto |
| `AC-28.2` | UC-28 | Xử lý thanh toán (Process Payment) | AC-01, AC-06 | Khi hóa đơn thanh toán đủ 100%, tự động kích hoạt xác nhận tài chính mở khóa Cổng bàn giao xe và chặn hủy hóa đơn đã thanh toán. | Manual + Auto |

### 2.5. Điều hành xưởng, Quản lý Kho phụ tùng, Nhà cung cấp & Báo cáo (Quản lý dịch vụ) (20 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-44.1` | UC-44 | Theo dõi hoạt động xưởng (Monitor Workshop) | AC-06, AC-10 | Hiển thị Bảng điều hành và Dashboard theo vai trò (Quản lý, Cố vấn, Lễ tân, Quản trị viên, Khách hàng) đúng số liệu thời gian thực và lọc trạng thái/kỳ. | Manual + Auto |
| `AC-44.2` | UC-44 | Theo dõi hoạt động xưởng (Monitor Workshop) | AC-06, AC-10 | Cảnh báo công việc quá hạn thời gian định mức, xe chờ lâu, tồn kho thấp và bảo vệ cách ly dữ liệu theo quyền vai trò. | Manual + Auto |
| `AC-45.1` | UC-45 | Thêm danh mục phụ tùng (Create Part Category) | AC-05 | Tạo mới danh mục phụ tùng vào Master Data và chặn trùng mã nhóm danh mục trong kho. | Chỉ Manual |
| `AC-46.1` | UC-46 | Xem danh mục phụ tùng (View Part Category) | AC-05 | Tra cứu, tìm kiếm, lọc trạng thái và xem danh sách danh mục phụ tùng trong kho (hiển thị trạng thái rỗng khi không khớp). | Manual + Auto |
| `AC-46.2` | UC-46 | Xem danh mục phụ tùng (View Part Category) | AC-05 | Lọc ẩn các phụ tùng thuộc danh mục Ngừng hoạt động khỏi lựa chọn của Cố vấn dịch vụ trên Phiếu công việc. | Manual + Auto |
| `AC-47.1` | UC-47 | Cập nhật danh mục phụ tùng (Update Part Category) | AC-05 | Cập nhật thông tin danh mục phụ tùng hiện có trong kho. | Chỉ Manual |
| `AC-48.1` | UC-48 | Xóa danh mục phụ tùng (Delete Part Category) | AC-05 | Tạm ngừng/kích hoạt lại hoặc xóa danh mục phụ tùng rỗng; chặn xóa danh mục đang chứa mặt hàng phụ tùng con. | Manual + Auto |
| `AC-49.1` | UC-49 | Thêm phụ tùng (Create Inventory Item) | AC-05 | Khai báo mã phụ tùng theo hãng mới (tự cấp mã duy nhất, tồn & giá vốn ban đầu = 0, mức cảnh báo an toàn >= 0) và chặn giá bán <= 0. | Chỉ Manual |
| `AC-50.1` | UC-50 | Xem phụ tùng (View Inventory Item) | AC-03, AC-05 | Tra cứu phụ tùng theo mã/tên/hãng, lọc phụ tùng dưới mức cảnh báo an toàn, xem tồn khả dụng (On-hand - Reserved) và Thẻ kho chi tiết. | Manual + Auto |
| `AC-50.2` | UC-50 | Xem phụ tùng (View Inventory Item) | AC-03, AC-05 | Nghiêm cấm chỉnh sửa trực tiếp số lượng tồn kho trên giao diện nếu không thông qua chứng từ hợp lệ. | Manual + Auto |
| `AC-51.1` | UC-51 | Cập nhật phụ tùng (Update Inventory Item) | AC-05 | Cập nhật thông tin mã phụ tùng (giá bán > 0, mức cảnh báo an toàn, thông số) và lưu thông tin liên kết danh mục/thương hiệu. | Manual + Auto |
| `AC-52.1` | UC-52 | Ngừng kinh doanh/Xóa phụ tùng (Delete/Deactivate Inventory Item) | AC-05 | Xóa hoàn toàn phụ tùng chưa phát sinh giao dịch nhập/xuất; ngừng kinh doanh (chặn xóa cứng) phụ tùng đã có giao dịch để bảo toàn lịch sử. | Manual + Auto |
| `AC-53.1` | UC-53 | Nhập kho (Receive Inventory) | AC-05, AC-10 | Lưu bản nháp phiếu nhập kho để kiểm đếm trước khi ghi sổ; cảnh báo trực quan khi đơn giá nhập >= giá bán niêm yết và chặn số lượng/đơn giá <= 0 hoặc phiếu rỗng. | Manual + Auto |
| `AC-53.2` | UC-53 | Nhập kho (Receive Inventory) | AC-05, AC-10 | Xác nhận ghi sổ tăng tồn thực tế & tính lại giá vốn bình quân di động (Moving WAC); hỗ trợ hủy phiếu đã ghi sổ kèm lý do hoàn tác tồn kho & giá vốn. | Manual + Auto |
| `AC-54.1` | UC-54 | Xem báo cáo vận hành (View Operational Report) | AC-05, AC-07 | Xem 5 mục báo cáo vận hành (Tổng quan, Tài chính, Điều hành xưởng, Tồn kho, Chất lượng), lọc khoảng ngày GMT+7, kiểm tra quyền & che PII khi export. | Manual + Auto |
| `AC-54.2` | UC-54 | Xem báo cáo vận hành (View Operational Report) | AC-05, AC-07 | Xuất tệp Excel/CSV tồn kho và phụ tùng xuất ròng (an toàn chống CSV injection, giới hạn dòng, hàng đợi export bất đồng bộ). | Manual + Auto |
| `AC-87.1` | UC-87 | Thêm nhà cung cấp | AC-05 | Tạo mới nhà cung cấp (mã tự sinh hoặc nhập tay duy nhất, bắt buộc tên, chặn trùng mã số thuế khác null) ở trạng thái Đang hợp tác. | Manual + Auto |
| `AC-88.1` | UC-88 | Xem nhà cung cấp | AC-05 | Tra cứu, tìm kiếm, lọc trạng thái hợp tác và xem chi tiết thống kê số phiếu nhập, tổng giá trị đã nhập của từng nhà cung cấp. | Manual + Auto |
| `AC-89.1` | UC-89 | Cập nhật nhà cung cấp | AC-05 | Cập nhật thông tin liên hệ, mã số thuế, địa chỉ của nhà cung cấp hiện có và chặn trùng mã NCC hoặc mã số thuế với NCC khác. | Manual + Auto |
| `AC-90.1` | UC-90 | Xóa nhà cung cấp | AC-05 | Xóa vĩnh viễn nhà cung cấp chưa phát sinh phiếu nhập kho; chặn xóa vĩnh viễn khi đã có phiếu liên kết và hỗ trợ chuyển đổi Ngừng hợp tác / Đang hợp tác. | Manual + Auto |

### 2.6. Quản trị Tài khoản, Nhân sự & Danh mục chủ (Quản trị viên) (28 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-55.1` | UC-55 | Thêm tài khoản (Create Account) | AC-01, AC-10 | Quản trị viên tạo mới tài khoản nội bộ, gán vai trò, hash mật khẩu bcrypt (>= 6 ký tự) và kiểm tra tính hợp lệ email/SĐT. | Manual + Auto |
| `AC-55.2` | UC-55 | Thêm tài khoản (Create Account) | AC-01, AC-10 | Chặn trùng email/SĐT và bỏ trống trường bắt buộc. | Manual + Auto |
| `AC-56.1` | UC-56 | Xem tài khoản (View Account) | AC-01, AC-10 | Tra cứu, tìm kiếm, lọc danh sách tài khoản theo vai trò/trạng thái, xem chi tiết và quản trị ma trận vai trò/quyền (RBAC). | Manual + Auto |
| `AC-57.1` | UC-57 | Cập nhật tài khoản (Update Account) | AC-01, AC-10 | Cập nhật thông tin/vai trò tài khoản, đặt lại mật khẩu tạm thời (>= 6 ký tự) cho nhân viên. | Manual + Auto |
| `AC-57.2` | UC-57 | Cập nhật tài khoản (Update Account) | AC-01, AC-10 | Cấu hình thông tin xưởng, giao diện, lịch làm việc/nghỉ giữa ca/giới hạn slot đặt lịch và chế độ bảo trì liên thông 2 cổng. | Manual + Auto |
| `AC-58.1` | UC-58 | Xóa tài khoản (Delete Account) | AC-01, AC-10 | Vô hiệu hóa (ghi Redis thu hồi phiên) và kích hoạt lại tài khoản nhân viên; chặn khóa tài khoản ADMIN hoặc tự khóa chính mình. | Manual + Auto |
| `AC-59.1` | UC-59 | Thêm nhân viên (Create Employee) | AC-01 | Tạo hồ sơ nhân viên xưởng, gắn kỹ năng chuyên môn cho vai trò kỹ thuật (KTV/Detailer/QC) và liên kết tài khoản chưa gán. | Manual + Auto |
| `AC-59.2` | UC-59 | Thêm nhân viên (Create Employee) | AC-01 | Chặn liên kết tài khoản đã gán cho nhân viên khác. | Manual + Auto |
| `AC-60.1` | UC-60 | Xem nhân viên (View Employee) | AC-01 | Xem danh sách, lọc theo chức danh/trạng thái, xem chi tiết hồ sơ + kỹ năng nhân viên và lọc KTV đang hoạt động cho điều phối. | Manual + Auto |
| `AC-61.1` | UC-61 | Cập nhật nhân viên (Update Employee) | AC-01 | Cập nhật chức danh, kỹ năng chuyên môn (tự dọn kỹ năng khi đổi sang vai trò phi kỹ thuật) và thông tin nhân viên. | Manual + Auto |
| `AC-62.1` | UC-62 | Xóa nhân viên (Delete Employee) | AC-01 | Vô hiệu hóa và kích hoạt lại hồ sơ nhân viên; chặn vô hiệu hóa KTV/SA đang có công việc hoặc phiếu công việc mở. | Manual + Auto |
| `AC-63.1` | UC-63 | Thêm dịch vụ (Create Service) | AC-04 | Tạo dịch vụ mới hỗ trợ cả 3 mô hình giá (FIXED bội số 1000 >= 1000, VEHICLE_SIZE 4 cỡ xe, LABOUR_PARTS) và thời hạn bảo hành theo tháng. | Manual + Auto |
| `AC-63.2` | UC-63 | Thêm dịch vụ (Create Service) | AC-04 | Chặn đơn giá <= 0, số thập phân hoặc không tròn nghìn đồng. | Manual + Auto |
| `AC-64.1` | UC-64 | Xem dịch vụ (View Service) | AC-04 | Xem danh sách, tìm kiếm, lọc theo nhóm dịch vụ/trạng thái kích hoạt và lọc dịch vụ đang mở cho Cố vấn/Khách hàng. | Manual + Auto |
| `AC-65.1` | UC-65 | Cập nhật dịch vụ (Update Service) | AC-04 | Cập nhật thông tin, bảng giá phân khúc xe, thời hạn bảo hành và bật/tắt trạng thái kinh doanh của dịch vụ. | Manual + Auto |
| `AC-66.1` | UC-66 | Xóa dịch vụ (Delete Service) | AC-04 | Xóa vĩnh viễn dịch vụ chưa phát sinh giao dịch; chặn xóa cứng và chuyển sang Ngừng cung cấp nếu đã có trong lịch hẹn/tiếp nhận/phiếu công việc. | Manual + Auto |
| `AC-67.1` | UC-67 | Thêm danh mục dịch vụ (Create Service Category) | AC-04 | Tạo mới nhóm danh mục dịch vụ và kiểm tra bắt buộc nhập tên nhóm. | Manual + Auto |
| `AC-68.1` | UC-68 | Xem danh mục dịch vụ (View Service Category) | AC-04 | Xem danh sách nhóm danh mục dịch vụ kèm số lượng dịch vụ con và tìm kiếm/phân trang. | Manual + Auto |
| `AC-69.1` | UC-69 | Cập nhật danh mục dịch vụ (Update Service Category) | AC-04 | Cập nhật tên, mô tả, trạng thái và thứ tự hiển thị của nhóm danh mục dịch vụ. | Manual + Auto |
| `AC-70.1` | UC-70 | Xóa danh mục dịch vụ (Delete Service Category) | AC-04 | Xóa vĩnh viễn nhóm danh mục dịch vụ rỗng; chặn xóa cứng và chuyển sang Vô hiệu hóa khi còn dịch vụ con phụ thuộc. | Manual + Auto |
| `AC-71.1` | UC-71 | Thêm loại công việc (Create Job Type) | AC-02, AC-04 | Tạo mới loại công việc kỹ thuật chuẩn và chặn trùng tên loại công việc. | Manual + Auto |
| `AC-72.1` | UC-72 | Xem loại công việc (View Job Type) | AC-02, AC-04 | Xem danh sách, tìm kiếm, phân trang và lọc loại công việc đang hoạt động khi lập kế hoạch. | Manual + Auto |
| `AC-73.1` | UC-73 | Cập nhật loại công việc (Update Job Type) | AC-02, AC-04 | Cập nhật tên, mô tả và bật/tắt trạng thái hoạt động của loại công việc. | Manual + Auto |
| `AC-74.1` | UC-74 | Xóa loại công việc (Delete Job Type) | AC-02, AC-04 | Xóa vĩnh viễn loại công việc chưa tham chiếu; chặn xóa khi đang được dùng trong JobTemplate, Job hoặc JobLabour. | Manual + Auto |
| `AC-75.1` | UC-75 | Thêm danh mục chung (Create System Catalog) | AC-04 | Tạo mới danh mục chung (UoM, Thương hiệu, Lý do hủy/điều chỉnh...) chặn trùng tên trong cùng nhóm nhưng cho phép trùng tên khác nhóm. | Manual + Auto |
| `AC-76.1` | UC-76 | Xem danh mục chung (View System Catalog) | AC-04 | Xem danh sách danh mục chung theo bộ lọc loại danh mục, tìm kiếm và bộ đếm theo từng nhóm. | Manual + Auto |
| `AC-77.1` | UC-77 | Cập nhật danh mục chung (Update System Catalog) | AC-04 | Cập nhật tên, mô tả, trạng thái, thứ tự hiển thị (khóa đổi loại danh mục khi sửa) và bật/tắt trạng thái danh mục chung. | Manual + Auto |
| `AC-78.1` | UC-78 | Xóa danh mục chung (Delete System Catalog) | AC-04 | Xóa vĩnh viễn danh mục chung chưa tham chiếu; chặn xóa khi còn liên kết với danh mục hoặc mặt hàng phụ tùng. | Manual + Auto |

### 2.7. Quản lý Bảo hành sau sửa chữa (6 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-81.1` | UC-81 | Tra cứu thông tin bảo hành | AC-07 | Khách hàng & nhân viên tra cứu thời hạn bảo hành theo tháng (2 trạng thái Còn hạn / Quá hạn, lọc loại/trạng thái) và kiểm soát quyền sở hữu xe. | Manual + Auto |
| `AC-82.1` | UC-82 | Đặt lịch hẹn bảo hành | AC-07 | Khách hàng đặt lịch hẹn bảo hành trực tuyến cho hạng mục còn hạn (cho phép kèm dịch vụ tính phí và tự chọn ngày khả dụng gần nhất), chặn hạng mục quá hạn hoặc thiếu mô tả sự cố. | Manual + Auto |
| `AC-83.1` | UC-83 | Tiếp nhận bảo hành | AC-07 | Lễ tân tiếp nhận xe bảo hành (theo lịch hẹn hoặc vãng lai), đối chiếu phiếu dịch vụ gốc còn hạn theo tháng và chặn khi toàn bộ hạng mục đã quá hạn. | Manual + Auto |
| `AC-84.1` | UC-84 | Tạo phiếu công việc bảo hành | AC-07 | Cố vấn tạo phiếu công việc bảo hành liên kết phiếu gốc, lập báo giá bảo hành 0 đồng và duyệt giữ chỗ kho phụ tùng. | Manual + Auto |
| `AC-84.2` | UC-84 | Tạo phiếu công việc bảo hành | AC-07 | Hỗ trợ phiếu kết hợp (MIXED) giữ nguyên 0đ cho hạng mục bảo hành và tính đúng giá hạng mục ngoài bảo hành; cảnh báo thiếu kho khi tồn = 0. | Manual + Auto |
| `AC-85.1` | UC-85 | Xử lý hóa đơn bảo hành | AC-07 | Thu ngân phát hành hóa đơn bảo hành 0 đồng tự động hoàn tất thanh toán (Financial Cleared) mở khóa bàn giao xe; giữ nguyên Chờ thanh toán nếu có phát sinh phí > 0đ. | Manual + Auto |

### 2.8. Trợ lý AI Chatbot & Yêu cầu Phi chức năng / Hạ tầng (5 AC)

| Mã AC | Use case | Tên Use Case | AC Hệ thống | Tiêu chí chấp nhận chi tiết (Acceptance Criteria) | Nguồn kiểm chứng |
| :--- | :---: | :--- | :---: | :--- | :--- |
| `AC-86.1` | UC-86 | Tương tác Trợ lý AI Chatbot | AC-09, AC-10 | Khách vãng lai & Khách hàng tương tác Trợ lý AI Chatbot đa ngữ cảnh (tư vấn triệu chứng, bảng giá, quy trình 8 bước, cảnh báo khẩn cấp, đặt lịch nhanh, chuyển phiên khi login). | Manual + Auto |
| `AC-86.2` | UC-86 | Tương tác Trợ lý AI Chatbot | AC-09, AC-10 | Đảm bảo an toàn chống Prompt Injection/IDOR/XSS, giới hạn tần suất (15/30 req/phút), SSE streaming và Zero-500 fallback khi Gemini lỗi. | Manual + Auto |
| `AC-NFR.1` | NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | Đảm bảo hạ tầng AWS CDK (VPC, RDS, S3, ECR/OIDC, Compute, DNS, Observability) và cấu hình cảnh báo vận hành. | Manual + Auto |
| `AC-NFR.2` | NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | Đảm bảo Nhật ký hệ thống (Audit Log) bất biến append-only, che giấu mật khẩu/token/PII và chống CSV injection khi xuất file. | Manual + Auto |
| `AC-NFR.3` | NFR-SYS | Hạ tầng AWS CDK, Giám sát, Audit Log & Bảo mật Nền tảng | AC-10 | Đảm bảo cổng kiểm tra sức khỏe (/health/live, /health/ready), lưu trữ S3, gửi mail SES và phân giải Multi-Origin CORS. | Manual + Auto |
