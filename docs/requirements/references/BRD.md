# BRD – Business Requirements Document
# Hệ thống Quản lý Trung tâm Dịch vụ Ô tô

> **Phiên bản:** 2.0
> **Cập nhật:** 2026-12-10
> **Nguồn tham chiếu:** Requirement v3.md · UseCase V2.md · OBJECT_STATUS.md

---

## 1. Tổng quan Dự án (Project Overview)

### 1.1. Mục tiêu kinh doanh
Xây dựng một nền tảng web quản lý toàn bộ quy trình vận hành của một trung tâm dịch vụ ô tô, từ khi khách đặt lịch đến khi bàn giao xe. Hệ thống lấy **Phiếu công việc** làm hồ sơ trung tâm, tích hợp đầy đủ các mảng: Lịch hẹn, Tiếp nhận xe, Kiểm tra, Công việc, Phụ tùng, Báo giá, Kiểm định chất lượng, Hóa đơn và Thanh toán.

### 1.2. Vấn đề hiện tại
- Dữ liệu nằm rời rạc trên sổ tay, bảng tính và tin nhắn → khó xác định trách nhiệm và trạng thái thực tế.
- Không có cơ chế truy vết từ vấn đề phát hiện → công việc thực hiện → phụ tùng sử dụng.
- Các loại dịch vụ có cách tính tiền khác nhau, nếu không được chuẩn hóa sẽ dẫn đến báo giá không nhất quán và không truy vết được lợi nhuận.

### 1.3. Phạm vi

| Nhóm | Phạm vi |
|------|---------|
| Tổ chức | Một trung tâm dịch vụ ô tô, một chi nhánh, một kho |
| Nhóm dịch vụ | Sửa chữa, Bảo dưỡng định kỳ, Rửa xe, Chăm sóc xe, Tiếp nhận xe cứu hộ, Bảo hành |
| Luồng nghiệp vụ | Đặt lịch / Vãng lai / Cứu hộ / Bảo hành → Phiếu công việc → Khám xe & Đánh dấu hư hỏng → Công việc & Phụ tùng (kèm Gợi ý AI) → Báo giá → Thi công → Kiểm định chất lượng → Hóa đơn & Thanh toán (Thuế 0%) → Bàn giao xe & Đóng hồ sơ |
| Ứng dụng | Web tương thích đa thiết bị: Cổng Khách hàng (kèm Trợ lý AI tư vấn) + Cổng Nội bộ cho nhân sự xưởng |
| Ngoài phạm vi | Thiết bị phần cứng đọc dữ liệu trên xe/GPS, ứng dụng di động gốc, lập phiếu điều chỉnh kiểm kê kho thủ công trên giao diện, quản lý công nợ nhà cung cấp nâng cao |

---

## 2. Các Tác nhân trong Hệ thống

| Tác nhân | Mã | Không gian làm việc | Vai trò |
|-------|----|-----------|---------|
| Khách vãng lai | GST | Cổng thông tin công khai | Xem thông tin công khai, hỏi đáp AI công khai, đăng ký, đăng nhập |
| Khách hàng | CUS | Cổng Khách hàng | Quản lý xe, lịch hẹn, theo dõi tiến độ, duyệt báo giá, xem hóa đơn, tra cứu bảo hành & sổ bảo dưỡng |
| Nhân viên quầy | FDS | Không gian Quầy dịch vụ | Tiếp nhận xe, quản lý lịch hẹn, thu ngân (hóa đơn/thanh toán), hỗ trợ bàn giao xe |
| Cố vấn dịch vụ | SA | Không gian Cố vấn | Vận hành chính: Phiếu công việc, Tiếp nhận hiện trạng, Khám xe, Công việc/Phụ tùng, Báo giá, Kiểm định, Bàn giao, Đóng hồ sơ |
| Quản lý dịch vụ | MGR | Không gian Quản lý | Giám sát vận hành (chỉ xem Phiếu công việc qua Bảng điều hành), quản lý kho & nhà cung cấp, báo cáo vận hành & bảo hành |
| Quản trị viên | ADM | Không gian Quản trị | Quản lý tài khoản, vai trò/phân quyền, nhân sự, danh mục nền tảng, cấu hình xưởng/đặt lịch/bảo trì, giám sát & nhật ký |
| Hệ thống tự động | SYS | Tiến trình nền tự động | Gửi email nhắc hẹn (24h), đồng bộ trạng thái bảo trì, dọn nhật ký hệ thống định kỳ |

---

## 3. Danh sách Use Case Baseline

| UC ID | Tên Use Case | Actor | Ưu tiên |
|-------|-------------|-------|---------|
| UC-01 | Xem thông tin website | GST | Must |
| UC-02 | Đăng ký tài khoản | GST | Must |
| UC-03 | Đăng nhập | GST/All | Must |
| UC-04 | Đăng xuất | All | Must |
| UC-05 | Khôi phục mật khẩu | CUS | Must |
| UC-06 | Cập nhật hồ sơ cá nhân | CUS | Must |
| UC-07 | Thêm phương tiện | CUS | Must |
| UC-08 | Xem phương tiện | CUS | Must |
| UC-09 | Cập nhật phương tiện | CUS | Must |
| UC-10 | Xóa phương tiện | CUS | Must |
| UC-11 | Đặt lịch hẹn | CUS | Must |
| UC-12 | Xem lịch hẹn | CUS | Must |
| UC-13 | Dời lịch hẹn | CUS | Must |
| UC-14 | Hủy lịch hẹn | CUS | Must |
| UC-15 | Theo dõi tiến độ sửa chữa | CUS | Must |
| UC-16 | Xem hóa đơn (Customer) | CUS | Must |
| UC-17 | Đặt lịch hẹn (FDS) | FDS | Must |
| UC-18 | Xem lịch hẹn (FDS) | FDS | Must |
| UC-19 | Dời lịch hẹn (FDS) | FDS | Must |
| UC-20 | Hủy lịch hẹn (FDS) | FDS | Must |
| UC-21 | Tiếp nhận xe | FDS | Must |
| UC-22 | Thêm hồ sơ khách hàng | FDS | Must |
| UC-23 | Xem hồ sơ khách hàng | FDS | Must |
| UC-24 | Cập nhật hồ sơ khách hàng | FDS | Must |
| UC-25 | Xóa hồ sơ khách hàng | FDS | Must |
| UC-26 | Xem phiếu công việc | FDS | Must |
| UC-27 | Xử lý hóa đơn | FDS | Must |
| UC-28 | Xử lý thanh toán | FDS | Must |
| UC-29 | Tạo phiếu công việc | SA | Must |
| UC-30 | Ghi nhận tình trạng xe | SA | Must |
| UC-31 | Thêm hạng mục dịch vụ | SA | Must |
| UC-32 | Xóa hạng mục dịch vụ | SA | Must |
| UC-33 | Kiểm tra xe (Inspect Vehicle) | SA | Must |
| UC-34 | Lên kế hoạch công việc (Plan Jobs) | SA | Must |
| UC-35 | Khai báo nhân công | SA | Must |
| UC-36 | Khai báo phụ tùng | SA | Must |
| UC-37 | Tạo báo giá | SA | Must |
| UC-38 | Xem báo giá | SA/CUS/FDS/MGR | Must |
| UC-39 | Cập nhật báo giá | SA | Must |
| UC-40 | Duyệt báo giá | SA/CUS | Must |
| UC-41 | Hủy báo giá | SA | Must |
| UC-42 | Kiểm định chất lượng | SA/QC | Must |
| UC-43 | Bàn giao xe & Đóng hồ sơ | SA/FDS | Must |
| UC-44 | Theo dõi hoạt động xưởng | MGR | Must |
| UC-45 | Thêm danh mục phụ tùng (Create Part Category) | MGR | Must |
| UC-46 | Xem danh mục phụ tùng (View Part Category) | MGR | Must |
| UC-47 | Cập nhật danh mục phụ tùng (Update Part Category) | MGR | Must |
| UC-48 | Xóa danh mục phụ tùng (Delete Part Category) | MGR | Must |
| UC-49 | Thêm phụ tùng (Create Inventory Item) | MGR | Must |
| UC-50 | Xem phụ tùng (View Inventory Item) | MGR | Must |
| UC-51 | Cập nhật phụ tùng (Update Inventory Item) | MGR | Must |
| UC-52 | Ngừng kinh doanh / Xóa phụ tùng (Delete/Deactivate Item) | MGR | Must |
| UC-53 | Nhập kho phụ tùng (Receive Inventory) | MGR | Must |
| UC-54 | Xem báo cáo vận hành (View Operational Report) | MGR | Must |
| UC-55 | Thêm tài khoản | ADM | Must |
| UC-56 | Xem tài khoản | ADM | Must |
| UC-57 | Cập nhật tài khoản | ADM | Must |
| UC-58 | Xóa tài khoản | ADM | Must |
| UC-59 | Thêm nhân viên | ADM | Must |
| UC-60 | Xem nhân viên | ADM | Must |
| UC-61 | Cập nhật nhân viên | ADM | Must |
| UC-62 | Xóa nhân viên | ADM | Must |
| UC-63 | Thêm dịch vụ (Service) | ADM | Must |
| UC-64 | Xem dịch vụ (Service) | ADM | Must |
| UC-65 | Cập nhật dịch vụ (Service) | ADM | Must |
| UC-66 | Xóa dịch vụ (Service) | ADM | Must |
| UC-67 | Thêm danh mục dịch vụ | ADM | Must |
| UC-68 | Xem danh mục dịch vụ | ADM | Must |
| UC-69 | Cập nhật danh mục dịch vụ | ADM | Must |
| UC-70 | Xóa danh mục dịch vụ | ADM | Must |
| UC-71 | Thêm loại công việc (Job Type) | ADM | Must |
| UC-72 | Xem loại công việc (Job Type) | ADM | Must |
| UC-73 | Cập nhật loại công việc (Job Type) | ADM | Must |
| UC-74 | Xóa loại công việc (Job Type) | ADM | Must |
| UC-75 | Thêm danh mục chung (System Catalog) | ADM | Must |
| UC-76 | Xem danh mục chung (System Catalog) | ADM | Must |
| UC-77 | Cập nhật danh mục chung (System Catalog) | ADM | Must |
| UC-78 | Xóa danh mục chung (System Catalog) | ADM | Must |
| UC-79 | Gửi email nhắc hẹn tự động (Auto Reminder) | SYS | Must |
| UC-80 | Xem lịch sử sửa chữa & Sổ bảo dưỡng điện tử | CUS | Must |
| UC-81 | Tra cứu thông tin bảo hành | CUS | Must |
| UC-82 | Đặt lịch hẹn bảo hành | CUS | Must |
| UC-83 | Tiếp nhận bảo hành | FDS | Must |
| UC-84 | Tạo phiếu công việc bảo hành | SA | Must |
| UC-85 | Xử lý hóa đơn bảo hành | FDS | Must |
| UC-86 | Xem báo cáo bảo hành | MGR/ADM | Must |
| UC-87 | Tương tác Trợ lý AI Chatbot | GST/CUS | Should |

---

## 4. Business Rules (Quy tắc Nghiệp vụ)

### 4.1. Xác thực & Phân quyền

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-AUTH-01 | Phân quyền theo vai trò | Mỗi tài khoản có thể đảm nhiệm vai trò tương ứng. Quyền truy cập được kiểm tra chặt chẽ ở cả giao diện và lớp xử lý nghiệp vụ. |
| BR-AUTH-02 | Đăng ký | Email và số điện thoại phải duy nhất trong hệ thống. Sau khi đăng ký và xác thực OTP, hệ thống tự đăng nhập và chuyển về trang chủ Khách hàng. |
| BR-AUTH-03 | Mã xác thực OTP | Mã OTP có hiệu lực 5 phút. Chỉ Khách hàng tự đặt lại mật khẩu qua OTP; nhân viên do Quản trị viên cấp lại mật khẩu tạm thời. |
| BR-AUTH-04 | Đăng nhập | Sau khi xác thực thành công, hệ thống mở phiên làm việc và điều hướng đến không gian làm việc tương ứng vai trò. |
| BR-AUTH-05 | Quyền sở hữu dữ liệu | Khách hàng chỉ xem và thao tác trên hồ sơ, phương tiện, lịch hẹn và phiếu công việc thuộc về chính mình. |

### 4.2. Khách hàng & Phương tiện

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-VEH-01 | Biển số xe | Biển số phải duy nhất trong toàn hệ thống. |
| BR-VEH-02 | Xóa xe | Phương tiện không được xóa vĩnh viễn khi đã phát sinh giao dịch hoặc phiếu công việc, chỉ chuyển sang trạng thái **Ngừng hoạt động**. |
| BR-VEH-03 | Tìm kiếm trùng | Nhân viên quầy phải tìm kiếm khách hàng theo số điện thoại/email và phương tiện theo biển số trước khi tạo mới để tránh trùng lặp dữ liệu. |

### 4.3. Lịch hẹn & Tiếp nhận

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-APT-01 | Trạng thái khởi tạo | Lịch hẹn mới tạo khởi đầu ở trạng thái **Chờ xác nhận**. |
| BR-APT-02 | Dời/Hủy | Chỉ được dời hoặc hủy lịch khi trạng thái chưa chuyển sang **Đã đến xưởng** hoặc **Đã hủy** (khách hàng chỉ tự thao tác trước khi được xác nhận). |
| BR-APT-03 | Đánh dấu đã đến | Chỉ lịch hẹn ở trạng thái **Đã xác nhận** (hoặc **Đã dời lịch**) mới được đánh dấu **Đã đến xưởng**. |
| BR-APT-04 | Lý do hủy | Khi hủy lịch hẹn bắt buộc phải ghi nhận lý do hủy. |
| BR-APT-05 | Khách vãng lai / Cứu hộ | Hồ sơ tiếp nhận phải có đủ thông tin khách hàng, phương tiện, thời điểm đến và nguồn tiếp nhận. |

### 4.4. Phiếu Công việc

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-WO-01 | Nguồn tạo | Phiếu công việc chỉ được tạo từ hồ sơ tiếp nhận đang ở trạng thái **Đang chờ tiếp nhận** (từ lịch hẹn đã đến, khách vãng lai, xe cứu hộ hoặc bảo hành). |
| BR-WO-02 | Ghi nhận hiện trạng bắt buộc | Số km đồng hồ, mức nhiên liệu, phản ánh hư hỏng và ảnh hiện trạng xe là bắt buộc khi hoàn tất bước tiếp nhận ban đầu. |
| BR-WO-03 | Cấu trúc phân cấp | Mỗi Phiếu công việc chứa nhiều Dịch vụ; mỗi Dịch vụ chứa nhiều Công việc; mỗi Công việc thuộc đúng một Dịch vụ. |
| BR-WO-04 | Bảo mật nội bộ với khách hàng | Khách hàng chỉ thấy trạng thái tổng quát và thông tin công khai, không thấy ghi chú nội bộ hoặc giá vốn phụ tùng. |

### 4.5. Kiểm tra & Vết lỗi phát hiện

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-INS-01 | Gắn kết | Biên bản kiểm tra và vết lỗi phát hiện phải gắn với Phiếu công việc. |
| BR-INS-02 | Vết lỗi – Công việc | Mỗi vết lỗi hợp lệ có thể liên kết một, nhiều hoặc không công việc nào. |
| BR-INS-03 | Truy vết cốt lõi | Chuỗi truy vết bắt buộc: Vết lỗi phát hiện → Công việc → Phụ tùng/Vật tư → Kiểm định chất lượng → Hóa đơn → Bàn giao xe. |

### 4.6. Lên kế hoạch Công việc & Nhân công

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-JOB-01 | Nguồn công việc | Công việc có thể sinh từ vết lỗi phát hiện, gói dịch vụ mẫu, đề xuất của Trợ lý AI hoặc tạo thủ công. |
| BR-JOB-02 | Dòng nhân công | Dòng nhân công gắn với công việc; loại công việc lấy từ danh mục cấu hình sẵn; đơn giá giờ công được cố định khi tạo/duyệt báo giá. |
| BR-JOB-03 | Công việc – Phụ tùng | Một công việc có thể dùng 0..N phụ tùng/vật tư. Mọi phụ tùng thực dùng phải gắn đúng công việc. |

### 4.7. Tính giá & Báo giá

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-PRI-01 | Tiền nhân công | Tiền nhân công = Số giờ định mức × Đơn giá giờ công (đơn giá theo loại công việc, được cố định tại thời điểm duyệt báo giá). |
| BR-PRI-02 | Tổng Sửa chữa | Tổng Sửa chữa = Tiền công + Tiền phụ tùng + Vật tư + Phí đã duyệt. |
| BR-PRI-03 | Tổng Bảo dưỡng | Tổng Bảo dưỡng = Giá gói cố định + Nhân công phát sinh + Phụ tùng phát sinh. |
| BR-PRI-04 | Tổng Chăm sóc xe | Tổng Chăm sóc xe = Giá gói theo kích cỡ xe + Dịch vụ bổ sung. |
| BR-PRI-05 | Tổng thanh toán (Không thuế) | Tổng cuối báo giá/hóa đơn khách hàng = Tổng trước giảm − Chiết khấu (Thuế đầu ra bằng 0 VNĐ). |
| BR-QUO-01 | Cố định đơn giá | Báo giá lưu cố định đơn giá tại thời điểm **Đã duyệt**, không bị ảnh hưởng khi bảng giá danh mục hoặc giá vốn kho thay đổi về sau. |
| BR-QUO-02 | Phê duyệt báo giá | Khách hàng tự phê duyệt/từ chối báo giá trực tuyến hoặc Cố vấn ghi nhận kết quả phê duyệt của khách; duyệt thành công tự động chuyển phụ tùng sang **Đang giữ chỗ**. |
| BR-QUO-03 | Khóa báo giá | Báo giá đã ở trạng thái **Đã duyệt** thì bị khóa cố định, không được chỉnh sửa. |

### 4.8. Thực hiện Công việc

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-EXE-01 | Điều kiện bắt đầu | Công việc chỉ được bắt đầu thi công khi báo giá đã **Đã duyệt** và đủ phụ tùng trong kho. |
| BR-EXE-02 | Hoàn thành | Công việc chỉ được đánh dấu **Hoàn thành** sau khi ghi nhận kết quả và số lượng phụ tùng thực dùng. |

### 4.9. Kiểm định chất lượng

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-QC-01 | Đạt / Không đạt | Kết quả kiểm định Không đạt không được coi là Đạt. |
| BR-QC-02 | Điều kiện hoàn thành dịch vụ | Dịch vụ chỉ chuyển sang trạng thái Hoàn thành khi kiểm định chất lượng Đạt. |
| BR-QC-03 | Sửa lại | Khi kiểm định Không đạt, hệ thống tự động tạo công việc **Cần sửa lại** để thợ khắc phục. |

### 4.10. Hóa đơn & Thanh toán

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-INV-01 | Truy vết dòng hóa đơn | Từng dòng trên hóa đơn phải truy vết về Dịch vụ, Công việc, Nhân công, Phụ tùng/Vật tư hoặc Phụ phí. |
| BR-INV-02 | Không sửa trực tiếp | Hóa đơn ở trạng thái **Đã phát hành** không được sửa trực tiếp. |
| BR-INV-03 | Yêu cầu thanh toán | Cố vấn chỉ gửi yêu cầu thanh toán khi toàn bộ công việc hoàn thành, kiểm định chất lượng Đạt và chi phí đã duyệt. |
| BR-INV-04 | Số tiền còn phải trả | Số tiền còn phải trả = Tổng hóa đơn − Thanh toán hợp lệ. Không chấp nhận thanh toán vượt quá số tiền còn phải trả. |
| BR-INV-05 | Xác nhận tài chính | Trạng thái hoàn tất tài chính tự động đạt khi hóa đơn chuyển **Đã thanh toán**. Hệ thống tự thông báo cho Cố vấn sau khi thanh toán thành công. |

### 4.11. Bàn giao & Đóng phiếu

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-REL-01 | Cổng bàn giao xe | Chỉ bàn giao xe khi: Công việc hoàn thành + Kiểm định Đạt + Hóa đơn **Đã thanh toán** (hoặc luồng hủy dịch vụ xuất trả xe sớm). |
| BR-CLO-01 | Cổng đóng hồ sơ | Chỉ **Cố vấn dịch vụ / Quản trị viên** (hoặc hệ thống tự động ngay sau khi bàn giao xe) được đóng Phiếu công việc sang **Đã đóng hồ sơ** khi: Xe đã bàn giao + Không còn công việc mở/sửa lại + Không còn phụ tùng đang giữ chỗ + Mọi hóa đơn hợp lệ đều **Đã thanh toán**. **Quản lý dịch vụ chỉ có quyền xem Phiếu công việc ở chế độ chỉ đọc**, không đóng phiếu. |
| BR-HIS-01 | Lịch sử dịch vụ | Lịch sử dịch vụ chỉ được ghi nhận sau khi Phiếu công việc đạt trạng thái **Đã bàn giao** hoặc **Đã đóng hồ sơ**. |

### 4.12. Kho hàng

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-INV-ITEM-01 | Mã phụ tùng | Mỗi phụ tùng có mã định danh duy nhất, phân loại rõ ràng (Phụ tùng, Vật tư tiêu hao, Hóa chất, Phụ kiện) và đơn vị tính cơ sở. |
| BR-INV-ITEM-02 | Giá vốn bình quân | Giá vốn mới = (SL cũ × Giá vốn cũ + SL nhập × Giá nhập ròng trước VAT) / (SL cũ + SL nhập). Áp dụng bình quân gia quyền di động sau mỗi lần ghi sổ phiếu nhập (**Đã ghi sổ**). Chứng từ nhập kho từ nhà cung cấp hỗ trợ thuế VAT đầu vào (`0%`, `8%`, `10%` hoặc tùy chỉnh). |
| BR-INV-ITEM-03 | Không âm tồn kho | Không cho phép xuất kho vượt số lượng tồn thực tế. |
| BR-INV-ITEM-04 | Tồn thực tế | Tồn thực tế = Tồn đầu + Nhập + Hoàn trả − Xuất. Mọi thay đổi tồn phải được ghi nhận trên Thẻ kho. |
| BR-INV-ITEM-05 | Không sửa tồn trực tiếp | Mọi thay đổi tồn kho bắt buộc thông qua chứng từ nhập kho (Bản nháp / Đã ghi sổ / Đã hủy) do Quản lý dịch vụ/Quản trị viên thực hiện, hoặc xuất/hoàn trả phụ tùng gắn theo công việc khi Cố vấn điều phối Phiếu công việc (chức năng lập phiếu điều chỉnh kiểm kê thủ công chưa mở trên giao diện hiện tại). |
| BR-INV-ITEM-06 | Xuất kho theo công việc | Khi Cố vấn bắt đầu thi công Phiếu công việc/Công việc, hệ thống tự động xuất kho, trừ tồn thực tế, ghi nhận giao dịch xuất trên Thẻ kho và lưu giá vốn tại thời điểm xuất. |
| BR-INV-ITEM-07 | Hoàn trả từ công việc | Khi hoàn thành công việc hoặc hủy xuất trả xe sớm, hệ thống hoàn lại phần phụ tùng dư (số lượng đã xuất trừ thực dùng) về tồn thực tế và ghi nhận giao dịch hoàn trả trên Thẻ kho theo đúng giá vốn xuất. |
| BR-INV-ITEM-08 | Danh mục phụ tùng | Mỗi phụ tùng phải thuộc đúng một danh mục phụ tùng; không được xóa vĩnh viễn danh mục nếu đã có phụ tùng tham chiếu, chỉ chuyển sang trạng thái **Ngừng hoạt động**. |
| BR-INV-ITEM-09 | Tính duy nhất mã phụ tùng | Mã phụ tùng phải duy nhất trong toàn hệ thống. Hệ thống hỗ trợ tự sinh mã từ tên danh mục và thương hiệu khi tạo mới. |

### 4.13. Danh mục nền tảng

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-MDT-01 | Không xóa vĩnh viễn | Không xóa vĩnh viễn danh mục (Dịch vụ, Loại công việc, Nhân viên...) đã có giao dịch tham chiếu, chỉ chuyển sang trạng thái **Ngừng hoạt động**. |
| BR-MDT-02 | Dịch vụ hoạt động | Chỉ dịch vụ ở trạng thái **Đang hoạt động** mới được sử dụng trong Phiếu công việc và hiển thị trên Cổng thông tin công khai. |
| BR-MDT-03 | Mẫu công việc | Mẫu công việc định nghĩa loại công việc, giờ định mức, phụ tùng/vật tư mặc định và yêu cầu kiểm định chất lượng. |
| BR-MDT-04 | Mẫu kiểm định | Tiêu chí kiểm tra/kiểm định có tên, phân loại bắt buộc/không bắt buộc và thứ tự hiển thị. |

### 4.14. Bảo hành & Trợ lý AI

| Mã | Tên | Quy tắc |
|----|-----|---------|
| BR-WAR-01 | Thời hạn bảo hành | Bảo hành tính thuần theo số tháng kể từ ngày xuất xưởng/hoàn tất của phiếu có thu phí; trả về 2 trạng thái **Còn hạn** hoặc **Quá hạn** (không tính theo số km). |
| BR-WAR-02 | Hóa đơn bảo hành 0đ | Khi phát hành hóa đơn 0 đồng, hệ thống tự động chuyển hóa đơn sang **Đã thanh toán** và Phiếu công việc sang **Đã quyết toán tài chính**. |
| BR-AI-01 | An toàn Trợ lý AI | Trợ lý AI tư vấn khách hàng chỉ truy xuất dữ liệu cá nhân thuộc đúng tài khoản đang đăng nhập, tuân thủ giá không thuế 0%, và không tự ý đặt lịch bảo hành qua trò chuyện; Gợi ý công việc/phụ tùng bằng AI cho Cố vấn ở mức tham khảo/áp dụng vào bản kế hoạch nháp, khóa khi đã chuyển sang **Chờ thanh toán**. |

---

## 5. Công thức tính giá

| Mã | Công thức |
|----|-----------|
| CT-PRICE01 | **Tiền nhân công = Số giờ định mức × Đơn giá giờ công** *(Đơn giá theo loại công việc; cố định khi duyệt báo giá)* |
| CT-PRICE02 | **Tổng Sửa chữa = Nhân công + Phụ tùng + Vật tư + Phí đã duyệt** |
| CT-PRICE03 | **Tổng Bảo dưỡng = Giá gói + Nhân công phát sinh + Phụ tùng phát sinh** |
| CT-PRICE04 | **Tổng Chăm sóc xe = Giá gói theo kích cỡ xe + Dịch vụ bổ sung** |
| CT-PRICE05 | **Tổng thanh toán = Tổng trước giảm − Chiết khấu** *(Không thuế bán ra: Thuế = 0 VNĐ)* |
| CT-INV01 | **Giá vốn bình quân mới = (SL cũ × Giá vốn cũ + SL nhập × Đơn giá ròng) / (SL cũ + SL nhập)** *(Đơn giá ròng trước VAT đầu vào)* |
| CT-INV02 | **Tồn thực tế = Tồn đầu + Nhập + Hoàn trả − Xuất** |
| CT-BILL01 | **Tổng hóa đơn = Tổng hạng mục tính phí được duyệt − Chiết khấu** *(Không thuế: Thuế = 0 VNĐ)* |
| CT-BILL02 | **Còn phải trả = Tổng hóa đơn − Thanh toán hợp lệ** |

---

## 6. Quy trình nghiệp vụ đầu-cuối

```
[Khách] Đặt lịch / Vãng lai / Cứu hộ / Bảo hành
   → [Nhân viên quầy] Tiếp nhận → Hàng đợi tiếp nhận
      → [Cố vấn] Tạo Phiếu công việc
         → [Cố vấn] Ghi nhận hiện trạng xe (Số km, Nhiên liệu, Phản ánh, Ảnh)
            → [Cố vấn] Kiểm tra xe 2D → Vết lỗi phát hiện
               → [Cố vấn] Thêm Dịch vụ vào Phiếu công việc
                  → [Cố vấn] Lên kế hoạch Công việc (từ Vết lỗi / Mẫu / AI Gợi ý / Thủ công)
                     → [Cố vấn] Khai báo Nhân công + Phụ tùng dự kiến (kèm AI Gợi ý)
                        → [Cố vấn] Tạo Báo giá → Gửi → [Khách/Cố vấn] Duyệt/Từ chối (→ Đang giữ chỗ kho)
                           → [Cố vấn] Bắt đầu thi công & Tự động xuất kho phụ tùng cho Công việc
                              → [Cố vấn] Theo dõi thi công (Hoàn thành & Tự động hoàn trả phụ tùng thừa)
                                 → [Cố vấn / Kiểm định] Kiểm định chất lượng (Đạt / Không đạt → Sửa lại)
                                    → [Cố vấn] Gửi yêu cầu thanh toán
                                       → [Nhân viên quầy] Tạo Hóa đơn → Thu tiền (Tiền mặt / Thẻ / VietQR)
                                          → [Cố vấn / Quầy] Bàn giao xe (Cổng bàn giao xe)
                                             → [Cố vấn / Hệ thống] Đóng Phiếu công việc (Cổng đóng hồ sơ)
                                                → Sổ bảo dưỡng & Thời hạn bảo hành được cập nhật
```
*(Ghi chú: Quản lý dịch vụ giám sát toàn bộ tiến trình trên Bảng điều hành xưởng ở chế độ chỉ đọc Phiếu công việc, đồng thời quản lý Nhập kho nhà cung cấp và theo dõi Báo cáo vận hành/Bảo hành).*

---

## 7. Yêu cầu phi chức năng

| ID | Thuộc tính | Yêu cầu |
|----|-----------|---------|
| NFR-01 | Tiện dụng | Cổng Khách hàng dùng ngôn ngữ trạng thái thân thiện; biểu mẫu có kiểm tra hợp lệ rõ ràng. |
| NFR-02 | Tương thích đa thiết bị | Dùng tốt trên máy tính; màn hình Ghi nhận hiện trạng và Kiểm định chất lượng hỗ trợ máy tính bảng. |
| NFR-03 | Bảo mật | Mật khẩu mã hóa một chiều; kiểm soát phân quyền theo vai trò và quyền sở hữu dữ liệu; không hiển thị giá vốn cho Khách hàng. |
| NFR-04 | Toàn vẹn dữ liệu | Đảm bảo toàn vẹn giao dịch cho: duyệt báo giá, biến động kho, hóa đơn/thanh toán và bàn giao/đóng hồ sơ. |
| NFR-05 | Truy vết | Truy vết tối thiểu: Vết lỗi → Công việc → Phụ tùng → Kiểm định → Hóa đơn → Bàn giao xe. |
| NFR-06 | Hiệu năng | Danh sách có phân trang/bộ lọc; thao tác thông thường phản hồi dưới 3 giây trong môi trường vận hành chuẩn. |
| NFR-07 | Bảo trì | Kiến trúc phân tách rõ theo phân hệ nghiệp vụ: định danh, lịch hẹn, phiếu công việc, định giá, kho, kiểm định, hóa đơn/thanh toán, bàn giao, bảo hành. |
| NFR-08 | Kiểm thử | Quy tắc tính giá, liên kết vết lỗi–công việc, tồn kho không âm, kiểm định chất lượng và cổng bàn giao có bộ kiểm thử tự động. |
| NFR-09 | Triển khai | Hệ thống chạy ổn định trên môi trường vận hành chuẩn với đầy đủ thành phần lưu trữ dữ liệu, xử lý nghiệp vụ và giao diện web. |

---

## 8. Tóm tắt Trạng thái Đối tượng

| Đối tượng | Các trạng thái nghiệp vụ |
|-----------|---------------|
| Lịch hẹn | Chờ xác nhận → Đã xác nhận → Đã đến xưởng / Đã dời lịch / Đã hủy |
| Hồ sơ tiếp nhận | Đang chờ tiếp nhận → Đã tạo phiếu công việc / Đã hủy |
| Phiếu công việc | Tiếp nhận (Bản nháp) → Đang lập kế hoạch → Chờ duyệt báo giá → Đã duyệt → Đang sửa chữa → Chờ thanh toán → Đã quyết toán tài chính → Đã bàn giao → Đã đóng hồ sơ *(hoặc Đã hủy)* |
| Công việc | Đã lên kế hoạch → Đang thực hiện → Hoàn thành → Đạt kiểm định / Cần sửa lại |
| Báo giá | Bản nháp → Đã gửi khách → Đã duyệt / Bị từ chối |
| Hóa đơn | Bản nháp → Đã phát hành → Đã thanh toán / Đã hủy |
| Giao dịch thanh toán | Chờ thanh toán → Thanh toán thành công / Thanh toán thất bại |
| Phiếu nhập kho | Bản nháp → Đã ghi sổ / Đã hủy |

---

*Tài liệu này mô tả nghiệp vụ và quy tắc kinh doanh của hệ thống, không đề cập đến kỹ thuật triển khai bên dưới.*
