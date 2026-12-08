# CÀI ĐẶT VÀ KIỂM THỬ

## Cài đặt & Kiểm thử

### Kế hoạch kiểm thử

#### Phạm vi kiểm thử

|     |     |     |
| --- | --- | --- |
| **Tên Module** | **Vai trò áp dụng** | **Mô tả** |
| Xác thực và tài khoản | Tất cả vai trò | Đăng ký tài khoản qua OTP email, đăng nhập phân quyền theo vai trò, khóa tạm thời khi sai mật khẩu, chỉnh sửa thông tin cá nhân, đổi/khôi phục mật khẩu và màn hình chế độ bảo trì. |
| Hồ sơ khách hàng và phương tiện | Khách hàng, Nhân viên quầy | Quản lý thông tin khách hàng, thêm/sửa/vô hiệu hóa phương tiện, kiểm tra trùng biển số, tìm kiếm/xuất Excel hồ sơ khách hàng tại quầy và tra cứu sổ bảo dưỡng điện tử (`UC-80`). |
| Đặt lịch hẹn và tiếp nhận xe | Khách hàng, Nhân viên quầy | Khách hàng đặt, dời hoặc hủy lịch hẹn trực tuyến; nhân viên quầy xác nhận lịch, tạo lịch hẹn tại quầy, tiếp nhận xe (hẹn trước, vãng lai, cứu hộ) vào hàng đợi và nhắc hẹn tự động trước 24 giờ (`UC-79`). |
| Trợ lý AI Chatbot (`UC-87`) | Khách vãng lai, Khách hàng | Tư vấn triệu chứng xe, bảng giá tham khảo và quy trình 8 bước; tra cứu ngữ cảnh cá nhân (xe, lịch hẹn, tiến độ, báo giá, hóa đơn, bảo hành) và đặt lịch nhanh cho khách hàng đã đăng nhập. |
| Phiếu công việc, khám xe và báo giá | Cố vấn dịch vụ, Khách hàng | Khởi tạo phiếu công việc, ghi nhận hiện trạng xe, khám xe trên sơ đồ 2D, lập kế hoạch công việc (thủ công, AI đề xuất toàn phiếu/hạng mục, gợi ý phụ tùng), lập báo giá (kèm bảo hành 0đ hoặc kết hợp dịch vụ tính phí) và phê duyệt/từ chối báo giá. |
| Thi công, kiểm định chất lượng và bàn giao xe | Cố vấn dịch vụ, Quản lý dịch vụ | Phân công thợ, tự động xuất/trả phụ tùng theo công việc, nghiệm thu chất lượng (Kiểm tra chất lượng Đạt/Không đạt sinh việc sửa lại), gửi yêu cầu lập hóa đơn, kiểm tra điều kiện bàn giao xe và đóng hồ sơ vĩnh viễn. |
| Hóa đơn và thanh toán | Nhân viên quầy, Khách hàng | Lập và phát hành hóa đơn từ báo giá đã duyệt, áp dụng chiết khấu, thu tiền thanh toán (tiền mặt, thẻ POS, chuyển khoản VietQR), thanh toán từng phần, hủy hóa đơn bản nháp/chờ thanh toán và tải bản in PDF hóa đơn. |
| Quản lý bảo hành | Khách hàng, Nhân viên quầy, Cố vấn dịch vụ, Quản lý dịch vụ | Tra cứu thời hạn bảo hành theo tháng (`Còn hạn` / `Quá hạn`), đặt lịch và tiếp nhận bảo hành theo phiếu dịch vụ gốc, xử lý phiếu/hóa đơn bảo hành 0đ hoặc kết hợp dịch vụ tính phí và xem báo cáo bảo hành nội bộ (`UC-86`). |
| Quản lý kho phụ tùng và điều hành xưởng | Quản lý dịch vụ | Quản lý danh mục, mã phụ tùng và nhà cung cấp; lập phiếu nhập kho (lưu nháp/ghi sổ/hủy) tính giá vốn bình quân di động, kiểm kê kho, theo dõi thẻ kho, bảng điều hành xưởng và 5 mục báo cáo vận hành (kèm tải Excel tồn kho). |
| Quản trị hệ thống và danh mục chủ | Quản trị viên | Quản lý tài khoản, vai trò/phân quyền theo vai trò và hồ sơ nhân viên, khóa/mở khóa tài khoản; cấu hình danh mục hệ thống, nhóm dịch vụ, dịch vụ, loại công việc, lịch đặt hẹn, chế độ bảo trì, nhật ký hệ thống và bảng tổng quan Quản trị. |

_Bảng. Phạm vi kiểm thử_

Các tính năng không được kiểm thử:

- Ứng dụng di động.
- Kiểm thử hiệu năng chịu tải quy mô lớn.
- Kiểm thử bảo mật chuyên sâu.

#### Loại kiểm thử

Các loại kiểm thử được sử dụng trong dự án:

- Unit test: kiểm thử tự động các hàm xử lý nghiệp vụ độc lập (tính giá dịch vụ, tính giá vốn Moving WAC, xác thực và băm mật khẩu, tạo mã OTP, kiểm duyệt gợi ý của AI, tính thời hạn bảo hành theo tháng), các hàm xử lý dữ liệu phía giao diện (Node Test Runner) và cấu trúc hạ tầng AWS CDK (Vitest).
- Integration test: kết hợp các module để kiểm thử tự động tính toàn vẹn của API, phân quyền theo vai trò (RBAC) và máy trạng thái phiếu công việc.
- System test: kiểm thử toàn bộ hệ thống sau khi tích hợp theo luồng Đặt lịch → Tiếp nhận → Khám xe → Báo giá → Thi công → QC → Thanh toán → Bàn giao xe nhằm xác nhận hệ thống thỏa mãn các yêu cầu đã đặt ra.
- Usability test: xác minh tính dễ sử dụng, tính rõ ràng của phản hồi giao diện và khả năng hiển thị đáp ứng (responsive) trên Cổng Khách hàng và Cổng Nội bộ.

#### Rủi ro và các vấn đề

|     |     |
| --- | --- |
| **Rủi ro** | **Kế hoạch giảm nhẹ** |
| Thành viên nhóm thiếu kinh nghiệm thiết kế test case và viết kiểm thử tự động. | Nghiên cứu tài liệu về các kỹ thuật phân vùng tương đương, phân tích giá trị biên và sử dụng công cụ Vitest, Playwright; kiểm thử chéo giữa các thành viên. |
| Thay đổi yêu cầu hoặc sửa mã nguồn ở giai đoạn cuối làm sai lệch các kịch bản đã viết. | Chốt phạm vi yêu cầu; thực hiện kiểm thử hồi quy bằng bộ test tự động mỗi khi có thay đổi và cập nhật test case tương ứng. |
| Thiếu dữ liệu kiểm thử cho các kịch bản có trạng thái trung gian phức tạp (phiếu công việc, hóa đơn, bảo hành). | Xây dựng bộ dữ liệu mẫu (seed data) đầy đủ tài khoản các vai trò, danh mục xe, phụ tùng và phiếu ở nhiều trạng thái. |
| Tiến độ lập trình bị trễ làm giảm thời gian kiểm thử. | Phân bổ thời gian dự phòng; kiểm thử chéo ngay khi từng chức năng hoàn thành. |
| Các phân hệ tài chính và bảo hành có nhiều điều kiện chuyển trạng thái nhạy cảm, dễ sai lệch số liệu. | Xây dựng bộ kịch bản riêng cho hóa đơn và bảo hành, kết hợp kiểm thử đơn vị và tích hợp trên các quy tắc tính tiền và cổng bàn giao xe. |

#### Logistics kiểm thử

Dự án sử dụng các thành viên trong nhóm làm tester. Quá trình kiểm thử bắt đầu khi các điều kiện sau được thỏa mãn:

- Phần mềm sẵn sàng để kiểm thử (backend và frontend vận hành ổn định trên môi trường kiểm thử).
- Đặc tả kiểm thử và danh mục kịch bản kiểm thử đã được xác định.
- Môi trường kiểm thử được xây dựng: cơ sở dữ liệu MySQL đã nạp dữ liệu mẫu, máy chủ backend (cổng 5000), Cổng Khách hàng (cổng 3000) và Cổng Nội bộ (cổng 3001) hoạt động bình thường.
- Đủ nhân lực cho quá trình kiểm thử.

### Quy trình kiểm thử

Quy trình kiểm thử gồm 6 bước:

**1\. Requirement analysis** - Phân tích yêu cầu: nghiên cứu tài liệu đặc tả yêu cầu, Use Case, máy trạng thái phiếu công việc và các quy tắc nghiệp vụ.

**2\. Test planning** - Lập kế hoạch kiểm thử:

- Xác định phạm vi kiểm thử.
- Xác định phương pháp tiếp cận.
- Xác định nguồn lực.
- Lên kế hoạch thiết kế công việc kiểm thử.

**3\. Test case development** - Thiết kế test case:

- Review tài liệu.
- Viết test case / checklist.
- Chuẩn bị dữ liệu kiểm thử.
- Review test case / checklist.

**4\. Test environment setup** - Thiết lập môi trường kiểm thử: cài đặt và kiểm tra cơ sở dữ liệu, máy chủ backend, hai cổng frontend và nạp dữ liệu mẫu.

**5\. Test execution** - Thực hiện kiểm thử:

- Thực hiện kiểm thử thủ công và kiểm thử tự động.
- So sánh kết quả thực tế với kết quả mong đợi, ghi nhận lỗi.
- Thực hiện re-test các lỗi đã sửa và regression test khi có thay đổi liên quan.
- Đo lường, phân tích tiến độ và báo cáo thường xuyên cho trưởng nhóm.

**6\. Test cycle closure** - Đóng chu trình kiểm thử:

- Tổng kết kết quả thực thi test case.
- Đánh giá các tiêu chí hoàn thành: phạm vi kiểm thử, chất lượng, thời gian, tiêu chuẩn nghiệm thu.
- Thảo luận và rút ra bài học kinh nghiệm.

### Kết quả kiểm thử

#### Kết quả kiểm thử chức năng phía Người dùng

|     |     |     |     |     |     |
| --- | --- | --- | --- | --- | --- |
| **STT** | **Mô tả** | **Các bước thực hiện** | **Kết quả mong muốn** | **Kết quả thực tế** | **Trạng thái** |
| 1   | Kiểm thử chức năng đăng ký tài khoản | \- Nhập đầy đủ thông tin đăng ký (họ tên, email, số điện thoại, mật khẩu).  <br>\- Nhấn nút Đăng ký.  <br>\- Nhập mã OTP nhận được từ email.  <br>\- Nhấn nút Xác nhận. | Thông báo đăng ký thành công và chuyển sang màn hình đăng nhập. | Thông báo đăng ký thành công và chuyển sang màn hình đăng nhập. | Đạt |
| 2   | Kiểm thử chức năng đăng nhập | \- Nhập email đăng nhập.  <br>\- Nhập mật khẩu.  <br>\- Nhấn nút Đăng nhập. | Đăng nhập thành công và chuyển sang trang chủ khách hàng. | Đăng nhập thành công và chuyển sang trang chủ khách hàng. | Đạt |
| 3   | Kiểm thử chức năng khôi phục mật khẩu | \- Nhấn Quên mật khẩu, nhập email.  <br>\- Nhập mã OTP nhận từ email.  <br>\- Nhập mật khẩu mới và xác nhận mật khẩu.  <br>\- Nhấn nút Đặt lại mật khẩu. | Thông báo thành công và chuyển sang trang đăng nhập. | Thông báo thành công và chuyển sang trang đăng nhập. | Đạt |
| 4   | Kiểm thử chức năng chỉnh sửa thông tin tài khoản | \- Nhập thông tin cá nhân cần sửa.  <br>\- Nhấn nút Lưu thay đổi. | Thông tin cá nhân được cập nhật thành công. | Thông tin cá nhân được cập nhật thành công. | Đạt |
| 5   | Kiểm thử chức năng đổi mật khẩu | \- Nhập mật khẩu hiện tại.  <br>\- Nhập mật khẩu mới và xác nhận mật khẩu.  <br>\- Nhấn nút Đổi mật khẩu. | Thông báo đổi mật khẩu thành công. | Thông báo đổi mật khẩu thành công. | Đạt |
| 6   | Kiểm thử chức năng thêm phương tiện mới | \- Nhập thông tin xe (biển số, hãng xe, dòng xe, cỡ xe và các thông tin tùy chọn).  <br>\- Nhấn nút Lưu. | Xe mới được tạo và hiển thị trong danh sách xe của khách hàng. | Xe mới được tạo và hiển thị trong danh sách xe của khách hàng. | Đạt |
| 7   | Kiểm thử chặn thêm trùng biển số xe | \- Nhập biển số xe đã tồn tại trong hệ thống.  <br>\- Điền các thông tin còn lại.  <br>\- Nhấn nút Lưu. | Hệ thống báo biển số đã tồn tại và không lưu dữ liệu. | Hệ thống báo biển số đã tồn tại và không lưu dữ liệu. | Đạt |
| 8   | Kiểm thử chức năng đặt lịch hẹn | \- Chọn xe cần làm dịch vụ.  <br>\- Chọn dịch vụ yêu cầu và mô tả tình trạng xe.  <br>\- Chọn ngày và khung giờ hẹn.  <br>\- Nhấn nút Lưu lịch hẹn. | Lịch hẹn mới được tạo ở trạng thái **Chờ xác nhận** và hiển thị trên lịch. | Lịch hẹn mới được tạo ở trạng thái **Chờ xác nhận** và hiển thị trên lịch. | Đạt |
| 9   | Kiểm thử chặn đặt lịch trong quá khứ hoặc trùng ngày | \- Chọn ngày đã qua hoặc ngày xe đã có lịch hẹn.  <br>\- Quan sát màn hình chọn ngày. | Hệ thống vô hiệu hóa ngày không hợp lệ và không cho phép gửi yêu cầu. | Hệ thống vô hiệu hóa ngày không hợp lệ và không cho phép gửi yêu cầu. | Đạt |
| 10  | Kiểm thử chức năng dời lịch hẹn | \- Chọn lịch hẹn đang ở trạng thái **Chờ xác nhận**.  <br>\- Nhấn Dời ngày/giờ.  <br>\- Chọn ngày giờ mới và xác nhận. | Lịch hẹn cập nhật ngày giờ mới và chuyển sang trạng thái **Đã dời lịch**. | Lịch hẹn cập nhật ngày giờ mới và chuyển sang trạng thái **Đã dời lịch**. | Đạt |
| 11  | Kiểm thử chức năng hủy lịch hẹn | \- Chọn lịch hẹn đang ở trạng thái **Chờ xác nhận**.  <br>\- Nhấn Hủy lịch hẹn, nhập lý do hủy.  <br>\- Nhấn Xác nhận. | Lịch hẹn chuyển sang trạng thái **Đã hủy** và hệ thống gửi email thông báo. | Lịch hẹn chuyển sang trạng thái **Đã hủy** và hệ thống gửi email thông báo. | Đạt |
| 12  | Kiểm thử chức năng theo dõi tiến độ sửa chữa | \- Chọn xe đang sửa chữa tại xưởng.  <br>\- Xem thanh tiến độ sửa chữa. | Màn hình hiển thị đúng trạng thái hiện tại của xe và thông tin Cố vấn phụ trách. | Màn hình hiển thị đúng trạng thái hiện tại của xe và thông tin Cố vấn phụ trách. | Đạt |
| 13  | Kiểm thử chức năng phê duyệt báo giá | \- Mở chi tiết báo giá đang **Chờ khách duyệt**.  <br>\- Kiểm tra danh sách dịch vụ, phụ tùng và tổng tiền.  <br>\- Nhấn nút Đồng ý báo giá. | Báo giá chuyển sang trạng thái **Đã phê duyệt**, đóng băng đơn giá, tự động chuyển phụ tùng sang **Đang giữ chỗ** trong kho và cho phép bắt đầu thi công. | Báo giá chuyển sang trạng thái **Đã phê duyệt**, đóng băng đơn giá, tự động chuyển phụ tùng sang **Đang giữ chỗ** trong kho và cho phép bắt đầu thi công. | Đạt |
| 14  | Kiểm thử chức năng từ chối báo giá | \- Mở chi tiết báo giá đang **Chờ khách duyệt**.  <br>\- Nhấn Từ chối báo giá, nhập lý do.  <br>\- Nhấn Gửi. | Báo giá chuyển sang trạng thái **Khách từ chối** kèm lý do từ chối. | Báo giá chuyển sang trạng thái **Khách từ chối** kèm lý do từ chối. | Đạt |
| 15  | Kiểm thử chức năng tra cứu hạn bảo hành | \- Vào mục Bảo hành trong Hồ sơ cá nhân.  <br>\- Chọn xe và kiểm tra các hạng mục. | Hiển thị danh sách dịch vụ, phụ tùng có thu phí đã hoàn tất cùng ngày hết hạn và 2 trạng thái **Còn hạn** hoặc **Quá hạn** tính theo tháng. | Hiển thị danh sách dịch vụ, phụ tùng có thu phí đã hoàn tất cùng ngày hết hạn và 2 trạng thái **Còn hạn** hoặc **Quá hạn** tính theo tháng. | Đạt |
| 16  | Kiểm thử chức năng đặt lịch hẹn bảo hành | \- Nhấn Đặt lịch bảo hành tại mục Bảo hành.  <br>\- Chọn hạng mục còn hạn và nhập mô tả sự cố.  <br>\- Chọn ngày giờ và lưu. | Hệ thống chuyển sang đặt lịch chế độ Bảo hành, tạo lịch hẹn bảo hành kèm hạng mục và mô tả sự cố. | Hệ thống chuyển sang đặt lịch chế độ Bảo hành, tạo lịch hẹn bảo hành kèm hạng mục và mô tả sự cố. | Đạt |
| 17  | Kiểm thử chức năng xem lịch sử hóa đơn | \- Vào mục Hóa đơn dịch vụ.  <br>\- Chọn một hóa đơn để xem chi tiết và tải bản in PDF. | Hiển thị đầy đủ các khoản tiền theo chính sách thuế 0%, trạng thái thanh toán, chi tiết hạng mục và cho phép tải tệp PDF hóa đơn. | Hiển thị đầy đủ các khoản tiền theo chính sách thuế 0%, trạng thái thanh toán, chi tiết hạng mục và cho phép tải tệp PDF hóa đơn. | Đạt |
| 18  | Kiểm thử xem Sổ bảo dưỡng điện tử và tải chứng từ PDF (`UC-80`) | \- Vào mục Lịch sử sửa chữa.  <br>\- Chọn một lượt dịch vụ đã hoàn tất để xem Sổ bảo dưỡng 4 phần.  <br>\- Nhấn tải Biên bản bàn giao xe PDF. | Hiển thị đầy đủ 4 khối thông tin (Tiếp nhận & Hiện trạng, Hạng mục & Phụ tùng, Nghiệm thu QC, Bàn giao & Bảo hành) và tải được Biên bản bàn giao PDF hợp lệ. | Hiển thị đầy đủ 4 khối thông tin (Tiếp nhận & Hiện trạng, Hạng mục & Phụ tùng, Nghiệm thu QC, Bàn giao & Bảo hành) và tải được Biên bản bàn giao PDF hợp lệ. | Đạt |
| 19  | Kiểm thử tương tác Trợ lý AI Chatbot (`UC-87`) | \- Mở khung Hỏi Trợ lý AI trên Cổng Khách hàng.  <br>\- Đặt câu hỏi về dịch vụ/triệu chứng (khi chưa đăng nhập) và tra cứu tiến độ/đặt lịch (khi đã đăng nhập). | Trợ lý AI phản hồi theo thời gian thực kèm nút thao tác gợi ý; dữ liệu cá nhân chỉ truy xuất đúng cho khách hàng đang đăng nhập. | Trợ lý AI phản hồi theo thời gian thực kèm nút thao tác gợi ý; dữ liệu cá nhân chỉ truy xuất đúng cho khách hàng đang đăng nhập. | Đạt |

_Bảng. Kết quả kiểm thử chức năng phía Người dùng_

#### Kết quả kiểm thử chức năng phía Nhân viên nội bộ và Quản trị viên

|     |     |     |     |     |     |
| --- | --- | --- | --- | --- | --- |
| **STT** | **Mô tả** | **Các bước thực hiện** | **Kết quả mong muốn** | **Kết quả thực tế** | **Trạng thái** |
| 1   | Kiểm thử chức năng xác nhận lịch hẹn | \- Tại màn hình Lịch hẹn, chọn lịch ở trạng thái **Chờ xác nhận**.  <br>\- Nhấn nút Xác nhận. | Lịch hẹn chuyển sang trạng thái **Đã xác nhận** và hệ thống gửi email xác nhận. | Lịch hẹn chuyển sang trạng thái **Đã xác nhận** và hệ thống gửi email xác nhận. | Đạt |
| 2   | Kiểm thử chức năng tạo lịch hẹn tại quầy | \- Nhấn Thêm lịch hẹn mới.  <br>\- Chọn khách hàng, xe và dịch vụ (hoặc chọn hình thức bảo hành).  <br>\- Chọn ngày giờ và xác nhận. | Lịch hẹn được tạo cho khách hàng và hiển thị trên lịch xưởng; lịch bảo hành có nhãn Bảo hành (0đ). | Lịch hẹn được tạo cho khách hàng và hiển thị trên lịch xưởng; lịch bảo hành có nhãn Bảo hành (0đ). | Đạt |
| 3   | Kiểm thử chức năng tiếp nhận xe tại quầy | \- Chọn lịch hẹn **Đã xác nhận** của xe vừa đến xưởng.  <br>\- Nhập số km hiện tại, mức nhiên liệu, tư trang trên xe.  <br>\- Nhấn Hoàn tất tiếp nhận. | Tạo phiếu tiếp nhận ở trạng thái **Chờ xử lý**, lịch hẹn chuyển sang **Đã đến xưởng**. | Tạo phiếu tiếp nhận ở trạng thái **Chờ xử lý**, lịch hẹn chuyển sang **Đã đến xưởng**. | Đạt |
| 4   | Kiểm thử chức năng tiếp nhận xe bảo hành | \- Chọn Tiếp nhận bảo hành, chọn xe và phiếu dịch vụ gốc đã hoàn tất.  <br>\- Lần 1: chọn phiếu gốc có toàn bộ hạng mục đã **Quá hạn**.  <br>\- Lần 2: chọn phiếu gốc còn hạng mục **Còn hạn** và nhấn Hoàn tất tiếp nhận bảo hành. | Lần 1: hệ thống chặn tiếp nhận và báo toàn bộ hạng mục trong phiếu gốc đã quá hạn bảo hành.  <br>Lần 2: tiếp nhận thành công vào hàng đợi **Chờ xử lý** diện bảo hành. | Lần 1: hệ thống chặn tiếp nhận và báo toàn bộ hạng mục trong phiếu gốc đã quá hạn bảo hành.  <br>Lần 2: tiếp nhận thành công vào hàng đợi **Chờ xử lý** diện bảo hành. | Đạt |
| 5   | Kiểm thử chức năng khởi tạo phiếu công việc | \- Chọn phiếu tiếp nhận ở trạng thái **Chờ xử lý**.  <br>\- Nhấn Tạo phiếu sửa chữa. | Hệ thống sinh mã phiếu công việc duy nhất và chuyển phiếu tiếp nhận sang **Đã lập lệnh**. | Hệ thống sinh mã phiếu công việc duy nhất và chuyển phiếu tiếp nhận sang **Đã lập lệnh**. | Đạt |
| 6   | Kiểm thử chức năng khám xe trên sơ đồ 2D | \- Mở tab Sơ đồ 2D của phiếu công việc.  <br>\- Đánh dấu điểm hư hỏng trên thân xe.  <br>\- Nhấn Thêm công việc từ điểm hư hỏng. | Điểm hư hỏng được lưu trên sơ đồ và tạo hạng mục công việc tương ứng. | Điểm hư hỏng được lưu trên sơ đồ và tạo hạng mục công việc tương ứng. | Đạt |
| 7   | Kiểm thử chức năng AI gợi ý công việc | \- Mở mục Hạng mục sửa chữa, nhấn `Đề xuất bằng AI` (hoặc `AI gợi ý việc` trên từng hạng mục).  <br>\- Kiểm tra danh sách gợi ý, các mục gắn nhãn `Đã có trên phiếu` và nhấn `Áp dụng vào Phiếu`. | Hệ thống trả về danh sách công việc đã lọc chống trùng (tự bỏ chọn việc đã có), cho phép chỉnh sửa và áp dụng vào phiếu. | Hệ thống trả về danh sách công việc đã lọc chống trùng (tự bỏ chọn việc đã có), cho phép chỉnh sửa và áp dụng vào phiếu. | Đạt |
| 8   | Kiểm thử chức năng lập báo giá và kiểm tra thuế | \- Vào mục Báo giá của phiếu công việc.  <br>\- Tổng hợp tiền công và tiền phụ tùng.  <br>\- Kiểm tra thuế suất và tổng tiền. | Thuế suất 0%, tiền thuế bằng 0, tổng tiền tính đúng theo công thức. | Thuế suất 0%, tiền thuế bằng 0, tổng tiền tính đúng theo công thức. | Đạt |
| 9   | Kiểm thử chặn bắt đầu thi công khi chưa duyệt báo giá | \- Khi phiếu ở trạng thái chưa được duyệt báo giá.  <br>\- Nhấn Bắt đầu thi công. | Hệ thống chặn thao tác và thông báo báo giá chưa được khách hàng phê duyệt. | Hệ thống chặn thao tác và thông báo báo giá chưa được khách hàng phê duyệt. | Đạt |
| 10  | Kiểm thử chặn xuất kho vượt tồn thực tế | \- Lên kế hoạch phụ tùng cho công việc với số lượng vượt quá tồn kho thực tế.  <br>\- Tiến hành bắt đầu thi công / xuất kho cho công việc. | Hệ thống báo tồn kho không đủ và không cho phép xuất âm kho. | Hệ thống báo tồn kho không đủ và không cho phép xuất âm kho. | Đạt |
| 11  | Kiểm thử chức năng kiểm tra chất lượng Đạt và gửi yêu cầu lập hóa đơn | \- Sau khi hoàn thành 100% các công việc thi công (**Đã hoàn thành**), mở mục Kiểm tra chất lượng.  <br>\- Đánh giá Đạt tất cả tiêu chí và lưu kết quả, sau đó nhấn `Gửi yêu cầu lập hóa đơn`. | Các công việc chuyển sang **Đạt KĐ**, hạng mục dịch vụ sang **Hoàn thành thi công**, và sau khi gửi yêu cầu lập hóa đơn phiếu công việc chuyển sang trạng thái **Chờ thanh toán**. | Các công việc chuyển sang **Đạt KĐ**, hạng mục dịch vụ sang **Hoàn thành thi công**, và sau khi gửi yêu cầu lập hóa đơn phiếu công việc chuyển sang trạng thái **Chờ thanh toán**. | Đạt |
| 12  | Kiểm thử chức năng kiểm tra chất lượng Không đạt | \- Tại bước kiểm tra chất lượng khi phiếu đang ở trạng thái **Đang sửa chữa**, nhấn `LỖI / SỬA LẠI`.  <br>\- Nhập mô tả yêu cầu sửa lại và lưu đánh giá. | Hệ thống tự sinh công việc **Cần làm lại**, giữ phiếu ở trạng thái **Đang sửa chữa** và khóa nút gửi yêu cầu lập hóa đơn. | Hệ thống tự sinh công việc **Cần làm lại**, giữ phiếu ở trạng thái **Đang sửa chữa** và khóa nút gửi yêu cầu lập hóa đơn. | Đạt |
| 13  | Kiểm thử chức năng lập và phát hành hóa đơn | \- Chọn phiếu công việc ở trạng thái **Chờ thanh toán**.  <br>\- Nhấn Lập hóa đơn nháp.  <br>\- Nhấn Phát hành hóa đơn. | Hóa đơn khớp báo giá và chuyển sang trạng thái **Chờ thanh toán**. | Hóa đơn khớp báo giá và chuyển sang trạng thái **Chờ thanh toán**. | Đạt |
| 14  | Kiểm thử chức năng thu tiền thanh toán tại quầy | \- Chọn hóa đơn đang ở trạng thái **Chờ thanh toán**.  <br>\- Chọn hình thức thanh toán và nhập số tiền thu.  <br>\- Nhấn Xác nhận thanh toán. | Hóa đơn chuyển sang trạng thái **Đã thanh toán**, phiếu công việc chuyển sang **Chờ giao xe**. | Hóa đơn chuyển sang trạng thái **Đã thanh toán**, phiếu công việc chuyển sang **Chờ giao xe**. | Đạt |
| 15  | Kiểm thử chốt chặn bàn giao xe xuất xưởng | \- Thực hiện bàn giao khi hóa đơn chưa thanh toán.  <br>\- Thanh toán đủ rồi thực hiện lại bàn giao. | Lần 1: hệ thống chặn bàn giao.  <br>Lần 2: cho phép nhập số km xuất xưởng và chuyển phiếu sang **Đã giao xe**. | Lần 1: hệ thống chặn bàn giao.  <br>Lần 2: cho phép nhập số km xuất xưởng và chuyển phiếu sang **Đã giao xe**. | Đạt |
| 16  | Kiểm thử hóa đơn bảo hành 0 đồng | \- Hoàn thành phiếu công việc bảo hành đã đạt kiểm tra chất lượng (trạng thái **Chờ thanh toán**).  <br>\- Mở hóa đơn của phiếu và nhấn Phát hành & Quyết toán 0đ. | Hóa đơn có tổng tiền 0đ, tự động chuyển **Đã thanh toán** và chuyển phiếu sang **Chờ giao xe** để bàn giao. | Hóa đơn có tổng tiền 0đ, tự động chuyển **Đã thanh toán** và chuyển phiếu sang **Chờ giao xe** để bàn giao. | Đạt |
| 17  | Kiểm thử lập phiếu công việc bảo hành 0đ và kết hợp dịch vụ tính phí | \- Khởi tạo phiếu công việc từ hồ sơ tiếp nhận bảo hành.  <br>\- Gắn cờ bảo hành cho hạng mục bảo hành (0đ) và thêm hạng mục dịch vụ ngoài bảo hành (tính phí) rồi lập báo giá. | Hạng mục gắn cờ bảo hành có đơn giá 0đ (không sinh thêm chu kỳ bảo hành mới); hạng mục ngoài bảo hành tính đúng đơn giá niêm yết trên phiếu kết hợp. | Hạng mục gắn cờ bảo hành có đơn giá 0đ (không sinh thêm chu kỳ bảo hành mới); hạng mục ngoài bảo hành tính đúng đơn giá niêm yết trên phiếu kết hợp. | Đạt |
| 18  | Kiểm thử chức năng nhập kho và tính giá vốn bình quân di động | \- Lập phiếu nhập kho cho phụ tùng đã có tồn và đơn giá cũ (thử Lưu bản nháp và Xác nhận Ghi sổ).  <br>\- Nhập số lượng và đơn giá mới (kiểm tra cảnh báo `Giá vốn ≥ Giá bán!` nếu vượt giá bán).  <br>\- Nhấn Xác nhận & Ghi sổ Nhập kho. | Lưu bản nháp giữ nguyên tồn; khi Ghi sổ số lượng tồn tăng và giá vốn bình quân di động được tính lại chính xác. | Lưu bản nháp giữ nguyên tồn; khi Ghi sổ số lượng tồn tăng và giá vốn bình quân di động được tính lại chính xác. | Đạt |
| 19  | Kiểm thử chức năng xem báo cáo bảo hành | \- Vào nhóm `Báo cáo vận hành`, chọn mục `Bảo hành`.  <br>\- Chọn khoảng thời gian (`Từ ngày` – `Đến ngày`) và bấm `Thống kê`. | Hiển thị lượt kiểm tra chất lượng, tỷ lệ đạt, tỷ lệ làm lại, số lệnh bảo hành, hạng mục không đạt nhiều nhất, giá vốn ròng phụ tùng bảo hành, phân bổ theo nhóm phụ tùng và kỹ thuật viên công việc gốc. | Hiển thị lượt kiểm tra chất lượng, tỷ lệ đạt, tỷ lệ làm lại, số lệnh bảo hành, hạng mục không đạt nhiều nhất, giá vốn ròng phụ tùng bảo hành, phân bổ theo nhóm phụ tùng và kỹ thuật viên công việc gốc. | Đạt |
| 20  | Kiểm thử chức năng tạo mới tài khoản nhân viên | \- Tại trang Quản lý tài khoản, nhấn Tạo tài khoản.  <br>\- Nhập thông tin và chọn vai trò.  <br>\- Nhấn Lưu. | Tài khoản nhân viên được tạo và xuất hiện trong danh sách. | Tài khoản nhân viên được tạo và xuất hiện trong danh sách. | Đạt |
| 21  | Kiểm thử chức năng khóa tài khoản người dùng | \- Chọn tài khoản cần khóa trong danh sách.  <br>\- Nhấn Khóa tài khoản.  <br>\- Đăng nhập lại bằng tài khoản đó. | Hệ thống chặn đăng nhập và thông báo tài khoản đã bị khóa. | Hệ thống chặn đăng nhập và thông báo tài khoản đã bị khóa. | Đạt |
| 22  | Kiểm thử chức năng quản lý dịch vụ | \- Nhập tên dịch vụ, nhóm dịch vụ và chế độ tính giá.  <br>\- Nhấn Lưu. | Dịch vụ mới được tạo và hiển thị trong danh mục dịch vụ. | Dịch vụ mới được tạo và hiển thị trong danh mục dịch vụ. | Đạt |
| 23  | Kiểm thử chức năng xem thống kê hệ thống Quản trị viên | \- Tại trang Tổng quan Quản trị viên, quan sát 5 thẻ chỉ số, biểu đồ phân bổ vai trò và bảng nhật ký tài khoản mới nhất.  <br>\- Thay đổi khoảng thời gian trên thanh lọc. | Hiển thị đúng 5 thẻ chỉ số (`Tổng tài khoản IAM`, `Tài khoản hoạt động`, `Nhân sự kỹ thuật`, `Số phương tiện đã đăng ký`, `Dịch vụ niêm yết`), biểu đồ phân bổ 6 vai trò và nhật ký tài khoản mới nhất. | Hiển thị đúng 5 thẻ chỉ số (`Tổng tài khoản IAM`, `Tài khoản hoạt động`, `Nhân sự kỹ thuật`, `Số phương tiện đã đăng ký`, `Dịch vụ niêm yết`), biểu đồ phân bổ 6 vai trò và nhật ký tài khoản mới nhất. | Đạt |
| 24  | Kiểm thử đóng hồ sơ phiếu công việc vĩnh viễn | \- Mở phiếu công việc đã giao xe (**Đã giao xe**), không còn công việc đang mở hay cần làm lại và hóa đơn ở trạng thái **Đã thanh toán**.  <br>\- Quản lý nhấn Đóng hồ sơ và xác nhận. | Phiếu công việc chuyển sang trạng thái **Đã đóng**, bị khóa bất biến ở chế độ chỉ đọc và đồng bộ vào lịch sử bảo dưỡng của xe. | Phiếu công việc chuyển sang trạng thái **Đã đóng**, bị khóa bất biến ở chế độ chỉ đọc và đồng bộ vào lịch sử bảo dưỡng của xe. | Đạt |