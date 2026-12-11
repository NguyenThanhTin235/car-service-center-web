# ĐẶC TẢ USE CASE – HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ

> **Phiên bản:** 3.2
> **Cập nhật:** 2026-11-29

---

## MỤC LỤC

| Nhóm | UC ID | Số lượng |
|------|-------|----------|
| **Khách vãng lai** | UC-01 đến UC-03 | 3 use case |
| **Khách hàng** | UC-04 đến UC-16, UC-80 | 14 use case |
| **Nhân viên quầy dịch vụ** | UC-17 đến UC-28 | 12 use case |
| **Cố vấn dịch vụ** | UC-29 đến UC-43 | 15 use case |
| **Quản lý dịch vụ** | UC-44 đến UC-54, UC-88 đến UC-91 | 15 use case |
| **Quản trị viên** | UC-55 đến UC-78 | 24 use case |
| **Hệ thống tự động** | UC-79 | 1 use case |
| **Phân hệ quản lý bảo hành** | UC-81 đến UC-86 | 6 use case |
| **Trợ lý AI Chatbot** | UC-87 | 1 use case |
| **Tổng cộng** | **UC-01 đến UC-91** | **91 use case** |

---

# PHẦN 1 – KHÁCH VÃNG LAI

---

## UC-01 – Xem thông tin website

| **Mã Use case**    | UC-01 |
| ------------------ | ------ |
| **Tên Use case**   | Xem thông tin website |
| **Mô tả**          | Mọi người dùng kể cả chưa đăng nhập đều có thể xem thông tin công khai trên trang chủ của trung tâm: giới thiệu, danh mục và bảng giá tham khảo các dịch vụ, quy trình phục vụ 8 bước, thông tin liên hệ và bản đồ chỉ đường. |
| **Đối tượng**      | Khách vãng lai, Khách hàng |
| **Tiền điều kiện** | Không có. Người dùng truy cập trực tiếp vào website trung tâm. |
| **Hậu điều kiện**  | Thành công: Người dùng xem được thông tin công khai, danh mục dịch vụ, quy trình và vị trí trung tâm mong muốn. |
| **Luồng cơ bản**   | 1. Người dùng truy cập địa chỉ website của trung tâm.<br>2. Hệ thống hiển thị trang chủ với thông tin giới thiệu, dịch vụ nổi bật, quy trình 8 bước và lời mời đặt lịch.<br>3. Người dùng di chuyển đến khu vực Dịch vụ, lọc theo danh mục (Sửa chữa, Bảo dưỡng, Rửa xe, Chăm sóc xe) hoặc nhập từ khóa tìm kiếm để tra cứu bảng giá tham khảo (giá cố định, giá theo kích cỡ xe, hoặc khảo sát và báo giá).<br>4. Người dùng có thể nhấn nút Đặt lịch trên thẻ dịch vụ để chuyển sang quy trình đăng nhập hoặc đặt lịch hẹn. |
| **Luồng thay thế** | [Xem quy trình và bản đồ chỉ đường] Tại bước 2, người dùng điều hướng đến mục Quy trình hoặc Liên hệ:<br>2a. Hệ thống hiển thị chi tiết quy trình dịch vụ 8 bước hoặc bản đồ kèm tùy chọn chỉ đường từ vị trí hiện tại. |
| **Luồng ngoại lệ** | Tại bước 3, nếu không có dịch vụ nào khớp với từ khóa tìm kiếm hoặc danh mục đã chọn, hệ thống hiển thị thông báo không tìm thấy dịch vụ phù hợp. |

---

## UC-02 – Đăng ký tài khoản

| **Mã Use case**    | UC-02 |
| ------------------ | ------ |
| **Tên Use case**   | Đăng ký tài khoản |
| **Mô tả**          | Khách vãng lai tự tạo tài khoản mới trên hệ thống bằng cách cung cấp thông tin cá nhân và mật khẩu. Hệ thống gửi mã xác thực OTP về email để xác minh danh tính trước khi hoàn tất đăng ký. |
| **Đối tượng**      | Khách vãng lai |
| **Tiền điều kiện** | Khách vãng lai chưa có tài khoản và có địa chỉ email hợp lệ chưa được đăng ký trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Tài khoản được tạo, khách hàng được tự động đăng nhập và chuyển đến trang chủ.<br>Thất bại: Hệ thống thông báo lỗi, tài khoản không được tạo. |
| **Luồng cơ bản**   | 1. Khách vãng lai truy cập trang đăng ký.<br>2. Khách vãng lai điền đầy đủ thông tin: họ tên, số điện thoại, địa chỉ email và mật khẩu.<br>3. Khách vãng lai nhấn nút Đăng ký và Nhận mã OTP.<br>4. Hệ thống kiểm tra email và số điện thoại chưa tồn tại trong hệ thống.<br>5. Hệ thống gửi mã OTP có hiệu lực 5 phút về địa chỉ email đã nhập.<br>6. Khách vãng lai mở email và nhập mã OTP nhận được vào ô xác thực.<br>7. Khách vãng lai nhấn Xác nhận mã OTP.<br>8. Hệ thống xác minh mã OTP còn hiệu lực, tạo tài khoản, tự động đăng nhập và chuyển khách hàng đến trang chủ. |
| **Luồng thay thế** | [Gửi lại mã OTP] Tại bước 6, nếu khách vãng lai chưa nhận được mã hoặc mã đã hết hiệu lực:<br>6a. Khách vãng lai chọn Gửi lại mã OTP.<br>7a. Hệ thống gửi mã OTP mới và tính lại 5 phút hiệu lực.<br>8a. Quay lại bước 6. |
| **Luồng ngoại lệ** | Tại bước 4, nếu email hoặc số điện thoại đã tồn tại trong hệ thống, hệ thống hiển thị thông báo yêu cầu dùng thông tin khác. Use case quay lại bước 2.<br><br>Tại bước 8, nếu mã OTP không đúng hoặc đã hết hiệu lực, hệ thống thông báo lỗi và cho phép nhập lại hoặc gửi lại mã. |

---

## UC-03 – Đăng nhập

| **Mã Use case**    | UC-03 |
| ------------------ | ------ |
| **Tên Use case**   | Đăng nhập |
| **Mô tả**          | Người dùng đăng nhập vào hệ thống bằng email và mật khẩu để truy cập các chức năng tương ứng với vai trò của mình. |
| **Đối tượng**      | Tất cả người dùng đã có tài khoản |
| **Tiền điều kiện** | Người dùng đã có tài khoản ở trạng thái Đang hoạt động và chưa đăng nhập. |
| **Hậu điều kiện**  | Thành công: Phiên làm việc được mở, người dùng được chuyển đến trang chủ tương ứng với vai trò.<br>Thất bại: Hệ thống thông báo lỗi, phiên làm việc không được mở. |
| **Luồng cơ bản**   | 1. Người dùng truy cập trang đăng nhập.<br>2. Người dùng nhập địa chỉ email và mật khẩu.<br>3. Người dùng nhấn Đăng nhập.<br>4. Hệ thống xác thực thông tin, kiểm tra tài khoản đang hoạt động và mở phiên làm việc.<br>5. Hệ thống chuyển người dùng đến trang chủ tương ứng với vai trò. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 4, nếu email không tồn tại, mật khẩu không đúng hoặc tài khoản đang bị khóa, hệ thống hiển thị thông báo lỗi tương ứng. Use case quay lại bước 2. |

---

# PHẦN 2 – KHÁCH HÀNG

---

## UC-04 – Đăng xuất

| **Mã Use case**    | UC-04 |
| ------------------ | ------ |
| **Tên Use case**   | Đăng xuất |
| **Mô tả**          | Người dùng kết thúc phiên làm việc hiện tại trên hệ thống. Thao tác này áp dụng cho tất cả các vai trò trong hệ thống. |
| **Đối tượng**      | Tất cả người dùng đã đăng nhập |
| **Tiền điều kiện** | Người dùng đang trong phiên đăng nhập. |
| **Hậu điều kiện**  | Thành công: Phiên làm việc kết thúc hoàn toàn, mọi cửa sổ đang mở cùng phiên được đồng bộ đăng xuất và hệ thống chuyển người dùng về trang đăng nhập. |
| **Luồng cơ bản**   | 1. Người dùng chọn Đăng xuất từ menu tài khoản.<br>2. Hệ thống hủy hiệu lực phiên làm việc hiện tại, đồng bộ trạng thái đăng xuất trên các cửa sổ đang mở và xóa thông tin đăng nhập đã lưu.<br>3. Hệ thống chuyển người dùng về trang đăng nhập. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Không có. |

---

## UC-05 – Khôi phục mật khẩu

| **Mã Use case**    | UC-05 |
| ------------------ | ------ |
| **Tên Use case**   | Khôi phục mật khẩu |
| **Mô tả**          | Khách hàng quên mật khẩu có thể yêu cầu đặt lại mật khẩu ngay tại trang đăng nhập. Hệ thống gửi mã xác thực OTP về địa chỉ email đã đăng ký để xác minh danh tính trước khi cho phép đặt mật khẩu mới. Tài khoản nhân viên do Quản trị viên cấp và đặt lại mật khẩu. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng có tài khoản trong hệ thống và có quyền truy cập vào hộp thư email đã đăng ký. |
| **Hậu điều kiện**  | Thành công: Mật khẩu mới được cập nhật; khách hàng được chuyển đến trang đăng nhập.<br>Thất bại: Hệ thống thông báo lỗi, mật khẩu không thay đổi. |
| **Luồng cơ bản**   | 1. Tại trang đăng nhập, khách hàng chọn Quên mật khẩu.<br>2. Khách hàng nhập địa chỉ email đã đăng ký và nhấn Gửi mã xác nhận.<br>3. Hệ thống kiểm tra email tồn tại và gửi mã OTP có hiệu lực 5 phút về hộp thư email.<br>4. Khách hàng mở email và nhập mã OTP nhận được vào ô xác thực.<br>5. Khách hàng nhấn Xác nhận mã OTP.<br>6. Hệ thống xác minh mã OTP còn hiệu lực và cho phép đặt mật khẩu mới.<br>7. Khách hàng nhập mật khẩu mới và nhập lại để xác nhận.<br>8. Khách hàng nhấn Cập nhật mật khẩu.<br>9. Hệ thống cập nhật mật khẩu mới và chuyển khách hàng về trang đăng nhập. |
| **Luồng thay thế** | [Gửi lại mã OTP] Tại bước 4, nếu khách hàng chưa nhận được mã hoặc mã đã hết hiệu lực:<br>4a. Khách hàng chọn Gửi lại mã OTP.<br>5a. Hệ thống gửi mã OTP mới và tính lại 5 phút hiệu lực.<br>6a. Khách hàng quay lại bước 4. |
| **Luồng ngoại lệ** | Tại bước 3, nếu email không tồn tại trong hệ thống, hệ thống hiển thị thông báo lỗi và yêu cầu nhập lại từ bước 2.<br>Tại bước 5, nếu mã OTP không đúng hoặc hết hiệu lực, hệ thống thông báo lỗi; khách hàng có thể thử lại hoặc chọn Gửi lại mã.<br>Tại bước 8, nếu mật khẩu mới và mật khẩu xác nhận không khớp, hệ thống thông báo lỗi và yêu cầu nhập lại từ bước 7. |

---

## UC-06 – Cập nhật hồ sơ cá nhân

| **Mã Use case**    | UC-06 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật hồ sơ cá nhân |
| **Mô tả**          | Khách hàng xem và cập nhật thông tin cá nhân của mình trong hệ thống, bao gồm họ tên, số điện thoại và địa chỉ. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin cá nhân được lưu và cập nhật trong hệ thống.<br>Thất bại: Hệ thống thông báo lỗi, thông tin không thay đổi. |
| **Luồng cơ bản**   | 1. Khách hàng chọn mục Hồ sơ cá nhân trên thanh điều hướng.<br>2. Hệ thống hiển thị thông tin hiện tại của khách hàng.<br>3. Khách hàng nhấn Chỉnh sửa, sau đó thay đổi các thông tin cần cập nhật gồm họ tên, số điện thoại, địa chỉ.<br>4. Khách hàng nhấn Lưu thay đổi và xác nhận lưu.<br>5. Hệ thống kiểm tra tính hợp lệ, lưu thông tin mới và hiển thị thông báo cập nhật thành công. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 3, khách hàng chọn Hủy: Hệ thống đóng chế độ chỉnh sửa và giữ nguyên thông tin cũ. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc số điện thoại bị trùng với tài khoản khác, hệ thống từ chối lưu và hiển thị thông báo lỗi tại trường tương ứng. |

---

## UC-07 – Thêm phương tiện

| **Mã Use case**    | UC-07 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm phương tiện |
| **Mô tả**          | Khách hàng đăng ký thêm phương tiện cá nhân vào hồ sơ để thuận tiện đặt lịch hẹn và theo dõi bảo dưỡng. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Phương tiện mới được lưu vào hồ sơ của khách hàng và hiển thị trong danh sách xe.<br>Thất bại: Hệ thống thông báo lỗi, phương tiện không được thêm. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Xe của tôi và chọn Thêm xe mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin phương tiện.<br>3. Khách hàng nhập đầy đủ các thông tin bắt buộc (biển số xe, hãng xe, dòng xe) và thông tin tùy chọn (năm sản xuất, màu sắc, kích cỡ xe).<br>4. Khách hàng nhấn Thêm xe.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu và bảo đảm biển số xe chưa tồn tại trong hệ thống.<br>6. Hệ thống lưu thông tin phương tiện mới, hiển thị thông báo thành công và cập nhật lại danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, khách hàng chọn Hủy: Hệ thống đóng biểu mẫu và quay lại màn hình trước đó mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc biển số xe đã tồn tại trong hệ thống, hệ thống hiển thị thông báo lỗi cụ thể tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-08 – Xem phương tiện

| **Mã Use case**    | UC-08 |
| ------------------ | ------ |
| **Tên Use case**   | Xem phương tiện |
| **Mô tả**          | Khách hàng xem danh sách các phương tiện thuộc sở hữu của mình cùng thông tin cơ bản và trạng thái hoạt động hoặc đang sửa chữa tại xưởng. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách phương tiện của khách hàng được hiển thị đầy đủ và chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Xe của tôi.<br>2. Hệ thống tải và hiển thị danh sách toàn bộ phương tiện của khách hàng gồm: biển số, hãng xe, dòng xe, năm sản xuất, màu sắc, kích cỡ, trạng thái hoạt động và trạng thái phiếu công việc đang xử lý tại xưởng nếu có. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2, nếu khách hàng chưa đăng ký phương tiện nào, hệ thống hiển thị trạng thái trống kèm nút gợi ý thêm xe ngay.<br><br>Tại bước 2, nếu không thể tải dữ liệu do sự cố kết nối, hệ thống hiển thị thông báo lỗi và cho phép thử lại. |

---

## UC-09 – Cập nhật phương tiện

| **Mã Use case**    | UC-09 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật phương tiện |
| **Mô tả**          | Khách hàng chỉnh sửa thông tin của phương tiện đã đăng ký trong hồ sơ cá nhân để bảo đảm thông tin luôn chính xác. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và phương tiện cần chỉnh sửa đang tồn tại trong hồ sơ của mình. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của phương tiện được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, thông tin cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Xe của tôi và chọn Chỉnh sửa trên thẻ phương tiện cần cập nhật.<br>2. Hệ thống hiển thị biểu mẫu với các thông tin hiện tại của phương tiện.<br>3. Khách hàng thay đổi các trường thông tin cần thiết (biển số, hãng xe, dòng xe, năm sản xuất, màu sắc, kích cỡ xe).<br>4. Khách hàng nhấn Lưu thay đổi.<br>5. Hệ thống kiểm tra tính hợp lệ và bảo đảm biển số xe không trùng với phương tiện khác.<br>6. Hệ thống lưu thay đổi, hiển thị thông báo cập nhật thành công và làm mới danh sách phương tiện. |
| **Luồng thay thế** | [Hủy thao tác] Tại hộp thoại nhập liệu, khách hàng chọn Hủy: Hệ thống đóng biểu mẫu và quay lại danh sách mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu dữ liệu không hợp lệ hoặc biển số mới bị trùng với phương tiện khác trong hệ thống, hệ thống hiển thị thông báo lỗi tương ứng và yêu cầu chỉnh sửa lại. Use case quay lại bước 3. |

---

## UC-10 – Xóa phương tiện

| **Mã Use case**    | UC-10 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa phương tiện |
| **Mô tả**          | Khách hàng thực hiện xóa hoặc ngừng sử dụng phương tiện trong hồ sơ cá nhân, đồng thời có thể kích hoạt lại các phương tiện đã ngừng hoạt động. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và phương tiện cần xử lý thuộc quyền sở hữu của khách hàng. |
| **Hậu điều kiện**  | Thành công: Phương tiện được xóa vĩnh viễn (nếu chưa có lịch sử giao dịch), chuyển sang trạng thái Ngừng hoạt động (nếu đã có lịch sử) hoặc được kích hoạt lại thành Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu được giữ nguyên. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Xe của tôi và chọn Xóa (với xe chưa có lịch sử) hoặc Vô hiệu hóa (với xe đã có lịch sử) trên thẻ phương tiện.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Khách hàng nhấn Xác nhận.<br>4. Hệ thống kiểm tra điều kiện ràng buộc của phương tiện:<br>- Nếu phương tiện đang có phiếu công việc chưa kết thúc (chưa ở trạng thái Đã đóng hồ sơ hoặc Đã hủy), chuyển sang luồng ngoại lệ.<br>- Nếu phương tiện đã phát sinh lịch sử (lịch hẹn, phiếu tiếp nhận hoặc phiếu công việc), hệ thống chuyển trạng thái phương tiện sang Ngừng hoạt động.<br>- Nếu phương tiện chưa từng phát sinh lịch sử nào, hệ thống xóa vĩnh viễn phương tiện khỏi danh sách.<br>5. Hệ thống hiển thị thông báo thành công và cập nhật lại danh sách. |
| **Luồng thay thế** | [Kích hoạt lại phương tiện] Đối với phương tiện đang ở trạng thái Ngừng hoạt động:<br>1a. Khách hàng chọn nút Kích hoạt lại trên thẻ phương tiện.<br>2a. Hệ thống chuyển trạng thái phương tiện về Đang hoạt động, hiển thị thông báo thành công và cập nhật danh sách.<br><br>[Hủy thao tác] Tại bước 2, khách hàng chọn Hủy: Hệ thống đóng hộp thoại xác nhận và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu phương tiện đang có phiếu công việc chưa hoàn tất, hệ thống từ chối xóa và thông báo không thể xóa xe đang trong quá trình xử lý tại xưởng. |

---

## UC-11 – Đặt lịch hẹn

| **Mã Use case**    | UC-11 |
| ------------------ | ------ |
| **Tên Use case**   | Đặt lịch hẹn |
| **Mô tả**          | Khách hàng tạo mới lịch hẹn dịch vụ cho phương tiện của mình trong khung giờ hoạt động của trung tâm. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống và có ít nhất một phương tiện ở trạng thái Đang hoạt động. |
| **Hậu điều kiện**  | Thành công: Lịch hẹn mới được lưu ở trạng thái Chờ xác nhận, hệ thống gửi email và thông báo trong ứng dụng cho khách hàng, đồng thời thông báo cho Nhân viên quầy dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, lịch hẹn không được tạo. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập màn hình đặt lịch hẹn và chọn Đặt lịch mới.<br>2. Hệ thống hiển thị biểu mẫu chọn phương tiện, dịch vụ mong muốn, ngày giờ hẹn và ghi chú.<br>3. Khách hàng nhập đầy đủ các thông tin bắt buộc và nhấn Lưu lịch hẹn.<br>4. Hệ thống kiểm tra tính hợp lệ của dữ liệu:<br>- Thời gian hẹn không nằm trong quá khứ.<br>- Nằm trong ngày và khung giờ làm việc cho phép của trung tâm (mặc định không nhận đặt vào Chủ nhật, khung 08:00 - 17:00).<br>- Phương tiện chưa có lịch hẹn nào đang mở (Chờ xác nhận, Đã xác nhận, Đã dời lịch, Đã tiếp nhận) trong cùng ngày.<br>5. Hệ thống lưu lịch hẹn mới ở trạng thái Chờ xác nhận, gửi email và thông báo xác nhận cho khách hàng, đồng thời gửi thông báo cho Nhân viên quầy dịch vụ. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, khách hàng chọn Đóng hoặc Quay lại: Hệ thống đóng biểu mẫu và quay lại màn hình trước đó mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 4, nếu thiếu thông tin bắt buộc, thời gian hẹn rơi vào Chủ nhật, ngoài giờ làm việc, trong quá khứ hoặc phương tiện đã có lịch hẹn khác trong cùng ngày, hệ thống hiển thị thông báo lỗi cụ thể và yêu cầu điều chỉnh. Use case quay lại bước 3. |

---

## UC-12 – Xem lịch hẹn

| **Mã Use case**    | UC-12 |
| ------------------ | ------ |
| **Tên Use case**   | Xem lịch hẹn |
| **Mô tả**          | Khách hàng xem tổng quan các lịch hẹn của mình theo dạng lịch tháng và mở xem thông tin chi tiết từng lịch hẹn. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Lịch tháng và chi tiết lịch hẹn được hiển thị chính xác theo yêu cầu.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Lịch hẹn dịch vụ.<br>2. Hệ thống tải và hiển thị các lịch hẹn của khách hàng trên Lịch tháng theo từng ngày.<br>3. Khách hàng có thể chuyển đổi tháng trước hoặc tháng sau để xem lịch hẹn ở các thời điểm khác.<br>4. Khách hàng nhấp chọn một lịch hẹn cụ thể trên lịch.<br>5. Hệ thống mở hộp thoại chi tiết lịch hẹn gồm thời gian, phương tiện, danh sách dịch vụ, trạng thái, ghi chú và các nút dời hoặc hủy lịch nếu trạng thái cho phép. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2, nếu không có lịch hẹn nào trong tháng hiện tại, lịch hiển thị trống và cho phép khách hàng đặt lịch mới.<br><br>Tại bước 5, nếu lịch hẹn không tồn tại hoặc không thuộc quyền sở hữu của khách hàng, hệ thống thông báo từ chối truy cập. |

---

## UC-13 – Dời lịch hẹn

| **Mã Use case**    | UC-13 |
| ------------------ | ------ |
| **Tên Use case**   | Dời lịch hẹn |
| **Mô tả**          | Khách hàng thay đổi thời gian hoặc thông tin của lịch hẹn chưa được trung tâm xác nhận. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và lịch hẹn cần dời đang ở trạng thái cho phép khách tự chỉnh sửa (Chờ xác nhận hoặc Đã dời lịch). |
| **Hậu điều kiện**  | Thành công: Thời gian mới của lịch hẹn được lưu, hệ thống gửi email và thông báo trong ứng dụng cho khách hàng cùng Nhân viên quầy dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu được giữ nguyên. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập màn hình lịch hẹn và mở chi tiết lịch hẹn cần dời.<br>2. Khách hàng chọn Dời ngày/giờ.<br>3. Hệ thống hiển thị biểu mẫu với các thông tin hiện tại của lịch hẹn.<br>4. Khách hàng thay đổi ngày giờ hẹn hoặc ghi chú cần thiết và nhấn Xác nhận dời lịch.<br>5. Hệ thống kiểm tra trạng thái lịch hẹn (chỉ cho phép khi đang là Chờ xác nhận hoặc Đã dời lịch) và kiểm tra ràng buộc thời gian (trong giờ làm việc, không quá khứ, không trùng lịch cùng xe trong ngày).<br>6. Hệ thống lưu thay đổi, gửi email và thông báo cho khách hàng, gửi thông báo cho Nhân viên quầy dịch vụ và làm mới giao diện lịch hẹn. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, khách hàng chọn Hủy: Hệ thống đóng biểu mẫu và quay lại màn hình trước đó mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu lịch hẹn đã được trung tâm xác nhận (Đã xác nhận), đã tiếp nhận (Đã tiếp nhận) hoặc đã hủy (Đã hủy), hệ thống từ chối cho khách tự dời lịch và hướng dẫn liên hệ Hotline trung tâm.<br><br>Tại bước 5, nếu thời gian mới không hợp lệ hoặc trùng lịch xe trong ngày, hệ thống hiển thị thông báo lỗi và yêu cầu chọn lại. Use case quay lại bước 4. |

---

## UC-14 – Hủy lịch hẹn

| **Mã Use case**    | UC-14 |
| ------------------ | ------ |
| **Tên Use case**   | Hủy lịch hẹn |
| **Mô tả**          | Khách hàng hủy một lịch hẹn chưa được trung tâm xác nhận kèm theo lý do hủy. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và lịch hẹn cần hủy chưa chuyển sang trạng thái Đã xác nhận, Đã tiếp nhận hoặc Đã hủy. |
| **Hậu điều kiện**  | Thành công: Lịch hẹn chuyển sang trạng thái Đã hủy kèm lý do hủy, hệ thống gửi email và thông báo cho khách hàng cùng Nhân viên quầy dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu được giữ nguyên. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập màn hình lịch hẹn và mở chi tiết lịch hẹn cần hủy.<br>2. Khách hàng chọn Hủy lịch.<br>3. Hệ thống hiển thị hộp thoại xác nhận yêu cầu nhập lý do hủy bắt buộc.<br>4. Khách hàng nhập lý do hủy và nhấn Xác nhận hủy.<br>5. Hệ thống kiểm tra trạng thái hợp lệ của lịch hẹn và tính đầy đủ của lý do hủy.<br>6. Hệ thống cập nhật trạng thái lịch hẹn sang Đã hủy và lưu lý do hủy.<br>7. Hệ thống gửi email và thông báo cho khách hàng, gửi thông báo cho Nhân viên quầy dịch vụ, hiển thị thông báo thành công và cập nhật lại lịch hẹn. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 3, khách hàng chọn Quay lại: Hệ thống đóng hộp thoại và giữ nguyên lịch hẹn. |
| **Luồng ngoại lệ** | Tại bước 5, nếu khách hàng bỏ trống lý do hủy, hệ thống yêu cầu nhập lý do trước khi xác nhận.<br><br>Tại bước 5, nếu lịch hẹn đã Đã xác nhận, Đã tiếp nhận hoặc Đã hủy trước đó, hệ thống từ chối thao tác và hướng dẫn khách hàng liên hệ Hotline trung tâm. |

---

## UC-15 – Theo dõi tiến độ sửa chữa

| **Mã Use case**    | UC-15 |
| ------------------ | ------ |
| **Tên Use case**   | Theo dõi tiến độ sửa chữa |
| **Mô tả**          | Khách hàng xem trạng thái tổng quát của xe đang được xử lý tại xưởng: đang ở giai đoạn nào, hạng mục dịch vụ nào đã xong, hạng mục nào đang thực hiện và các vấn đề phát hiện trên xe mà cố vấn đã chia sẻ. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Xe của khách hàng đang có phiếu công việc hoạt động trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Khách hàng xem được trạng thái tiến độ theo từng dịch vụ và các thông tin kiểm tra được công khai. |
| **Luồng cơ bản**   | 1. Khách hàng vào mục Tiến độ sửa chữa.<br>2. Hệ thống hiển thị danh sách các phiếu công việc đang hoạt động của khách hàng.<br>3. Khách hàng chọn phiếu công việc muốn xem.<br>4. Hệ thống hiển thị trạng thái tiến độ tổng quát (Tiếp nhận, Đang lập kế hoạch, Chờ duyệt báo giá, Đã duyệt, Đang sửa chữa, Chờ thanh toán, Đã quyết toán tài chính) và danh sách từng dịch vụ kèm trạng thái thực hiện.<br>5. Khách hàng có thể xem chi tiết các vấn đề phát hiện trên xe mà nhân viên đã công khai hoặc chuyển nhanh sang xem báo giá và hóa đơn tương ứng. |
| **Luồng thay thế** | [Không có xe đang sửa] Tại bước 2, nếu khách hàng không có phiếu công việc nào đang hoạt động, hệ thống hiển thị thông báo trạng thái trống kèm gợi ý đặt lịch hẹn mới hoặc xem lịch sử sửa chữa. |
| **Luồng ngoại lệ** | Nếu phiếu công việc không thuộc quyền sở hữu của khách hàng, hệ thống từ chối truy cập. |

---

## UC-16 – Xem hóa đơn

| **Mã Use case**    | UC-16 |
| ------------------ | ------ |
| **Tên Use case**   | Xem hóa đơn |
| **Mô tả**          | Khách hàng xem chi tiết hóa đơn dịch vụ của phiếu công việc, kiểm tra các khoản chi phí, trạng thái thanh toán, tải xuống bản in PDF hoặc thanh toán trực tuyến bằng mã QR chuyển khoản đối với hóa đơn chưa thanh toán. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Phiếu công việc của khách hàng đã có hóa đơn ở trạng thái Đã phát hành hoặc Đã thanh toán. |
| **Hậu điều kiện**  | Thành công: Khách hàng xem được chi tiết hóa đơn, tải file PDF hoặc hoàn tất thanh toán trực tuyến qua mã QR.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải hóa đơn hoặc giao dịch thanh toán trực tuyến thất bại. |
| **Luồng cơ bản**   | 1. Khách hàng vào mục Hóa đơn dịch vụ hoặc chọn xem hóa đơn từ trang Tiến độ sửa chữa.<br>2. Hệ thống hiển thị danh sách hóa đơn kèm số tiền, mã phiếu công việc và trạng thái (Đã phát hành hoặc Đã thanh toán).<br>3. Khách hàng chọn một hóa đơn để xem bảng kê chi tiết các hạng mục (dịch vụ, nhân công, phụ tùng, chiết khấu), tổng thanh toán và tải xuống bản PDF khi cần. |
| **Luồng thay thế** | [Thanh toán trực tuyến qua mã QR] Đối với hóa đơn đang ở trạng thái Đã phát hành có số tiền cần thanh toán lớn hơn 0 đồng:<br>3a. Khách hàng nhấn nút Thanh toán trực tuyến.<br>3b. Hệ thống khởi tạo giao dịch thanh toán động qua chuyển khoản VietQR kèm mã QR có hiệu lực trong 15 phút.<br>3c. Khách hàng dùng ứng dụng ngân hàng quét mã QR thanh toán.<br>3d. Khi hệ thống nhận xác nhận thanh toán thành công, hóa đơn tự động chuyển sang trạng thái Đã thanh toán, phiếu công việc chuyển sang trạng thái Đã quyết toán tài chính và gửi biên lai điện tử cho khách hàng. |
| **Luồng ngoại lệ** | Tại bước 3b, nếu mã QR hết thời gian hiệu lực 15 phút hoặc giao dịch thất bại, hệ thống đánh dấu giao dịch thất bại và cho phép khách hàng tạo lại mã thanh toán mới. |



# PHẦN 3 – NHÂN VIÊN QUẦY DỊCH VỤ

---

## UC-17 – Đặt lịch hẹn

| **Mã Use case**    | UC-17 |
| ------------------ | ------ |
| **Tên Use case**   | Đặt lịch hẹn |
| **Mô tả**          | Nhân viên quầy dịch vụ tạo mới lịch hẹn dịch vụ thay cho khách hàng qua điện thoại hoặc trực tiếp tại quầy. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập vào hệ thống. Khách hàng và phương tiện đã tồn tại trong hệ thống (hoặc được tạo mới hồ sơ khách hàng). |
| **Hậu điều kiện**  | Thành công: Lịch hẹn mới được lưu ở trạng thái Chờ xác nhận, hiển thị trong danh sách lịch hẹn và gửi email xác nhận cho khách hàng.<br>Thất bại: Hệ thống thông báo lỗi, lịch hẹn không được tạo. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập màn hình quản lý lịch hẹn và chọn Thêm lịch hẹn mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin lịch hẹn.<br>3. Nhân viên chọn khách hàng, phương tiện, dịch vụ dự kiến, ngày giờ hẹn và ghi chú.<br>4. Nhân viên nhấn Xác nhận đặt lịch.<br>5. Hệ thống kiểm tra tính hợp lệ của thời gian hẹn (trong giờ làm việc, không ở quá khứ) và bảo đảm phương tiện chưa có lịch hẹn đang mở khác trong cùng ngày.<br>6. Hệ thống lưu lịch hẹn mới ở trạng thái Chờ xác nhận, gửi email xác nhận cho khách hàng, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, nhân viên chọn Đóng hoặc Quay lại: Hệ thống đóng biểu mẫu và quay lại màn hình trước đó mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc, thời gian nằm ngoài giờ hoạt động hoặc phương tiện đã có lịch hẹn đang mở trong cùng ngày, hệ thống hiển thị thông báo lỗi cụ thể tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-18 – Xem lịch hẹn

| **Mã Use case**    | UC-18 |
| ------------------ | ------ |
| **Tên Use case**   | Xem lịch hẹn |
| **Mô tả**          | Nhân viên quầy dịch vụ tra cứu, lọc, xem chi tiết lịch hẹn và thực hiện xác nhận các lịch hẹn đang chờ xử lý. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách, chi tiết lịch hẹn được hiển thị chính xác hoặc lịch hẹn được chuyển sang trạng thái Đã xác nhận.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu hoặc thao tác xác nhận không hợp lệ. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập màn hình quản lý lịch hẹn.<br>2. Hệ thống tải và hiển thị danh sách lịch hẹn theo ngày hoặc theo tháng.<br>3. Nhân viên nhập từ khóa tìm kiếm (tên khách hàng, số điện thoại, biển số) hoặc chọn bộ lọc trạng thái để thu hẹp kết quả.<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Nhân viên chọn một lịch hẹn cụ thể để xem chi tiết thông tin khách hàng, xe, dịch vụ và ghi chú. |
| **Luồng thay thế** | [Xác nhận lịch hẹn] Đối với lịch hẹn đang ở trạng thái Chờ xác nhận hoặc Đã dời lịch:<br>5a. Nhân viên nhấn Xác nhận lịch hẹn sau khi liên hệ khách hàng.<br>5b. Hệ thống chuyển trạng thái lịch hẹn sang Đã xác nhận, đồng thời gửi thông báo và email cho khách hàng. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có lịch hẹn nào khớp tiêu chí, hệ thống hiển thị thông báo không tìm thấy dữ liệu phù hợp.<br><br>Tại bước 5a, nếu lịch hẹn đã bị hủy hoặc đã tiếp nhận trước đó, hệ thống từ chối xác nhận và thông báo lỗi. |

---

## UC-19 – Dời lịch hẹn

| **Mã Use case**    | UC-19 |
| ------------------ | ------ |
| **Tên Use case**   | Dời lịch hẹn |
| **Mô tả**          | Nhân viên quầy dịch vụ cập nhật lại ngày giờ hẹn hoặc thông tin liên quan của lịch hẹn theo yêu cầu của khách hàng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập và lịch hẹn chưa chuyển sang trạng thái Đã tiếp nhận hoặc Đã hủy. |
| **Hậu điều kiện**  | Thành công: Thời gian và thông tin mới của lịch hẹn được lưu, hệ thống gửi email thông báo dời lịch cho khách hàng.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở chi tiết lịch hẹn cần điều chỉnh.<br>2. Nhân viên chọn Đổi giờ hẹn.<br>3. Hệ thống hiển thị biểu mẫu với các thông tin hiện tại của lịch hẹn.<br>4. Nhân viên thay đổi ngày giờ hẹn, dịch vụ hoặc ghi chú cần thiết.<br>5. Nhân viên nhấn Cập nhật.<br>6. Hệ thống kiểm tra trạng thái hợp lệ (chưa tiếp nhận, chưa hủy), kiểm tra khung giờ hoạt động và không trùng lịch cùng xe trong ngày mới.<br>7. Hệ thống lưu thay đổi, gửi email thông báo cho khách hàng, hiển thị thông báo thành công và làm mới thông tin lịch hẹn. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, nhân viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 6, nếu thời gian mới nằm ngoài giờ làm việc, trong quá khứ hoặc trùng lịch của xe trong ngày, hệ thống hiển thị thông báo lỗi tương ứng và yêu cầu điều chỉnh. Use case quay lại bước 4.<br><br>Nếu lịch hẹn đã Đã tiếp nhận hoặc Đã hủy, hệ thống từ chối thao tác và thông báo không thể dời lịch. |

---

## UC-20 – Hủy lịch hẹn

| **Mã Use case**    | UC-20 |
| ------------------ | ------ |
| **Tên Use case**   | Hủy lịch hẹn |
| **Mô tả**          | Nhân viên quầy dịch vụ thực hiện hủy lịch hẹn khi khách hàng báo hủy hoặc không thể đến theo lịch đã đặt kèm theo lý do hủy bắt buộc. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập và lịch hẹn chưa ở trạng thái Đã tiếp nhận hoặc Đã hủy. |
| **Hậu điều kiện**  | Thành công: Lịch hẹn chuyển sang trạng thái Đã hủy kèm lý do hủy và gửi thông báo cho khách hàng.<br>Thất bại: Hệ thống thông báo lỗi, trạng thái lịch hẹn được giữ nguyên. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở chi tiết lịch hẹn cần hủy và chọn Hủy hẹn.<br>2. Hệ thống hiển thị hộp thoại xác nhận, yêu cầu nhập lý do hủy bắt buộc.<br>3. Nhân viên chọn hoặc nhập lý do hủy và nhấn Xác nhận hủy.<br>4. Hệ thống kiểm tra trạng thái hợp lệ của lịch hẹn và xác nhận đã có lý do hủy.<br>5. Hệ thống cập nhật trạng thái lịch hẹn sang Đã hủy, lưu lý do hủy và gửi email cùng thông báo trong ứng dụng cho khách hàng.<br>6. Hệ thống hiển thị thông báo hủy thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, nhân viên chọn Quay lại: Hệ thống đóng hộp thoại và giữ nguyên lịch hẹn. |
| **Luồng ngoại lệ** | Tại bước 4, nếu bỏ trống lý do hủy, hệ thống yêu cầu nhập lý do trước khi xác nhận.<br><br>Nếu lịch hẹn đã ở trạng thái Đã tiếp nhận hoặc đã hủy trước đó, hệ thống từ chối thao tác và thông báo lý do không thể hủy. |

---

## UC-21 – Tiếp nhận xe

| **Mã Use case**    | UC-21 |
| ------------------ | ------ |
| **Tên Use case**   | Tiếp nhận xe |
| **Mô tả**          | Nhân viên quầy đánh dấu khách có lịch hẹn đã đến xưởng, hoặc tạo phiếu tiếp nhận cho khách đến không có lịch hẹn và xe cứu hộ kéo đến. Mọi xe sau khi tiếp nhận được đưa vào hàng đợi để Cố vấn dịch vụ lập phiếu công việc. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Với khách có lịch hẹn: Lịch hẹn đã ở trạng thái Đã xác nhận.<br>Với khách vãng lai hoặc xe cứu hộ: Khách hàng và phương tiện đã tồn tại hoặc được tạo mới trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Phiếu tiếp nhận được tạo ở trạng thái Đang chờ tiếp nhận, lịch hẹn (nếu có) chuyển sang Đã tiếp nhận và xe hiển thị trên hàng đợi của Cố vấn dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, xe chưa được đưa vào hàng đợi. |
| **Luồng cơ bản**   | 1. Nhân viên quầy tìm lịch hẹn của khách trong danh sách lịch hẹn hôm nay.<br>2. Nhân viên chọn đúng lịch hẹn của khách hàng vừa đến.<br>3. Nhân viên nhấn Đánh dấu đã đến.<br>4. Hệ thống cập nhật trạng thái lịch hẹn thành Đã tiếp nhận, tạo phiếu tiếp nhận và đưa xe vào hàng đợi của Cố vấn dịch vụ. |
| **Luồng thay thế** | [Tiếp nhận khách vãng lai] Tại bước 1, khi khách đến trực tiếp không đặt hẹn trước:<br>1a. Nhân viên chọn Tiếp nhận khách vãng lai, tìm hoặc tạo nhanh hồ sơ khách hàng và phương tiện.<br>2a. Nhân viên ghi nhận nhu cầu dịch vụ và nhấn Tạo phiếu tiếp nhận.<br>3a. Hệ thống tạo phiếu tiếp nhận và đưa xe vào hàng đợi.<br><br>[Tiếp nhận xe cứu hộ] Tại bước 1, khi xe được kéo về xưởng:<br>1b. Nhân viên chọn Tiếp nhận xe cứu hộ, tìm hoặc tạo hồ sơ khách hàng và phương tiện.<br>2b. Nhân viên ghi nhận thông tin người hoặc đơn vị bàn giao xe và nhấn Tạo phiếu tiếp nhận xe cứu hộ.<br>3b. Hệ thống tạo phiếu tiếp nhận và đưa xe vào hàng đợi. |
| **Luồng ngoại lệ** | Tại bước 3 của luồng cơ bản, nếu lịch hẹn chưa ở trạng thái Đã xác nhận, hệ thống từ chối tiếp nhận và yêu cầu xác nhận lịch hẹn trước. |

---

## UC-22 – Thêm hồ sơ khách hàng

| **Mã Use case**    | UC-22 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm hồ sơ khách hàng |
| **Mô tả**          | Nhân viên quầy dịch vụ tạo mới hồ sơ khách hàng kèm danh sách phương tiện ban đầu (nếu có) vào hệ thống để lưu trữ và phục vụ tiếp nhận. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Hồ sơ khách hàng mới cùng phương tiện đi kèm được lưu vào hệ thống ở trạng thái Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, hồ sơ không được tạo. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập màn hình quản lý khách hàng và chọn Thêm mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin khách hàng và khu vực thêm phương tiện đi kèm.<br>3. Nhân viên nhập đầy đủ thông tin bắt buộc của khách hàng (họ tên, số điện thoại, email, địa chỉ) và thêm thông tin phương tiện nếu có (biển số, hãng xe, dòng xe, năm sản xuất, màu sắc, kích cỡ).<br>4. Nhân viên nhấn Lưu khách hàng và Phương tiện.<br>5. Hệ thống kiểm tra tính hợp lệ và bảo đảm không trùng số điện thoại, email hoặc biển số xe.<br>6. Hệ thống lưu hồ sơ mới, hiển thị thông báo thành công và cập nhật lại danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, nhân viên chọn Hủy bỏ: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc trùng số điện thoại, email hoặc biển số xe đã tồn tại, hệ thống hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-23 – Xem hồ sơ khách hàng

| **Mã Use case**    | UC-23 |
| ------------------ | ------ |
| **Tên Use case**   | Xem hồ sơ khách hàng |
| **Mô tả**          | Nhân viên quầy dịch vụ tra cứu, tìm kiếm, xem chi tiết hồ sơ khách hàng, danh sách phương tiện sở hữu và lịch sử sử dụng dịch vụ tại xưởng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách, thông tin chi tiết khách hàng, phương tiện và lịch sử dịch vụ được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập màn hình quản lý khách hàng.<br>2. Hệ thống tải và hiển thị danh sách hồ sơ khách hàng.<br>3. Nhân viên nhập từ khóa vào ô tìm kiếm hoặc sử dụng bộ lọc trạng thái (Đang hoạt động, Ngừng hoạt động) để thu hẹp kết quả.<br>4. Hệ thống cập nhật danh sách theo điều kiện lọc.<br>5. Nhân viên chọn một hồ sơ khách hàng để xem chi tiết thông tin cá nhân, danh sách xe đang quản lý và lịch sử các phiếu công việc ở chế độ chỉ đọc. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có hồ sơ nào khớp tiêu chí, hệ thống thông báo không tìm thấy dữ liệu phù hợp.<br><br>Tại bước 5, nếu hồ sơ không tồn tại hoặc không đủ quyền xem, hệ thống thông báo từ chối truy cập. |

---

## UC-24 – Cập nhật hồ sơ khách hàng

| **Mã Use case**    | UC-24 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật hồ sơ khách hàng |
| **Mô tả**          | Nhân viên quầy dịch vụ chỉnh sửa thông tin hồ sơ khách hàng hiện có, đồng thời thêm mới hoặc cập nhật thông tin phương tiện thuộc khách hàng đó. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy dịch vụ đã đăng nhập và hồ sơ khách hàng cần chỉnh sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin hồ sơ khách hàng và danh sách phương tiện được cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở chi tiết hồ sơ khách hàng cần chỉnh sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của khách hàng và danh sách phương tiện liên kết.<br>3. Nhân viên chỉnh sửa thông tin khách hàng hoặc thêm mới, cập nhật phương tiện thuộc hồ sơ.<br>4. Nhân viên nhấn Cập nhật hồ sơ khách hàng.<br>5. Hệ thống kiểm tra tính hợp lệ và tính duy nhất của số điện thoại, email, biển số xe.<br>6. Hệ thống lưu thay đổi, hiển thị thông báo cập nhật thành công và làm mới thông tin hiển thị. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, nhân viên chọn Hủy bỏ: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu dữ liệu không hợp lệ hoặc trùng số điện thoại, email hoặc biển số xe với hồ sơ khác, hệ thống hiển thị thông báo lỗi tương ứng và yêu cầu điều chỉnh lại. |

---

## UC-25 – Xóa hồ sơ khách hàng

| **Mã Use case**    | UC-25 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa hồ sơ khách hàng |
| **Mô tả**          | Nhân viên quầy dịch vụ thực hiện vô hiệu hóa (ngừng hoạt động) hoặc khôi phục lại hồ sơ khách hàng khi cần thiết. Việc xóa vĩnh viễn dữ liệu khách hàng chỉ thuộc thẩm quyền của Quản trị viên hệ thống khi hồ sơ chưa từng phát sinh giao dịch. |
| **Đối tượng**      | Nhân viên quầy dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với quyền phù hợp và hồ sơ khách hàng cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Hồ sơ khách hàng được chuyển sang trạng thái Ngừng hoạt động, được khôi phục về Đang hoạt động hoặc xóa vĩnh viễn (chỉ đối với Quản trị viên).<br>Thất bại: Hệ thống thông báo lỗi, hồ sơ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập danh sách khách hàng và chọn Vô hiệu hóa trên hồ sơ cần xử lý.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Nhân viên nhấn Vô hiệu hóa để xác nhận.<br>4. Hệ thống kiểm tra điều kiện ràng buộc: khách hàng không có phiếu công việc chưa đóng, không có hóa đơn chưa thanh toán hoặc đang lưu nháp, và không có lịch hẹn đang mở (Chờ xác nhận, Đã xác nhận, Đã dời lịch).<br>5. Hệ thống chuyển trạng thái hồ sơ khách hàng sang Ngừng hoạt động, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Khôi phục hồ sơ khách hàng] Đối với hồ sơ đang ở trạng thái Ngừng hoạt động:<br>1a. Nhân viên chọn Khôi phục trên hồ sơ khách hàng.<br>2a. Hệ thống chuyển trạng thái khách hàng về Đang hoạt động, hiển thị thông báo khôi phục thành công và cập nhật danh sách.<br><br>[Xóa vĩnh viễn hồ sơ khách hàng - Chỉ dành cho Quản trị viên]<br>1b. Quản trị viên chọn Xóa vĩnh viễn trên hồ sơ chưa phát sinh dữ liệu sửa chữa hay hóa đơn và nhấn xác nhận.<br>2b. Hệ thống kiểm tra bảo đảm không có dữ liệu giao dịch liên quan và xóa vĩnh viễn hồ sơ cùng phương tiện của khách hàng.<br><br>[Hủy thao tác] Tại bước 2, người dùng chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4 của luồng cơ bản, nếu khách hàng đang có phiếu công việc chưa đóng, hóa đơn nháp hoặc chưa thanh toán, hoặc lịch hẹn đang mở, hệ thống từ chối vô hiệu hóa và hiển thị lý do cụ thể.<br><br>Tại bước 2b của luồng thay thế, nếu hồ sơ đã có lịch sử giao dịch liên quan hoặc người thao tác không có vai trò Quản trị viên, hệ thống từ chối xóa vĩnh viễn. |

---

## UC-26 – Xem phiếu công việc

| **Mã Use case**    | UC-26 |
| ------------------ | ------ |
| **Tên Use case**   | Xem phiếu công việc |
| **Mô tả**          | Nhân viên quầy tra cứu trạng thái tổng quát của phiếu công việc để giải đáp nhanh tiến độ sửa chữa và tình trạng thanh toán cho khách hàng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy đã đăng nhập và phiếu công việc cần tra cứu đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Nhân viên xem được thông tin tóm tắt tiến độ và hóa đơn của phiếu công việc. |
| **Luồng cơ bản**   | 1. Nhân viên nhập tên khách hàng, biển số xe hoặc mã phiếu công việc vào ô tìm kiếm.<br>2. Hệ thống hiển thị danh sách kết quả phù hợp.<br>3. Nhân viên chọn phiếu công việc cần xem.<br>4. Hệ thống hiển thị thông tin tóm tắt ở chế độ chỉ đọc gồm trạng thái tổng thể của phiếu, danh sách dịch vụ kèm tiến độ từng dịch vụ và tình trạng hóa đơn. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2, nếu không tìm thấy phiếu nào khớp từ khóa, hệ thống thông báo không có kết quả phù hợp. |

---

## UC-27 – Xử lý hóa đơn

| **Mã Use case**    | UC-27 |
| ------------------ | ------ |
| **Tên Use case**   | Xử lý hóa đơn |
| **Mô tả**          | Sau khi phiếu công việc hoàn thành kiểm định chất lượng và được gửi yêu cầu thanh toán, nhân viên quầy dịch vụ xem trước chi phí, đối soát số lượng phụ tùng thực tế, lập hóa đơn nháp, điều chỉnh chiết khấu (nếu có) và phát hành hóa đơn chính thức gửi đến khách hàng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy đã đăng nhập và phiếu công việc đang ở trạng thái Chờ thanh toán. |
| **Hậu điều kiện**  | Thành công: Hóa đơn được tạo ở trạng thái Bản nháp, sau đó chuyển sang Đã phát hành và gửi thông báo kèm hóa đơn điện tử đến khách hàng (trường hợp tổng tiền sau giảm giá bằng 0 đồng, hóa đơn tự động chuyển thành Đã thanh toán).<br>Thất bại: Hệ thống thông báo lỗi, hóa đơn chưa được tạo hoặc chưa phát hành. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở danh sách phiếu công việc cần lập hóa đơn.<br>2. Tại phiếu công việc đang ở trạng thái Chờ thanh toán, nhân viên nhấn Lập hóa đơn.<br>3. Hệ thống tổng hợp chi phí từ báo giá ban đầu và báo giá bổ sung đã duyệt, đối soát số lượng phụ tùng thực tế sử dụng (đã xuất kho trừ đã hoàn trả kho) và áp dụng thuế suất đầu ra 0%.<br>4. Nhân viên kiểm tra bảng kê và nhấn Xác nhận tạo hóa đơn nháp.<br>5. Hệ thống lưu hóa đơn ở trạng thái Bản nháp.<br>6. (Tùy chọn) Tại chi tiết hóa đơn nháp, nhân viên nhấn Chỉnh chiết khấu, nhập số tiền hoặc tỷ lệ giảm giá kèm lý do giải trình bắt buộc để cập nhật tổng thanh toán.<br>7. Nhân viên nhấn Phát hành hóa đơn.<br>8. Hệ thống chuyển hóa đơn sang trạng thái Đã phát hành, khóa cố định các khoản chi phí và gửi email hóa đơn điện tử cùng thông báo đến khách hàng. Nếu tổng tiền thanh toán bằng 0 đồng, hệ thống tự động chuyển hóa đơn sang Đã thanh toán và chuyển phiếu công việc sang Đã quyết toán tài chính. |
| **Luồng thay thế** | [Hủy hóa đơn để lập lại] Tại hóa đơn ở trạng thái Bản nháp hoặc Đã phát hành nhưng chưa thanh toán:<br>1a. Nhân viên nhấn Hủy nháp hoặc Hủy hóa đơn và nhập lý do hủy bắt buộc.<br>2a. Hệ thống chuyển hóa đơn sang trạng thái Đã hủy và đưa phiếu công việc trở lại hàng chờ lập hóa đơn. |
| **Luồng ngoại lệ** | Tại bước 3 hoặc 4, nếu phiếu công việc chưa hoàn tất thi công hoặc chưa đạt kiểm định chất lượng, hệ thống từ chối tạo hóa đơn.<br><br>Tại bước 6, nếu mức chiết khấu vượt quá tổng tiền hoặc bỏ trống lý do giải trình, hệ thống từ chối lưu thay đổi.<br><br>Tại bước 7, nếu phiếu công việc đã có hóa đơn đang mở hoặc đã thanh toán trước đó, hệ thống ngăn chặn phát hành trùng lặp. |

---

## UC-28 – Xử lý thanh toán

| **Mã Use case**    | UC-28 |
| ------------------ | ------ |
| **Tên Use case**   | Xử lý thanh toán |
| **Mô tả**          | Nhân viên quầy dịch vụ thu tiền cho hóa đơn đã phát hành bằng Tiền mặt, Thẻ ngân hàng qua máy quẹt thẻ POS hoặc Mã QR chuyển khoản trực tuyến. Khi thanh toán đủ 100%, hệ thống tự động ghi nhận quyết toán tài chính, thông báo cho Cố vấn dịch vụ sẵn sàng bàn giao xe và gửi biên lai cho khách hàng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Hóa đơn đang ở trạng thái Đã phát hành và số tiền phải trả lớn hơn 0 đồng. |
| **Hậu điều kiện**  | Thành công: Giao dịch được ghi nhận, hóa đơn chuyển sang Đã thanh toán, phiếu công việc chuyển sang Đã quyết toán tài chính; hệ thống gửi biên lai cho khách hàng và thông báo cho Cố vấn dịch vụ.<br>Thất bại: Giao dịch thất bại hoặc bị hủy, hóa đơn giữ nguyên trạng thái Đã phát hành. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở hóa đơn cần thu tiền và nhấn Thu tiền ngay.<br>2. Hệ thống hiển thị hộp thoại thanh toán với 3 phương thức: Tiền mặt, Thẻ ngân hàng và Chuyển khoản VietQR.<br>3. Nhân viên thực hiện thu tiền theo phương thức khách hàng chọn:<br>- Tiền mặt: Nhập số tiền khách đưa (lớn hơn hoặc bằng số tiền hóa đơn), hệ thống tính tiền thừa trả khách và nhân viên nhấn Xác nhận đã thu tiền.<br>- Thẻ ngân hàng: Quẹt thẻ trên máy thanh toán, nhập mã giao dịch tham chiếu và nhấn Xác nhận đã thu tiền.<br>- Chuyển khoản VietQR: Hệ thống tạo mã QR thanh toán có hiệu lực 15 phút; khách hàng quét mã chuyển khoản và hệ thống tự động ghi nhận kết quả thanh toán ngay khi ngân hàng báo thành công.<br>4. Sau khi thanh toán hoàn tất, hệ thống chuyển hóa đơn sang trạng thái Đã thanh toán, chuyển phiếu công việc sang trạng thái Đã quyết toán tài chính, gửi email biên lai cho khách hàng và gửi thông báo cho Cố vấn dịch vụ sẵn sàng bàn giao xe. |
| **Luồng thay thế** | [Đổi phương thức khi chờ mã QR] Khi đang mở mã QR trực tuyến nhưng khách hàng đổi ý muốn trả tiền mặt hoặc thẻ, hoặc mã QR hết hạn 15 phút:<br>3a. Nhân viên đóng giao dịch mã QR hiện tại và chọn lại phương thức thanh toán khác. |
| **Luồng ngoại lệ** | Tại bước 3 (Tiền mặt), nếu số tiền khách đưa nhỏ hơn số tiền phải trả, hệ thống thông báo chưa đủ tiền và khóa nút xác nhận.<br><br>Tại bước 3 (Thẻ ngân hàng), nếu để trống mã giao dịch tham chiếu, hệ thống yêu cầu bổ sung trước khi xác nhận.<br><br>Tại bước 3 (Chuyển khoản VietQR), nếu giao dịch bị hủy, hết hạn hoặc sai lệch thông tin đối soát, hệ thống báo thất bại và giữ hóa đơn ở trạng thái Đã phát hành. |

---

# PHẦN 4 – CỐ VẤN DỊCH VỤ

---

## UC-29 – Tạo phiếu công việc

| **Mã Use case**    | UC-29 |
| ------------------ | ------ |
| **Tên Use case**   | Tạo phiếu công việc |
| **Mô tả**          | Cố vấn dịch vụ tiếp nhận phương tiện đang nằm trong hàng đợi để khởi tạo phiếu công việc, làm hồ sơ theo dõi xuyên suốt quá trình khám xe, báo giá, sửa chữa, kiểm định và bàn giao xe. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phương tiện đã được nhân viên quầy tiếp nhận và nằm trong hàng đợi ở trạng thái Đang chờ tiếp nhận. |
| **Hậu điều kiện**  | Thành công: Phiếu công việc được tạo ở trạng thái Bản nháp, liên kết với khách hàng, phương tiện và phiếu tiếp nhận; phiếu tiếp nhận chuyển sang Đã tạo phiếu công việc.<br>Thất bại: Hệ thống thông báo lỗi, phiếu không được tạo. |
| **Luồng cơ bản**   | 1. Cố vấn dịch vụ mở màn hình Hàng chờ tiếp nhận.<br>2. Cố vấn chọn một phương tiện đang chờ trong danh sách và nhấn Tạo phiếu công việc ngay.<br>3. Hệ thống tạo phiếu công việc mới với mã tự động, gán cố vấn phụ trách, liên kết thông tin khách hàng, xe và phiếu tiếp nhận.<br>4. Hệ thống thông báo tạo phiếu thành công và chuyển sang màn hình chi tiết phiếu công việc. |
| **Luồng thay thế** | [Chỉnh sửa thông tin khách hàng và phương tiện] Tại tiêu đề màn hình chi tiết phiếu công việc:<br>4a. Cố vấn có thể mở hộp thoại chỉnh sửa thông tin phương tiện (số khung VIN, màu sơn, năm sản xuất) hoặc thông tin khách hàng (họ tên, số điện thoại, email) và lưu thay đổi khi cần.<br><br>[Mở lại phiếu từ hàng đợi] Với xe đã được tạo phiếu (trạng thái Đã tạo phiếu công việc), cố vấn có thể nhấn Xem phiếu công việc để truy cập trực tiếp vào hồ sơ đang xử lý. |
| **Luồng ngoại lệ** | Tại bước 2, nếu hồ sơ tiếp nhận thiếu thông tin khách hàng hoặc phương tiện, hệ thống từ chối tạo phiếu và hiển thị thông báo lỗi cụ thể. |

---

## UC-30 – Ghi nhận tình trạng xe

| **Mã Use case**    | UC-30 |
| ------------------ | ------ |
| **Tên Use case**   | Ghi nhận tình trạng xe |
| **Mô tả**          | Cố vấn dịch vụ ghi nhận hiện trạng ban đầu của phương tiện lúc bàn giao vào xưởng gồm số km đồng hồ (ODO), mức nhiên liệu, vấn đề khách phản ánh, tình trạng bên ngoài, tài sản trên xe và ảnh minh chứng. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã được tạo và đang ở trạng thái Bản nháp hoặc Đang lập kế hoạch. |
| **Hậu điều kiện**  | Thành công: Thông tin tình trạng xe được lưu, phiếu công việc chuyển sang trạng thái Đang lập kế hoạch.<br>Thất bại: Hệ thống thông báo lỗi nếu thiếu thông tin bắt buộc. |
| **Luồng cơ bản**   | 1. Cố vấn mở chi tiết phiếu công việc và vào mục Tiếp nhận và Kiểm tra.<br>2. Tại khu vực Tình trạng xe lúc tiếp nhận, cố vấn nhập đầy đủ các thông tin:<br>- Số ODO hiện tại trên đồng hồ xe (km).<br>- Mức nhiên liệu hiện tại (E, 1/4, 1/2, 3/4, F).<br>- Vấn đề khách phản ánh hoặc yêu cầu dịch vụ.<br>- Tình trạng xe quan sát bên ngoài.<br>- Tài sản giá trị khách để trên xe (nếu có).<br>- Hình ảnh hiện trạng xe (nếu có).<br>3. Cố vấn nhấn Lưu biên bản tiếp nhận.<br>4. Hệ thống kiểm tra hợp lệ, lưu biên bản tiếp nhận và chuyển phiếu công việc sang trạng thái Đang lập kế hoạch. |
| **Luồng thay thế** | [Hủy chỉnh sửa] Khi đang sửa đổi thông tin tiếp nhận đã lưu trước đó, cố vấn nhấn Hủy chỉnh sửa để giữ nguyên dữ liệu cũ. |
| **Luồng ngoại lệ** | Tại bước 3, nếu số ODO bằng hoặc nhỏ hơn 0 hoặc bỏ trống bất kỳ trường bắt buộc nào (số ODO, mức nhiên liệu, vấn đề khách phản ánh, tình trạng quan sát bên ngoài), hệ thống từ chối lưu và hiển thị thông báo yêu cầu bổ sung. |

---

## UC-31 – Thêm hạng mục dịch vụ

| **Mã Use case**    | UC-31 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm hạng mục dịch vụ |
| **Mô tả**          | Cố vấn dịch vụ lựa chọn các gói dịch vụ từ danh mục chuẩn của trung tâm để thêm vào phiếu công việc hoặc cập nhật lại thông tin các hạng mục dịch vụ đã thêm. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Cố vấn dịch vụ đã đăng nhập và phiếu công việc đang ở trạng thái cho phép lập kế hoạch (Bản nháp hoặc Đang lập kế hoạch). |
| **Hậu điều kiện**  | Thành công: Hạng mục dịch vụ được thêm hoặc cập nhật đồng bộ trong phiếu công việc.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu phiếu giữ nguyên. |
| **Luồng cơ bản**   | 1. Tại mục Tiếp nhận và Kiểm tra hoặc Hạng mục sửa chữa, cố vấn nhấn Thêm dịch vụ.<br>2. Hệ thống hiển thị danh mục các dịch vụ đang hoạt động của trung tâm.<br>3. Cố vấn có thể nhập từ khóa để tìm dịch vụ theo tên và nhấp chọn dịch vụ cần thêm.<br>4. Hệ thống thêm hạng mục dịch vụ vào phiếu công việc và tự động đồng bộ hiển thị trên các mục liên quan. |
| **Luồng thay thế** | [Cập nhật hạng mục dịch vụ] Cố vấn mở chỉnh sửa thông tin hạng mục dịch vụ đã thêm (ghi chú hoặc thông tin liên quan) và nhấn Lưu để cập nhật.<br><br>[Không tìm thấy dịch vụ] Tại bước 3, nếu không có dịch vụ khớp từ khóa, hệ thống thông báo không tìm thấy dịch vụ phù hợp. |
| **Luồng ngoại lệ** | Tại bước 3, nếu dịch vụ đã tồn tại trong phiếu công việc, hệ thống đánh dấu hoặc ngăn không cho thêm trùng lặp. |

---

## UC-32 – Xóa hạng mục dịch vụ

| **Mã Use case**    | UC-32 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa hạng mục dịch vụ |
| **Mô tả**          | Cố vấn dịch vụ loại bỏ một hạng mục dịch vụ khỏi phiếu công việc khi khách hàng thay đổi nhu cầu hoặc không thực hiện hạng mục đó nữa. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đang ở trạng thái cho phép lập kế hoạch (Bản nháp hoặc Đang lập kế hoạch) và chưa có báo giá được duyệt cho hạng mục cần xóa. |
| **Hậu điều kiện**  | Thành công: Hạng mục dịch vụ và các công việc phụ thuộc chưa thi công được xóa khỏi phiếu công việc, chi phí ước tính được cập nhật lại.<br>Thất bại: Hệ thống từ chối xóa và thông báo lỗi. |
| **Luồng cơ bản**   | 1. Cố vấn truy cập mục Tiếp nhận và Kiểm tra hoặc Hạng mục sửa chữa trên phiếu công việc.<br>2. Tại thẻ dịch vụ cần loại bỏ, cố vấn chọn Xóa dịch vụ và xác nhận thao tác.<br>3. Hệ thống kiểm tra điều kiện hợp lệ, loại bỏ hạng mục dịch vụ khỏi phiếu và cập nhật lại danh sách cùng tổng chi phí ước tính. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, nếu chưa xác nhận xóa, cố vấn chọn hủy để giữ nguyên hạng mục dịch vụ. |
| **Luồng ngoại lệ** | Tại bước 2, nếu báo giá chứa dịch vụ này đã được khách hàng phê duyệt hoặc dịch vụ đã phát sinh công việc đang sửa chữa trong xưởng, hệ thống khóa thao tác xóa và thông báo không thể xóa dịch vụ đã duyệt hoặc đang thực hiện. |

---

## UC-33 – Kiểm tra xe

| **Mã Use case**    | UC-33 |
| ------------------ | ------ |
| **Tên Use case**   | Kiểm tra xe |
| **Mô tả**          | Cố vấn dịch vụ sử dụng sơ đồ thân xe trực quan để đánh dấu vị trí và loại khuyết tật quan sát được trên xe (móp méo, trầy xước, hư hỏng, rỉ sét, thiếu chi tiết), đính kèm ảnh chụp hiện trường, công khai thông tin cho khách hàng và tạo nhanh công việc xử lý tương ứng. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã được tạo và đã ghi nhận tình trạng xe; báo giá chưa được phê duyệt. |
| **Hậu điều kiện**  | Thành công: Các điểm đánh dấu và danh sách vấn đề phát hiện được lưu vào phiếu công việc, sẵn sàng liên kết tạo công việc xử lý.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu không được lưu. |
| **Luồng cơ bản**   | 1. Tại mục Tiếp nhận và Kiểm tra, cố vấn mở khu vực Kiểm tra thân xe hiển thị 5 góc nhìn của xe (bên phụ, đuôi xe, mui xe, đầu xe, bên lái).<br>2. Cố vấn chọn loại khuyết tật cần đánh dấu (Móp méo, Trầy xước, Hư hỏng, Rỉ sét hoặc Thiếu chi tiết) và nhấp chọn vị trí tương ứng trên sơ đồ xe.<br>3. Hệ thống ghim điểm đánh dấu lên sơ đồ và tự động thêm dòng ghi nhận vào danh sách vấn đề phát hiện.<br>4. Cố vấn nhập mô tả chi tiết cho vấn đề vừa phát hiện, tải lên ảnh chụp minh chứng (tùy chọn) và chọn có hiển thị công khai cho khách hàng hay không.<br>5. (Tùy chọn) Cố vấn nhấn Thêm công việc ngay tại dòng vấn đề phát hiện để tạo công việc sửa chữa liên kết. |
| **Luồng thay thế** | [Chỉnh sửa hoặc xóa đánh dấu] Trước khi báo giá được phê duyệt, cố vấn có thể cập nhật mô tả, thay ảnh minh chứng hoặc chọn xóa điểm đánh dấu chưa liên kết với công việc nào để gỡ khỏi sơ đồ xe. |
| **Luồng ngoại lệ** | Khi xóa điểm đánh dấu, nếu vấn đề phát hiện đã được liên kết với một công việc sửa chữa, hệ thống từ chối xóa và thông báo cần xóa hoặc hủy liên kết công việc trước.<br><br>Khi báo giá đã được phê duyệt hoặc xe đang sửa chữa, sơ đồ kiểm tra và danh sách vấn đề phát hiện tự động khóa ở chế độ chỉ đọc. |

---

## UC-34 – Lên kế hoạch công việc

| **Mã Use case**    | UC-34 |
| ------------------ | ------ |
| **Tên Use case**   | Lên kế hoạch công việc |
| **Mô tả**          | Cố vấn dịch vụ tạo, chỉnh sửa hoặc xóa các đầu việc kỹ thuật cần thực hiện trong phiếu công việc thông qua ba cách: tạo trực tiếp từ vấn đề phát hiện khi khám xe, tạo thủ công theo từng hạng mục dịch vụ, hoặc sử dụng trợ lý AI gợi ý kế hoạch công việc tự động. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã ghi nhận tình trạng xe và đang ở trạng thái cho phép lập kế hoạch (Bản nháp, Đang lập kế hoạch, hoặc bổ sung phát sinh khi đang sửa chữa). |
| **Hậu điều kiện**  | Thành công: Công việc mới được khởi tạo với mã công việc tự động, gắn với hạng mục dịch vụ và vấn đề phát hiện (nếu có), sẵn sàng cho bước khai báo nhân công, phụ tùng và báo giá.<br>Thất bại: Hệ thống thông báo lỗi, danh sách công việc giữ nguyên. |
| **Luồng cơ bản**   | 1. Cố vấn mở biểu mẫu Thêm công việc mới từ dòng vấn đề phát hiện ở mục Tiếp nhận và Kiểm tra hoặc từ mục Hạng mục sửa chữa.<br>2. Cố vấn nhập và chọn thông tin công việc: tên công việc, hạng mục dịch vụ thuộc phiếu (hoặc tạo nhanh hạng mục dịch vụ mới), loại công việc kỹ thuật, kỹ thuật viên đảm nhận, giờ công dự kiến, đơn giá nhân công (mặc định 150.000 đồng/giờ) và mô tả xử lý.<br>3. Cố vấn nhấn Lưu công việc.<br>4. Hệ thống tạo công việc mới với mã tự động ở trạng thái Đã lên kế hoạch, đồng bộ liên kết với vấn đề phát hiện (nếu tạo từ sơ đồ kiểm tra) và hiển thị trên danh sách công việc. |
| **Luồng thay thế** | [Đề xuất kế hoạch công việc bằng AI] Tại mục Hạng mục sửa chữa:<br>1a. Cố vấn nhấn Đề xuất bằng AI.<br>2a. Hệ thống phân tích phản ánh của khách hàng và các vấn đề phát hiện chưa xử lý để gợi ý danh sách hạng mục dịch vụ và công việc phù hợp.<br>3a. Cố vấn tích chọn các đề xuất phù hợp và nhấn Áp dụng vào Phiếu để hệ thống tự động tạo hàng loạt công việc.<br><br>[Chỉnh sửa hoặc xóa công việc] Trước khi báo giá được phê duyệt, cố vấn mở chi tiết thẻ công việc để cập nhật thông tin hoặc nhấn Xóa việc và xác nhận; nếu xóa công việc tạo từ vấn đề phát hiện, liên kết trên sơ đồ khám xe được giải phóng. |
| **Luồng ngoại lệ** | Nếu báo giá chứa công việc đã được khách hàng phê duyệt, công việc đã bắt đầu thi công hoặc đã xuất phụ tùng từ kho, hệ thống khóa chỉnh sửa và xóa, đồng thời thông báo phải lập báo giá bổ sung nếu có phát sinh mới. |

---

## UC-35 – Khai báo nhân công

| **Mã Use case**    | UC-35 |
| ------------------ | ------ |
| **Tên Use case**   | Khai báo nhân công |
| **Mô tả**          | Cố vấn dịch vụ phân loại công việc kỹ thuật, chỉ định kỹ thuật viên đảm nhận, định mức số giờ dự kiến và đơn giá nhân công cho từng đầu việc để làm căn cứ điều phối thi công và tính tiền công thợ trong báo giá. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã có ít nhất một công việc và báo giá chứa công việc đó chưa được phê duyệt. |
| **Hậu điều kiện**  | Thành công: Thông tin nhân công và kỹ thuật viên phụ trách được lưu cho công việc, hệ thống tính thành tiền nhân công dự kiến và gửi thông báo phân công đến kỹ thuật viên.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu nhân công giữ nguyên. |
| **Luồng cơ bản**   | 1. Tại hộp thoại tạo mới hoặc chỉnh sửa công việc, cố vấn chọn Loại công việc từ danh mục hệ thống.<br>2. Cố vấn chọn Kỹ thuật viên đảm nhận từ danh sách kỹ thuật viên đang hoạt động.<br>3. Cố vấn nhập Số giờ dự kiến và Đơn giá nhân công (mặc định 150.000 đồng/giờ).<br>4. Hệ thống tự động tính thành tiền nhân công dự kiến (Số giờ dự kiến nhân với Đơn giá nhân công).<br>5. Cố vấn nhấn Lưu công việc hoặc Cập nhật.<br>6. Hệ thống lưu thông tin nhân công, hiển thị tên kỹ thuật viên cùng định mức giờ trên thẻ công việc và gửi thông báo giao việc cho kỹ thuật viên được phân công. |
| **Luồng thay thế** | [Phân công lại kỹ thuật viên hoặc điều chỉnh định mức] Cố vấn mở lại chi tiết công việc khi chưa khóa báo giá, đổi sang kỹ thuật viên khác hoặc chỉnh giờ công, đơn giá rồi nhấn Cập nhật để lưu thay đổi. |
| **Luồng ngoại lệ** | Nếu báo giá đã được khách hàng phê duyệt, hệ thống khóa việc thay đổi giờ công và đơn giá nhân công trực tiếp, đồng thời yêu cầu lập báo giá bổ sung cho hạng mục phát sinh.<br><br>Nếu số giờ dự kiến nhỏ hơn hoặc bằng 0 hoặc đơn giá nhân công âm, hệ thống báo lỗi và từ chối lưu. |

---

## UC-36 – Khai báo phụ tùng

| **Mã Use case**    | UC-36 |
| ------------------ | ------ |
| **Tên Use case**   | Khai báo phụ tùng |
| **Mô tả**          | Cố vấn dịch vụ khai báo danh sách phụ tùng và vật tư dự kiến cần sử dụng cho từng công việc trên xe, hỗ trợ tìm kiếm trong kho, nhận gợi ý từ trợ lý AI và cảnh báo thiếu tồn kho. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã có ít nhất một công việc kỹ thuật và đang ở giai đoạn cho phép lập kế hoạch. |
| **Hậu điều kiện**  | Thành công: Phụ tùng được gắn vào công việc ở trạng thái Dự kiến, hiển thị trên danh sách vật tư của phiếu và cộng vào tổng chi phí dự kiến.<br>Thất bại: Hệ thống thông báo lỗi, phụ tùng không được lưu. |
| **Luồng cơ bản**   | 1. Cố vấn mở mục Phụ tùng trên phiếu công việc và nhấn Khai báo phụ tùng.<br>2. Hệ thống mở hộp thoại khai báo phụ tùng cho công việc.<br>3. Cố vấn chọn Công việc áp dụng trong danh sách các công việc đã tạo.<br>4. Cố vấn tìm kiếm và chọn phụ tùng từ kho (hiển thị tên, mã, đơn vị tính, đơn giá niêm yết và số lượng tồn khả dụng), hoặc sử dụng khung Gợi ý phụ tùng từ trợ lý AI để chọn nhanh linh kiện phù hợp.<br>5. Cố vấn nhập Số lượng dự kiến và kiểm tra Đơn giá dự kiến.<br>6. Nếu số lượng dự kiến lớn hơn số lượng tồn khả dụng trong kho, hệ thống hiển thị cảnh báo thiếu hàng để cố vấn chủ động thông báo bộ phận kho chuẩn bị nhưng vẫn cho phép lưu kế hoạch.<br>7. Cố vấn nhấn Khai báo phụ tùng.<br>8. Hệ thống lưu phụ tùng ở trạng thái Dự kiến và cập nhật bảng kê chi phí dự kiến của phiếu. |
| **Luồng thay thế** | [Chỉnh sửa hoặc xóa phụ tùng đã khai báo] Khi phụ tùng chưa xuất kho thi công, cố vấn có thể chọn chỉnh sửa số lượng, đơn giá hoặc chọn xóa phụ tùng khỏi công việc; hệ thống tự động tính lại tổng chi phí báo giá. |
| **Luồng ngoại lệ** | Tại bước 3, nếu phiếu công việc chưa có công việc nào, hệ thống khóa menu chọn công việc và thông báo "Cần tạo ít nhất một công việc trong mục Hạng mục sửa chữa trước khi thêm phụ tùng."<br><br>Nếu phụ tùng đã ở trạng thái Đã xuất kho cho kỹ thuật viên thi công, hệ thống khóa chức năng xóa và yêu cầu làm thủ tục hoàn trả kho trước.<br><br>Tại bước 5, nếu số lượng dự kiến nhỏ hơn hoặc bằng 0, hệ thống báo lỗi và không cho lưu. |

---

## UC-37 – Tạo báo giá

| **Mã Use case**    | UC-37 |
| ------------------ | ------ |
| **Tên Use case**   | Tạo báo giá |
| **Mô tả**          | Cố vấn dịch vụ tổng hợp các dịch vụ, nhân công và phụ tùng trong kế hoạch thành bản báo giá chi tiết, tự động tính giá theo cấu hình từng dịch vụ, áp dụng thuế suất đầu ra 0% và kiểm tra chống tạo báo giá trùng lặp. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đang ở trạng thái Bản nháp, Đang lập kế hoạch (hoặc Đang sửa chữa khi lập báo giá bổ sung) và có ít nhất một hạng mục có chi phí lớn hơn 0 đồng. |
| **Hậu điều kiện**  | Thành công: Bản báo giá mới được tạo ở trạng thái Bản nháp với đầy đủ chi tiết nhân công, dịch vụ và vật tư.<br>Thất bại: Hệ thống thông báo lỗi, không tạo bản báo giá mới. |
| **Luồng cơ bản**   | 1. Cố vấn mở mục Báo giá trên phiếu công việc và nhấn Tạo báo giá từ kế hoạch.<br>2. Hệ thống quét toàn bộ dịch vụ, công việc và phụ tùng đã lập kế hoạch, tính giá tương ứng theo từng loại dịch vụ:<br>- Dịch vụ giá cố định: lấy đúng đơn giá cố định đã cấu hình.<br>- Dịch vụ tính theo kích cỡ xe: tự động đối chiếu kích cỡ xe trên hồ sơ để áp dụng đúng mức giá.<br>- Dịch vụ tính theo nhân công và phụ tùng: tổng hợp tiền nhân công và vật tư chi tiết.<br>3. Hệ thống áp dụng mức thuế suất đầu ra 0% theo chính sách của trung tâm.<br>4. Hệ thống kiểm tra chống trùng lặp: nếu nội dung chi phí giống hệt báo giá đã lập trước đó, hệ thống mở lại bản báo giá hiện có kèm thông báo không có thay đổi mới.<br>5. Nếu có thay đổi hoặc là báo giá đầu tiên, hệ thống tạo mã báo giá theo phiên bản, lưu ở trạng thái Bản nháp và hiển thị bảng chiết tính chi phí. |
| **Luồng thay thế** | [Tạo báo giá bổ sung] Khi xe đang ở trạng thái Đang sửa chữa và phát sinh thêm hạng mục mới, cố vấn khai báo công việc, phụ tùng phát sinh rồi nhấn Tạo báo giá bổ sung để hệ thống lập riêng bản báo giá cho phần chi phí phát sinh trình khách duyệt.<br><br>[Tạo phiên bản báo giá mới] Khi báo giá trước đó ở trạng thái Bị từ chối, cố vấn điều chỉnh kế hoạch rồi nhấn Tạo báo giá mới để sinh phiên bản tiếp theo. |
| **Luồng ngoại lệ** | Tại bước 1, nếu phiếu chưa có hạng mục nào có chi phí, hệ thống báo lỗi yêu cầu lập kế hoạch trước khi tạo báo giá.<br><br>Nếu phiếu công việc đã Đã giao xe, Đã đóng hồ sơ hoặc Đã hủy, hệ thống khóa chức năng tạo báo giá. |

---

## UC-38 – Xem báo giá

| **Mã Use case**    | UC-38 |
| ------------------ | ------ |
| **Tên Use case**   | Xem báo giá |
| **Mô tả**          | Cố vấn dịch vụ, nhân viên liên quan hoặc khách hàng xem chi tiết bảng chiết tính chi phí của các phiên bản báo giá (tiền công, phụ tùng, chiết khấu, tổng thanh toán), theo dõi trạng thái phản hồi và tải bản in PDF. |
| **Đối tượng**      | Cố vấn dịch vụ, Khách hàng, Nhân viên quầy dịch vụ, Quản lý dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đã có ít nhất một bản báo giá được tạo. |
| **Hậu điều kiện**  | Thành công: Người dùng xem được chi tiết các phiên bản báo giá và tải xuống tài liệu PDF khi cần.<br>Thất bại: Hệ thống thông báo lỗi nếu không tìm thấy báo giá. |
| **Luồng cơ bản**   | 1. Người dùng mở mục Báo giá trên phiếu công việc (hoặc khách hàng mở đường dẫn báo giá được gửi qua email/ứng dụng).<br>2. Hệ thống hiển thị thanh chọn các phiên bản báo giá kèm trạng thái (Bản nháp, Đã gửi khách, Đã duyệt, Bị từ chối), thông tin khách hàng và xe, bảng kê chi tiết nhân công, phụ tùng, giảm giá chiết khấu và tổng thanh toán.<br>3. (Tùy chọn) Người dùng nhấn Tải PDF để xuất tệp báo giá phục vụ lưu trữ hoặc gửi khách hàng. |
| **Luồng thay thế** | [Khách hàng xem và phản hồi trực tuyến] Trên cổng trực tuyến dành cho khách hàng, cùng với bảng chi tiết báo giá ở trạng thái Đã gửi khách, hệ thống hiển thị các nút Đồng ý báo giá và Từ chối báo giá. |
| **Luồng ngoại lệ** | Nếu báo giá không tồn tại hoặc người dùng không có quyền xem hồ sơ này, hệ thống thông báo từ chối truy cập. |

---

## UC-39 – Cập nhật báo giá

| **Mã Use case**    | UC-39 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật báo giá |
| **Mô tả**          | Cố vấn dịch vụ điều chỉnh chiết khấu giảm giá (theo số tiền hoặc phần trăm) kèm lý do ưu đãi, cập nhật ghi chú hoặc đồng bộ lại số liệu kế hoạch trên báo giá chưa được khách hàng phê duyệt. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Báo giá đang ở trạng thái Bản nháp hoặc Đã gửi khách (không áp dụng cho báo giá Đã duyệt). |
| **Hậu điều kiện**  | Thành công: Mức chiết khấu, lý do ưu đãi, ghi chú và tổng tiền báo giá được cập nhật chính xác.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu báo giá được giữ nguyên. |
| **Luồng cơ bản**   | 1. Tại mục Báo giá, cố vấn mở báo giá chưa duyệt và nhấn Chỉnh sửa chiết khấu.<br>2. Hệ thống hiển thị hộp thoại điều chỉnh chiết khấu.<br>3. Cố vấn chọn hình thức giảm giá theo Số tiền mặt (VNĐ) hoặc Phần trăm (%), nhập giá trị ưu đãi và ghi rõ lý do áp dụng.<br>4. Hệ thống tự động tính lại tổng thanh toán sau giảm giá theo thuế suất 0%.<br>5. Cố vấn nhấn Lưu chiết khấu.<br>6. Hệ thống lưu thay đổi và cập nhật lại bảng chiết tính trên màn hình. |
| **Luồng thay thế** | [Cập nhật ghi chú báo giá] Cố vấn nhập hoặc sửa nội dung ghi chú kỹ thuật, điều khoản dặn dò khách hàng và nhấn Lưu ghi chú.<br><br>[Đồng bộ thay đổi kế hoạch] Khi kế hoạch công việc hoặc phụ tùng thay đổi trong lúc báo giá chưa duyệt, hệ thống cho phép cập nhật lại các dòng chi phí trên báo giá theo kế hoạch mới nhất. |
| **Luồng ngoại lệ** | Nếu báo giá đã ở trạng thái Đã duyệt, hệ thống khóa hoàn toàn thao tác chỉnh sửa và thông báo không thể thay đổi báo giá đã phê duyệt.<br><br>Tại bước 3, nếu mức chiết khấu âm, phần trăm vượt quá 100% hoặc số tiền giảm vượt quá tổng tiền trước giảm, hệ thống cảnh báo không hợp lệ và khóa nút lưu. |

---

## UC-40 – Duyệt báo giá

| **Mã Use case**    | UC-40 |
| ------------------ | ------ |
| **Tên Use case**   | Duyệt báo giá |
| **Mô tả**          | Cố vấn dịch vụ gửi báo giá cho khách hàng và ghi nhận quyết định phê duyệt hoặc từ chối (hoặc khách hàng tự phê duyệt trực tuyến). Khi báo giá được duyệt, hệ thống khóa chi phí, chuyển trạng thái phiếu công việc và tự động giữ chỗ phụ tùng trong kho. |
| **Đối tượng**      | Cố vấn dịch vụ, Khách hàng |
| **Tiền điều kiện** | Báo giá đang ở trạng thái Bản nháp hoặc Đã gửi khách. |
| **Hậu điều kiện**  | - Khi duyệt: Báo giá chuyển sang Đã duyệt và khóa chi phí; phiếu công việc chuyển sang Đã duyệt; phụ tùng chuyển sang Đang giữ chỗ; hệ thống mở quyền phân công điều phối thi công.<br>- Khi từ chối: Báo giá chuyển sang Bị từ chối kèm lý do phản hồi.<br>- Thất bại: Hệ thống thông báo lỗi, trạng thái giữ nguyên. |
| **Luồng cơ bản**   | 1. Cố vấn mở bản báo giá cần gửi duyệt và nhấn Gửi cho khách hàng duyệt để chuyển báo giá sang trạng thái Đã gửi khách và tự động gửi thông báo qua email/ứng dụng cho khách hàng.<br>2. Khi khách hàng đồng ý: khách nhấn Đồng ý báo giá trên cổng trực tuyến, hoặc cố vấn nhấn Khách đã đồng ý (Duyệt báo giá) khi khách xác nhận trực tiếp hoặc qua điện thoại.<br>3. Hệ thống hiển thị hộp thoại xác nhận và người dùng nhấn Xác nhận.<br>4. Hệ thống thực hiện đồng bộ:<br>- Chuyển trạng thái báo giá sang Đã duyệt và khóa cố định danh mục cùng đơn giá.<br>- Chuyển trạng thái phiếu công việc sang Đã duyệt (sẵn sàng chuyển sang Đang sửa chữa khi thợ bắt đầu làm việc).<br>- Chuyển trạng thái các phụ tùng trong báo giá từ Dự kiến sang Đang giữ chỗ trong kho.<br>- Gửi thông báo đến Cố vấn dịch vụ và Tổ điều phối để kỹ thuật viên bắt đầu thi công. |
| **Luồng thay thế** | [Khách hàng từ chối báo giá] Tại bước 2, khách hàng hoặc cố vấn chọn Từ chối báo giá và nhập lý do từ chối bắt buộc. Hệ thống chuyển báo giá sang trạng thái Bị từ chối và lưu lý do. Sau đó cố vấn có thể lập báo giá mới điều chỉnh hoặc thực hiện xuất trả xe sớm nếu khách hủy làm dịch vụ. |
| **Luồng ngoại lệ** | Nếu báo giá đã ở trạng thái Đã duyệt, hệ thống khóa các nút duyệt và từ chối; mọi phát sinh mới phải thực hiện qua báo giá bổ sung.<br><br>Nếu xe đã bắt đầu sửa chữa trong xưởng đối với báo giá chính, hệ thống không cho phép từ chối lại báo giá đã duyệt. |

---

## UC-41 – Hủy báo giá

| **Mã Use case**    | UC-41 |
| ------------------ | ------ |
| **Tên Use case**   | Hủy báo giá |
| **Mô tả**          | Cố vấn dịch vụ hủy bỏ bản báo giá bị lập sai hoặc không còn phù hợp trước khi khách hàng phê duyệt để đưa phiếu công việc quay lại bước lập kế hoạch dịch vụ. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Báo giá đang ở trạng thái Bản nháp hoặc Đã gửi khách, chưa được khách hàng phê duyệt. |
| **Hậu điều kiện**  | Thành công: Báo giá bị hủy khỏi phiếu công việc, phiếu công việc quay về trạng thái Đang lập kế hoạch.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu giữ nguyên. |
| **Luồng cơ bản**   | 1. Tại mục Báo giá, cố vấn chọn Hủy báo giá trên bản báo giá chưa duyệt cần loại bỏ.<br>2. Hệ thống hiển thị hộp thoại xác nhận hủy báo giá.<br>3. Cố vấn nhấn Xác nhận xóa.<br>4. Hệ thống xóa bản báo giá nháp đó, đưa trạng thái phiếu công việc quay về Đang lập kế hoạch và cho phép tạo lại báo giá mới. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, cố vấn chọn Quay lại: Hệ thống đóng hộp thoại và giữ nguyên báo giá.<br><br>[Khách hàng hủy dịch vụ và lấy lại xe] Nếu khách không muốn tiếp tục sửa chữa sau khi hủy báo giá, cố vấn chuyển sang quy trình xuất trả xe sớm. |
| **Luồng ngoại lệ** | Nếu báo giá đã ở trạng thái Đã duyệt, hoặc phiếu đã bắt đầu thi công hay xuất phụ tùng khỏi kho, hệ thống khóa chức năng hủy báo giá và thông báo lỗi. |

---

## UC-42 – Kiểm định chất lượng

| **Mã Use case**    | UC-42 |
| ------------------ | ------ |
| **Tên Use case**   | Kiểm định chất lượng |
| **Mô tả**          | Cố vấn dịch vụ hoặc nhân viên kiểm định chất lượng đánh giá nghiệm thu kỹ thuật của xe sau khi thợ sửa chữa hoàn tất 100% công việc. Nếu đạt chuẩn, hệ thống mở khóa chuyển phiếu sang bước chờ thanh toán; nếu phát hiện lỗi, hệ thống tự động tạo công việc sửa lại để thợ khắc phục trước khi kiểm định lại. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu công việc đang ở trạng thái Đang sửa chữa và toàn bộ các công việc kỹ thuật trên phiếu đã ở trạng thái Hoàn thành. |
| **Hậu điều kiện**  | - Đạt toàn bộ tiêu chí: Biên bản kiểm định ghi nhận đạt chuẩn, cố vấn gửi yêu cầu lập hóa đơn và phiếu công việc chuyển sang Chờ thanh toán.<br>- Có tiêu chí không đạt: Hệ thống tự động tạo công việc sửa lại ở trạng thái Cần sửa lại, giữ phiếu ở trạng thái Đang sửa chữa và khóa bước lập hóa đơn.<br>Thất bại: Hệ thống thông báo lỗi, kết quả không được lưu. |
| **Luồng cơ bản**   | 1. Cố vấn mở mục Kiểm tra chất lượng trên chi tiết phiếu công việc.<br>2. Hệ thống xác nhận 100% công việc đã hoàn thành và hiển thị danh sách các tiêu chí kiểm định tương ứng theo từng hạng mục dịch vụ.<br>3. Cố vấn tiến hành kiểm tra thực tế và đánh dấu ĐẠT (theo từng tiêu chí hoặc chọn đánh dấu đạt toàn bộ) kèm ghi chú nghiệm thu nếu cần.<br>4. Cố vấn nhấn Lưu kết quả kiểm định.<br>5. Hệ thống lưu biên bản kiểm định đạt 100% và kích hoạt nút yêu cầu thanh toán.<br>6. Cố vấn nhấn Gửi yêu cầu lập hóa đơn.<br>7. Hệ thống chuyển phiếu công việc sang trạng thái Chờ thanh toán và thông báo cho Nhân viên quầy dịch vụ lập hóa đơn. |
| **Luồng thay thế** | [Kiểm định không đạt và yêu cầu sửa lại] Tại bước 3, nếu phát hiện hạng mục chưa đạt tiêu chuẩn kỹ thuật:<br>3a. Cố vấn chọn KHÔNG ĐẠT tại tiêu chí lỗi và nhập lý do cùng hướng dẫn khắc phục bắt buộc.<br>3b. Cố vấn lưu kết quả kiểm định.<br>3c. Hệ thống ghi nhận không đạt, tự động sinh một công việc sửa lại có trạng thái Cần sửa lại, giữ phiếu ở trạng thái Đang sửa chữa, khóa gửi thanh toán và thông báo cho kỹ thuật viên.<br>3d. Sau khi kỹ thuật viên sửa lại xong và hoàn thành công việc, cố vấn thực hiện kiểm định lại theo luồng cơ bản. |
| **Luồng ngoại lệ** | Tại bước 2, nếu vẫn còn công việc chưa hoàn thành, hệ thống khóa chức năng kiểm định chất lượng.<br><br>Tại bước 3a, nếu đánh dấu KHÔNG ĐẠT mà bỏ trống nội dung yêu cầu sửa lại, hệ thống từ chối lưu và thông báo yêu cầu nhập lý do cụ thể. |

---

## UC-43 – Bàn giao xe

| **Mã Use case**    | UC-43 |
| ------------------ | ------ |
| **Tên Use case**   | Bàn giao xe |
| **Mô tả**          | Cố vấn dịch vụ hoặc nhân viên quầy dịch vụ thực hiện thủ tục bàn giao xe xuất xưởng khi xe đã hoàn tất sửa chữa, đạt kiểm định chất lượng và quyết toán xong tài chính; lập biên bản bàn giao kèm chữ ký điện tử của khách hàng và đóng hồ sơ lưu trữ vào lịch sử sửa chữa. |
| **Đối tượng**      | Cố vấn dịch vụ, Nhân viên quầy dịch vụ (và Quản trị viên khi đóng hồ sơ thủ công) |
| **Tiền điều kiện** | Phiếu công việc đã đạt đủ điều kiện xuất xưởng: hoàn thành 100% công việc, vượt qua kiểm định chất lượng và đang ở trạng thái Đã quyết toán tài chính (trừ trường hợp xuất trả xe sớm khi khách hủy dịch vụ). |
| **Hậu điều kiện**  | Thành công: Biên bản bàn giao xe được lưu và có thể tải bản PDF, phiếu công việc chuyển sang Đã giao xe và tự động chuyển sang Đã đóng hồ sơ khi đủ điều kiện đóng hồ sơ (hoặc đóng thủ công); đồng thời đồng bộ vào lịch sử sửa chữa của khách hàng.<br>Thất bại: Hệ thống từ chối bàn giao nếu chưa đủ điều kiện xuất xưởng hoặc thông tin nhập không hợp lệ. |
| **Luồng cơ bản**   | 1. Cố vấn dịch vụ hoặc nhân viên quầy mở mục Giao xe trên chi tiết phiếu công việc đang ở trạng thái Đã quyết toán tài chính.<br>2. Nhân viên nhấn Lập biên bản bàn giao xe.<br>3. Hệ thống hiển thị biểu mẫu bàn giao và xuất xưởng phương tiện.<br>4. Nhân viên kiểm tra thực tế và điền các thông tin bắt buộc:<br>- Số ODO lúc giao xe (lớn hơn hoặc bằng số ODO lúc tiếp nhận).<br>- Mức nhiên liệu lúc giao xe.<br>- Xác nhận các mục kiểm tra bàn giao (rửa xe và vệ sinh nội thất, hoàn trả tài sản trên xe).<br>- Phương án xử lý phụ tùng cũ thay ra (trả khách mang về hoặc xưởng tiêu hủy theo yêu cầu khách).<br>- Kiểm tra điều khoản bảo hành và ghi chú dặn dò khách hàng (nếu có).<br>- Thu thập Chữ ký điện tử của khách hàng xác nhận nhận xe.<br>5. Nhân viên nhấn Xác nhận và Hoàn tất bàn giao xe.<br>6. Hệ thống lưu biên bản bàn giao, gửi thông báo kèm biên bản điện tử cho khách hàng và chuyển phiếu công việc sang trạng thái Đã giao xe.<br>7. Ngay sau khi bàn giao thành công, hệ thống tự động kiểm tra điều kiện đóng hồ sơ: nếu đáp ứng đầy đủ điều kiện lưu trữ, hệ thống tự động chuyển tiếp phiếu công việc sang trạng thái Đã đóng hồ sơ và ghi nhận vào sổ lịch sử sửa chữa. |
| **Luồng thay thế** | [Đóng hồ sơ thủ công] Trường hợp phiếu sau bàn giao đang ở trạng thái Đã giao xe và chưa được tự động đóng, Cố vấn dịch vụ hoặc Quản trị viên nhấn Đóng hồ sơ ngay và xác nhận để hoàn tất chuyển sang Đã đóng hồ sơ.<br><br>[Xuất trả xe sớm khi khách hủy dịch vụ] Nếu khách hàng từ chối báo giá hoặc yêu cầu nhận lại xe mà không tiếp tục sửa chữa, cố vấn chọn Xuất trả xe (Khách hủy / không làm dịch vụ), xác nhận hoàn trả tài sản, đối chiếu thu hồi phụ tùng chưa sử dụng và hoàn tất bàn giao trả xe về cho khách. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 5, nếu phiếu công việc chưa hoàn tất kiểm định chất lượng hoặc chưa Đã quyết toán tài chính, hệ thống từ chối thao tác và thông báo lý do chưa đủ điều kiện xuất xưởng.<br><br>Tại bước 4, nếu số ODO lúc giao xe nhỏ hơn số ODO lúc tiếp nhận ban đầu hoặc thiếu chữ ký xác nhận của khách hàng, hệ thống báo lỗi và không cho hoàn tất bàn giao. |

---


---

# PHẦN 5 – QUẢN LÝ DỊCH VỤ

---

## UC-44 – Theo dõi hoạt động xưởng

| **Mã Use case**    | UC-44 |
| ------------------ | ------ |
| **Tên Use case**   | Theo dõi hoạt động xưởng |
| **Mô tả**          | Quản lý dịch vụ theo dõi trực quan doanh thu, tình hình vận hành xưởng, phân bổ tiến độ phiếu công việc theo 8 giai đoạn và các công việc bị quá hạn để điều phối kịp thời. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Hệ thống hiển thị các chỉ số thống kê, biểu đồ phân tích và danh sách phiếu công việc đang xử lý tại xưởng ở chế độ chỉ đọc.<br>Thất bại: Hệ thống thông báo lỗi nếu không tải được dữ liệu. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập màn hình Bảng điều hành.<br>2. Hệ thống tải và hiển thị 3 chỉ số thống kê cốt lõi theo kỳ thời gian đã chọn gồm tổng doanh thu quyết toán, tổng số lệnh xe đang xử lý và số công việc quá hạn tiến độ.<br>3. Hệ thống hiển thị biểu đồ xu hướng doanh thu, biểu đồ cơ cấu lệnh xe, thanh tiến độ 8 giai đoạn và danh sách các phiếu công việc đang hoạt động kèm cảnh báo quá hạn hoặc làm lại.<br>4. Quản lý có thể chọn kỳ thống kê, nhấp lọc chéo trên biểu đồ hoặc nhấn Làm mới để cập nhật dữ liệu mới nhất.<br>5. Quản lý nhấn Theo dõi trên một phiếu cụ thể để mở xem chi tiết phiếu công việc ở chế độ chỉ đọc (không chỉnh sửa, hủy hoặc đóng phiếu). |
| **Luồng thay thế** | [Xưởng chưa có xe đang xử lý] Tại bước 3, nếu không có xe nào đang xử lý, bảng danh sách hiển thị trạng thái trống và các bộ đếm lệnh xử lý bằng 0. |
| **Luồng ngoại lệ** | Tại bước 4, nếu không có phiếu nào khớp bộ lọc đã chọn, hệ thống thông báo không có dữ liệu phù hợp.<br><br>Tại bước 2, nếu không tải được dữ liệu do sự cố kết nối, hệ thống hiển thị thông báo lỗi và cho phép thử lại. |

---

## UC-45 – Thêm danh mục phụ tùng

| **Mã Use case**    | UC-45 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm danh mục phụ tùng |
| **Mô tả**          | Quản lý dịch vụ tạo mới nhóm danh mục phụ tùng để phân loại các mặt hàng linh kiện trong kho. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh mục phụ tùng mới được lưu ở trạng thái Đang hoạt động và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, danh mục không được tạo. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập màn hình quản lý danh mục phụ tùng và chọn Thêm danh mục.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin danh mục.<br>3. Quản lý nhập tên danh mục, mã danh mục và mô tả.<br>4. Quản lý nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm mã danh mục chưa tồn tại trong hệ thống.<br>6. Hệ thống lưu danh mục mới, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản lý chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu tên, thiếu mã danh mục hoặc mã danh mục đã tồn tại trong hệ thống, hệ thống thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-46 – Xem danh mục phụ tùng

| **Mã Use case**    | UC-46 |
| ------------------ | ------ |
| **Tên Use case**   | Xem danh mục phụ tùng |
| **Mô tả**          | Quản lý dịch vụ tra cứu, tìm kiếm và xem thông tin các danh mục phụ tùng hiện có cùng số lượng mặt hàng thuộc từng danh mục. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết danh mục phụ tùng được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập màn hình quản lý danh mục phụ tùng.<br>2. Hệ thống tải và hiển thị danh sách danh mục phụ tùng kèm mã danh mục, tên, mô tả, số mặt hàng phụ tùng liên kết và trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>3. Quản lý có thể tìm kiếm theo tên hoặc mã danh mục và lọc theo trạng thái.<br>4. Quản lý chọn một danh mục để xem thông tin chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 3, nếu không có danh mục nào khớp tiêu chí, hệ thống hiển thị thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-47 – Cập nhật danh mục phụ tùng

| **Mã Use case**    | UC-47 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật danh mục phụ tùng |
| **Mô tả**          | Quản lý dịch vụ chỉnh sửa tên, mã danh mục hoặc mô tả của danh mục phụ tùng hiện có. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập và danh mục phụ tùng cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của danh mục phụ tùng được cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, thông tin cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ mở danh mục phụ tùng cần chỉnh sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của danh mục.<br>3. Quản lý chỉnh sửa tên, mã danh mục hoặc mô tả.<br>4. Quản lý nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm mã danh mục không trùng với danh mục khác.<br>6. Hệ thống lưu thay đổi, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản lý chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống trường bắt buộc hoặc mã danh mục mới bị trùng với danh mục khác, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-48 – Xóa danh mục phụ tùng

| **Mã Use case**    | UC-48 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa danh mục phụ tùng |
| **Mô tả**          | Quản lý dịch vụ thực hiện xóa danh mục phụ tùng không còn dùng đến hoặc chuyển đổi trạng thái hoạt động của danh mục. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập và danh mục phụ tùng cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh mục chưa có phụ tùng liên kết được xóa khỏi hệ thống hoặc trạng thái hoạt động của danh mục được chuyển đổi thành công.<br>Thất bại: Hệ thống thông báo lỗi, danh mục giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ chọn danh mục phụ tùng cần xử lý trên danh sách và nhấn Xóa.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản lý nhấn Xác nhận.<br>4. Hệ thống kiểm tra xem danh mục có đang chứa phụ tùng nào hay không.<br>5. Nếu chưa có phụ tùng nào thuộc danh mục, hệ thống xóa danh mục khỏi hệ thống và cập nhật danh sách. |
| **Luồng thay thế** | [Chuyển trạng thái hoạt động] Quản lý chọn bật hoặc tắt trạng thái trên dòng danh mục để chuyển đổi giữa Đang hoạt động và Ngừng hoạt động mà không xóa dữ liệu lịch sử.<br><br>[Hủy thao tác] Tại bước 2, quản lý chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên danh mục. |
| **Luồng ngoại lệ** | Tại bước 4, nếu danh mục đang có phụ tùng liên kết, hệ thống từ chối xóa và thông báo không thể xóa danh mục đang chứa phụ tùng. |

---

## UC-49 – Thêm phụ tùng

| **Mã Use case**    | UC-49 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm phụ tùng |
| **Mô tả**          | Quản lý dịch vụ tạo mới mã phụ tùng theo hãng và đơn vị tính vào kho để theo dõi tồn kho, định giá bán và cấu hình thời hạn bảo hành. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập và danh mục phụ tùng tương ứng đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Phụ tùng mới được lưu ở trạng thái Đang hoạt động với tồn kho ban đầu bằng 0 và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, phụ tùng không được thêm. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ mở màn hình kho phụ tùng và chọn Thêm phụ tùng.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin phụ tùng.<br>3. Quản lý chọn danh mục, thương hiệu, đơn vị tính và nhập mã phụ tùng, tên phụ tùng, giá bán niêm yết, mức tồn kho cảnh báo an toàn và thời hạn bảo hành theo tháng.<br>4. Quản lý nhấn Lưu phụ tùng.<br>5. Hệ thống kiểm tra hợp lệ (đầy đủ trường bắt buộc, giá trị số không âm và mã phụ tùng chưa tồn tại trong hệ thống).<br>6. Hệ thống lưu phụ tùng mới, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản lý chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu mã phụ tùng đã tồn tại, thiếu thông tin bắt buộc hoặc nhập giá trị âm, hệ thống hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-50 – Xem phụ tùng

| **Mã Use case**    | UC-50 |
| ------------------ | ------ |
| **Tên Use case**   | Xem phụ tùng |
| **Mô tả**          | Quản lý dịch vụ tra cứu thông tin, giá vốn bình quân, giá bán và tồn kho hiện tại của phụ tùng; đồng thời xem lịch sử biến động thẻ kho gồm cả nhập kho và xuất kho sửa chữa. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách phụ tùng, chi tiết và lịch sử biến động thẻ kho được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập màn hình kho phụ tùng.<br>2. Hệ thống hiển thị các chỉ số tổng quan (tổng giá trị vốn tồn kho, tổng số mặt hàng, số mặt hàng dưới mức an toàn) cùng bảng danh sách phụ tùng gồm tên, thương hiệu, đơn vị tính, tồn kho, giá vốn bình quân và giá bán niêm yết.<br>3. Quản lý nhập từ khóa tìm kiếm hoặc chọn bộ lọc theo danh mục, thương hiệu, trạng thái tồn kho.<br>4. Hệ thống cập nhật danh sách theo điều kiện lọc.<br>5. Quản lý chọn một phụ tùng để xem thông tin chi tiết. |
| **Luồng thay thế** | [Xem thẻ kho của phụ tùng] Tại dòng phụ tùng mong muốn, quản lý chọn Thẻ kho để mở lịch sử biến động tồn kho theo thứ tự thời gian mới nhất trước, hiển thị chi tiết từng lần nhập kho (tăng tồn, đơn giá mua, chứng từ, nhà cung cấp) và xuất kho hoặc hoàn trả (giảm hoặc tăng tồn, mã phiếu công việc, tên công việc, người thực hiện, tồn cuối). |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có phụ tùng nào khớp tiêu chí lọc, hệ thống thông báo không tìm thấy phụ tùng phù hợp. |

---

## UC-51 – Cập nhật phụ tùng

| **Mã Use case**    | UC-51 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật phụ tùng |
| **Mô tả**          | Quản lý dịch vụ cập nhật thông tin của phụ tùng hiện có như tên phụ tùng, danh mục, thương hiệu, giá bán niêm yết, mức cảnh báo tồn kho và thời hạn bảo hành. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập và phụ tùng cần chỉnh sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của phụ tùng được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập kho phụ tùng và chọn Chỉnh sửa trên dòng phụ tùng cần cập nhật.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại (mã phụ tùng được giữ cố định để bảo toàn đối soát).<br>3. Quản lý thay đổi các trường cần thiết (tên, danh mục, thương hiệu, đơn vị tính, giá bán, mức cảnh báo tồn kho, thời hạn bảo hành).<br>4. Quản lý nhấn Cập nhật.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu.<br>6. Hệ thống lưu thay đổi, thông báo thành công và làm mới danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản lý chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc nhập giá trị không hợp lệ, hệ thống hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-52 – Ngừng kinh doanh phụ tùng

| **Mã Use case**    | UC-52 |
| ------------------ | ------ |
| **Tên Use case**   | Ngừng kinh doanh phụ tùng |
| **Mô tả**          | Quản lý dịch vụ chuyển đổi trạng thái ngừng kinh doanh hoặc kích hoạt lại phụ tùng, hoặc xóa vĩnh viễn phụ tùng chưa từng phát sinh giao dịch kho hay công việc. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập và phụ tùng cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Phụ tùng chuyển sang trạng thái Ngừng hoạt động, được kích hoạt lại thành Đang hoạt động, hoặc bị xóa vĩnh viễn khi chưa có lịch sử phát sinh.<br>Thất bại: Hệ thống thông báo lỗi, trạng thái và dữ liệu phụ tùng giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ truy cập danh sách kho phụ tùng và xác định mặt hàng cần xử lý.<br>2. Quản lý chọn Tạm ngưng (với hàng đang hoạt động) hoặc Kích hoạt lại (với hàng đã ngừng hoạt động).<br>3. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>4. Quản lý nhấn Đồng ý.<br>5. Hệ thống cập nhật trạng thái phụ tùng giữa Đang hoạt động và Ngừng hoạt động, hiển thị thông báo thành công và làm mới danh sách. |
| **Luồng thay thế** | [Xóa vĩnh viễn phụ tùng chưa sử dụng] Quản lý chọn Xóa trên mặt hàng phụ tùng không còn dùng đến và xác nhận; nếu mặt hàng chưa từng phát sinh trong phiếu nhập kho, phiếu công việc, mẫu công việc, biến động kho hoặc kiểm kê kho, hệ thống xóa vĩnh viễn phụ tùng đó.<br><br>[Hủy thao tác] Tại bước 3, quản lý chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Ở luồng xóa vĩnh viễn, nếu phụ tùng đã từng được sử dụng trong bất kỳ chứng từ nhập kho, phiếu công việc hoặc giao dịch kho nào, hệ thống từ chối xóa và hướng dẫn chuyển sang trạng thái Ngừng hoạt động để bảo toàn lịch sử. |

---

## UC-53 – Nhập kho

| **Mã Use case**    | UC-53 |
| ------------------ | ------ |
| **Tên Use case**   | Nhập kho |
| **Mô tả**          | Quản lý dịch vụ lập chứng từ nhập kho phụ tùng từ nhà cung cấp theo hai bước lưu bản nháp hoặc xác nhận ghi sổ chính thức. Hệ thống mô phỏng giá vốn bình quân gia quyền di động, cảnh báo khi giá vốn dự kiến cao hơn hoặc bằng giá bán, hỗ trợ chiết khấu dòng, thuế GTGT, điền nhanh hàng dưới định mức an toàn và hủy phiếu ghi sổ an toàn. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Phụ tùng đã có trong danh mục kho; nhà cung cấp đã có hoặc được thêm nhanh ngay trên biểu mẫu nhập kho. |
| **Hậu điều kiện**  | Thành công: Khi lưu nháp, phiếu ở trạng thái Bản nháp và chưa thay đổi tồn kho; khi ghi sổ, phiếu chuyển sang Đã ghi sổ, số lượng tồn kho tăng thực tế, giá vốn bình quân được tính lại và ghi nhận biến động nhập kho vào thẻ kho.<br>Thất bại: Hệ thống thông báo lỗi chi tiết, tồn kho và giá vốn giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản lý mở mục Kho phụ tùng và nhấn Nhập kho.<br>2. Trên biểu mẫu lập chứng từ nhập kho, quản lý chọn Nhà cung cấp (hoặc dùng nút Thêm nhanh NCC), nhập số hóa đơn chứng từ, ngày nhập kho thực tế, chọn hoặc nhập tỷ lệ thuế GTGT (0%, 8%, 10% hoặc tùy chỉnh) và ghi chú.<br>3. Quản lý thêm các dòng phụ tùng cần nhập, nhập số lượng nhập, đơn giá mua và phần trăm chiết khấu dòng nếu có.<br>4. Hệ thống tự động mô phỏng trực tiếp trên từng dòng: tồn kho sau nhập, giá vốn trung bình dự kiến và hiển thị cảnh báo biên lợi nhuận nếu giá vốn dự kiến lớn hơn hoặc bằng giá bán niêm yết (kèm gợi ý nâng giá bán).<br>5. Quản lý kiểm tra tổng tiền hàng, tiền thuế và tổng thanh toán rồi nhấn Xác nhận và Ghi sổ Nhập kho.<br>6. Hệ thống lưu chứng từ ở trạng thái Đã ghi sổ, cộng số lượng tồn kho thực tế, cập nhật giá vốn bình quân gia quyền mới cho từng phụ tùng và ghi nhận bút toán nhập vào thẻ kho. |
| **Luồng thay thế** | [Lưu bản nháp và ghi sổ sau] Tại bước 5, nếu cần chờ kiểm đếm thực tế, quản lý nhấn Lưu bản nháp để lưu ở trạng thái Bản nháp (chưa tăng tồn kho); sau đó mở lại trong sổ phiếu nhập và nhấn Ghi sổ để hoàn tất.<br><br>[Điền nhanh hàng dưới định mức an toàn] Tại bước 3, quản lý nhấn Điền nhanh hàng dưới định mức để hệ thống tự động đưa vào các phụ tùng đang chạm hoặc dưới mức tồn an toàn với số lượng nhập bù gợi ý bằng giá trị lớn nhất giữa 5 và (hai lần định mức an toàn trừ đi tồn kho hiện tại).<br><br>[Tra cứu, in và hủy phiếu nhập] Tại sổ phiếu nhập kho, quản lý có thể lọc danh sách, in chứng từ PDF hoặc chọn Hủy phiếu nhập (kèm lý do bắt buộc) đối với phiếu đã ghi sổ sai sót; hệ thống kiểm tra tồn kho đủ trừ ngược, chuyển phiếu sang trạng thái Đã hủy, hoàn trả tồn kho, khôi phục giá vốn trước đó và ghi bút toán đảo trên thẻ kho. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu nhà cung cấp, thiếu số chứng từ hoặc có dòng nhập số lượng nhỏ hơn hoặc bằng 0, hệ thống từ chối ghi sổ và báo lỗi.<br><br>Khi hủy phiếu đã ghi sổ, nếu bất kỳ phụ tùng nào đã được xuất dùng khiến tồn kho hiện tại nhỏ hơn số lượng trên phiếu nhập cần hủy, hệ thống chặn hủy để bảo đảm tồn kho không âm. |

---

## UC-54 – Xem báo cáo vận hành

| **Mã Use case**    | UC-54 |
| ------------------ | ------ |
| **Tên Use case**   | Xem báo cáo vận hành |
| **Mô tả**          | Quản lý dịch vụ tra cứu, phân tích số liệu thống kê theo 5 phân hệ (Tổng quan, Tài chính, Điều hành xưởng, Tồn kho, Bảo hành) theo khoảng thời gian tùy chọn và xuất tệp báo cáo phục vụ quản trị. |
| **Đối tượng**      | Quản lý dịch vụ |
| **Tiền điều kiện** | Quản lý dịch vụ đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Hệ thống hiển thị đầy đủ các chỉ số thống kê, biểu đồ phân tích và bảng dữ liệu theo kỳ đã chọn; hỗ trợ xuất tệp báo cáo.<br>Thất bại: Hệ thống thông báo lỗi nếu khoảng thời gian không hợp lệ hoặc không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ mở màn hình Báo cáo vận hành.<br>2. Quản lý chọn một trong 5 thẻ báo cáo: Tổng quan, Tài chính, Điều hành xưởng, Tồn kho hoặc Bảo hành.<br>3. Quản lý chọn khoảng thời gian (Từ ngày - Đến ngày) cùng các bộ lọc bổ sung (ví dụ cơ sở doanh thu theo tiền đã thu hay hóa đơn đã phát hành, gom nhóm theo ngày, tuần hoặc tháng) và nhấn Thống kê.<br>4. Hệ thống tải và hiển thị số liệu tương ứng theo từng thẻ:<br>- Tổng quan: Doanh thu so sánh kỳ trước, số hóa đơn đã thu, lệnh hoàn tất, thời gian chu kỳ trung bình, tồn kho cảnh báo, tỷ lệ kiểm định chất lượng, lượt bảo hành và công nợ phải thu.<br>- Tài chính: Xu hướng doanh thu, cơ cấu phương thức thanh toán, cơ cấu hạng mục hóa đơn, đối soát tiền thu theo ngày và công nợ phải thu.<br>- Điều hành xưởng: Phân bổ trạng thái lệnh sửa chữa, dịch vụ phổ biến và hiệu suất cố vấn, kỹ thuật viên.<br>- Tồn kho: Giá trị tồn kho hiện tại, số mã chạm hoặc dưới mức an toàn, nhóm phụ tùng sử dụng nhiều và bảng tồn kho chi tiết.<br>- Bảo hành: Tỷ lệ kiểm định chất lượng, lỗi lặp lại và thống kê chi phí bảo hành. |
| **Luồng thay thế** | [Xuất báo cáo] Tại thanh công cụ, quản lý chọn xuất tệp Excel, PDF hoặc CSV, hoặc theo dõi tải xuống tại danh sách tác vụ xuất gần đây.<br><br>[Kho phụ tùng an toàn] Tại thẻ Tồn kho, nếu tất cả phụ tùng đều đạt mức an toàn, bộ đếm cảnh báo hiển thị giá trị 0. |
| **Luồng ngoại lệ** | Tại bước 3, nếu ngày bắt đầu lớn hơn ngày kết thúc, hệ thống cảnh báo "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc." và khóa nút thống kê.<br><br>Nếu không phát sinh giao dịch nào trong kỳ đã chọn, hệ thống hiển thị trạng thái rỗng và các chỉ số bằng 0. |

---

## UC-88 – Thêm nhà cung cấp

| **Mã Use case**    | UC-88 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên tạo mới thông tin nhà cung cấp phụ tùng vào hệ thống để phục vụ quản lý nguồn hàng và lập chứng từ nhập kho. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên. |
| **Hậu điều kiện**  | Thành công: Nhà cung cấp mới được lưu ở trạng thái Đang hợp tác (có mã tự sinh hoặc mã nhập tay duy nhất) và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, nhà cung cấp không được thêm. |
| **Luồng cơ bản**   | 1. Người dùng truy cập phân hệ Kho phụ tùng, mở mục Nhà cung cấp và chọn Thêm nhà cung cấp (hoặc nhấn Thêm nhanh NCC trên biểu mẫu nhập kho).<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin nhà cung cấp.<br>3. Người dùng nhập tên nhà cung cấp (bắt buộc) cùng các thông tin tùy chọn gồm mã nhà cung cấp, mã số thuế, người liên hệ, số điện thoại, email và địa chỉ.<br>4. Người dùng nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ, tự động sinh mã nhà cung cấp nếu để trống và bảo đảm mã nhà cung cấp cùng mã số thuế không bị trùng lặp.<br>6. Hệ thống lưu nhà cung cấp mới, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, người dùng chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên nhà cung cấp, trùng mã nhà cung cấp hoặc trùng mã số thuế với nhà cung cấp khác trong hệ thống, hệ thống từ chối lưu và hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-89 – Xem nhà cung cấp

| **Mã Use case**    | UC-89 |
| ------------------ | ------ |
| **Tên Use case**   | Xem nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên tra cứu danh sách, tìm kiếm và xem chi tiết thông tin liên hệ cùng thống kê số lượng, giá trị phiếu nhập kho đã thực hiện của từng nhà cung cấp. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên. |
| **Hậu điều kiện**  | Thành công: Danh sách và thông tin chi tiết nhà cung cấp kèm số liệu thống kê nhập kho được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Người dùng truy cập phân hệ Kho phụ tùng và chọn mục Nhà cung cấp.<br>2. Hệ thống tải và hiển thị danh sách nhà cung cấp gồm mã, tên, mã số thuế, người liên hệ, số điện thoại, trạng thái (Đang hợp tác hoặc Ngừng hợp tác), tổng số phiếu nhập và tổng giá trị đã nhập kho.<br>3. Người dùng nhập từ khóa tìm kiếm (theo tên, mã, mã số thuế, số điện thoại hoặc tên người liên hệ) hoặc bật bộ lọc hiển thị cả nhà cung cấp đã ngừng hợp tác.<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Người dùng chọn một nhà cung cấp để xem đầy đủ thông tin chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có nhà cung cấp nào khớp tiêu chí tìm kiếm, hệ thống hiển thị thông báo không tìm thấy nhà cung cấp phù hợp. |

---

## UC-90 – Cập nhật nhà cung cấp

| **Mã Use case**    | UC-90 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên chỉnh sửa thông tin liên hệ, mã số thuế, địa chỉ hoặc thông tin định danh của nhà cung cấp hiện có. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên và nhà cung cấp cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của nhà cung cấp được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Người dùng mở danh sách nhà cung cấp và chọn Chỉnh sửa trên dòng nhà cung cấp cần cập nhật.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của nhà cung cấp.<br>3. Người dùng chỉnh sửa các thông tin cần thay đổi (mã nhà cung cấp, tên, mã số thuế, người liên hệ, số điện thoại, email, địa chỉ).<br>4. Người dùng nhấn Lưu thay đổi.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm mã nhà cung cấp cùng mã số thuế không trùng với nhà cung cấp khác.<br>6. Hệ thống lưu thay đổi, thông báo thành công và làm mới danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, người dùng chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên nhà cung cấp hoặc mã nhà cung cấp, mã số thuế mới bị trùng với nhà cung cấp khác, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. Use case quay lại bước 3. |

---

## UC-91 – Xóa nhà cung cấp

| **Mã Use case**    | UC-91 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên thực hiện xóa vĩnh viễn nhà cung cấp chưa phát sinh chứng từ nhập kho hoặc chuyển đổi trạng thái ngừng hợp tác để bảo toàn lịch sử đối soát. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên và nhà cung cấp cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Nhà cung cấp chưa có phiếu nhập liên kết được xóa vĩnh viễn, hoặc trạng thái hợp tác được chuyển đổi giữa Đang hợp tác và Ngừng hợp tác.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu nhà cung cấp được giữ nguyên. |
| **Luồng cơ bản**   | 1. Người dùng truy cập danh sách nhà cung cấp và chọn Xóa trên nhà cung cấp cần xử lý.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác xóa.<br>3. Người dùng nhấn Xác nhận.<br>4. Hệ thống kiểm tra nhà cung cấp có phiếu nhập kho nào liên kết hay không.<br>5. Nếu chưa có phiếu nhập kho liên kết, hệ thống xóa vĩnh viễn nhà cung cấp, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Ngừng hợp tác hoặc hợp tác lại] Đối với nhà cung cấp đã phát sinh phiếu nhập kho hoặc muốn tạm ngừng giao dịch, người dùng chọn chuyển đổi trạng thái trên dòng nhà cung cấp giữa Đang hợp tác và Ngừng hợp tác mà không làm mất lịch sử nhập kho.<br><br>[Hủy thao tác] Tại bước 2, người dùng chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu nhà cung cấp đã có phiếu nhập kho liên kết, hệ thống từ chối xóa vĩnh viễn, thông báo số lượng phiếu liên kết và hướng dẫn chuyển sang trạng thái Ngừng hợp tác. |

---

# PHẦN 6 – QUẢN TRỊ VIÊN

---

## UC-55 – Thêm tài khoản

| **Mã Use case**    | UC-55 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm tài khoản |
| **Mô tả**          | Quản trị viên tạo mới tài khoản người dùng (nhân viên nội bộ hoặc khách hàng) kèm phân quyền vai trò tương ứng. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Tài khoản mới được tạo ở trạng thái Đang hoạt động và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, tài khoản không được tạo. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý tài khoản và chọn Thêm tài khoản mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin tài khoản.<br>3. Quản trị viên nhập họ tên, địa chỉ email, số điện thoại, mật khẩu khởi tạo và chọn vai trò.<br>4. Quản trị viên nhấn Xác nhận tạo.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm email cùng số điện thoại chưa tồn tại trong hệ thống.<br>6. Hệ thống lưu tài khoản mới, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy thao tác: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc, định dạng không hợp lệ hoặc email, số điện thoại đã được đăng ký, hệ thống thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-56 – Xem tài khoản

| **Mã Use case**    | UC-56 |
| ------------------ | ------ |
| **Tên Use case**   | Xem tài khoản |
| **Mô tả**          | Quản trị viên tra cứu, tìm kiếm, lọc theo vai trò hoặc trạng thái và xem chi tiết các tài khoản hiện có trong hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết tài khoản được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý tài khoản.<br>2. Hệ thống tải và hiển thị danh sách tài khoản hiện có kèm vai trò và trạng thái (Đang hoạt động hoặc Đã khóa).<br>3. Quản trị viên nhập từ khóa (họ tên, email, số điện thoại) hoặc chọn bộ lọc vai trò, trạng thái để thu hẹp kết quả.<br>4. Hệ thống cập nhật danh sách theo điều kiện lọc.<br>5. Quản trị viên chọn một tài khoản để xem thông tin chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có tài khoản nào khớp tiêu chí, hệ thống hiển thị thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-57 – Cập nhật tài khoản

| **Mã Use case**    | UC-57 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật tài khoản |
| **Mô tả**          | Quản trị viên chỉnh sửa thông tin cá nhân, điều chỉnh vai trò của tài khoản hiện có hoặc đặt lại mật khẩu tạm thời cho tài khoản nhân viên. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và tài khoản cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin tài khoản, vai trò hoặc mật khẩu mới được cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, thông tin cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên mở chi tiết tài khoản cần chỉnh sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của tài khoản.<br>3. Quản trị viên điều chỉnh họ tên, số điện thoại hoặc vai trò được gán.<br>4. Quản trị viên nhấn Lưu thay đổi.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm số điện thoại không trùng với tài khoản khác.<br>6. Hệ thống lưu thay đổi, thông báo thành công và làm mới danh sách. |
| **Luồng thay thế** | [Đặt lại mật khẩu tài khoản] Tại chi tiết tài khoản nhân viên, quản trị viên chọn Đặt lại mật khẩu, nhập mật khẩu tạm thời mới và xác nhận để cấp lại mật khẩu đăng nhập cho người dùng.<br><br>[Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy thao tác: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu dữ liệu không hợp lệ hoặc trùng số điện thoại với tài khoản khác, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-58 – Khóa tài khoản

| **Mã Use case**    | UC-58 |
| ------------------ | ------ |
| **Tên Use case**   | Khóa tài khoản |
| **Mô tả**          | Quản trị viên thực hiện khóa (vô hiệu hóa) hoặc mở khóa (kích hoạt lại) tài khoản người dùng để kiểm soát quyền truy cập vào hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và tài khoản cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Tài khoản chuyển sang trạng thái Đã khóa (chấm dứt phiên đăng nhập hiện tại nếu có) hoặc được kích hoạt lại thành Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, trạng thái tài khoản được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập danh sách tài khoản và chọn thao tác Khóa tài khoản (hoặc Mở khóa tài khoản) tại dòng cần xử lý.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận khóa (hoặc Xác nhận mở khóa).<br>4. Hệ thống kiểm tra điều kiện hợp lệ (không phải tài khoản có vai trò Quản trị viên khi thực hiện khóa).<br>5. Hệ thống cập nhật trạng thái tài khoản sang Đã khóa (đồng thời hủy hiệu lực phiên đăng nhập đang mở của tài khoản đó) hoặc Đang hoạt động, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy bỏ: Hệ thống đóng hộp thoại và giữ nguyên trạng thái tài khoản. |
| **Luồng ngoại lệ** | Tại bước 4, nếu quản trị viên thực hiện khóa đối với một tài khoản thuộc vai trò Quản trị viên, hệ thống từ chối thao tác và thông báo không thể vô hiệu hóa tài khoản Quản trị viên. |

---

## UC-59 – Thêm nhân viên

| **Mã Use case**    | UC-59 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm nhân viên |
| **Mô tả**          | Quản trị viên tạo mới hồ sơ nhân viên vận hành xưởng gắn với tài khoản người dùng để phục vụ quản lý nhân sự và phân công công việc. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống và tài khoản nhân sự tương ứng đã tồn tại (hoặc được tạo tài khoản mới). |
| **Hậu điều kiện**  | Thành công: Hồ sơ nhân viên mới được lưu ở trạng thái Đang hoạt động và hiển thị trong danh sách nhân sự.<br>Thất bại: Hệ thống thông báo lỗi, hồ sơ không được tạo. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý nhân viên và chọn Thêm nhân viên.<br>2. Hệ thống hiển thị biểu mẫu nhập hồ sơ nhân viên.<br>3. Quản trị viên chọn tài khoản liên kết, nhập mã nhân viên, vị trí công tác, chuyên môn hoặc kỹ năng kỹ thuật và thông tin liên hệ.<br>4. Quản trị viên nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm mã nhân viên hoặc tài khoản liên kết không bị trùng.<br>6. Hệ thống lưu hồ sơ nhân viên mới, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc trùng mã nhân viên, trùng tài khoản liên kết, hệ thống thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-60 – Xem nhân viên

| **Mã Use case**    | UC-60 |
| ------------------ | ------ |
| **Tên Use case**   | Xem nhân viên |
| **Mô tả**          | Quản trị viên tra cứu, tìm kiếm, lọc theo chức vụ hoặc trạng thái và xem chi tiết hồ sơ nhân viên đang làm việc hoặc đã ngừng công tác. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết hồ sơ nhân viên được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý nhân viên.<br>2. Hệ thống tải và hiển thị danh sách nhân viên hiện có.<br>3. Quản trị viên nhập từ khóa tìm kiếm hoặc chọn bộ lọc theo chức vụ, trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Quản trị viên chọn một nhân viên để mở hộp thoại xem chi tiết hồ sơ và danh sách kỹ năng. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có hồ sơ nhân viên nào khớp tiêu chí, hệ thống thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-61 – Cập nhật nhân viên

| **Mã Use case**    | UC-61 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật nhân viên |
| **Mô tả**          | Quản trị viên chỉnh sửa thông tin hồ sơ nhân viên hiện có như chức vụ, nhóm kỹ năng chuyên môn hoặc thông tin công tác. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và hồ sơ nhân viên cần chỉnh sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của nhân viên được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, thông tin cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên mở chi tiết hồ sơ nhân viên cần sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của nhân viên.<br>3. Quản trị viên cập nhật các thông tin cần thiết (vị trí công tác, kỹ năng chuyên môn, thông tin liên quan).<br>4. Quản trị viên nhấn Cập nhật.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu.<br>6. Hệ thống lưu thay đổi, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu thông tin bắt buộc hoặc dữ liệu không hợp lệ, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-62 – Vô hiệu hóa nhân viên

| **Mã Use case**    | UC-62 |
| ------------------ | ------ |
| **Tên Use case**   | Vô hiệu hóa nhân viên |
| **Mô tả**          | Quản trị viên thực hiện ngừng hoạt động (vô hiệu hóa) hoặc kích hoạt lại hồ sơ nhân viên khi nhân sự nghỉ việc hoặc quay lại công tác, bảo đảm giữ nguyên lịch sử phân công công việc. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và hồ sơ nhân viên cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Trạng thái hồ sơ nhân viên chuyển sang Ngừng hoạt động hoặc Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, trạng thái nhân viên giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập danh sách nhân viên và chọn Vô hiệu hóa (hoặc Kích hoạt lại) trên hồ sơ cần xử lý.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận.<br>4. Hệ thống cập nhật trạng thái nhân viên sang Ngừng hoạt động (loại khỏi danh sách phân công việc mới nhưng vẫn giữ lịch sử công việc cũ) hoặc Đang hoạt động, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên trạng thái nhân viên. |
| **Luồng ngoại lệ** | Nếu hồ sơ nhân viên không tồn tại, hệ thống thông báo lỗi và làm mới danh sách. |

---

## UC-63 – Thêm dịch vụ

| **Mã Use case**    | UC-63 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm dịch vụ |
| **Mô tả**          | Quản trị viên tạo mới gói dịch vụ vào danh mục chuẩn của trung tâm kèm cấu hình danh mục, kiểu tính giá, mức giá niêm yết và thời hạn bảo hành. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và danh mục dịch vụ tương ứng đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Dịch vụ mới được lưu ở trạng thái Đang hoạt động và hiển thị trên bảng giá dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, dịch vụ không được thêm. |
| **Luồng cơ bản**   | 1. Quản trị viên mở màn hình quản lý dịch vụ và chọn Thêm dịch vụ mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin dịch vụ.<br>3. Quản trị viên nhập tên dịch vụ, mô tả, chọn danh mục dịch vụ, nhập thời hạn bảo hành (số tháng) và chọn kiểu tính giá (Giá cố định, Theo kích cỡ xe, hoặc Theo nhân công và phụ tùng).<br>4. Với kiểu Giá cố định hoặc Theo kích cỡ xe, quản trị viên nhập mức giá tương ứng (số nguyên tối thiểu 1.000 đồng và là bội số của 1.000 đồng).<br>5. Quản trị viên nhấn Lưu lại.<br>6. Hệ thống kiểm tra hợp lệ và bảo đảm không trùng tên dịch vụ.<br>7. Hệ thống lưu dịch vụ mới, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 6, nếu thiếu thông tin bắt buộc, trùng tên dịch vụ hoặc mức giá không phải bội số của 1.000 đồng (hoặc nhỏ hơn 1.000 đồng đối với gói cố định và theo kích cỡ xe), hệ thống hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-64 – Xem dịch vụ

| **Mã Use case**    | UC-64 |
| ------------------ | ------ |
| **Tên Use case**   | Xem dịch vụ |
| **Mô tả**          | Quản trị viên tra cứu, tìm kiếm, lọc theo danh mục hoặc kiểu tính giá và xem chi tiết thông tin bảng giá, bảo hành của các dịch vụ trong hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và thông tin chi tiết dịch vụ được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý dịch vụ.<br>2. Hệ thống tải và hiển thị danh sách dịch vụ hiện có kèm danh mục, kiểu tính giá, mức giá, thời hạn bảo hành và trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>3. Quản trị viên nhập từ khóa tìm kiếm hoặc chọn bộ lọc để thu hẹp kết quả.<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Quản trị viên chọn một dịch vụ để xem toàn bộ thông tin chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có dịch vụ nào khớp tiêu chí, hệ thống thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-65 – Cập nhật dịch vụ

| **Mã Use case**    | UC-65 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật dịch vụ |
| **Mô tả**          | Quản trị viên chỉnh sửa thông tin, danh mục, kiểu tính giá, đơn giá hoặc thời hạn bảo hành của dịch vụ hiện có. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và dịch vụ cần chỉnh sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của dịch vụ được lưu và áp dụng cho các phiếu phát sinh tiếp theo.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên mở dịch vụ cần chỉnh sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của dịch vụ.<br>3. Quản trị viên thay đổi tên, mô tả, danh mục, thời hạn bảo hành (số tháng), kiểu tính giá hoặc mức giá tương ứng.<br>4. Quản trị viên nhấn Cập nhật.<br>5. Hệ thống kiểm tra tính hợp lệ của dữ liệu (tên không trùng và mức giá gói cố định hoặc theo kích cỡ xe phải tối thiểu 1.000 đồng, bội số của 1.000 đồng).<br>6. Hệ thống lưu thay đổi, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu dữ liệu không hợp lệ, trùng tên hoặc sai định dạng đơn giá, hệ thống thông báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-66 – Xóa dịch vụ

| **Mã Use case**    | UC-66 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa dịch vụ |
| **Mô tả**          | Quản trị viên thực hiện tạm ngừng cung cấp, kích hoạt lại hoặc xóa dịch vụ khỏi danh mục khi không còn kinh doanh. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và dịch vụ cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Dịch vụ chưa phát sinh dữ liệu liên kết được xóa vĩnh viễn; dịch vụ đã từng sử dụng được chuyển sang trạng thái Ngừng hoạt động hoặc được kích hoạt lại thành Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, trạng thái dịch vụ giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn dịch vụ cần xử lý trên danh sách và chọn Xóa dịch vụ (hoặc Vô hiệu hóa / Kích hoạt lại).<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận.<br>4. Hệ thống kiểm tra dịch vụ đã từng được sử dụng trong lịch hẹn, phiếu tiếp nhận hoặc phiếu công việc hay chưa:<br>- Nếu chưa có dữ liệu liên kết: Hệ thống xóa vĩnh viễn dịch vụ.<br>- Nếu đã từng được sử dụng: Hệ thống tự động chuyển dịch vụ sang trạng thái Ngừng hoạt động để bảo toàn lịch sử.<br>5. Hệ thống hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Nếu dịch vụ cần xử lý không tồn tại trong hệ thống, hệ thống thông báo lỗi và làm mới danh sách. |

---

## UC-67 – Thêm danh mục dịch vụ

| **Mã Use case**    | UC-67 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm danh mục dịch vụ |
| **Mô tả**          | Quản trị viên tạo mới nhóm danh mục dịch vụ để phân loại các gói dịch vụ của trung tâm. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh mục dịch vụ mới được lưu ở trạng thái Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, danh mục không được tạo. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý danh mục dịch vụ và chọn Thêm nhóm dịch vụ.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin danh mục.<br>3. Quản trị viên nhập tên danh mục và mô tả.<br>4. Quản trị viên nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm không trùng tên danh mục.<br>6. Hệ thống lưu danh mục mới và thông báo thành công. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, chọn Hủy: Đóng biểu mẫu mà không lưu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên danh mục hoặc tên đã tồn tại, hệ thống thông báo lỗi tương ứng. |

---

## UC-68 – Xem danh mục dịch vụ

| **Mã Use case**    | UC-68 |
| ------------------ | ------ |
| **Tên Use case**   | Xem danh mục dịch vụ |
| **Mô tả**          | Quản trị viên tra cứu, tìm kiếm và xem chi tiết các danh mục dịch vụ hiện có trong hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết danh mục dịch vụ được hiển thị chính xác. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý danh mục dịch vụ.<br>2. Hệ thống tải và hiển thị danh sách danh mục dịch vụ kèm số lượng dịch vụ trực thuộc và trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>3. Quản trị viên nhập từ khóa tìm kiếm hoặc chọn một danh mục cụ thể để xem chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Nếu không có danh mục nào khớp điều kiện tìm kiếm, hệ thống thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-69 – Cập nhật danh mục dịch vụ

| **Mã Use case**    | UC-69 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật danh mục dịch vụ |
| **Mô tả**          | Quản trị viên chỉnh sửa tên, mô tả hoặc trạng thái của danh mục dịch vụ hiện có. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và danh mục dịch vụ cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của danh mục dịch vụ được cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, thông tin cũ giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên mở danh mục cần chỉnh sửa và chọn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại.<br>3. Quản trị viên thay đổi tên, mô tả hoặc trạng thái.<br>4. Quản trị viên nhấn Cập nhật.<br>5. Hệ thống kiểm tra hợp lệ, bảo đảm không trùng tên, lưu thay đổi và thông báo thành công. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, chọn Hủy: Đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu tên danh mục hoặc tên mới trùng với danh mục khác, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-70 – Xóa danh mục dịch vụ

| **Mã Use case**    | UC-70 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa danh mục dịch vụ |
| **Mô tả**          | Quản trị viên xóa danh mục dịch vụ khi không còn sử dụng. Nếu chưa có dịch vụ trực thuộc, hệ thống xóa hẳn; nếu đã có dịch vụ phụ thuộc, hệ thống chuyển sang trạng thái ngừng hoạt động để bảo toàn dữ liệu. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và danh mục dịch vụ cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh mục được xóa vĩnh viễn hoặc chuyển sang trạng thái Ngừng hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, danh mục được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn danh mục cần xử lý và chọn Xóa (hoặc Vô hiệu hóa).<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận xóa.<br>4. Hệ thống kiểm tra danh mục có dịch vụ phụ thuộc hay chưa:<br>- Nếu chưa có dịch vụ phụ thuộc: Hệ thống xóa hẳn danh mục và cập nhật danh sách.<br>- Nếu đã có dịch vụ phụ thuộc: Hệ thống chuyển danh mục sang trạng thái Ngừng hoạt động và thông báo giải thích. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu danh mục đã ở trạng thái Ngừng hoạt động trước đó mà vẫn còn dịch vụ phụ thuộc, hệ thống từ chối xóa và thông báo không thể xóa do còn dịch vụ đang sử dụng. |

---

## UC-71 – Thêm loại công việc

| **Mã Use case**    | UC-71 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm loại công việc |
| **Mô tả**          | Quản trị viên tạo mới danh mục loại công việc kỹ thuật (như Bảo dưỡng, Sửa chữa chung, Đồng sơn, Điện - Điện lạnh) để phục vụ phân loại đầu việc và phân công chuyên môn trong xưởng. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Loại công việc mới được lưu ở trạng thái Đang hoạt động và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, loại công việc không được thêm. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý loại công việc và chọn Thêm loại công việc.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin.<br>3. Quản trị viên nhập tên loại công việc và mô tả.<br>4. Quản trị viên nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm tên loại công việc chưa tồn tại trong hệ thống.<br>6. Hệ thống lưu loại công việc mới, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên hoặc tên loại công việc đã tồn tại, hệ thống hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-72 – Xem loại công việc

| **Mã Use case**    | UC-72 |
| ------------------ | ------ |
| **Tên Use case**   | Xem loại công việc |
| **Mô tả**          | Quản trị viên tra cứu, tìm kiếm, lọc theo trạng thái và xem thông tin chi tiết của các loại công việc kỹ thuật trong hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết loại công việc được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý loại công việc.<br>2. Hệ thống tải và hiển thị danh sách loại công việc hiện có kèm mô tả và trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>3. Quản trị viên nhập từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái.<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Quản trị viên chọn một loại công việc để xem chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có loại công việc nào khớp tiêu chí, hệ thống thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-73 – Cập nhật loại công việc

| **Mã Use case**    | UC-73 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật loại công việc |
| **Mô tả**          | Quản trị viên chỉnh sửa tên, mô tả hoặc trạng thái hoạt động của loại công việc hiện có. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và loại công việc cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của loại công việc được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn loại công việc cần chỉnh sửa và nhấn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với tên, mô tả và trạng thái hiện tại.<br>3. Quản trị viên thay đổi tên, mô tả hoặc trạng thái.<br>4. Quản trị viên nhấn Cập nhật.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm tên loại công việc không trùng với mục khác.<br>6. Hệ thống lưu thay đổi, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên hoặc tên mới bị trùng trong danh sách loại công việc, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-74 – Xóa loại công việc

| **Mã Use case**    | UC-74 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa loại công việc |
| **Mô tả**          | Quản trị viên thực hiện chuyển trạng thái ngừng hoạt động, kích hoạt lại hoặc xóa vĩnh viễn loại công việc chưa phát sinh công việc sử dụng. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và loại công việc cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Loại công việc được chuyển đổi trạng thái (Ngừng hoạt động hoặc Đang hoạt động) hoặc xóa vĩnh viễn khi chưa có liên kết.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn loại công việc cần xử lý và chọn Xóa (hoặc nút chuyển trạng thái Ngừng hoạt động / Hoạt động).<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận.<br>4. Hệ thống kiểm tra loại công việc có đang được liên kết trong các công việc sửa chữa hay danh mục nhân công hay không.<br>5. Nếu xóa và chưa có dữ liệu phụ thuộc, hệ thống xóa khỏi danh sách; nếu chọn đổi trạng thái, hệ thống cập nhật giữa Đang hoạt động và Ngừng hoạt động. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu thực hiện xóa loại công việc đã được sử dụng trong phiếu công việc hoặc danh mục nhân công, hệ thống từ chối xóa và hướng dẫn chuyển sang trạng thái Ngừng hoạt động. |

---

## UC-75 – Thêm danh mục dùng chung

| **Mã Use case**    | UC-75 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm danh mục dùng chung |
| **Mô tả**          | Quản trị viên tạo mới mục giá trị trong các nhóm danh mục dùng chung của hệ thống như đơn vị tính, thương hiệu phụ tùng, lý do hủy lịch hẹn, lý do điều chỉnh kho và điều khoản chuẩn. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Mục danh mục dùng chung mới được lưu ở trạng thái Đang hoạt động và hiển thị trong nhóm tương ứng.<br>Thất bại: Hệ thống thông báo lỗi, mục mới không được thêm. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý danh mục dùng chung, chọn nhóm danh mục cần thêm và nhấn Thêm danh mục mới.<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin.<br>3. Quản trị viên nhập tên mục, mô tả hoặc giá trị bổ sung (nếu có).<br>4. Quản trị viên nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm tên mục chưa tồn tại trong cùng nhóm danh mục.<br>6. Hệ thống lưu mục mới, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu thiếu tên mục hoặc tên đã tồn tại trong cùng nhóm danh mục, hệ thống thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-76 – Xem danh mục dùng chung

| **Mã Use case**    | UC-76 |
| ------------------ | ------ |
| **Tên Use case**   | Xem danh mục dùng chung |
| **Mô tả**          | Quản trị viên tra cứu, lọc theo nhóm danh mục, tìm kiếm theo từ khóa và xem chi tiết các mục giá trị dùng chung trong hệ thống. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách và chi tiết các mục danh mục dùng chung được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Quản trị viên truy cập màn hình quản lý danh mục dùng chung.<br>2. Hệ thống hiển thị các nhóm danh mục (Đơn vị tính, Thương hiệu phụ tùng, Lý do hủy lịch hẹn, Lý do điều chỉnh kho, Điều khoản) và danh sách giá trị thuộc nhóm đang chọn.<br>3. Quản trị viên nhập từ khóa tìm kiếm hoặc lọc theo trạng thái (Đang hoạt động hoặc Ngừng hoạt động).<br>4. Hệ thống cập nhật danh sách theo điều kiện lọc.<br>5. Quản trị viên chọn một mục để xem chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có mục nào khớp tiêu chí, hệ thống thông báo không tìm thấy dữ liệu phù hợp. |

---

## UC-77 – Cập nhật danh mục dùng chung

| **Mã Use case**    | UC-77 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật danh mục dùng chung |
| **Mô tả**          | Quản trị viên chỉnh sửa tên, mô tả hoặc trạng thái của một mục trong danh mục dùng chung. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và mục danh mục dùng chung cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của mục danh mục dùng chung được cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn mục danh mục dùng chung cần chỉnh sửa và nhấn Chỉnh sửa.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại.<br>3. Quản trị viên chỉnh sửa tên mục, mô tả hoặc trạng thái.<br>4. Quản trị viên nhấn Cập nhật.<br>5. Hệ thống kiểm tra tính hợp lệ và bảo đảm tên mục không trùng với mục khác trong cùng nhóm.<br>6. Hệ thống lưu thay đổi, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, quản trị viên chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên mục hoặc tên mới trùng với mục khác trong cùng nhóm danh mục, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. |

---

## UC-78 – Xóa danh mục dùng chung

| **Mã Use case**    | UC-78 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa danh mục dùng chung |
| **Mô tả**          | Quản trị viên thực hiện vô hiệu hóa, kích hoạt lại hoặc xóa vĩnh viễn một mục danh mục dùng chung khi không còn sử dụng. |
| **Đối tượng**      | Quản trị viên |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập và mục danh mục cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Mục danh mục được xóa vĩnh viễn (nếu chưa có dữ liệu phụ thuộc) hoặc chuyển đổi giữa Ngừng hoạt động và Đang hoạt động.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu được giữ nguyên. |
| **Luồng cơ bản**   | 1. Quản trị viên chọn mục danh mục cần xử lý và chọn Xóa danh mục (hoặc Vô hiệu hóa / Kích hoạt lại).<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác.<br>3. Quản trị viên nhấn Xác nhận.<br>4. Hệ thống kiểm tra xem mục này có đang được tham chiếu ở kho phụ tùng, lịch hẹn hoặc các nghiệp vụ khác hay không.<br>5. Hệ thống thực hiện xóa vĩnh viễn nếu chưa phát sinh tham chiếu, hoặc chuyển đổi trạng thái hoạt động nếu chọn vô hiệu hóa/kích hoạt lại. |
| **Luồng thay thế** | [Hủy thao tác] Tại bước 2, quản trị viên chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu xóa mục đang được tham chiếu ở các nghiệp vụ khác, hệ thống từ chối xóa vĩnh viễn và thông báo lý do không thể xóa. |

---

# PHẦN 7 – HỆ THỐNG TỰ ĐỘNG

---

## UC-79 – Gửi email nhắc hẹn tự động

| **Mã Use case**    | UC-79 |
| ------------------ | ------ |
| **Tên Use case**   | Gửi email nhắc hẹn tự động |
| **Mô tả**          | Hệ thống tự động quét các lịch hẹn sắp diễn ra trong vòng 24 giờ tới theo chu kỳ mỗi giờ một lần và gửi email cùng thông báo nhắc nhở cho khách hàng. |
| **Đối tượng**      | Hệ thống tự động |
| **Tiền điều kiện** | Hệ thống đang hoạt động. Có lịch hẹn ở trạng thái Chờ xác nhận, Đã xác nhận hoặc Đã dời lịch sắp diễn ra trong khoảng 24 giờ tới và khách hàng có email hợp lệ. |
| **Hậu điều kiện**  | Thành công: Email và thông báo nhắc hẹn được gửi đến khách hàng.<br>Thất bại: Hệ thống ghi nhận lỗi gửi thư và tiếp tục xử lý các lịch hẹn khác. |
| **Luồng cơ bản**   | 1. Đến chu kỳ định kỳ mỗi giờ một lần, hệ thống tự động kích hoạt tác vụ nhắc hẹn.<br>2. Hệ thống tìm các lịch hẹn hợp lệ sắp tới giờ hẹn trong khoảng 23,5 đến 24,5 giờ.<br>3. Hệ thống tạo nội dung nhắc hẹn gồm ngày giờ hẹn và biển số xe.<br>4. Hệ thống gửi email và thông báo trong ứng dụng cho khách hàng.<br>5. Hệ thống ghi nhận trạng thái đã gửi nhắc hẹn để không gửi trùng lặp. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 4, nếu dịch vụ gửi thư gặp sự cố kết nối hoặc địa chỉ email không gửi được, hệ thống ghi nhận lỗi và tiếp tục xử lý các lịch hẹn tiếp theo. |

---

## UC-80 – Xem lịch sử sửa chữa

| **Mã Use case**    | UC-80 |
| ------------------ | ------ |
| **Tên Use case**   | Xem lịch sử sửa chữa |
| **Mô tả**          | Khách hàng tra cứu sổ bảo dưỡng điện tử và lịch sử sửa chữa của các phương tiện thuộc sở hữu của mình đã hoàn tất chu trình dịch vụ hoặc đã hủy, đồng thời tải biên bản bàn giao và hóa đơn dưới dạng PDF. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập vào hệ thống. |
| **Hậu điều kiện**  | Thành công: Danh sách lịch sử sửa chữa, sổ bảo dưỡng điện tử và chứng từ PDF được hiển thị hoặc tải về chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu hoặc hồ sơ không thuộc quyền sở hữu. |
| **Luồng cơ bản**   | 1. Khách hàng truy cập mục Lịch sử sửa chữa.<br>2. Hệ thống hiển thị thống kê tổng quan (tổng lượt hoàn tất, tổng chi phí đã quyết toán, lần giao xe gần nhất) cùng danh sách hồ sơ ở trạng thái Đã đóng hồ sơ, Đã giao xe hoặc Đã hủy.<br>3. Khách hàng tìm kiếm theo mã phiếu, biển số, tên dịch vụ hoặc lọc theo phương tiện, trạng thái và khoảng thời gian.<br>4. Hệ thống cập nhật danh sách hồ sơ theo tiêu chí lọc.<br>5. Khách hàng nhấn Xem sổ bảo dưỡng trên một hồ sơ cụ thể.<br>6. Hệ thống hiển thị chi tiết Sổ bảo dưỡng điện tử gồm 4 phần: Tổng quan và tiếp nhận, Hạng mục và phụ tùng đã làm, Kiểm định chất lượng và tiến trình, và Bàn giao cùng chính sách bảo hành. |
| **Luồng thay thế** | [Tải chứng từ PDF] Khách hàng nhấn tải Biên bản bàn giao hoặc Hóa đơn điện tử dạng PDF về thiết bị.<br><br>[Xóa bộ lọc] Tại bước 3, khách hàng chọn Xóa bộ lọc để khôi phục danh sách lịch sử mặc định. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu chưa có lịch sử sửa chữa hoặc không có hồ sơ khớp điều kiện lọc, hệ thống thông báo không tìm thấy hồ sơ phù hợp.<br><br>Tại bước 5, nếu hồ sơ không tồn tại hoặc không thuộc quyền sở hữu của khách hàng, hệ thống từ chối truy cập. |

---

# PHẦN 8 – PHÂN HỆ QUẢN LÝ BẢO HÀNH

---

> Phân hệ quản lý toàn diện quy trình bảo hành phương tiện, phụ tùng và dịch vụ kỹ thuật.  
> - **Kế thừa quy trình cốt lõi:** Sử dụng phiếu công việc làm hồ sơ trung tâm xuyên suốt chu trình: Bản nháp, Đang lập kế hoạch, Chờ duyệt báo giá, Đã duyệt, Đang sửa chữa, Chờ thanh toán, Đã quyết toán tài chính, Đã giao xe, Đã đóng hồ sơ.  
> - **Chính sách 0 đồng và Quyết toán tự động:** Áp dụng đơn giá 0 đồng cho các hạng mục bảo hành hợp lệ; khi phát hành hóa đơn 0 đồng, hệ thống tự động hoàn tất quyết toán tài chính để xe đủ điều kiện bàn giao nhanh chóng.  
> - **Hạch toán chi phí nội bộ:** Phụ tùng bảo hành xuất kho làm giảm tồn kho vật lý thực tế và hạch toán chi phí vốn theo giá vốn bình quân di động.  
> - **Phân quyền báo cáo bảo hành:** Báo cáo chi phí và tỷ lệ lỗi bảo hành chỉ dành cho Quản lý dịch vụ và Quản trị viên.

---

## BẢNG TỔNG HỢP USE CASE PHÂN HỆ BẢO HÀNH

| Mã UC | Tên Use Case | Đối tượng thực hiện | Phạm vi và Nghiệp vụ cốt lõi |
| :---: | :--- | :--- | :--- |
| UC-81 | Tra cứu thông tin bảo hành | Khách hàng | Tra cứu thời hạn bảo hành (theo tháng) của các dịch vụ, phụ tùng có thu phí đã làm trên xe. |
| UC-82 | Đặt lịch hẹn bảo hành | Khách hàng | Chủ động đặt lịch hẹn mang xe đến kiểm tra bảo hành trực tuyến kèm ảnh hoặc video mô tả sự cố. |
| UC-83 | Tiếp nhận bảo hành | Nhân viên quầy dịch vụ | Tiếp nhận xe đến xưởng theo diện bảo hành, đối chiếu điều kiện còn hạn với phiếu gốc và chuyển sang hàng đợi Cố vấn. |
| UC-84 | Tạo phiếu công việc bảo hành | Cố vấn dịch vụ | Lập phiếu công việc bảo hành, đánh dấu hạng mục bảo hành áp dụng đơn giá 0 đồng và lập báo giá duyệt thi công. |
| UC-85 | Xử lý hóa đơn bảo hành | Nhân viên quầy dịch vụ | Phát hành hóa đơn 0 đồng; hệ thống tự động ghi nhận đã thanh toán và hoàn tất quyết toán tài chính. |
| UC-86 | Xem báo cáo bảo hành | Quản lý dịch vụ, Quản trị viên | Xem thống kê tỷ lệ xe bảo hành, chi phí vốn phụ tùng bảo hành và các lỗi kỹ thuật lặp lại. |

---

## UC-81 – Tra cứu thông tin bảo hành

| **Mã Use case**    | UC-81 |
| ------------------ | ------ |
| **Tên Use case**   | Tra cứu thông tin bảo hành |
| **Mô tả**          | Khách hàng tra cứu danh sách các dịch vụ và phụ tùng có thu phí đã thực hiện trên xe để theo dõi thời hạn bảo hành (tính theo số tháng kể từ ngày hoàn tất). Đối với nhân viên quầy dịch vụ, việc đối chiếu bảo hành được tích hợp trực tiếp trong quy trình tiếp nhận bảo hành. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và có phương tiện trong hồ sơ cá nhân. |
| **Hậu điều kiện**  | Thành công: Hệ thống hiển thị danh sách hạng mục kèm trạng thái Còn hạn hoặc Quá hạn bảo hành rõ ràng.<br>Thất bại: Hệ thống hiển thị trạng thái trống hoặc thông báo lỗi tải dữ liệu. |
| **Luồng cơ bản**   | 1. Khách hàng chọn mục Bảo hành trong trang Hồ sơ cá nhân.<br>2. Khách hàng chọn phương tiện cần tra cứu trong danh sách xe của mình.<br>3. Hệ thống tải toàn bộ các dịch vụ và phụ tùng có thu phí từng thực hiện trên xe đó từ các phiếu công việc đã hoàn tất.<br>4. Hệ thống đối chiếu ngày hiện tại với ngày hết hạn để hiển thị mã phiếu gốc, ngày hoàn tất, số tháng bảo hành, ngày hết hạn, số ngày còn lại hoặc đã quá hạn cùng trạng thái Còn hạn hoặc Quá hạn.<br>5. Đối với mục đang Còn hạn, khách hàng có thể nhấn Đặt lịch bảo hành để chuyển nhanh sang đặt lịch hẹn bảo hành với xe và hạng mục đã chọn sẵn. |
| **Luồng thay thế** | [Lọc danh sách hạng mục] Khách hàng chọn lọc theo Tất cả, Còn hạn, Quá hạn, Dịch vụ hoặc Phụ tùng thay thế để thu hẹp danh sách hiển thị. |
| **Luồng ngoại lệ** | Tại bước 2, nếu khách hàng chưa có phương tiện nào, hệ thống thông báo chưa có xe và gợi ý thêm xe.<br><br>Tại bước 3, nếu xe chưa từng phát sinh dịch vụ hay phụ tùng có bảo hành, hệ thống hiển thị trạng thái chưa có hạng mục bảo hành phù hợp. |

---

## UC-82 – Đặt lịch hẹn bảo hành

| **Mã Use case**    | UC-82 |
| ------------------ | ------ |
| **Tên Use case**   | Đặt lịch hẹn bảo hành |
| **Mô tả**          | Khách hàng chủ động đặt lịch hẹn trực tuyến mang xe đến trung tâm để kiểm tra và xử lý bảo hành cho các dịch vụ hoặc phụ tùng đang ở trạng thái Còn hạn. |
| **Đối tượng**      | Khách hàng |
| **Tiền điều kiện** | Khách hàng đã đăng nhập và phương tiện sở hữu có ít nhất một hạng mục đang ở trạng thái Còn hạn bảo hành. |
| **Hậu điều kiện**  | Thành công: Lịch hẹn bảo hành được lưu ở trạng thái Chờ xác nhận, hiển thị trong lịch hẹn của khách và gửi thông báo xác nhận.<br>Thất bại: Hệ thống thông báo lỗi, lịch hẹn không được tạo. |
| **Luồng cơ bản**   | 1. Khách hàng mở màn hình đặt lịch hẹn và chuyển sang chế độ Bảo hành.<br>2. Hệ thống hiển thị danh sách các hạng mục dịch vụ và phụ tùng Còn hạn bảo hành của phương tiện.<br>3. Khách hàng chọn một hoặc nhiều hạng mục cần bảo hành, mô tả hiện tượng sự cố và tải lên ảnh hoặc video minh chứng (tùy chọn).<br>4. Khách hàng chọn ngày hẹn, khung giờ hẹn trong giờ làm việc và nhấn Lưu lịch hẹn.<br>5. Hệ thống kiểm tra hạng mục còn hạn bảo hành, tính hợp lệ của thời gian hẹn và không trùng lịch cùng xe trong ngày.<br>6. Hệ thống lưu lịch hẹn bảo hành mới, gửi email xác nhận cho khách hàng và gửi thông báo đến Nhân viên quầy dịch vụ. |
| **Luồng thay thế** | [Kết hợp thêm dịch vụ tính phí] Tại bước 3, khách hàng có thể chọn thêm dịch vụ sửa chữa hoặc bảo dưỡng thông thường; lịch hẹn được ghi nhận là kết hợp bảo hành và dịch vụ tính phí.<br><br>[Hủy thao tác] Tại màn hình nhập liệu, khách hàng chọn Đóng hoặc Quay lại để thoát mà không lưu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu khung giờ không hợp lệ, hạng mục đã hết hạn hoặc thiếu thông tin bắt buộc (hạng mục bảo hành, mô tả sự cố), hệ thống báo lỗi tại trường tương ứng và yêu cầu điều chỉnh. |

---

## UC-83 – Tiếp nhận bảo hành

| **Mã Use case**    | UC-83 |
| ------------------ | ------ |
| **Tên Use case**   | Tiếp nhận bảo hành |
| **Mô tả**          | Nhân viên quầy dịch vụ tiếp nhận phương tiện đến xưởng theo diện bảo hành, đối chiếu thời hạn bảo hành với phiếu công việc gốc và chuyển hồ sơ sang hàng đợi tiếp nhận của Cố vấn dịch vụ. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Nhân viên quầy đã đăng nhập và xe có mặt tại trung tâm theo lịch hẹn bảo hành hoặc đến trực tiếp. |
| **Hậu điều kiện**  | Thành công: Phiếu tiếp nhận bảo hành được tạo ở trạng thái Đang chờ tiếp nhận, liên kết với phiếu công việc gốc và hiển thị trên hàng đợi của Cố vấn dịch vụ.<br>Thất bại: Hệ thống thông báo lỗi, tiếp nhận không được tạo. |
| **Luồng cơ bản**   | 1. Nhân viên quầy truy cập màn hình tiếp nhận và chọn Tiếp nhận bảo hành (hoặc chọn từ lịch hẹn bảo hành hôm nay).<br>2. Nhân viên chọn khách hàng và phương tiện cần tiếp nhận.<br>3. Hệ thống hiển thị các phiếu công việc có thu phí đã hoàn tất trước đây của xe đó.<br>4. Nhân viên chọn phiếu công việc gốc liên quan đến yêu cầu bảo hành.<br>5. Hệ thống tự động kiểm tra thời hạn bảo hành theo tháng của các hạng mục trong phiếu gốc và xác nhận còn hạng mục Còn hạn.<br>6. Nhân viên ghi nhận mô tả hiện tượng sự cố và nhấn Hoàn tất tiếp nhận bảo hành.<br>7. Hệ thống lưu hồ sơ tiếp nhận bảo hành ở trạng thái Đang chờ tiếp nhận và đưa vào hàng đợi của Cố vấn dịch vụ. |
| **Luồng thay thế** | [Hủy thao tác] Nhân viên đóng biểu mẫu tiếp nhận khi chưa lưu để quay lại danh sách. |
| **Luồng ngoại lệ** | Tại bước 5, nếu toàn bộ hạng mục trong phiếu công việc gốc đã Quá hạn bảo hành, hệ thống chặn lưu tiếp nhận diện bảo hành và thông báo rõ lý do. |

---

## UC-84 – Tạo phiếu công việc bảo hành

| **Mã Use case**    | UC-84 |
| ------------------ | ------ |
| **Tên Use case**   | Tạo phiếu công việc bảo hành |
| **Mô tả**          | Cố vấn dịch vụ lập phiếu công việc cho xe bảo hành, thẩm định nguyên nhân, đánh dấu bảo hành cho công việc và phụ tùng hợp lệ để áp dụng đơn giá 0 đồng, tạo báo giá và duyệt chuyển sang điều phối thi công. |
| **Đối tượng**      | Cố vấn dịch vụ |
| **Tiền điều kiện** | Phiếu tiếp nhận bảo hành đang ở trạng thái Đang chờ tiếp nhận trên hàng đợi của Cố vấn dịch vụ. |
| **Hậu điều kiện**  | Thành công: Phiếu công việc bảo hành được tạo và liên kết với phiếu gốc; các hạng mục bảo hành có đơn giá 0 đồng; báo giá chuyển sang Đã duyệt và phụ tùng được chuyển sang Đang giữ chỗ.<br>Thất bại: Hệ thống thông báo lỗi, phiếu không được tạo. |
| **Luồng cơ bản**   | 1. Cố vấn mở Hàng chờ tiếp nhận, chọn hồ sơ xe bảo hành và nhấn Tạo phiếu công việc ngay.<br>2. Hệ thống tạo phiếu công việc bảo hành tự động liên kết với khách hàng, xe và phiếu công việc gốc.<br>3. Cố vấn thực hiện kiểm tra xe và lập kế hoạch công việc, phụ tùng xử lý.<br>4. Cố vấn đánh dấu tùy chọn Bảo hành độc lập trên từng công việc và từng phụ tùng thuộc diện bảo hành hợp lệ.<br>5. Cố vấn tạo báo giá; hệ thống tự động áp dụng đơn giá 0 đồng cho các hạng mục đã đánh dấu bảo hành và tính giá niêm yết cho hạng mục không đánh dấu bảo hành.<br>6. Sau khi xác nhận với khách hàng, cố vấn thực hiện duyệt báo giá để chuyển phiếu sang Đã duyệt, giữ chỗ phụ tùng trong kho và chuyển cho kỹ thuật viên thi công. |
| **Luồng thay thế** | [Phiếu kết hợp bảo hành và dịch vụ tính phí] Tại bước 4, nếu khách hàng làm thêm hạng mục ngoài phạm vi bảo hành, cố vấn không tích chọn bảo hành cho các mục đó; hệ thống tính phí bình thường đối với phần phát sinh và chỉ phần tính phí này mới được cấp kỳ bảo hành mới sau khi hoàn tất. |
| **Luồng ngoại lệ** | Tại bước 5 hoặc 6, nếu phụ tùng bảo hành có tồn kho khả dụng bằng 0, hệ thống hiển thị cảnh báo thiếu hàng để cố vấn phối hợp với bộ phận kho nhập bổ sung hoặc chọn phụ tùng thay thế phù hợp. |

---

## UC-85 – Xử lý hóa đơn bảo hành

| **Mã Use case**    | UC-85 |
| ------------------ | ------ |
| **Tên Use case**   | Xử lý hóa đơn bảo hành |
| **Mô tả**          | Nhân viên quầy dịch vụ lập và phát hành hóa đơn 0 đồng cho phiếu công việc bảo hành; hệ thống tự động ghi nhận hoàn tất quyết toán tài chính để xe đủ điều kiện bàn giao xuất xưởng. |
| **Đối tượng**      | Nhân viên quầy dịch vụ |
| **Tiền điều kiện** | Phiếu công việc bảo hành đã hoàn thành thi công, đạt kiểm định chất lượng và đang ở trạng thái Chờ thanh toán. |
| **Hậu điều kiện**  | Thành công: Hóa đơn 0 đồng được phát hành và tự động chuyển sang Đã thanh toán; phiếu công việc tự động chuyển sang Đã quyết toán tài chính, sẵn sàng bàn giao xe.<br>Thất bại: Hệ thống thông báo lỗi, hóa đơn không được phát hành. |
| **Luồng cơ bản**   | 1. Nhân viên quầy mở danh sách phiếu chờ lập hóa đơn và chọn phiếu công việc bảo hành đang Chờ thanh toán.<br>2. Nhân viên nhấn Lập hóa đơn.<br>3. Hệ thống hiển thị bảng xem trước hóa đơn với các dòng hạng mục bảo hành có đơn giá 0 đồng và tổng thanh toán bằng 0 đồng.<br>4. Nhân viên kiểm tra thông tin và nhấn Phát hành và Quyết toán 0đ rồi xác nhận.<br>5. Hệ thống nhận diện tổng tiền hóa đơn bằng 0 đồng, tự động chuyển hóa đơn sang Đã thanh toán và chuyển phiếu công việc sang Đã quyết toán tài chính mà không cần thao tác thu tiền.<br>6. Hệ thống gửi biên lai điện tử qua email cho khách hàng và thông báo cho Cố vấn dịch vụ sẵn sàng bàn giao xe. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình xem trước hóa đơn, nhân viên chọn Đóng để quay lại danh sách mà không tạo hóa đơn. |
| **Luồng ngoại lệ** | Tại bước 5, nếu phiếu công việc có kèm hạng mục tính phí phát sinh khiến tổng tiền lớn hơn 0 đồng, hệ thống yêu cầu thực hiện quy trình thu tiền chuẩn đối với phần chênh lệch trước khi quyết toán tài chính. |

---

## UC-86 – Xem báo cáo bảo hành

| **Mã Use case**    | UC-86 |
| ------------------ | ------ |
| **Tên Use case**   | Xem báo cáo bảo hành |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên theo dõi các chỉ số thống kê chuyên sâu về bảo hành gồm tỷ lệ xe bảo hành, chi phí vốn phụ tùng bảo hành xuất kho theo giá vốn bình quân, phụ tùng lỗi lặp lại và thông tin nhà cung cấp liên quan. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên. |
| **Hậu điều kiện**  | Thành công: Hệ thống hiển thị các khối chỉ số, biểu đồ và bảng kê chi phí bảo hành theo kỳ lọc; cho phép xuất tệp báo cáo.<br>Thất bại: Hệ thống thông báo lỗi hoặc từ chối truy cập nếu không đúng thẩm quyền. |
| **Luồng cơ bản**   | 1. Quản lý dịch vụ mở mục Báo cáo vận hành và chọn thẻ Bảo hành.<br>2. Hệ thống kiểm tra quyền truy cập và tải dữ liệu theo bộ lọc mặc định của tháng hiện tại.<br>3. Quản lý chọn khoảng thời gian thống kê (Từ ngày - Đến ngày) và tiêu chí phân tích (nhóm dịch vụ, danh mục phụ tùng hoặc kỹ thuật viên).<br>4. Quản lý nhấn Xem báo cáo.<br>5. Hệ thống hiển thị các nhóm chỉ số chính: tổng lượt tiếp nhận và tỷ lệ xe bảo hành, tổng chi phí vốn phụ tùng xuất kho cho bảo hành, danh sách phụ tùng lỗi lặp lại kèm nhà cung cấp, và thống kê lỗi kỹ thuật lặp lại theo thợ hoặc nhóm dịch vụ.<br>6. Quản lý có thể chọn xuất báo cáo về máy khi cần lưu trữ. |
| **Luồng thay thế** | [Đặt lại bộ lọc] Tại bước 3, quản lý nhấn Đặt lại để đưa khoảng thời gian và tiêu chí lọc về mặc định tháng hiện tại. |
| **Luồng ngoại lệ** | Tại bước 1, nếu tài khoản không thuộc vai trò Quản lý dịch vụ hoặc Quản trị viên, hệ thống từ chối truy cập, ghi nhận nhật ký hệ thống và thông báo không có quyền xem dữ liệu tài chính và chất lượng.<br><br>Tại bước 4, nếu ngày bắt đầu lớn hơn ngày kết thúc, hệ thống thông báo khoảng thời gian không hợp lệ. |

---

# PHẦN 9 – TRỢ LÝ AI CHATBOT

---

## UC-87 – Tương tác Trợ lý AI Chatbot

| **Mã Use case**    | UC-87 |
| ------------------ | ------ |
| **Tên Use case**   | Tương tác Trợ lý AI Chatbot |
| **Mô tả**          | Khách vãng lai và Khách hàng trò chuyện trực tiếp với Trợ lý AI tích hợp trên website để được tư vấn triệu chứng xe, tra cứu bảng giá, danh mục dịch vụ và quy trình 8 bước; khi đã đăng nhập, trợ lý còn hỗ trợ tra cứu thông tin cá nhân (xe, lịch hẹn, tiến độ sửa chữa, báo giá, hóa đơn, bảo hành) và cung cấp nút hành động nhanh. |
| **Đối tượng**      | Khách vãng lai, Khách hàng |
| **Tiền điều kiện** | Người dùng đang truy cập website trung tâm. Để tra cứu dữ liệu cá nhân hoặc thực hiện đặt lịch trực tiếp, người dùng cần đăng nhập tài khoản Khách hàng. |
| **Hậu điều kiện**  | Thành công: Trợ lý AI phản hồi câu trả lời theo thời gian thực kèm nút thao tác gợi ý phù hợp; dữ liệu cá nhân chỉ hiển thị cho đúng chủ tài khoản đang đăng nhập.<br>Thất bại: Hệ thống thông báo lỗi hoặc gợi ý liên hệ Hotline hỗ trợ. |
| **Luồng cơ bản**   | 1. Người dùng nhấn nút Hỏi Trợ lý AI trên giao diện website.<br>2. Hệ thống nhận diện trạng thái đăng nhập của người dùng, hiển thị lời chào và các câu hỏi gợi ý phù hợp.<br>3. Người dùng nhập câu hỏi hoặc chọn câu hỏi gợi ý và nhấn gửi.<br>4. Hệ thống kiểm tra giới hạn tần suất gửi tin, phân tích yêu cầu và tổng hợp thông tin:<br>- Với Khách vãng lai: Truy xuất danh mục dịch vụ, bảng giá tham khảo, quy trình 8 bước và tư vấn triệu chứng xe.<br>- Với Khách hàng đã đăng nhập: Kết hợp thêm dữ liệu cá nhân của đúng khách hàng đó (phương tiện, lịch hẹn, tiến độ sửa chữa, báo giá, hóa đơn, bảo hành).<br>5. Hệ thống hiển thị phản hồi trực tiếp kèm các nút thao tác tương tác (mở biểu mẫu đặt lịch, xem báo giá, xem hóa đơn, gọi Hotline).<br>6. Người dùng đọc câu trả lời, hỏi tiếp hoặc nhấn vào nút hành động gợi ý để thực hiện nghiệp vụ tương ứng. |
| **Luồng thay thế** | [Chuyển sang đăng nhập khi cần tra cứu cá nhân hoặc đặt lịch] Khi Khách vãng lai yêu cầu đặt lịch hoặc xem thông tin xe cá nhân, Trợ lý AI hiển thị nút yêu cầu đăng nhập; sau khi khách đăng nhập thành công, phiên trò chuyện tự động nâng cấp lên chế độ Khách hàng để tiếp tục luồng đang thực hiện.<br><br>[Kết nối hỗ trợ qua Hotline] Khi yêu cầu vượt phạm vi tư vấn tự động hoặc khách cần gặp nhân viên trực tiếp, Trợ lý AI hiển thị nút Gọi Hotline 1900 6868. |
| **Luồng ngoại lệ** | Tại bước 4, nếu người dùng gửi tin nhắn quá nhanh vượt giới hạn tần suất cho phép, hệ thống thông báo tạm giới hạn và đề nghị thử lại sau ít phút.<br><br>Tại bước 5, nếu dịch vụ trợ lý AI gặp sự cố kết nối hoặc quá thời gian phản hồi, hệ thống thông báo lỗi thân thiện và gợi ý gọi Hotline trung tâm. |


# PHẦN 10 – BỔ SUNG USE CASE QUẢN LÝ NHÀ CUNG CẤP

## UC-88 – Thêm nhà cung cấp

| **Mã Use case**    | UC-88 |
| ------------------ | ------ |
| **Tên Use case**   | Thêm nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên tạo mới thông tin nhà cung cấp phụ tùng vào hệ thống để phục vụ quản lý nguồn hàng và lập chứng từ nhập kho. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên. |
| **Hậu điều kiện**  | Thành công: Nhà cung cấp mới được lưu ở trạng thái Đang hợp tác (có mã tự sinh hoặc mã nhập tay duy nhất) và hiển thị trong danh sách.<br>Thất bại: Hệ thống thông báo lỗi, nhà cung cấp không được thêm. |
| **Luồng cơ bản**   | 1. Người dùng truy cập phân hệ Kho phụ tùng, mở mục Nhà cung cấp và chọn Thêm nhà cung cấp (hoặc nhấn Thêm nhanh NCC trên biểu mẫu nhập kho).<br>2. Hệ thống hiển thị biểu mẫu nhập thông tin nhà cung cấp.<br>3. Người dùng nhập tên nhà cung cấp (bắt buộc) cùng các thông tin tùy chọn gồm mã nhà cung cấp, mã số thuế, người liên hệ, số điện thoại, email và địa chỉ.<br>4. Người dùng nhấn Lưu lại.<br>5. Hệ thống kiểm tra hợp lệ, tự động sinh mã nhà cung cấp nếu để trống và bảo đảm mã nhà cung cấp cùng mã số thuế không bị trùng lặp.<br>6. Hệ thống lưu nhà cung cấp mới, hiển thị thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, người dùng chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên nhà cung cấp, trùng mã nhà cung cấp hoặc trùng mã số thuế với nhà cung cấp khác trong hệ thống, hệ thống từ chối lưu và hiển thị thông báo lỗi tại trường tương ứng. Use case quay lại bước 3. |

---

## UC-89 – Xem nhà cung cấp

| **Mã Use case**    | UC-89 |
| ------------------ | ------ |
| **Tên Use case**   | Xem nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên tra cứu danh sách, tìm kiếm và xem chi tiết thông tin liên hệ cùng thống kê số lượng, giá trị phiếu nhập kho đã thực hiện của từng nhà cung cấp. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên. |
| **Hậu điều kiện**  | Thành công: Danh sách và thông tin chi tiết nhà cung cấp kèm số liệu thống kê nhập kho được hiển thị chính xác.<br>Thất bại: Hệ thống thông báo lỗi nếu không thể tải dữ liệu. |
| **Luồng cơ bản**   | 1. Người dùng truy cập phân hệ Kho phụ tùng và chọn mục Nhà cung cấp.<br>2. Hệ thống tải và hiển thị danh sách nhà cung cấp gồm mã, tên, mã số thuế, người liên hệ, số điện thoại, trạng thái (Đang hợp tác hoặc Ngừng hợp tác), tổng số phiếu nhập và tổng giá trị đã nhập kho.<br>3. Người dùng nhập từ khóa tìm kiếm (theo tên, mã, mã số thuế, số điện thoại hoặc tên người liên hệ) hoặc bật bộ lọc hiển thị cả nhà cung cấp đã ngừng hợp tác.<br>4. Hệ thống cập nhật danh sách theo tiêu chí lọc.<br>5. Người dùng chọn một nhà cung cấp để xem đầy đủ thông tin chi tiết. |
| **Luồng thay thế** | Không có. |
| **Luồng ngoại lệ** | Tại bước 2 hoặc 4, nếu không có nhà cung cấp nào khớp tiêu chí tìm kiếm, hệ thống hiển thị thông báo không tìm thấy nhà cung cấp phù hợp. |

---

## UC-90 – Cập nhật nhà cung cấp

| **Mã Use case**    | UC-90 |
| ------------------ | ------ |
| **Tên Use case**   | Cập nhật nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên chỉnh sửa thông tin liên hệ, mã số thuế, địa chỉ hoặc thông tin định danh của nhà cung cấp hiện có. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên và nhà cung cấp cần sửa đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Thông tin mới của nhà cung cấp được lưu và cập nhật.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu cũ được giữ nguyên. |
| **Luồng cơ bản**   | 1. Người dùng mở danh sách nhà cung cấp và chọn Chỉnh sửa trên dòng nhà cung cấp cần cập nhật.<br>2. Hệ thống hiển thị biểu mẫu với thông tin hiện tại của nhà cung cấp.<br>3. Người dùng chỉnh sửa các thông tin cần thay đổi (mã nhà cung cấp, tên, mã số thuế, người liên hệ, số điện thoại, email, địa chỉ).<br>4. Người dùng nhấn Lưu thay đổi.<br>5. Hệ thống kiểm tra hợp lệ và bảo đảm mã nhà cung cấp cùng mã số thuế không trùng với nhà cung cấp khác.<br>6. Hệ thống lưu thay đổi, thông báo thành công và làm mới danh sách. |
| **Luồng thay thế** | [Hủy thao tác] Tại màn hình nhập liệu, người dùng chọn Hủy: Hệ thống đóng biểu mẫu mà không lưu thay đổi. |
| **Luồng ngoại lệ** | Tại bước 5, nếu bỏ trống tên nhà cung cấp hoặc mã nhà cung cấp, mã số thuế mới bị trùng với nhà cung cấp khác, hệ thống báo lỗi và yêu cầu chỉnh sửa lại. Use case quay lại bước 3. |

---

## UC-91 – Xóa nhà cung cấp

| **Mã Use case**    | UC-91 |
| ------------------ | ------ |
| **Tên Use case**   | Xóa nhà cung cấp |
| **Mô tả**          | Quản lý dịch vụ hoặc Quản trị viên thực hiện xóa vĩnh viễn nhà cung cấp chưa phát sinh chứng từ nhập kho hoặc chuyển đổi trạng thái ngừng hợp tác để bảo toàn lịch sử đối soát. |
| **Đối tượng**      | Quản lý dịch vụ, Quản trị viên |
| **Tiền điều kiện** | Người dùng đã đăng nhập với vai trò Quản lý dịch vụ hoặc Quản trị viên và nhà cung cấp cần xử lý đang tồn tại trong hệ thống. |
| **Hậu điều kiện**  | Thành công: Nhà cung cấp chưa có phiếu nhập liên kết được xóa vĩnh viễn, hoặc trạng thái hợp tác được chuyển đổi giữa Đang hợp tác và Ngừng hợp tác.<br>Thất bại: Hệ thống thông báo lỗi, dữ liệu nhà cung cấp được giữ nguyên. |
| **Luồng cơ bản**   | 1. Người dùng truy cập danh sách nhà cung cấp và chọn Xóa trên nhà cung cấp cần xử lý.<br>2. Hệ thống hiển thị hộp thoại xác nhận thao tác xóa.<br>3. Người dùng nhấn Xác nhận.<br>4. Hệ thống kiểm tra nhà cung cấp có phiếu nhập kho nào liên kết hay không.<br>5. Nếu chưa có phiếu nhập kho liên kết, hệ thống xóa vĩnh viễn nhà cung cấp, thông báo thành công và cập nhật danh sách. |
| **Luồng thay thế** | [Ngừng hợp tác hoặc hợp tác lại] Đối với nhà cung cấp đã phát sinh phiếu nhập kho hoặc muốn tạm ngừng giao dịch, người dùng chọn chuyển đổi trạng thái trên dòng nhà cung cấp giữa Đang hợp tác và Ngừng hợp tác mà không làm mất lịch sử nhập kho.<br><br>[Hủy thao tác] Tại bước 2, người dùng chọn Hủy: Hệ thống đóng hộp thoại và giữ nguyên dữ liệu. |
| **Luồng ngoại lệ** | Tại bước 4, nếu nhà cung cấp đã có phiếu nhập kho liên kết, hệ thống từ chối xóa vĩnh viễn, thông báo số lượng phiếu liên kết và hướng dẫn chuyển sang trạng thái Ngừng hợp tác. |

---