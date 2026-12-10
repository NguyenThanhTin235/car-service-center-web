**MỤC LỤC**

|     |     |
| --- | --- |
| **PHẦN MỞ ĐẦU** | **3** |
| 1. Lý do chọn đề tài | 3   |
| 2. Mục tiêu của đề tài | 3   |
| 3. Phạm vi nghiên cứu | 3   |
| 4. Phương pháp nghiên cứu | 4   |
| **CHƯƠNG 1: KHẢO SÁT HIỆN TRẠNG VÀ XÁC ĐỊNH YÊU CẦU** | **4** |
| 1.1. Phân tích hiện trạng | 4   |
| 1.2. Phân tích yêu cầu | 5   |
| 1.2.1. Yêu cầu chức năng | 5   |
| 1.2.1.1. Yêu cầu chức năng nghiệp vụ | 5   |
| 1.2.1.2. Công thức tính giá và tồn kho | 11  |
| 1.2.1.3. Yêu cầu chức năng hệ thống | 14  |
| 1.2.2. Yêu cầu phi chức năng | 15  |
| 1.3. Quy trình tác nghiệp | 16  |
| 1.3.1. Đặt lịch và Tiếp nhận | 16  |
| 1.3.2. Phiếu công việc và Ghi nhận hiện trạng | 16  |
| 1.3.3. Kiểm tra, Đánh dấu hư hỏng và Lập công việc | 16  |
| 1.3.4. Công việc và Phụ tùng | 17  |
| 1.3.5. Báo giá và Phê duyệt | 17  |
| 1.3.6. Thi công sửa chữa | 17  |
| 1.3.7. Kiểm định chất lượng và Sửa lại | 18  |
| 1.3.8. Hóa đơn và Thanh toán | 18  |
| 1.3.9. Bàn giao xe và Đóng hồ sơ | 18  |
| 1.3.10. Quy trình Quản lý Bảo hành | 19  |
| **CHƯƠNG 2: MÔ HÌNH HÓA YÊU CẦU** | **20** |
| 2.1. Nhận diện tác nhân và phạm vi chức năng | 20  |
| 2.2. Mô tả chi tiết từng tác nhân | 20  |
| 2.3. Danh sách Use Case baseline | 22  |
| 2.3.1. Khách vãng lai | 22  |
| 2.3.2. Khách hàng | 22  |
| 2.3.3. Nhân viên quầy dịch vụ | 24  |
| 2.3.4. Cố vấn dịch vụ | 25  |
| 2.3.5. Quản lý dịch vụ | 26  |
| 2.3.6. Quản trị viên | 27  |
| 2.3.7. Hệ thống tự động | 29  |
| 2.3.8. Phân hệ Quản lý Bảo hành | 30  |
| 2.3.9. Trợ lý AI Chatbot | 31  |
| 2.4. Tiêu chí hoàn thành Tiểu luận | 31  |
| **KẾT LUẬN** | **32** |

# PHẦN MỞ ĐẦU

## 1. Lý do chọn đề tài

Các trung tâm dịch vụ kỹ thuật ô tô hiện đại thường phải điều phối và phối hợp chặt chẽ nhiều bộ phận nghiệp vụ trong một lượt xe vào xưởng: Khách hàng, Nhân viên quầy dịch vụ/Lễ tân, Cố vấn dịch vụ, Kỹ thuật viên, Nhân viên kiểm định chất lượng, Thủ kho phụ tùng và Quản lý dịch vụ. Các hoạt động diễn ra theo chuỗi liên hoàn: tiếp nhận yêu cầu, khám và chẩn đoán hư hỏng, lập kế hoạch công việc, dự trù phụ tùng, tính giá và phê duyệt báo giá, thi công thực tế, nghiệm thu chất lượng, quyết toán hóa đơn, thanh toán, bàn giao xe xuất xưởng và theo dõi bảo hành hậu mãi.

Khi dữ liệu vận hành bị phân mảnh trên sổ sách chép tay, bảng tính điện tử hoặc các ứng dụng nhắn tin rời rạc, doanh nghiệp gặp phải những rủi ro nghiêm trọng:
- Mất khả năng truy vết trách nhiệm và lịch sử can thiệp kỹ thuật trên từng xe.
- Thiếu sợi dây liên kết bản chất giữa hư hỏng phát hiện → Công việc xử lý → Phụ tùng thay thế.
- Cơ chế tính giá dịch vụ không nhất quán giữa các loại hình (Sửa chữa, Bảo dưỡng, Chăm sóc xe) dẫn đến sai lệch doanh thu và thất thoát lợi nhuận.
- Hoạt động bảo hành diễn ra thụ động, khó xác định phương tiện có còn trong thời hạn bảo hành (theo tháng) cam kết hay không, đồng thời không đo lường được chi phí vốn phụ tùng thiệt hại do bảo hành gây ra.

Đề tài đề xuất xây dựng một nền tảng web toàn diện lấy **Phiếu công việc** làm **hồ sơ trung tâm duy nhất**, tách bạch rõ ràng các khối thông tin nghiệp vụ: Dịch vụ, Kiểm tra & Phát hiện hư hỏng, Công việc, Phụ tùng/Vật tư, Báo giá, Kiểm định chất lượng, Hóa đơn, Biên bản bàn giao xe, Lịch sử bảo dưỡng và Bảo hành. Trọng tâm của đề tài là thiết lập chuỗi truy vết nghiệp vụ khép kín từ Phát hiện hư hỏng → Công việc → Phụ tùng → Kiểm định chất lượng → Bàn giao xe, đi kèm cơ chế tính giá chuẩn hóa (miễn thuế giá trị gia tăng bán ra) và quy trình xử lý bảo hành minh bạch.

## 2. Mục tiêu của đề tài

Tiểu luận chuyên ngành tập trung xây dựng một giải pháp khả dụng tối thiểu hoàn chỉnh đầu-cuối có khả năng quản lý thông suốt toàn bộ vòng đời của một phương tiện tại trung tâm dịch vụ:
- Quản lý Khách hàng, Phương tiện và Lịch hẹn.
- Tiếp nhận xe, khám xe trực quan trên sơ đồ 2D và đánh dấu hư hỏng phát hiện.
- Lập kế hoạch dịch vụ và điều phối công việc: liên kết Phát hiện hư hỏng → Công việc → Phụ tùng/Vật tư và Nhân công.
- Công cụ tính giá tự động hỗ trợ 3 mô hình định giá dịch vụ, chính sách không áp dụng thuế giá trị gia tăng bán ra cho khách hàng (thuế bằng 0 đồng) và quy tắc cố định đơn giá tại thời điểm duyệt báo giá.
- Vòng đời Báo giá: Lập báo giá, Cập nhật chiết khấu (% hoặc tiền mặt), Phê duyệt/Từ chối báo giá (tự động giữ chỗ phụ tùng trong kho) và Hủy báo giá.
- Thi công sửa chữa, tự động xuất kho và hoàn trả phụ tùng thừa theo đúng định mức công việc, và nghiệm thu chất lượng đa tiêu chí (Đạt / Cần sửa lại).
- Thanh toán & Quyết toán tài chính với cơ chế tự động xác nhận hoàn tất công nợ (bao gồm thanh toán tiền mặt, thẻ thanh toán và chuyển khoản quét mã VietQR tự động đối soát).
- Bàn giao xe xuất xưởng, Đóng hồ sơ (do Cố vấn dịch vụ hoặc hệ thống thực hiện tự động sau bàn giao) và đồng bộ Sổ bảo dưỡng điện tử.
- Phân hệ Quản lý Bảo hành chuyên biệt: Tra cứu điều kiện bảo hành theo tháng (2 trạng thái **Còn hạn** / **Quá hạn**), Đặt lịch bảo hành, Tiếp nhận bảo hành, Lập phiếu công việc bảo hành 0 đồng, Phát hành hóa đơn 0 đồng và Báo cáo quản trị chi phí vốn bảo hành.
- Trợ lý AI tích hợp đa điểm chạm: Trợ lý trò chuyện trực tuyến tư vấn & tra cứu thông tin cá nhân cho Khách hàng trên cổng khách hàng và tính năng gợi ý công việc / phụ tùng cho Cố vấn dịch vụ.
- Tác vụ tự động theo lịch: Tự động quét lịch hẹn và gửi email nhắc hẹn trước 24 giờ, giám sát trạng thái bảo trì hệ thống theo thời gian thực và dọn dẹp nhật ký hệ thống định kỳ.

Hệ thống ưu tiên quy trình chuẩn hóa, tích hợp đầy đủ các cổng kiểm soát nghiệp vụ (Cổng tiếp nhận, Cổng báo giá, Cổng thi công, Cổng kiểm định chất lượng, Cổng tài chính, Cổng bàn giao xe, Cổng đóng hồ sơ) và các quy tắc nghiệp vụ cốt lõi. Các tính năng mở rộng chuyên sâu (như quy trình đặt mua hàng nhà cung cấp đa cấp độ, quản lý công nợ nhà cung cấp, xử lý xung đột lịch nâng cao) được định hướng phát triển ở giai đoạn Khóa luận tốt nghiệp.

## 3. Phạm vi nghiên cứu

_Bảng 0-1: Tóm tắt phạm vi Tiểu luận chuyên ngành_

| **Nhóm** | **Phạm vi triển khai** |
| --- | --- |
| Phạm vi tổ chức | Một trung tâm kỹ thuật dịch vụ ô tô, một chi nhánh vận hành và một kho phụ tùng tập trung. |
| Nhóm dịch vụ | Sửa chữa, Bảo dưỡng định kỳ, Rửa xe, Chăm sóc xe chuyên sâu, Tiếp nhận xe cứu hộ và Phân hệ Quản lý Bảo hành. |
| Luồng nghiệp vụ chính | Đặt lịch / Vãng lai / Cứu hộ → Phiếu công việc → Khám xe & Đánh dấu hư hỏng → Lập kế hoạch Công việc & Phụ tùng → Báo giá (Tạo / Cập nhật / Duyệt / Hủy) → Thi công sửa chữa → Kiểm định chất lượng → Hóa đơn & Thanh toán (Thuế 0%) → Bàn giao xe → Đóng hồ sơ → Sổ bảo dưỡng điện tử. |
| Luồng nghiệp vụ bảo hành | Tra cứu thời hạn bảo hành theo tháng (2 trạng thái **Còn hạn** / **Quá hạn**) → Đặt lịch hẹn bảo hành → Tiếp nhận bảo hành tại quầy (đối chiếu phiếu dịch vụ gốc) → Lập phiếu công việc bảo hành (tích chọn bảo hành độc lập cho từng công việc/phụ tùng áp dụng đơn giá 0 đồng hoặc kết hợp dịch vụ tính phí) → Thi công & Kiểm định chất lượng → Hóa đơn bảo hành 0 đồng & Xác nhận hoàn tất tài chính tự động → Bàn giao xe xuất xưởng → Báo cáo quản trị chi phí vốn bảo hành. |
| Cơ chế tính giá | Áp dụng **Chính sách không thuế đầu ra cho giao dịch bán ra khách hàng** (thuế suất 0%, tiền thuế trên báo giá/hóa đơn bằng 0 đồng, $\mathbf{Tổng\ thanh\ toán = Tổng\ trước\ giảm - Chiết\ khấu}$). Hỗ trợ 3 mô hình tính giá dịch vụ: **Gói cố định**, **Theo kích cỡ xe** và **Nhân công & Phụ tùng**. Áp dụng nguyên tắc cố định đơn giá ngay khi chốt báo giá. Riêng chứng từ **nhập kho từ nhà cung cấp** hỗ trợ ghi nhận thuế suất GTGT đầu vào (`0%`, `8%`, `10%`, tùy chỉnh), nhưng giá vốn tính theo đơn giá mua ròng trước thuế. |
| Quản lý kho | Quản lý danh mục phụ tùng, Nhà cung cấp và mã phụ tùng thực tế theo hãng. Quản lý dịch vụ lập chứng từ nhập kho (lưu nháp / ghi sổ / hủy phiếu), tính giá vốn bình quân di động và theo dõi Thẻ kho. Việc giữ chỗ, xuất kho và hoàn kho theo công việc được thực thi tự động gắn liền với luồng Báo giá và Thi công phiếu công việc do Cố vấn điều phối. |
| Nền tảng ứng dụng | Ứng dụng Web tương thích đa thiết bị gồm Cổng thông tin công khai & Cổng Khách hàng (tích hợp **Trợ lý AI tư vấn trực tuyến**) và Cổng Nội bộ (không gian làm việc theo vai trò: Nhân viên quầy, Cố vấn dịch vụ kèm gợi ý công việc/phụ tùng bằng AI, Quản lý dịch vụ, Quản trị viên kèm phân quyền động, Cấu hình xưởng/đặt lịch/bảo trì, Giám sát & Nhật ký hệ thống); tích hợp các tiến trình chạy định kỳ tự động. |
| Ngoài phạm vi nghiên cứu | Thiết bị phần cứng đọc dữ liệu chẩn đoán trên xe / định vị GPS thời gian thực, ứng dụng di động gốc (iOS/Android), quy trình đặt hàng nhà cung cấp đa cấp độ, lập phiếu điều chỉnh kiểm kê kho thủ công trên giao diện và kế toán công nợ nhà cung cấp. |

**Ranh giới phạm vi:** Toàn bộ hệ thống phải vận hành mượt mà đầu-cuối từ tiếp nhận đến bàn giao xe và bảo hành, đảm bảo tính toàn vẹn dữ liệu, các chốt chặn kiểm soát hoạt động chính xác và không phát sinh trạng thái treo.

## 4. Phương pháp nghiên cứu

Nghiên cứu áp dụng phương pháp khảo sát nghiệp vụ thực tế tại các trung tâm dịch vụ ô tô tiêu biểu; mô hình hóa quy trình hiện trạng và quy trình mục tiêu; xây dựng tài liệu đặc tả yêu cầu nghiệp vụ, ma trận phân quyền trạng thái, mô hình chuyển đổi trạng thái và bộ hồ sơ **91 Use Cases chuẩn hóa (UC-01 đến UC-91)**.

Quá trình phát triển tuân thủ phương pháp chia nhỏ theo từng luồng nghiệp vụ hoàn chỉnh, phân chia ranh giới chức năng rõ ràng; kiểm chứng chất lượng hệ thống thông qua các kịch bản kiểm thử thủ công và bộ kiểm thử tự động cho các công thức tính giá và luồng nghiệp vụ cốt lõi.

# CHƯƠNG 1: KHẢO SÁT HIỆN TRẠNG VÀ XÁC ĐỊNH YÊU CẦU

## 1.1. Phân tích hiện trạng

Tại các trung tâm dịch vụ ô tô truyền thống, thông tin tiếp nhận xe thường bị phân mảnh qua nhiều kênh (điện thoại, ghi chú giấy, ứng dụng chat cá nhân). Khi xe vào xưởng, việc ghi nhận số km đồng hồ, lượng nhiên liệu, tình trạng thân vỏ và các hư hỏng thực tế dễ bị bỏ sót hoặc ghi nhận thiếu minh chứng hình ảnh, dẫn đến khiếu nại từ khách hàng khi bàn giao xe.

Đặc biệt, mối liên hệ nghiệp vụ giữa các bước xử lý thường bị đứt gãy:
- Hư hỏng phát hiện trong quá trình kiểm tra không được liên kết trực tiếp sang các đầu việc sửa chữa.
- Vật tư phụ tùng xuất từ kho không được kiểm soát theo từng công việc cụ thể, dẫn đến việc thất thoát hoặc tính thừa/thiếu chi phí cho khách hàng.
- Mỗi nhóm dịch vụ có cách tính giá đặc thù: Dịch vụ bảo dưỡng thường áp dụng giá trọn gói; Dịch vụ sửa chữa tính theo giờ công nhân công và giá phụ tùng; Dịch vụ chăm sóc/rửa xe tính theo kích thước xe. Nếu không có bộ quy tắc định giá chuẩn hóa và cơ chế lưu trữ cố định đơn giá tại thời điểm chốt hợp đồng, báo giá sẽ thiếu tính nhất quán và không phản ánh chính xác biên lợi nhuận của trung tâm.
- Về công tác bảo hành, khi phương tiện quay lại vì sự cố lặp lại, nhân sự xưởng thường mất nhiều thời gian tra cứu hồ sơ cũ trên giấy tờ, khó xác minh phụ tùng đã thay có còn trong điều kiện bảo hành hay không. Đồng thời, xưởng không tách bạch được giữa chi phí sửa chữa thông thường và chi phí bảo hành nội bộ, gây khó khăn cho việc quản trị chất lượng tay nghề thợ và đòi bồi hoàn từ nhà cung cấp linh kiện.

Giải pháp của đề tài là xây dựng hệ thống quản lý tập trung lấy **Phiếu công việc** làm hồ sơ cốt lõi, điều phối các nghiệp vụ vệ tinh theo vòng đời 10 trạng thái khép kín.

## 1.2. Phân tích yêu cầu

### 1.2.1. Yêu cầu chức năng

#### 1.2.1.1. Yêu cầu chức năng nghiệp vụ

Yêu cầu chức năng nghiệp vụ được phân rã chi tiết theo từng tác nhân tương tác trực tiếp với hệ thống. Mỗi tác nhân sở hữu bảng danh mục công việc nghiệp vụ và bảng quy định quy tắc nghiệp vụ làm căn cứ kiểm soát.

### Khách vãng lai

_Bảng 1-0: Yêu cầu chức năng nghiệp vụ – Khách vãng lai_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| GST-B01 | Xem thông tin công khai | Tra cứu | QĐ-GST01 | Xem trang chủ, danh mục dịch vụ, bảng giá tham khảo và câu hỏi thường gặp mà không cần đăng nhập. |
| GST-B02 | Đăng ký tài khoản | Lưu trữ | QĐ-GST02 | Tự tạo tài khoản Khách hàng mới bằng họ tên, số điện thoại, email, mật khẩu và xác thực mã OTP qua email. |
| GST-B03 | Đăng nhập | Xác thực | QĐ-GST03 | Đăng nhập vào hệ thống bằng email và mật khẩu để sử dụng các tính năng tương ứng. |

_Bảng 1-0b: Quy định/công thức – Khách vãng lai_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-GST01 | Thông tin công khai | Trang thông tin công khai không đòi hỏi xác thực; chỉ hiển thị các gói dịch vụ ở trạng thái **Đang hoạt động** kèm mức giá niêm yết tham khảo. | UC-01 |
| QĐ-GST02 | Đăng ký tài khoản | Email và số điện thoại phải là duy nhất trong toàn hệ thống. Hệ thống gửi mã xác thực OTP có hiệu lực 5 phút về email; sau khi xác thực OTP thành công, hệ thống tạo tài khoản, tự động mở phiên đăng nhập và điều hướng về trang chủ Khách hàng. | UC-02 |
| QĐ-GST03 | Điều hướng xác thực | Sau khi xác thực danh tính thành công, hệ thống mở phiên làm việc và tự động chuyển hướng đến không gian làm việc tương ứng với vai trò của người dùng. | UC-03 |

### Khách hàng

_Bảng 1-1: Yêu cầu chức năng nghiệp vụ – Khách hàng_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| CUS-B01 | Đăng xuất | Xác thực | QĐ-CUS01 | Kết thúc phiên làm việc hiện tại trên hệ thống. |
| CUS-B02 | Đặt lại mật khẩu | Xác thực | QĐ-CUS02 | Tự đặt lại mật khẩu bảo mật thông qua mã xác thực OTP gửi về địa chỉ email đã đăng ký. |
| CUS-B03 | Cập nhật hồ sơ cá nhân | Lưu trữ/Cập nhật | QĐ-CUS03 | Xem và chỉnh sửa thông tin cá nhân: họ tên, số điện thoại, địa chỉ liên hệ. |
| CUS-B04 | Quản lý phương tiện | Lưu trữ/Cập nhật | QĐ-CUS04 | Thêm mới, tra cứu chi tiết, chỉnh sửa thông tin hoặc vô hiệu hóa các phương tiện thuộc sở hữu. |
| CUS-B05 | Quản lý lịch hẹn | Lưu trữ/Xử lý | QĐ-CUS05 | Tạo mới lịch hẹn dịch vụ trực tuyến, dời ngày giờ hẹn hoặc hủy lịch hẹn khi chưa đến giờ tiếp nhận. |
| CUS-B06 | Xác nhận tiếp nhận xe | Xác nhận | QĐ-CUS06 | Xem biên bản tiếp nhận xe (số km, mức nhiên liệu, đồ đạc, ảnh chụp hiện trạng) và xác nhận bàn giao xe cho xưởng. |
| CUS-B07 | Theo dõi tiến độ sửa chữa | Tra cứu | QĐ-CUS07 | Theo dõi trực tiếp tiến độ thực hiện theo từng dịch vụ qua thanh trạng thái thân thiện, xem ảnh thi công. |
| CUS-B08 | Quản lý & Xem báo giá | Tra cứu/Phê duyệt | QĐ-CUS08 | Xem chi tiết từng dòng báo giá do Cố vấn dịch vụ gửi tới; xác nhận Phê duyệt hoặc Từ chối báo giá. |
| CUS-B09 | Xem hóa đơn & Thanh toán | Tra cứu | QĐ-CUS09 | Xem hóa đơn điện tử, tổng số tiền cần thanh toán (miễn thuế đầu ra), chi tiết chiết khấu và trạng thái thanh toán. |
| CUS-B10 | Xem lịch sử dịch vụ | Tra cứu | QĐ-CUS10 | Xem danh sách các lần làm dịch vụ trước đây của các xe thuộc quyền sở hữu của mình. |
| CUS-B11 | Tra cứu thông tin bảo hành | Tra cứu | QĐ-CUS11 | Tra cứu danh sách các dịch vụ và phụ tùng đã thực hiện trên xe để kiểm tra thời hạn bảo hành (tính theo tháng) và trạng thái **Còn hạn** hoặc **Quá hạn**. |
| CUS-B12 | Đặt lịch hẹn bảo hành | Lưu trữ/Xử lý | QĐ-CUS12 | Chủ động tạo lịch hẹn bảo hành trực tuyến cho các phụ tùng hoặc dịch vụ còn trong thời hạn cam kết, nhập mô tả sự cố và đính kèm minh chứng. |
| CUS-B13 | Sổ bảo dưỡng điện tử & Lịch sử sửa chữa | Tra cứu/Xuất file | QĐ-CUS13 | Xem sổ bảo dưỡng điện tử chi tiết 4 phần của xe đã hoàn tất chu trình; tải Biên bản bàn giao xe hoặc Hóa đơn dạng PDF. |

_Bảng 1-2: Quy định/công thức – Khách hàng_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-CUS01 | Đăng xuất an toàn | Kết thúc phiên làm việc hiện tại, đồng bộ đăng xuất giữa các cửa sổ trình duyệt và điều hướng người dùng về trang đăng nhập. |  |
| QĐ-CUS02 | Quản lý mã xác thực OTP | Mã OTP có hiệu lực chính xác 5 phút kể từ lúc gửi. Chỉ tài khoản Khách hàng được phép tự khôi phục mật khẩu qua OTP; tài khoản nhân sự nội bộ do Quản trị viên cấp lại. |  |
| QĐ-CUS03 | Quyền sở hữu dữ liệu | Khách hàng chỉ có quyền xem và thao tác trên các phương tiện, lịch hẹn, phiếu công việc, báo giá, hóa đơn và hồ sơ bảo hành thuộc quyền sở hữu của chính mình. | Kiểm soát quyền sở hữu |
| QĐ-CUS04 | Ràng buộc phương tiện | Biển số xe là duy nhất trong toàn hệ thống. Phương tiện đang có phiếu công việc chưa đóng không thể vô hiệu hóa; phương tiện đã phát sinh giao dịch lịch sử không được phép xóa vĩnh viễn mà chỉ chuyển sang trạng thái **Ngừng hoạt động**. |  |
| QĐ-CUS05 | Vòng đời lịch hẹn | Lịch hẹn mới khởi tạo ở trạng thái **Chờ xác nhận**. Khách hàng chỉ được dời lịch hoặc hủy lịch khi lịch hẹn chưa chuyển sang trạng thái **Đã xác nhận**, **Đã đến xưởng** hoặc **Đã hủy**. |  |
| QĐ-CUS06 | Biên bản tiếp nhận xe | Ghi nhận dấu vết thời gian và danh tính người xác nhận. Nội dung biên bản tiếp nhận đã xác nhận không được phép sửa đổi ngầm. |  |
| QĐ-CUS07 | Quyền riêng tư khách hàng | Giao diện theo dõi tiến độ của Khách hàng chỉ hiển thị ngôn ngữ trạng thái thân thiện và ảnh minh chứng; ẩn hoàn toàn các ghi chú nội bộ và giá vốn phụ tùng. |  |
| QĐ-CUS08 | Phê duyệt báo giá | Khách hàng có thể phê duyệt trực tiếp trên Cổng Khách hàng hoặc Cố vấn dịch vụ ghi nhận phê duyệt theo ủy quyền. Khi báo giá được duyệt, hệ thống cố định đơn giá và tự động giữ chỗ phụ tùng trong kho. | BR-QUO-01 |
| QĐ-CUS09 | Thanh toán không thuế đầu ra | Khách hàng chỉ thanh toán đúng số tiền sau chiết khấu (Tổng thanh toán = Tổng trước giảm trừ Chiết khấu); không phát sinh bất kỳ khoản thuế phụ thu nào. | Chính sách thuế 0% |
| QĐ-CUS10 | Điều kiện ghi nhận lịch sử | Lịch sử dịch vụ chỉ được ghi nhận chính thức vào hồ sơ xe sau khi Phiếu công việc đạt trạng thái **Đã giao xe** hoặc **Đã đóng hồ sơ**. |  |
| QĐ-CUS11 | Tính toán hạn bảo hành | Hệ thống tự động đối chiếu ngày hiện tại với ngày hết hạn (`Ngày hoàn tất + số tháng bảo hành`) để xác định 2 trạng thái **Còn hạn** hoặc **Quá hạn** dựa trên các hạng mục có thu phí của phiếu đã hoàn tất. Dịch vụ gói cố định và theo kích cỡ xe bảo hành theo gói dịch vụ; dịch vụ theo nhân công và phụ tùng tách biệt bảo hành giữa phần công và phần phụ tùng. Phiếu bảo hành thuần túy và các hạng mục bảo hành 0 đồng trong phiếu kết hợp không tự sinh thêm thời hạn bảo hành mới; phiếu gốc vẫn giữ nguyên trạng thái **Còn hạn** cho đến hết thời hạn cam kết kể cả sau khi đã bảo hành. | UC-81 |
| QĐ-CUS12 | Điều kiện đặt lịch bảo hành | Chỉ cho phép chọn các dịch vụ hoặc phụ tùng đang ở trạng thái **Còn hạn** và bắt buộc nhập mô tả hiện tượng sự cố (hỗ trợ kết hợp đặt thêm dịch vụ thông thường có tính phí). | UC-82 |
| QĐ-CUS13 | Sổ bảo dưỡng & Xuất chứng từ | Sổ bảo dưỡng điện tử hiển thị đầy đủ 4 khối thông tin: Tiếp nhận & Hiện trạng, Hạng mục & Phụ tùng, Nghiệm thu chất lượng, Bàn giao & Bảo hành. Cho phép xuất chứng từ PDF hợp lệ. | UC-80 |

### Nhân viên quầy dịch vụ

_Bảng 1-3: Yêu cầu chức năng nghiệp vụ – Nhân viên quầy dịch vụ_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| FDS-B01 | Quản lý lịch hẹn | Lưu trữ/Xử lý | QĐ-FDS01 | Tạo lịch hẹn thay cho khách gọi điện, xác nhận lịch, dời lịch hoặc hủy lịch hẹn. |
| FDS-B02 | Tiếp nhận xe vào xưởng | Xử lý | QĐ-FDS02 | Đánh dấu khách có hẹn đã đến, tiếp nhận khách vãng lai hoặc xe cứu hộ; đưa xe vào hàng đợi tiếp nhận. |
| FDS-B03 | Quản lý hồ sơ khách hàng | Lưu trữ/Cập nhật | QĐ-FDS03 | Tra cứu, tạo mới, cập nhật hồ sơ khách hàng và phương tiện tại quầy; kiểm tra trùng lặp thông tin. |
| FDS-B04 | Tra cứu phiếu công việc | Tra cứu | QĐ-FDS04 | Tra cứu trạng thái tổng quát của Phiếu công việc để phản hồi thông tin cho khách hàng. |
| FDS-B05 | Xử lý hóa đơn thương mại | Tính toán/Lưu trữ | QĐ-FDS05 | Nhận yêu cầu thanh toán, kiểm tra các dòng chi phí đã duyệt, lập hóa đơn nháp và phát hành hóa đơn chính thức. |
| FDS-B06 | Xử lý thanh toán | Lưu trữ | QĐ-FDS06 | Thu tiền mặt, thẻ thanh toán hoặc tạo mã VietQR thanh toán (tự động đối soát giao dịch); khi nhận đủ tiền, hệ thống tự động xác nhận hoàn tất quyết toán tài chính. |
| FDS-B07 | Tiếp nhận xe bảo hành | Xử lý | QĐ-FDS07 | Tiếp nhận phương tiện đến bảo hành (theo hẹn hoặc đột xuất), chọn phiếu dịch vụ gốc để hệ thống đối chiếu thời hạn bảo hành (theo tháng) và đưa vào hàng đợi tiếp nhận diện bảo hành. |
| FDS-B08 | Xử lý hóa đơn bảo hành | Lưu trữ/Xử lý | QĐ-FDS08 | Lập và phát hành hóa đơn bảo hành 0 đồng cho phiếu công việc bảo hành; hệ thống tự động xác nhận hoàn tất tài chính cho phép xe xuất xưởng. |

_Bảng 1-4: Quy định/công thức – Nhân viên quầy dịch vụ_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-FDS01 | Quy chuẩn lịch hẹn | Chỉ thực hiện chuyển đổi trạng thái hợp lệ của lịch hẹn; thao tác hủy lịch bắt buộc phải nhập lý do hủy. |  |
| QĐ-FDS02 | Tiếp nhận xe vào hàng đợi | Hồ sơ tiếp nhận khách vãng lai hoặc xe cứu hộ bắt buộc phải liên kết Khách hàng, Phương tiện, thời điểm đến và nguồn tiếp nhận. Chỉ lịch hẹn ở trạng thái **Đã xác nhận** (hoặc **Đã dời lịch**) mới được phép đánh dấu **Đã đến xưởng**. |  |
| QĐ-FDS03 | Chống trùng lặp dữ liệu | Nhân viên quầy bắt buộc phải tìm kiếm khách hàng theo số điện thoại/email và tìm xe theo biển số trước khi tạo mới để tránh trùng lặp dữ liệu trong hệ thống. |  |
| QĐ-FDS04 | Phạm vi truy cập của Quầy | Nhân viên quầy chỉ xem được thông tin tóm tắt của Phiếu công việc và các dữ liệu phục vụ chăm sóc khách hàng, thanh toán hóa đơn và bàn giao xe. |  |
| QĐ-FDS05 | Nguyên tắc lập hóa đơn | Mỗi dòng trên hóa đơn bắt buộc phải truy vết ngược về đúng Dịch vụ, Công việc, Nhân công, Phụ tùng hoặc Phụ phí được phê duyệt. Hóa đơn ở trạng thái **Đã phát hành** không được sửa trực tiếp các dòng phí. |  |
| QĐ-FDS06 | Thanh toán & Giải tỏa tài chính | Số tiền thanh toán không được vượt quá số tiền còn phải trả. Thanh toán hợp lệ đủ 100% chuyển hóa đơn sang trạng thái **Đã thanh toán** và kích hoạt ngay trạng thái hoàn tất tài chính cho phiếu công việc. | CT-BILL02 |
| QĐ-FDS07 | Kiểm tra điều kiện bảo hành | Khi tiếp nhận xe bảo hành, nhân viên quầy chọn phiếu dịch vụ gốc có thu phí đã hoàn tất của xe (loại trừ phiếu bảo hành 0 đồng thuần túy); hệ thống tự động kiểm tra thời hạn bảo hành (theo tháng) của các hạng mục trong phiếu gốc. Nếu có hạng mục **Còn hạn**, chuyển hồ sơ sang hàng đợi Cố vấn; nếu toàn bộ hạng mục đã **Quá hạn**, hệ thống cảnh báo và chặn tiếp nhận diện bảo hành. | UC-83 |
| QĐ-FDS08 | Hóa đơn 0 đồng bảo hành | Với phiếu công việc được bảo hành 100%, hệ thống tự động sinh hóa đơn có tổng thanh toán bằng 0 đồng. Sau khi nhân viên nhấn Phát hành, hệ thống chuyển hóa đơn sang trạng thái **Đã thanh toán** và tự động hoàn tất quyết toán tài chính cho Phiếu công việc mà không cần thu tiền mặt. | UC-85 |

### Cố vấn dịch vụ

_Bảng 1-5: Yêu cầu chức năng nghiệp vụ – Cố vấn dịch vụ_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| SA-B01 | Tiếp nhận từ hàng đợi | Tra cứu/Xử lý | QĐ-SA01 | Tiếp nhận xe từ hàng đợi xe đã đến xưởng (có lịch hẹn, vãng lai, cứu hộ hoặc bảo hành). |
| SA-B02 | Tạo phiếu công việc | Lưu trữ | QĐ-SA02 | Khởi tạo hồ sơ trung tâm Phiếu công việc từ hồ sơ tiếp nhận hợp lệ. |
| SA-B03 | Ghi nhận tình trạng xe | Lưu trữ | QĐ-SA03 | Ghi số km đồng hồ, mức nhiên liệu, phản ánh của khách, đồ đạc để lại trên xe và chụp ảnh hiện trạng xung quanh xe. |
| SA-B04 | Quản lý hạng mục dịch vụ | Lưu trữ | QĐ-SA04 | Thêm mới, chỉnh sửa hoặc xóa bỏ các gói dịch vụ trong phạm vi Phiếu công việc. |
| SA-B05 | Khám xe & Đánh dấu hư hỏng | Lưu trữ/Đồ họa | QĐ-SA05 | Chọn loại dấu hiệu khuyết tật (móp méo, trầy xước, rỉ sét...) và nhấp trực tiếp lên sơ đồ xe 2D để ghi nhận vết lỗi hư hỏng, đính kèm ảnh chụp chi tiết. |
| SA-B06 | Lập kế hoạch công việc | Lưu trữ/Liên kết | QĐ-SA06 | Tạo các đầu công việc cụ thể: tạo trực tiếp từ vết lỗi phát hiện, sinh từ gói dịch vụ/thủ công, hoặc sử dụng trợ lý AI phân tích vết lỗi và đề xuất công việc tự động. |
| SA-B07 | Khai báo nhân công | Lưu trữ | QĐ-SA07 | Khai báo các dòng nhân công cho từng công việc: chọn loại công việc kỹ thuật, số giờ định mức và kỹ thuật viên phụ trách. |
| SA-B08 | Khai báo phụ tùng | Lưu trữ/Liên kết | QĐ-SA08 | Khai báo danh mục phụ tùng/vật tư dự kiến cần dùng cho từng công việc (kèm trợ lý AI gợi ý phụ tùng tương thích), số lượng kế hoạch và tra cứu tồn kho khả dụng. |
| SA-B09 | Quản lý báo giá | Tính toán/Lưu trữ | QĐ-SA09 | Tạo báo giá ban đầu (UC-37), Cập nhật chiết khấu & phụ phí (UC-39), Gửi duyệt và ghi nhận phê duyệt/từ chối từ khách (UC-40), hoặc Hủy báo giá (UC-41). |
| SA-B10 | Điều phối thi công sửa chữa | Xử lý | QĐ-SA10 | Kích hoạt bắt đầu làm việc (tự động xuất kho phụ tùng sang trạng thái **Đã xuất kho**), ghi nhận kết quả hoàn thành và xác nhận số lượng thực tế sử dụng (tự động hoàn trả phụ tùng thừa về kho). |
| SA-B11 | Kiểm định chất lượng | Lưu trữ/Xử lý | QĐ-SA11 | Thực hiện kiểm định nghiệm thu chất lượng theo danh mục tiêu chí chuẩn (cùng hoặc bởi Nhân viên kiểm định chất lượng): Đạt hoặc Không đạt (tự động tạo công việc sửa lại). |
| SA-B12 | Gửi yêu cầu thanh toán | Xử lý | QĐ-SA12 | Kiểm tra điều kiện hoàn thành toàn bộ công việc và kiểm định chất lượng, gửi yêu cầu lập hóa đơn sang cho Nhân viên quầy dịch vụ. |
| SA-B13 | Bàn giao xe xuất xưởng | Xác nhận | QĐ-SA13 | Kiểm tra điều kiện Cổng bàn giao xe (100% công việc hoàn thành, kiểm định chất lượng đạt, hóa đơn đã thanh toán) hoặc xuất trả xe sớm khi khách hủy, ký biên bản bàn giao xe và xuất xưởng chính thức. |
| SA-B14 | Lập phiếu công việc bảo hành | Lưu trữ/Xử lý | QĐ-SA14 | Thẩm định tình trạng xe bảo hành, liên kết phiếu dịch vụ gốc, tích chọn bảo hành độc lập cho từng công việc và phụ tùng thay thế (đơn giá 0 đồng), tạo báo giá bảo hành và điều phối thi công. |
| SA-B15 | Kiểm tra & Đóng hồ sơ phiếu công việc | Kiểm tra/Xử lý | QĐ-SA15 | Kiểm tra điều kiện Cổng đóng hồ sơ và thực hiện đóng phiếu công việc sang trạng thái **Đã đóng hồ sơ** (hoặc hệ thống tự động đóng sau khi bàn giao xe), khóa vĩnh viễn và đồng bộ lịch sử sửa chữa. |

_Bảng 1-6: Quy định/công thức – Cố vấn dịch vụ_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-SA01 | Nguồn hợp lệ tạo phiếu công việc | Phiếu công việc chỉ được phép khởi tạo từ các lượt tiếp nhận đang ở trạng thái **Đang chờ tiếp nhận** trong hàng đợi tiếp nhận. |  |
| QĐ-SA02 | Ràng buộc tạo hồ sơ | Phiếu công việc bắt buộc phải gắn liền với đúng Khách hàng, đúng Phương tiện và hồ sơ tiếp nhận hợp lệ. |  |
| QĐ-SA03 | Điều kiện tiếp nhận tại xưởng | Các thông tin gồm số km đồng hồ, mức nhiên liệu, phản ánh hư hỏng của khách và ảnh tình trạng xe là bắt buộc; thông tin tư trang để lại có thể bỏ trống nếu không có. | Cổng tiếp nhận |
| QĐ-SA04 | Cấu trúc dịch vụ trong phiếu | Một Phiếu công việc có thể chứa nhiều dịch vụ; mỗi dịch vụ có mô hình định giá và chính sách kiểm định chất lượng riêng biệt. |  |
| QĐ-SA05 | Chuỗi truy vết Lỗi – Công việc | Mọi vết lỗi phát hiện phải gắn với Phiếu công việc; một vết lỗi có thể liên kết với một, nhiều hoặc không liên kết với công việc nào (nếu khách quyết định chưa sửa). | Truy vết cốt lõi |
| QĐ-SA06 | Nguồn gốc công việc & AI gợi ý | Công việc có thể được sinh tự động từ gói dịch vụ, tạo trực tiếp từ vết lỗi phát hiện được, thêm thủ công, hoặc sinh từ danh sách đề xuất của trợ lý AI đã qua bộ lọc chống trùng lặp. | UC-34 |
| QĐ-SA07 | Định mức nhân công | Dòng nhân công phải gắn với công việc cụ thể; đơn giá giờ công được xác định từ loại công việc kỹ thuật và được cố định tại thời điểm duyệt báo giá. | CT-PRICE01 |
| QĐ-SA08 | Định mức phụ tùng theo công việc | Mọi phụ tùng dự kiến hoặc thực dùng đều phải gán đúng vào một công việc cụ thể; không được xuất phụ tùng tự do không gắn với công việc. |  |
| QĐ-SA09 | Chu trình Báo giá & Cố định đơn giá | Báo giá lưu cố định đơn giá của mọi dòng chi phí khi duyệt. Khách hàng hoặc Cố vấn duyệt báo giá sẽ chuyển trạng thái báo giá sang **Đã duyệt**, tự động chuyển phụ tùng sang trạng thái **Đang giữ chỗ** trong kho. Cho phép cập nhật chiết khấu (% hoặc tiền mặt) ở bước cập nhật báo giá (UC-39); hủy báo giá (UC-41) đưa phiếu về trạng thái **Đang lập kế hoạch**. | BR-QUO-01, BR-QUO-02 |
| QĐ-SA10 | Điều kiện thi công | Công việc chỉ được bắt đầu thi công khi Báo giá liên quan đã ở trạng thái **Đã duyệt** và phụ tùng đã sẵn sàng trong kho. Chỉ đánh dấu **Hoàn thành** công việc sau khi đã ghi nhận số lượng phụ tùng thực tế sử dụng. | Cổng thi công |
| QĐ-SA11 | Quy chuẩn kiểm định chất lượng | Nếu kiểm định **Không đạt**, công việc không được coi là hoàn thành; hệ thống tự động tạo công việc **Cần sửa lại** để kỹ thuật viên khắc phục. Dịch vụ chỉ hoàn thành khi toàn bộ hạng mục đạt kiểm định. | Cổng kiểm định |
| QĐ-SA12 | Điều kiện gửi yêu cầu thanh toán | Cố vấn chỉ được gửi yêu cầu thanh toán khi 100% công việc của Phiếu công việc đã hoàn thành và đạt chuẩn kiểm định chất lượng. | BR-INV-03 |
| QĐ-SA13 | Cổng bàn giao xe | Cố vấn (hoặc Nhân viên quầy/Quản trị viên) chỉ được bàn giao xe xuất xưởng khi thỏa mãn đồng thời 3 điều kiện: Toàn bộ công việc đã **Hoàn thành**/**Đạt kiểm định**, Toàn bộ kiểm định chất lượng **Đạt** và Hóa đơn ở trạng thái **Đã thanh toán**. Trường hợp khách hủy giữa chừng sử dụng luồng xuất trả xe sớm. | Cổng bàn giao xe |
| QĐ-SA14 | Nguyên tắc phiếu bảo hành | Phiếu công việc bảo hành phải liên kết tham chiếu tới mã phiếu dịch vụ gốc. Cố vấn có thể tích chọn bảo hành độc lập cho từng công việc và từng phụ tùng để áp dụng đơn giá 0 đồng (các hạng mục 0 đồng này có thời hạn bảo hành bằng 0 tháng và không sinh thêm hạn bảo hành mới); nếu khách kết hợp làm thêm hạng mục ngoài bảo hành, hệ thống tính phí các hạng mục đó theo đơn giá niêm yết (loại phiếu kết hợp) và chỉ cấp quyền bảo hành mới cho phần hạng mục có thu phí sau khi hoàn tất. | UC-84 |
| QĐ-SA15 | Cổng đóng hồ sơ | Chỉ **Cố vấn dịch vụ / Quản trị viên** (hoặc hệ thống tự động ngay sau khi bàn giao xe) được phép đóng Phiếu công việc sang trạng thái **Đã đóng hồ sơ** khi thỏa mãn: Xe đã xuất xưởng (**Đã bàn giao**), không còn công việc đang thi công hoặc cần sửa lại, không còn phụ tùng ở trạng thái **Đang giữ chỗ**, và mọi hóa đơn hợp lệ đều ở trạng thái **Đã thanh toán**. Hồ sơ ở trạng thái **Đã đóng hồ sơ** bị khóa bất biến vĩnh viễn. | Cổng đóng hồ sơ |

### Quản lý dịch vụ

**Bảng 1-9: Yêu cầu chức năng nghiệp vụ – Quản lý dịch vụ**

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| MGR-B01 | Giám sát vận hành xưởng (Chỉ xem phiếu công việc) | Tra cứu | QĐ-MGR01 | Theo dõi tổng thể hoạt động xưởng qua Bảng điều hành: 3 chỉ số KPI cốt lõi, biểu đồ doanh thu/cơ cấu lệnh xe, thanh tiến độ 8 giai đoạn, cảnh báo chậm tiến độ và **xem chi tiết Phiếu công việc ở chế độ chỉ đọc** (không thao tác chỉnh sửa hay đóng phiếu). |
| MGR-B02a | Quản lý Danh mục phụ tùng | Lưu trữ/Cập nhật | QĐ-MGR02a | Thêm, xem, sửa, bật/tắt trạng thái hoặc xóa mềm các danh mục phụ tùng dùng làm dữ liệu nền tảng phân loại kho. |
| MGR-B02b | Quản lý Phụ tùng thực tế | Lưu trữ/Cập nhật | QĐ-MGR02b | Thêm, xem, sửa, ngừng kinh doanh hoặc kích hoạt lại các mã phụ tùng thực tế theo từng hãng xe và thời hạn bảo hành. |
| MGR-B03 | Quản lý Nhà cung cấp | Lưu trữ/Cập nhật | QĐ-MGR03 | Tạo mới (từ danh sách Nhà cung cấp hoặc Thêm nhanh nhà cung cấp trên phiếu nhập), chỉnh sửa, bật/tắt hoặc xóa các nhà cung cấp phụ tùng/vật tư. |
| MGR-B04 | Quản lý Phiếu nhập kho | Lưu trữ/Xử lý | QĐ-MGR04 | Lập phiếu nhập kho từ nhà cung cấp hoặc tồn đầu kỳ (Lưu bản nháp hoặc Ghi sổ chính thức), hỗ trợ điền nhanh hàng dưới định mức, tính thuế GTGT đầu vào, in chứng từ PDF và hủy phiếu nhập sai sót. |
| MGR-B05 | Tính giá vốn bình quân di động | Tính toán | QĐ-MGR05 | Hệ thống tự động mô phỏng trước khi lưu và cập nhật lại giá vốn bình quân gia quyền di động khi ghi sổ phiếu nhập kho (và khôi phục nếu hủy phiếu). |
| MGR-B06 | Giám sát xuất/trả kho theo công việc | Theo dõi | QĐ-MGR06 | Theo dõi lịch sử xuất kho và hoàn trả phụ tùng thừa phát sinh từ quá trình Cố vấn điều phối thi công trên Thẻ kho. *(Nghiệp vụ xuất/trả kho gắn công việc được thực thi tự động khi Cố vấn điều phối thi công Phiếu công việc).* |
| MGR-B08 | Tra cứu tồn kho & Thẻ kho | Tra cứu | QĐ-MGR08 | Xem số lượng tồn thực tế, số lượng đang giữ chỗ, số lượng khả dụng, cảnh báo dưới định mức và lịch sử biến động Thẻ kho. |
| MGR-B11 | Xem & Xuất báo cáo vận hành tổng hợp | Tra cứu/Xuất file | QĐ-MGR11 | Xem đầy đủ 5 phân hệ báo cáo (**Tổng quan**, **Tài chính**, **Điều hành xưởng**, **Tồn kho**, **Bảo hành**) theo khoảng thời gian và xuất báo cáo (Excel, PDF, CSV, JSON). |
| MGR-B12 | Báo cáo phân tích bảo hành nội bộ | Tra cứu/Bảo mật | QĐ-MGR12 | Theo dõi báo cáo tài chính và kỹ thuật bảo mật về hoạt động bảo hành: tỷ lệ xe bảo hành, chi phí vốn phụ tùng bảo hành (tính theo giá vốn bình quân di động), danh sách linh kiện hư hỏng nhiều nhất kèm nhà cung cấp và phân tích lỗi kỹ thuật lặp lại. |

**Bảng 1-10: Quy định/công thức – Quản lý dịch vụ**

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-MGR01 | Bảng điều hành xưởng & Quyền chỉ đọc phiếu | Bảng điều hành hiển thị 3 chỉ số KPI cốt lõi, biểu đồ xu hướng doanh thu, biểu đồ cơ cấu lệnh xe (lọc chéo), thanh tiến độ 8 giai đoạn và cảnh báo quá hạn. Khi mở xem chi tiết một Phiếu công việc từ bảng điều hành, Quản lý dịch vụ chỉ xem ở chế độ **chỉ đọc**, tuyệt đối **không có quyền tạo, sửa, duyệt báo giá, bắt đầu sửa, đánh giá kiểm định, bàn giao hay đóng Phiếu công việc**. | UC-44 |
| QĐ-MGR02a | Quản lý Danh mục phụ tùng | Danh mục phụ tùng dùng để phân loại kho; không xóa vĩnh viễn danh mục đã có mã phụ tùng tham chiếu mà chỉ chuyển sang trạng thái **Ngừng hoạt động**. | UC-45..48 |
| QĐ-MGR02b | Quản lý mã phụ tùng | Mỗi phụ tùng thực tế có một mã định danh duy nhất trong hệ thống, thuộc một danh mục, gắn đơn vị tính cơ sở, định mức tồn an toàn và số tháng bảo hành. | UC-49..52 |
| QĐ-MGR03 | Nhà cung cấp | Quản lý thông tin đối tác cung ứng phục vụ nhập hàng; hỗ trợ chọn nhà cung cấp có sẵn hoặc tạo nhanh ngay trên biểu mẫu nhập kho; chặn xóa nhà cung cấp đã có phiếu nhập tham chiếu. |  |
| QĐ-MGR04 | Phiếu nhập kho chứng từ | Hỗ trợ Lưu **Bản nháp** (chưa tăng tồn) hoặc Xác nhận ghi sổ sang trạng thái **Đã ghi sổ** (tăng tồn thực tế, cảnh báo biên lợi nhuận âm khi giá vốn dự kiến lớn hơn hoặc bằng giá bán, ghi nhận thuế GTGT đầu vào `0%`/`8%`/`10%`/tùy chỉnh và ghi nhận biến động Thẻ kho). Cho phép **Hủy** phiếu nhập đã ghi sổ nếu số lượng tồn thực tế hiện tại còn đủ để hoàn trừ. | UC-53 |
| QĐ-MGR05 | Tính giá vốn bình quân | Giá vốn mới được tính theo công thức bình quân gia quyền di động dựa trên **đơn giá mua ròng sau chiết khấu và trước thuế GTGT đầu vào** khi ghi sổ nhập kho; không làm thay đổi giá bán đã chốt trên báo giá quá khứ. | CT-INV01 |
| QĐ-MGR06 | Nguyên tắc xuất/trả kho gắn công việc | Mọi giao dịch xuất kho và hoàn trả thừa theo công việc được thực thi gắn với trạng thái thi công Phiếu công việc do Cố vấn dịch vụ điều phối; nghiêm cấm xuất vượt quá số lượng tồn thực tế và luôn lưu giá vốn tại thời điểm xuất. | CT-INV02 |
| QĐ-MGR08 | Tính toàn vẹn số liệu kho | Không cho phép sửa đổi trực tiếp con số tồn kho (chức năng lập phiếu điều chỉnh kiểm kê thủ công chưa mở trên giao diện hiện tại). Mọi thay đổi tồn kho bắt buộc thông qua phiếu nhập kho hoặc xuất/trả theo công việc và phải ghi nhận đầy đủ trên Thẻ kho. |  |
| QĐ-MGR11 | Báo cáo vận hành tổng hợp | Hỗ trợ 5 phân hệ báo cáo (**Tổng quan**, **Tài chính**, **Điều hành xưởng**, **Tồn kho**, **Bảo hành**), lọc theo khoảng ngày (`Từ ngày` – `Đến ngày`), cơ sở doanh thu (`Tiền đã thu` / `Hóa đơn đã phát hành`), xuất tệp Excel/PDF/CSV/JSON trực tiếp hoặc qua danh sách tác vụ xuất báo cáo gần đây. | UC-54 |
| QĐ-MGR12 | Bảo mật báo cáo bảo hành | Báo cáo bảo hành là tài liệu mật của ban quản lý xưởng, chỉ tài khoản Quản lý dịch vụ hoặc Quản trị viên hệ thống mới có quyền truy cập. Chi phí vốn phụ tùng bảo hành được tính toán theo giá vốn bình quân di động tại thời điểm xuất kho. | UC-86 |

### Quản trị viên

_Bảng 1-11: Yêu cầu chức năng nghiệp vụ – Quản trị viên_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| ADM-B01 | Quản lý Người dùng & Phân quyền | Lưu trữ/Cập nhật | QĐ-ADM01 | Tạo mới tài khoản nhân viên, gán vai trò, kích hoạt/khóa tài khoản và đặt lại mật khẩu tạm thời cho nhân viên nội bộ. |
| ADM-B02 | Quản lý Hồ sơ Nhân sự | Lưu trữ/Cập nhật | QĐ-ADM02 | Quản lý hồ sơ nhân viên kỹ thuật (Kỹ thuật viên, thợ chăm sóc xe, kiểm định viên chất lượng, cố vấn dịch vụ) và gán kỹ năng chuyên môn. |
| ADM-B03 | Quản lý Dịch vụ & Danh mục dịch vụ | Lưu trữ/Cập nhật | QĐ-ADM03 | Quản lý danh mục nhóm dịch vụ và các gói dịch vụ chuẩn kèm thời hạn bảo hành theo tháng. |
| ADM-B04 | Quản lý Loại công việc | Lưu trữ/Cập nhật | QĐ-ADM04 | Khai báo các loại công việc kỹ thuật và thiết lập đơn giá giờ công tiêu chuẩn. |
| ADM-B05 | Cấu hình Chính sách giá | Lưu trữ/Cập nhật | QĐ-ADM05 | Thiết lập bảng giá theo 3 mô hình (**Gói cố định**, **Theo kích cỡ xe**, **Nhân công & Phụ tùng**) và quy chế không áp dụng thuế đầu ra. |
| ADM-B06 | Quản lý Tiêu chí kiểm định | Lưu trữ/Cập nhật | QĐ-ADM06 | Thiết lập các danh mục tiêu chí kiểm tra chẩn đoán và tiêu chí nghiệm thu chất lượng theo từng nhóm dịch vụ. |
| ADM-B07 | Quản lý Danh mục dùng chung | Lưu trữ/Cập nhật | QĐ-ADM07 | Quản lý danh mục hệ thống dùng chung (đơn vị tính, thương hiệu phụ tùng, lý do hủy hẹn, lý do điều chỉnh kho, điều khoản). |
| ADM-B08 | Quản lý Vai trò & Ma trận Phân quyền | Lưu trữ/Cập nhật | QĐ-ADM08 | Tạo, chỉnh sửa vai trò tùy chỉnh và gán chi tiết từng quyền hạn theo mô hình phân quyền theo vai trò cho nhân sự nội bộ. |
| ADM-B09 | Cấu hình Xưởng, Đặt lịch & Bảo trì | Cấu hình | QĐ-ADM09 | Cấu hình giờ làm việc, lịch nghỉ/khung giờ đặt lịch, giao diện website, thông báo và bật/tắt **Chế độ bảo trì hệ thống**. |
| ADM-B10 | Giám sát hệ thống & Nhật ký hoạt động | Tra cứu/Xuất file | QĐ-ADM10 | Theo dõi trạng thái vận hành toàn hệ thống, cảnh báo bảo mật và tra cứu/xuất Nhật ký hoạt động hệ thống. |

_Bảng 1-12: Quy định/công thức – Quản trị viên_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-ADM01 | Quản lý phiên & Phân quyền | Kiểm tra phân quyền đa tầng ở cả lớp xử lý nghiệp vụ lẫn giao diện hiển thị; mật khẩu nhân viên được đặt lại tạm thời và kích hoạt đổi mật khẩu trong lần đăng nhập đầu; vai trò Kỹ thuật viên chỉ phục vụ phân công xưởng, không đăng nhập cổng làm việc nội bộ. |  |
| QĐ-ADM02 | Phân định Nhân sự | Hồ sơ nhân sự liên kết 1-1 với tài khoản đăng nhập nếu nhân sự đó trực tiếp sử dụng phần mềm; lưu trữ hồ sơ bằng cấp, kỹ năng và lịch trực. |  |
| QĐ-ADM03 | Tính bất biến của Dịch vụ mẫu | Chỉ gói dịch vụ ở trạng thái **Đang hoạt động** mới được chọn để thêm vào Phiếu công việc; thông tin gói dịch vụ trên phiếu được lưu cố định tại thời điểm thêm để đảm bảo lịch sử không bị biến động khi danh mục thay đổi. |  |
| QĐ-ADM04 | Đơn giá giờ công lao động | Mỗi loại công việc sở hữu một mức đơn giá giờ công niêm yết; mức giá này được dùng làm căn cứ tính tiền công trong Báo giá. | CT-PRICE01 |
| QĐ-ADM05 | Tuân thủ chính sách thuế 0% | Toàn bộ các gói dịch vụ và bảng giá cấu hình cho khách hàng bắt buộc tuân thủ quy chế thuế suất GTGT bán ra bằng $0\%$. | Chính sách thuế 0% |
| QĐ-ADM06 | Danh mục kiểm định chất lượng | Tiêu chí nghiệm thu được phân loại theo hạng mục bắt buộc hoặc tùy chọn; thứ tự hiển thị được sắp xếp trực quan. |  |
| QĐ-ADM07 | Bảo vệ toàn vẹn danh mục nền | Tuyệt đối không xóa vĩnh viễn các bản ghi danh mục đã phát sinh liên kết trong giao dịch thực tế; chỉ chuyển sang trạng thái **Ngừng hoạt động**. |  |
| QĐ-ADM08 | Phân quyền động theo vai trò | Cho phép định nghĩa vai trò và ma trận quyền trên giao diện; các vai trò hệ thống cốt lõi được bảo vệ không cho xóa nhầm. |  |
| QĐ-ADM09 | Thiết lập đặt lịch & Chế độ bảo trì | Cấu hình giờ mở/đóng cửa, ngày hoạt động trong tuần, giờ nghỉ giữa ca và ngày nghỉ lễ. Khi bật chế độ bảo trì, hệ thống tạm ngừng truy cập đối với khách hàng bên ngoài nhưng giữ cho nhân sự nội bộ tiếp tục vận hành/khắc phục. |  |
| QĐ-ADM10 | Truy vết Nhật ký & Thời hạn lưu trữ | Mọi thao tác trọng yếu (đăng nhập, thay đổi quyền, cấu hình, chuyển trạng thái, xuất dữ liệu) đều được ghi nhận vào nhật ký hệ thống; cho phép tra cứu tối đa 90 ngày và xuất tối đa 31 ngày (tối đa 5.000 dòng/lần). |  |

### Hệ thống tự động

_Bảng 1-12b: Yêu cầu chức năng nghiệp vụ – Hệ thống tự động_

| **Mã** | **Công việc** | **Loại** | **Rule** | **Mô tả** |
| --- | --- | --- | --- | --- |
| SYS-B01 | Gửi email nhắc hẹn tự động | Tự động hóa | QĐ-SYS01 | Tiến trình chạy định kỳ tự động quét các lịch hẹn sắp diễn ra trong vòng 24 giờ tới và gửi email + thông báo nhắc nhở tự động cho khách hàng. |
| SYS-B02 | Giám sát & đồng bộ trạng thái bảo trì | Tự động hóa | QĐ-SYS02 | Tiến trình nền tự động theo dõi lịch bảo trì (chuyển giữa các trạng thái **Hoạt động bình thường**, **Đã lên lịch bảo trì**, **Sắp bảo trì**, **Đang bảo trì**) và đồng bộ thông báo thời gian thực tới màn hình người dùng. |
| SYS-B03 | Dọn dẹp nhật ký hệ thống định kỳ | Tự động hóa | QĐ-SYS03 | Tiến trình nền chạy hàng ngày lúc 03:15 sáng tự động xóa các bản ghi nhật ký hệ thống đã vượt quá thời hạn lưu trữ cấu hình (mặc định 180 ngày, tối thiểu 30 ngày). |

_Bảng 1-12c: Quy định/công thức – Hệ thống tự động_

| **Mã** | **Tên quy định** | **Mô tả chi tiết** | **Ghi chú** |
| --- | --- | --- | --- |
| QĐ-SYS01 | Chu kỳ quét nhắc hẹn | Hệ thống tự động kích hoạt tiến trình nền theo chu kỳ mỗi giờ một lần; tìm kiếm các lịch hẹn ở trạng thái **Chờ xác nhận**, **Đã xác nhận** hoặc **Đã dời lịch** diễn ra trong khoảng 23.5–24.5 giờ tới; gửi thông báo trên hệ thống và email cá nhân hóa cho khách hàng. | UC-79 |
| QĐ-SYS02 | Chu kỳ đồng bộ bảo trì | Chu kỳ kiểm tra mỗi 30 giây giúp giao diện người dùng nhận cảnh báo sắp bảo trì hoặc chuyển màn hình bảo trì tức thì không cần tải lại trang. |  |
| QĐ-SYS03 | Chu kỳ dọn nhật ký hệ thống | Thực hiện dọn dẹp theo từng đợt giới hạn nhằm không gây gián đoạn hay ảnh hưởng đến hiệu năng vận hành chung của hệ thống. |  |

#### 1.2.1.2. Công thức tính giá và tồn kho

---

> [!IMPORTANT]
> **TUYÊN BỐ QUY CHẾ TÀI CHÍNH CỐT LÕI (KHÔNG THUẾ ĐẦU RA):**  
> Toàn bộ dịch vụ và phụ tùng **bán ra cho khách hàng** tại Trung tâm hiện tại **KHÔNG ÁP DỤNG THUẾ GTGT ĐẦU RA** (Thuế suất GTGT bán ra bằng $0\%$, Tiền thuế trên báo giá/hóa đơn bằng $0$ VNĐ).  
> Do đó, toàn bộ công thức tính toán tại phân hệ Báo giá, Hóa đơn, Quyết toán tài chính áp dụng nguyên tắc tối giản:  
> $$\mathbf{Tổng\ thanh\ toán = Tổng\ trước\ giảm - Chiết\ khấu}$$  
> $$\mathbf{Tiền\ hóa\ đơn = Tổng\ hạng\ mục\ tính\ phí\ được\ duyệt - Chiết\ khấu}$$
> *(Lưu ý: Chứng từ **Nhập kho từ nhà cung cấp** vẫn hỗ trợ ghi nhận thuế suất VAT đầu vào `0%`, `8%`, `10%` hoặc tùy chỉnh để đối chiếu hóa đơn mua hàng; tuy nhiên công thức giá vốn bình quân di động luôn tính theo đơn giá mua ròng sau chiết khấu và trước thuế VAT đầu vào).*

---

### Bảng công thức tính toán chi tiết

| Mã công thức | Tên công thức | Biểu thức toán học | Diễn giải nghiệp vụ |
| --- | --- | --- | --- |
| **CT-PRICE01** | Tiền nhân công | $\text{Tiền nhân công} = \text{Số giờ định mức} \times \text{Đơn giá giờ công}$ | Đơn giá giờ công lấy theo loại công việc kỹ thuật; số giờ định mức là số giờ công đã được phê duyệt. |
| **CT-PRICE02** | Tổng chi phí Sửa chữa | $\text{Tổng sửa chữa} = \sum \text{Nhân công} + \sum \text{Phụ tùng} + \sum \text{Vật tư} + \text{Phí đã duyệt}$ | Áp dụng cho các công việc sửa chữa phát sinh từ chẩn đoán hư hỏng hoặc bổ sung kỹ thuật. |
| **CT-PRICE03** | Tổng chi phí Bảo dưỡng | $\text{Tổng bảo dưỡng} = \text{Giá gói} + \sum \text{Nhân công phát sinh} + \sum \text{Phụ tùng phát sinh}$ | Gói bảo dưỡng đã bao gồm các công việc và phụ tùng tiêu chuẩn (đơn giá 0 đồng); chỉ cộng thêm các hạng mục phát sinh ngoài gói. |
| **CT-PRICE04** | Tổng chi phí Chăm sóc xe | $\text{Tổng chăm sóc xe} = \text{Giá theo kích cỡ xe} + \sum \text{Dịch vụ cộng thêm}$ | Giá dịch vụ rửa xe/chăm sóc xe tra cứu tự động theo phân khúc kích cỡ xe cộng thêm các dịch vụ làm thêm. |
| **CT-PRICE05** | Tổng thanh toán báo giá | $\mathbf{Tổng\ thanh\ toán = Tổng\ trước\ giảm - Chiết\ khấu}$ | **Không thuế đầu ra:** Tuyệt đối không cộng thêm thuế. Tổng trước giảm là tổng các hạng mục đã duyệt; Chiết khấu theo % hoặc số tiền cụ thể do Cố vấn áp dụng khi cập nhật báo giá. |
| **CT-INV01** | Giá vốn bình quân di động | $\bar{C}_{mới} = \frac{Q_{cũ} \times \bar{C}_{cũ} + Q_{nhập} \times P_{ròng}}{Q_{cũ} + Q_{nhập}}$ | Tự động tính toán lại giá vốn bình quân gia quyền ngay khi chuyển phiếu nhập kho sang trạng thái **Đã ghi sổ**, với $P_{ròng}$ là đơn giá mua ròng sau chiết khấu trước VAT. |
| **CT-INV02** | Cân bằng tồn kho | $\text{Tồn thực tế} = \text{Tồn đầu} + \text{Nhập} + \text{Hoàn trả} - \text{Xuất}$ | Không cho phép xuất kho khi tồn thực tế nhỏ hơn số lượng yêu cầu; mọi biến động đều phải được ghi nhận trên Thẻ kho. |
| **CT-BILL01** | Tổng giá trị hóa đơn | $\mathbf{Tiền\ hóa\ đơn = Tổng\ hạng\ mục\ tính\ phí\ được\ duyệt - Chiết\ khấu}$ | **Không thuế đầu ra:** Tổng các dòng phí được Cố vấn chuyển sang trừ đi giá trị chiết khấu đã được duyệt trên báo giá. |
| **CT-BILL02** | Số tiền còn phải trả | $\text{Còn phải trả} = \text{Tổng hóa đơn} - \text{Đã thanh toán hợp lệ}$ | Khách hàng thanh toán đủ qua quầy (tiền mặt/thẻ thanh toán) hoặc mã VietQR (tự động đối soát); khi số tiền còn phải trả bằng 0 VNĐ thì hóa đơn chuyển sang trạng thái **Đã thanh toán**. |
| **CT-WAR01** | Quyết toán hóa đơn bảo hành | $\mathbf{Hóa\ đơn\ bảo\ hành = 0\ VNĐ}$ | Đối với phiếu công việc bảo hành 100%, hóa đơn phát hành cho khách hàng có giá trị đúng 0 VNĐ; tự động xác nhận hoàn tất tài chính. |
| **CT-WAR02** | Chi phí vốn bảo hành nội bộ | $\text{Chi phí bảo hành} = \sum (Q_{xuất} \times \bar{C}_{tại\ thời\ điểm\ xuất})$ | Dùng riêng cho Báo cáo quản trị của Quản lý dịch vụ (UC-86): phản ánh tổng giá vốn phụ tùng đã xuất phục vụ bảo hành. |

### Chi tiết 3 Mô hình định giá dịch vụ

Hệ thống hỗ trợ 3 mô hình định giá linh hoạt cho các gói dịch vụ:
1. **Mô hình Gói cố định:** Áp dụng cho các gói dịch vụ bảo dưỡng định kỳ trọn gói (5.000km, 10.000km, 20.000km, 40.000km...). Dịch vụ có một mức giá niêm yết cố định. Các công việc kiểm tra và phụ tùng tiêu chuẩn thuộc gói có đơn giá hiển thị là 0 VNĐ. Nếu khách yêu cầu làm thêm hạng mục ngoài gói, chi phí cộng dồn vào tổng tiền dịch vụ.
2. **Mô hình Theo kích cỡ xe:** Áp dụng cho các dịch vụ chăm sóc xe, đánh bóng, phủ gốm bảo vệ sơn, dán phim cách nhiệt, rửa xe công nghệ cao. Hệ thống tự động tra cứu bảng giá theo phân khúc kích cỡ xe (Cỡ nhỏ, Cỡ vừa, Cỡ lớn, SUV/Crossover, Bán tải) để lấy đơn giá gói chuẩn, sau đó cộng thêm các dịch vụ tùy chọn phát sinh.
3. **Mô hình Nhân công & Phụ tùng:** Áp dụng cho các công việc sửa chữa chung, khắc phục hư hỏng phát hiện trong quá trình kiểm tra chẩn đoán. Tổng tiền bằng tổng chi phí các dòng nhân công (Số giờ định mức × Đơn giá giờ công theo loại công việc) cộng với tổng chi phí các dòng phụ tùng/vật tư thay thế (Số lượng × Đơn giá cố định trên báo giá).

### Nguyên tắc cố định đơn giá tại thời điểm báo giá

Khi Cố vấn dịch vụ hoặc Khách hàng phê duyệt báo giá (chuyển sang trạng thái **Đã duyệt**), hệ thống tiến hành sao chép và khóa cứng **đơn giá tại thời điểm duyệt** vào từng dòng chi tiết của báo giá. Nếu sau này Quản trị viên hoặc Quản lý thay đổi bảng giá niêm yết trong danh mục dịch vụ/phụ tùng hoặc giá nhập kho thay đổi, toàn bộ báo giá và hóa đơn trong quá khứ **tuyệt đối không bị thay đổi số liệu**, bảo toàn nguyên vẹn tính pháp lý và cam kết với khách hàng.

#### 1.2.1.3. Yêu cầu chức năng hệ thống

_Bảng 1-13: Yêu cầu chức năng hệ thống_

| **ID** | **Phân hệ** | **Yêu cầu chức năng** | **Mức ưu tiên** |
| --- | --- | --- | --- |
| FR-01 | Định danh & Phân quyền | Đăng ký (xác thực OTP email), đăng nhập, đăng xuất, tự khôi phục mật khẩu qua OTP email cho Khách hàng; cấp lại mật khẩu tạm thời cho nhân viên; phân quyền theo vai trò đa tầng. | Must |
| FR-02 | Cổng thông tin công khai | Cung cấp cổng thông tin công khai: trang chủ, danh mục dịch vụ, bảng giá tham khảo và câu hỏi thường gặp cho Khách vãng lai. | Must |
| FR-03 | Khách hàng & Phương tiện | Quản lý tập trung hồ sơ khách hàng, thông tin phương tiện, kiểm tra trùng lặp biển số và kiểm soát quyền sở hữu dữ liệu. | Must |
| FR-04 | Lịch hẹn & Tiếp nhận | Hỗ trợ đặt lịch hẹn trực tuyến, quản lý lịch hẹn (Xác nhận, Dời lịch, Hủy lịch), tiếp nhận xe vãng lai/cứu hộ và điều phối hàng đợi tiếp nhận. | Must |
| FR-05 | Phiếu công việc trung tâm | Quản lý hồ sơ trung tâm Phiếu công việc theo vòng đời 10 trạng thái khép kín; liên kết đồng bộ các nghiệp vụ vệ tinh. | Must |
| FR-06 | Tiếp nhận hiện trạng & Minh chứng | Biên bản tiếp nhận xe: ghi nhận số km đồng hồ, mức nhiên liệu, phản ánh hư hỏng, tư trang để lại và bộ ảnh minh chứng hiện trạng xung quanh xe. | Must |
| FR-07 | Kiểm tra & Đánh dấu hư hỏng | Khám xe trực quan trên sơ đồ 2D mô phỏng, chọn loại dấu hiệu hư hỏng và nhấp vị trí để ghi nhận vết lỗi kèm ảnh chụp thực tế. | Must |
| FR-08 | Dịch vụ & Công việc | Lập kế hoạch dịch vụ và đầu công việc: tạo trực tiếp từ vết lỗi, thêm từ gói dịch vụ/thủ công hoặc sử dụng trợ lý AI phân tích vết lỗi để đề xuất công việc tự động; gán kỹ thuật viên thi công. | Must |
| FR-09 | Truy vết Công việc – Phụ tùng | Khai báo định mức phụ tùng dự kiến theo từng công việc (kèm gợi ý phụ tùng tương thích bằng AI); kiểm tra tồn khả dụng, giữ chỗ kho và truy vết phụ tùng thực dùng. | Must |
| FR-10 | Công cụ tính giá | Tính giá tự động hỗ trợ 3 mô hình (**Gói cố định**, **Theo kích cỡ xe**, **Nhân công & Phụ tùng**), áp dụng chính sách không thuế đầu ra bán cho khách hàng. | Must |
| FR-11 | Vòng đời Báo giá | Tạo báo giá ban đầu (UC-37), Xem báo giá (UC-38), Cập nhật báo giá & chiết khấu (UC-39), Duyệt báo giá & cố định đơn giá & giữ chỗ kho (UC-40), Hủy báo giá nháp (UC-41). | Must |
| FR-12 | Quản lý Kho phụ tùng | Quản lý danh mục phụ tùng, mã phụ tùng và nhà cung cấp; lập chứng từ nhập kho (bản nháp/ghi sổ/hủy phiếu, hỗ trợ VAT đầu vào và cảnh báo biên lợi nhuận); tính giá vốn bình quân di động; tự động xuất/hoàn kho gắn với thi công công việc. | Must |
| FR-13 | Thi công công việc | Bắt đầu thi công (kèm xuất kho tự động), cập nhật kết quả thi công, xác nhận phụ tùng thực dùng và hoàn thành công việc (kèm hoàn trả phụ tùng thừa). | Must |
| FR-14 | Kiểm định chất lượng & Làm lại | Nghiệm thu chất lượng theo danh mục tiêu chí chuẩn: Đạt chuyển sang thanh toán; Không đạt tự động khởi tạo công việc sửa lại để kỹ thuật viên khắc phục. | Must |
| FR-15 | Hóa đơn & Thanh toán | Tiếp nhận yêu cầu thanh toán, lập và phát hành hóa đơn không thuế; hỗ trợ thanh toán tiền mặt/thẻ/VietQR (tự động đối soát); tự động xác nhận hoàn tất tài chính. | Must |
| FR-16 | Bàn giao & Đóng hồ sơ | Kiểm tra điều kiện Cổng bàn giao xe, lập biên bản bàn giao xe xuất xưởng (hoặc xuất trả xe sớm khi khách hủy); Cố vấn/Hệ thống kiểm tra Cổng đóng hồ sơ và đóng Phiếu công việc vĩnh viễn. | Must |
| FR-17 | Sổ bảo dưỡng & Chứng từ PDF | Quản lý Sổ bảo dưỡng điện tử 4 phần; xem lịch sử sửa chữa; trích xuất và tải xuống Biên bản bàn giao xe và Hóa đơn dạng PDF (UC-80). | Must |
| FR-18 | Tự động hóa nền | Tiến trình định kỳ: gửi email & thông báo nhắc hẹn trước 24 giờ mỗi giờ (UC-79), đồng bộ trạng thái bảo trì hệ thống theo thời gian thực và dọn dẹp nhật ký hệ thống hàng ngày. | Must |
| FR-19 | Quản lý Bảo hành | Phân hệ quản lý bảo hành khép kín: Tra cứu hạn bảo hành theo tháng (UC-81), Đặt lịch bảo hành (UC-82), Tiếp nhận bảo hành (UC-83), Lập phiếu công việc bảo hành 0 đồng hoặc kết hợp (UC-84), Hóa đơn bảo hành 0 đồng (UC-85) và Báo cáo quản trị chi phí vốn bảo hành (UC-86). | Must |
| FR-20 | Bảng điều hành & Báo cáo | Bảng điều hành xưởng tổng quan (3 chỉ số KPI, tiến độ 8 giai đoạn, chỉ xem Phiếu công việc cho Quản lý) và Báo cáo vận hành gồm 5 phân hệ (**Tổng quan, Tài chính, Điều hành xưởng, Tồn kho, Bảo hành**) hỗ trợ xuất Excel/PDF/CSV/JSON (UC-44, UC-54). | Should |
| FR-21 | Trợ lý AI tư vấn khách hàng | Trợ lý AI tích hợp trên Cổng Khách hàng hỗ trợ Khách vãng lai & Khách hàng hỏi đáp dịch vụ, tra cứu thông tin cá nhân theo đúng chủ sở hữu tài khoản và đề xuất nút hành động nhanh theo thời gian thực (UC-87). | Should |
| FR-22 | Quản trị nền tảng & Nhật ký | Quản trị vai trò/ma trận phân quyền động, cấu hình xưởng/đặt lịch/giao diện/thông báo/chế độ bảo trì, giám sát hệ thống và nhật ký hoạt động hệ thống. | Should |

### 1.2.2. Yêu cầu phi chức năng

_Bảng 1-14: Yêu cầu chất lượng hệ thống_

| **ID** | **Thuộc tính** | **Nội dung yêu cầu chi tiết** | **Phân loại** |
| --- | --- | --- | --- |
| NFR-01 | Tính tiện dụng | Giao diện Cổng Khách hàng sử dụng ngôn ngữ trạng thái thân thiện, dễ hiểu, có dòng thời gian trực quan; giao diện Nhân viên tối ưu hóa thao tác nghiệp vụ, biểu mẫu nhập liệu có kiểm tra hợp lệ tức thời và thông báo lỗi rõ ràng. | Người dùng |
| NFR-02 | Khả năng đáp ứng | Hệ thống vận hành tương thích hoàn hảo trên các trình duyệt hiện đại (Chrome, Edge, Safari); màn hình Tiếp nhận xe và Kiểm định chất lượng hỗ trợ tối ưu cho máy tính bảng cầm tay tại xưởng. | Người dùng |
| NFR-03 | Bảo mật | Mật khẩu người dùng được mã hóa một chiều an toàn; kiểm soát phân quyền theo vai trò chặt chẽ ở mọi tầng xử lý và giao diện; ẩn tuyệt đối giá vốn và ghi chú nội bộ đối với Khách hàng; phân quyền nghiêm ngặt Báo cáo bảo hành nội bộ (chỉ Quản lý dịch vụ và Quản trị viên). | Kỹ thuật |
| NFR-04 | Toàn vẹn dữ liệu | Đảm bảo tính toàn vẹn giao dịch cho các chuỗi thao tác phức tạp: Duyệt báo giá & Giữ chỗ kho, Xuất/Nhập trả kho phụ tùng, Thanh toán hóa đơn & Hoàn tất tài chính, và Đóng hồ sơ Phiếu công việc. | Kỹ thuật |
| NFR-05 | Khả năng truy vết | Đảm bảo tính liên kết xuyên suốt của chuỗi dữ liệu cốt lõi: Vết lỗi phát hiện → Công việc → Phụ tùng → Kiểm định chất lượng → Báo giá → Hóa đơn → Bàn giao xe → Lịch sử dịch vụ & Bảo hành. | Nghiệp vụ |
| NFR-06 | Hiệu năng hệ thống | Các bảng dữ liệu danh sách hỗ trợ phân trang, tìm kiếm và lọc nhanh; thời gian phản hồi trung bình của các thao tác nghiệp vụ dưới 2,5 giây trong môi trường vận hành chuẩn. | Kỹ thuật |
| NFR-07 | Khả năng bảo trì | Kiến trúc hệ thống được phân chia mô-đun rõ ràng theo từng phân hệ nghiệp vụ (Định danh, Lịch hẹn, Phiếu công việc, Định giá, Kho, Kiểm định, Thanh toán, Bảo hành), tách bạch giữa điều phối, xử lý nghiệp vụ và lưu trữ dữ liệu. | Kỹ thuật |
| NFR-08 | Độ tin cậy & Kiểm thử | Các quy tắc tính giá (không thuế đầu ra, 3 mô hình định giá), cân bằng kho phụ tùng không âm, và các chốt chặn nghiệp vụ (Cổng bàn giao xe, Cổng đóng hồ sơ) được bao phủ bởi bộ kiểm thử tự động. | Kỹ thuật |
| NFR-09 | Khả năng triển khai | Hệ thống có khả năng đóng gói và triển khai linh hoạt trên các môi trường vận hành chuẩn hóa thông qua tập tin cấu hình môi trường tách biệt. | Kỹ thuật |

## 1.3. Quy trình tác nghiệp

Hệ thống quản lý toàn bộ chu trình dịch vụ thông qua **vòng đời 10 trạng thái nghiệp vụ chuẩn hóa** của Phiếu công việc:
**Tiếp nhận (Bản nháp)** → **Đang lập kế hoạch** → **Chờ duyệt báo giá** → **Đã duyệt** → **Đang sửa chữa** → **Chờ thanh toán** → **Đã quyết toán tài chính (Chờ giao xe)** → **Đã bàn giao (Đã xuất xưởng)** → **Đã đóng hồ sơ**
*(Đi kèm trạng thái ngoại lệ **Đã hủy** khi hủy phiếu trước khi xuất kho).*

### 1.3.1. Đặt lịch và Tiếp nhận

Khách hàng truy cập Cổng Khách hàng, lựa chọn phương tiện, dịch vụ mong muốn và thời gian hẹn để tạo lịch hẹn (**Chờ xác nhận**). Nhân viên quầy gọi điện xác nhận lịch hẹn (**Đã xác nhận**). Khi khách đưa xe đến xưởng, nhân viên quầy đánh dấu **Đã đến xưởng**. Đối với khách vãng lai hoặc xe cứu hộ, nhân viên quầy tạo hồ sơ tiếp nhận trực tiếp và đưa xe vào hàng đợi tiếp nhận (**Đang chờ tiếp nhận**).

### 1.3.2. Phiếu công việc và Ghi nhận hiện trạng

Cố vấn dịch vụ tiếp nhận hồ sơ từ hàng đợi và khởi tạo Phiếu công việc ở trạng thái **Tiếp nhận (Bản nháp)**. Cố vấn tiến hành kiểm tra xe ban đầu: ghi số km đồng hồ, đo mức nhiên liệu, ghi nhận phản ánh của khách, kiểm kê tư trang và chụp ảnh hiện trạng ngoại quan xung quanh xe. Khách hàng xem lại biên bản tiếp nhận và xác nhận. Khi đáp ứng đủ điều kiện tiếp nhận (có số km và mức nhiên liệu), Phiếu công việc tự động chuyển sang trạng thái **Đang lập kế hoạch**.

### 1.3.3. Kiểm tra, Đánh dấu hư hỏng và Lập công việc

Xe được đưa lên cầu nâng chẩn đoán. Cố vấn dịch vụ mở giao diện kiểm tra xe trực quan 2D, chọn loại khuyết tật và nhấp trực tiếp lên sơ đồ xe để đánh dấu các điểm hư hỏng, hệ thống tự động tạo các bản ghi vết lỗi đính kèm hình ảnh. Từ đó, Cố vấn lập kế hoạch các công việc sửa chữa theo 3 phương thức: tạo trực tiếp từ vết lỗi phát hiện, thêm từ gói dịch vụ/thủ công, hoặc sử dụng trợ lý AI phân tích vết lỗi để đề xuất danh sách công việc tự động (**UC-34**). Một vết lỗi có thể liên kết nhiều công việc, và các dịch vụ bảo dưỡng/chăm sóc xe có thể tạo công việc trực tiếp mà không bắt buộc gắn vết lỗi.

### 1.3.4. Công việc và Phụ tùng

Cố vấn dịch vụ khai báo các dòng nhân công kèm kỹ thuật viên phụ trách, đồng thời khai báo danh mục phụ tùng/vật tư dự kiến cần dùng cho từng công việc (hỗ trợ danh sách **Trợ lý AI gợi ý phụ tùng** phù hợp với dòng xe và công việc). Hệ thống kiểm tra số lượng tồn kho khả dụng (tồn thực tế trừ đi lượng đang giữ chỗ) để chuẩn bị vật tư.

### 1.3.5. Báo giá và Phê duyệt

Cố vấn dịch vụ khởi tạo Báo giá (**UC-37**), hệ thống tính toán chi phí theo đúng mô hình định giá dịch vụ và áp dụng quy chế **Không thuế đầu ra (0%)**. Cố vấn có thể thực hiện **Cập nhật báo giá (UC-39)** để áp dụng chiết khấu (% hoặc số tiền cụ thể), ghi rõ lý do giảm giá, ghi chú và điều chỉnh các dòng chi phí dự thảo.

Khi báo giá hoàn chỉnh, Cố vấn gửi báo giá cho khách, Phiếu công việc chuyển sang trạng thái **Chờ duyệt báo giá**. Cố vấn hoặc Khách hàng thực hiện **Duyệt báo giá (UC-40)**:
- Nếu khách đồng ý: Hệ thống chuyển trạng thái báo giá sang **Đã duyệt**, **khóa cố định đơn giá**, tự động chuyển toàn bộ phụ tùng trong báo giá sang trạng thái **Đang giữ chỗ** trong kho, và Phiếu công việc chuyển sang **Đã duyệt**.
- Nếu khách từ chối sửa: Cố vấn ghi nhận từ chối (cho phép điều chỉnh lại kế hoạch hoặc thực hiện thủ tục xuất trả xe sớm để khách nhận lại xe).
- Nếu phát hiện sai sót trước khi duyệt: Cố vấn có thể **Hủy báo giá (UC-41)** để xóa bản báo giá chưa duyệt và đưa phiếu công việc quay lại trạng thái **Đang lập kế hoạch**.

### 1.3.6. Thi công sửa chữa

Khi Phiếu công việc đạt trạng thái **Đã duyệt** và phụ tùng đã được giữ chỗ đầy đủ trong kho, Cố vấn dịch vụ kích hoạt lệnh bắt đầu thi công. Hệ thống tự động thực hiện xuất kho phụ tùng từ **Đang giữ chỗ** sang **Đã xuất kho** (trừ tồn thực tế và ghi nhận trên Thẻ kho), đồng thời chuyển Phiếu công việc sang trạng thái **Đang sửa chữa**. Sau khi kỹ thuật viên hoàn tất thao tác sửa chữa, Cố vấn ghi nhận kết quả và số lượng phụ tùng thực tế sử dụng rồi bấm hoàn thành công việc; lượng phụ tùng thừa sẽ tự động được hoàn trả lại kho (**Đã hoàn trả kho**).

### 1.3.7. Kiểm định chất lượng và Sửa lại

Sau khi các công việc thi công xong, Cố vấn hoặc Nhân viên kiểm định chất lượng tiến hành kiểm tra nghiệm thu theo danh mục tiêu chí chuẩn:
- Nếu tất cả tiêu chí đạt: Xác nhận **Đạt**.
- Nếu có hạng mục không đạt: Xác nhận **Không đạt**, hệ thống tự động tạo công việc **Cần sửa lại** để kỹ thuật viên khắc phục. Phiếu công việc vẫn giữ trạng thái **Đang sửa chữa** cho đến khi vòng lặp sửa lại được hoàn tất và kiểm định lại đạt yêu cầu.

### 1.3.8. Hóa đơn và Thanh toán

Khi 100% công việc đã hoàn thành và đạt chuẩn kiểm định chất lượng, Cố vấn dịch vụ gửi yêu cầu thanh toán, Phiếu công việc chuyển sang trạng thái **Chờ thanh toán**.

Nhân viên quầy dịch vụ tiếp nhận yêu cầu, kiểm tra các dòng chi phí đã được duyệt, tạo hóa đơn nháp và phát hành hóa đơn chính thức theo nguyên tắc Không thuế đầu ra ($\text{Tổng thanh toán} = \text{Tổng trước giảm} - \text{Chiết khấu}$). Khách hàng thanh toán qua quầy bằng tiền mặt/thẻ hoặc quét mã VietQR (đối soát giao dịch tự động). Khi số tiền thanh toán đủ 100% (số tiền còn lại bằng 0 đồng), hóa đơn chuyển sang trạng thái **Đã thanh toán**, hệ thống tự động xác nhận hoàn tất tài chính và chuyển Phiếu công việc sang trạng thái **Đã quyết toán tài chính (Chờ giao xe)**.

### 1.3.9. Bàn giao xe và Đóng hồ sơ

Khi Phiếu công việc đạt trạng thái **Đã quyết toán tài chính**, cổng bàn giao xe được mở. Cố vấn dịch vụ (hoặc Nhân viên quầy/Quản trị viên) kiểm tra **Cổng bàn giao xe** (công việc hoàn thành, kiểm định chất lượng đạt, hóa đơn đã thanh toán), tiến hành đối chiếu tư trang, cùng khách hàng ký biên bản bàn giao xe và chuyển trạng thái Phiếu công việc sang **Đã bàn giao (Đã xuất xưởng)** để xe chính thức rời khỏi xưởng.

Ngay sau khi hoàn tất bàn giao xe (theo cơ chế đóng tự động sau bàn giao) hoặc khi **Cố vấn dịch vụ / Quản trị viên** kiểm tra **Cổng đóng hồ sơ** và bấm đóng hồ sơ thủ công, Phiếu công việc chuyển sang trạng thái **Đã đóng hồ sơ**. Dữ liệu hồ sơ bị khóa bất biến vĩnh viễn và tự động đồng bộ vào **Sổ bảo dưỡng điện tử** của phương tiện. *(Quản lý dịch vụ chỉ theo dõi tổng quan và mở xem chi tiết Phiếu công việc ở chế độ chỉ đọc trên Bảng điều hành).*

### 1.3.10. Quy trình Quản lý Bảo hành

Phân hệ Quản lý Bảo hành được thiết kế khép kín nhằm xử lý các trường hợp phương tiện hoặc phụ tùng gặp sự cố sau khi đã xuất xưởng:
1. **Tra cứu & Đặt hẹn bảo hành:** Khách hàng tra cứu thông tin bảo hành của các xe thuộc sở hữu tại màn hình **Bảo hành & Hậu mãi** (**UC-81**), hệ thống hiển thị thống kê tổng quan và danh sách dịch vụ/phụ tùng có thu phí đã hoàn tất kèm thời hạn bảo hành tính theo số tháng kể từ ngày hoàn tất với 2 trạng thái **Còn hạn** hoặc **Quá hạn** (các hạng mục bảo hành miễn phí 0 đồng không tự sinh thêm thời hạn bảo hành mới và phiếu gốc vẫn giữ nguyên trạng thái **Còn hạn** đến hết thời hạn cam kết). Khách hàng chủ động tạo lịch hẹn bảo hành trực tuyến đối với các hạng mục còn hạn (**UC-82**).
2. **Tiếp nhận bảo hành tại quầy:** Khi xe đến xưởng, nhân viên quầy thực hiện tiếp nhận bảo hành (**UC-83**), chọn phiếu dịch vụ gốc có thu phí liên quan (không chọn phiếu bảo hành 0 đồng thuần túy). Hệ thống tự động đối chiếu thời hạn bảo hành (theo tháng) của các hạng mục trong phiếu gốc; nếu có hạng mục còn hạn hợp lệ, hồ sơ được đưa vào hàng đợi tiếp nhận diện bảo hành.
3. **Lập Phiếu công việc & Báo giá bảo hành:** Cố vấn dịch vụ tạo Phiếu công việc bảo hành (**UC-84**) liên kết với phiếu dịch vụ gốc, thẩm định lỗi kỹ thuật, tích chọn cờ bảo hành độc lập cho từng công việc và từng phụ tùng. Hệ thống tự động áp dụng đơn giá 0 VNĐ cho các hạng mục bảo hành (không sinh thêm chu kỳ bảo hành mới), tính giá niêm yết cho các hạng mục làm thêm nếu là phiếu kết hợp bảo hành và dịch vụ tính phí (phần tính phí được cấp thời hạn bảo hành riêng sau khi hoàn tất), lập báo giá và chuyển sang điều phối thi công.
4. **Nghiệm thu chất lượng & Quyết toán hóa đơn 0 đồng:** Sau khi kỹ thuật viên hoàn thành thi công và kiểm định đạt chuẩn, nhân viên quầy lập và phát hành hóa đơn bảo hành 0 VNĐ (**UC-85**). Hệ thống tự động chuyển hóa đơn sang trạng thái **Đã thanh toán** và tự động hoàn tất quyết toán tài chính cho Phiếu công việc mà không yêu cầu bước thu tiền.
5. **Bàn giao xe & Báo cáo quản trị:** Cố vấn bàn giao xe cho khách hàng xuất xưởng (thời hạn bảo hành trên phiếu gốc vẫn tiếp tục chạy đến hết số tháng cam kết ban đầu, không bị kết thúc sớm và không bị lặp vô hạn trên phiếu bảo hành). Định kỳ, Quản lý dịch vụ truy cập Báo cáo bảo hành nội bộ (**UC-86**) để theo dõi tỷ lệ xe bảo hành, tổng chi phí vốn phụ tùng bảo hành xuất kho (tính theo giá vốn bình quân di động), danh sách phụ tùng lỗi lặp lại kèm nhà cung cấp và phân tích theo kỹ thuật viên/nhóm dịch vụ.

# CHƯƠNG 2: MÔ HÌNH HÓA YÊU CẦU

## 2.1. Nhận diện tác nhân và phạm vi chức năng

_Bảng 2-0: Danh sách tác nhân và không gian làm việc tương ứng_

| **Tác nhân** | **Không gian làm việc** | **Phạm vi chức năng cốt lõi** |
| --- | --- | --- |
| Khách vãng lai | Cổng thông tin công khai | Xem trang chủ, danh mục dịch vụ, bảng giá tham khảo, câu hỏi thường gặp; Tương tác Trợ lý AI công khai; Đăng ký tài khoản (xác thực OTP email); Đăng nhập hệ thống. |
| Khách hàng | Cổng Khách hàng | Quản lý hồ sơ cá nhân, phương tiện; Đặt, xem, dời, hủy lịch hẹn; Theo dõi tiến độ sửa chữa; Xem và duyệt báo giá; Xem hóa đơn & thanh toán VietQR; Tra cứu thời hạn bảo hành theo tháng; Đặt lịch bảo hành; Tra cứu Sổ bảo dưỡng điện tử, lịch sử sửa chữa và tải chứng từ PDF; Hỏi đáp Trợ lý AI theo dữ liệu cá nhân. |
| Nhân viên quầy dịch vụ | Không gian Quầy dịch vụ | Quản lý lịch hẹn; Tiếp nhận xe vào xưởng (Đã đến, Vãng lai, Cứu hộ); Quản lý hồ sơ khách hàng và xe; Xem tổng quan phiếu công việc; Lập và phát hành hóa đơn (thương mại và bảo hành 0 đồng); Ghi nhận thanh toán (Tiền mặt, Thẻ thanh toán, VietQR) và xác nhận tài chính; Hỗ trợ bàn giao xe; Tiếp nhận xe bảo hành theo phiếu dịch vụ gốc. |
| Cố vấn dịch vụ | Không gian Cố vấn dịch vụ | Tiếp nhận xe từ hàng đợi; Tạo Phiếu công việc; Ghi nhận tình trạng xe lúc vào xưởng; Quản lý hạng mục dịch vụ; Khám xe 2D và đánh dấu hư hỏng; Lập kế hoạch công việc (từ vết lỗi, thủ công hoặc AI đề xuất), Nhân công, Phụ tùng (kèm AI gợi ý phụ tùng); Quản lý vòng đời Báo giá (Tạo, Cập nhật chiết khấu, Duyệt/Từ chối, Hủy); Điều phối thi công & xuất/trả kho theo công việc; Kiểm định chất lượng; Bàn giao xe xuất xưởng & Đóng hồ sơ Phiếu công việc; Lập Phiếu công việc bảo hành 0 đồng. |
| Quản lý dịch vụ | Không gian Quản lý | Giám sát toàn bộ hoạt động vận hành xưởng (chỉ xem chi tiết Phiếu công việc ở chế độ chỉ đọc); Quản lý danh mục phụ tùng, mã phụ tùng thực tế và nhà cung cấp; Lập/Ghi sổ/Hủy phiếu nhập kho; Tính giá vốn bình quân di động; Theo dõi tồn kho và Thẻ kho; Xem & xuất 5 phân hệ Báo cáo vận hành; Xem báo cáo phân tích bảo hành nội bộ (bảo mật). |
| Quản trị viên | Không gian Quản trị | Quản lý tài khoản người dùng, vai trò & phân quyền động, cấp lại mật khẩu cho nhân viên; Quản lý hồ sơ nhân viên và kỹ năng; Quản lý danh mục dịch vụ và gói dịch vụ; Quản lý loại công việc và đơn giá giờ công; Cấu hình chính sách giá (Gói cố định, Theo kích cỡ xe, Nhân công & Phụ tùng) và quy chế không thuế đầu ra; Quản lý danh mục dùng chung; Cấu hình xưởng, đặt lịch, thông báo, chế độ bảo trì; Giám sát hệ thống & Nhật ký hoạt động. |
| Hệ thống tự động | Tiến trình chạy định kỳ | Chạy các tác vụ tự động: gửi email nhắc hẹn trước 24 giờ (mỗi giờ), đồng bộ trạng thái bảo trì theo thời gian thực (mỗi 30 giây), và dọn dẹp nhật ký hệ thống định kỳ hàng ngày; tự động đóng Phiếu công việc ngay sau bàn giao nếu đủ điều kiện đóng hồ sơ. |

## 2.2. Mô tả chi tiết từng tác nhân

### 2.2.1. Khách vãng lai
Người dùng truy cập vào website của trung tâm thông qua mạng Internet nhưng chưa đăng nhập hoặc chưa có tài khoản. Khách vãng lai có thể tìm hiểu về năng lực dịch vụ, bảng giá tham khảo, chính sách bảo hành và câu hỏi thường gặp, trao đổi với Trợ lý AI công khai, đồng thời có thể thực hiện đăng ký tài khoản mới (xác thực mã OTP qua email) hoặc đăng nhập để chuyển đổi thành vai trò Khách hàng.

### 2.2.2. Khách hàng
Chủ sở hữu phương tiện hoặc người đại diện quản lý xe trực tiếp sử dụng dịch vụ của trung tâm. Khách hàng được cấp quyền truy cập vào Cổng Khách hàng để quản lý xe, đặt lịch hẹn dịch vụ hoặc bảo hành, theo dõi trạng thái xe đang sửa chữa theo thời gian thực, xem và phê duyệt báo giá, tra cứu hóa đơn, tra cứu thời hạn bảo hành theo tháng của dịch vụ/phụ tùng, hỏi đáp Trợ lý AI và tải về các chứng từ điện tử (Biên bản bàn giao xe, Hóa đơn dạng PDF). Hệ thống kiểm soát quyền sở hữu dữ liệu chặt chẽ, ngăn chặn khách hàng xem dữ liệu của người khác hoặc các thông tin giá vốn nội bộ.

### 2.2.3. Nhân viên quầy dịch vụ
Nhân sự phụ trách khu vực tiền sảnh và quầy thu ngân của trung tâm dịch vụ. Nhân viên quầy là đầu mối tiếp nhận lịch hẹn qua điện thoại, tiếp nhận xe khi khách đến xưởng (bao gồm tiếp nhận xe bảo hành đối chiếu theo phiếu dịch vụ gốc), tạo mới và chuẩn hóa dữ liệu khách hàng, phương tiện. Tại giai đoạn thanh toán, nhân viên quầy tiếp nhận yêu cầu thanh toán từ Cố vấn, lập và phát hành hóa đơn chính thức (bao gồm cả hóa đơn 0 đồng cho xe bảo hành) và thu tiền từ khách hàng, giải tỏa tài chính cho phương tiện. Nhân viên quầy không trực tiếp tạo Phiếu công việc chính thức.

### 2.2.4. Cố vấn dịch vụ
Nhân sự giữ vai trò trọng tâm điều phối kỹ thuật và thương mại trong suốt vòng đời của Phiếu công việc. Cố vấn dịch vụ chịu trách nhiệm tiếp nhận xe từ hàng đợi, thực hiện quy trình kiểm tra hiện trạng ban đầu, khám xe và đánh dấu hư hỏng trên sơ đồ 2D, lập kế hoạch chi tiết các hạng mục công việc (hỗ trợ bởi trợ lý AI đề xuất công việc), dự trù nhân công và phụ tùng (kèm gợi ý AI), lập và quản lý báo giá (áp dụng chiết khấu linh hoạt), kích hoạt điều phối thợ thi công (tự động xuất/hoàn kho phụ tùng theo công việc), tiến hành nghiệm thu chất lượng sau sửa chữa, lập phiếu bảo hành 0 đồng, bàn giao xe cho khách hàng xuất xưởng và kiểm tra Cổng đóng hồ sơ để đóng Phiếu công việc.

### 2.2.5. Quản lý dịch vụ
Người chịu trách nhiệm cao nhất về giám sát hiệu quả vận hành, an toàn tồn kho và phân tích báo cáo của toàn xưởng dịch vụ. Quản lý giám sát trạng thái toàn bộ xe trong xưởng qua Bảng điều hành (chỉ xem chi tiết Phiếu công việc ở chế độ chỉ đọc, không trực tiếp thao tác chỉnh sửa hay đóng Phiếu công việc); trực tiếp quản lý kho phụ tùng và nhà cung cấp (danh mục/mã phụ tùng, lập/ghi sổ/hủy phiếu nhập kho có VAT đầu vào, tính giá vốn bình quân di động, theo dõi tồn kho và thẻ kho); đồng thời theo dõi 5 phân hệ Báo cáo vận hành (hỗ trợ xuất tệp) và Báo cáo bảo hành tài chính - kỹ thuật bảo mật của trung tâm.

### 2.2.6. Quản trị viên
Nhân sự phụ trách quản trị hệ thống, cấu hình vận hành và an toàn thông tin. Quản trị viên quản lý danh sách tài khoản người dùng, thiết lập vai trò và phân bổ ma trận quyền hạn động, cấp lại mật khẩu tạm thời cho nhân viên nội bộ, cấu hình toàn bộ các bảng danh mục nền tảng (nhóm dịch vụ, dịch vụ theo 3 mô hình tính giá, loại công việc kỹ thuật, đơn giá giờ công, tiêu chí kiểm định chất lượng và danh mục dùng chung), cấu hình thông tin xưởng, khung giờ đặt lịch, chế độ bảo trì hệ thống, đồng thời theo dõi màn hình Giám sát hệ thống và Nhật ký hoạt động. Quản trị viên có toàn quyền kiểm soát quản trị nhưng không trực tiếp vận hành nghiệp vụ hàng ngày.

### 2.2.7. Hệ thống tự động
Tác nhân hệ thống hoạt động dưới dạng các tiến trình tự động theo lịch biểu. Tác nhân này chịu trách nhiệm tự động hóa các tác vụ lặp lại theo chu kỳ thời gian: quét danh sách lịch hẹn sắp đến hạn trong vòng 24 giờ để gửi thông báo & email nhắc nhở tự động, đồng bộ trạng thái bảo trì hệ thống theo thời gian thực tới màn hình người dùng, và dọn dẹp các bản ghi nhật ký hoạt động quá hạn định kỳ hàng ngày.

## 2.3. Danh sách Use Case baseline

Dưới đây là bảng danh mục chuẩn hóa **91 Use Cases (UC-01 đến UC-91)** thuộc phạm vi của hệ thống, được phân loại mạch lạc theo từng tác nhân và phân hệ chức năng chuyên biệt.

### 2.3.1. Khách vãng lai

_Bảng 2-1: Danh sách Use Case – Khách vãng lai_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-01** | Xem thông tin website | Must | Mọi người dùng kể cả chưa đăng nhập đều có thể xem thông tin công khai: trang chủ giới thiệu, danh mục dịch vụ, bảng giá tham khảo và câu hỏi thường gặp. |
| **UC-02** | Đăng ký tài khoản | Must | Khách vãng lai tự tạo tài khoản mới trên hệ thống bằng cách cung cấp thông tin cá nhân cơ bản (họ tên, email, số điện thoại, mật khẩu) và xác thực OTP. |
| **UC-03** | Đăng nhập | Must | Người dùng đăng nhập vào hệ thống bằng email và mật khẩu để truy cập các chức năng tương ứng với vai trò của mình. |
| **UC-04** | Đăng xuất | Must | Người dùng kết thúc phiên làm việc hiện tại trên hệ thống. Thao tác này áp dụng chung cho tất cả các vai trò. |

### 2.3.2. Khách hàng

_Bảng 2-2: Danh sách Use Case – Khách hàng_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-05** | Khôi phục mật khẩu | Must | Khách hàng quên mật khẩu có thể yêu cầu đặt lại mật khẩu ngay tại trang đăng nhập thông qua mã xác thực OTP gửi về email cá nhân. |
| **UC-06** | Cập nhật hồ sơ cá nhân | Must | Khách hàng xem và cập nhật thông tin cá nhân của mình trong hệ thống, bao gồm họ tên, số điện thoại và địa chỉ liên lạc. |
| **UC-07** | Thêm phương tiện | Must | Khách hàng tạo mới dữ liệu phương tiện vào hệ thống để lưu trữ và quản lý dưới quyền sở hữu của mình. |
| **UC-08** | Xem phương tiện | Must | Khách hàng tra cứu, tìm kiếm và xem chi tiết thông tin của phương tiện đã có trong danh sách sở hữu. |
| **UC-09** | Cập nhật phương tiện | Must | Khách hàng chỉnh sửa và cập nhật lại thông tin của phương tiện hiện có trong hệ thống (biển số, hãng xe, dòng xe, màu xe, năm sản xuất, kích cỡ). |
| **UC-10** | Xóa phương tiện | Must | Khách hàng thực hiện xóa hoặc vô hiệu hóa bản ghi phương tiện khỏi danh sách quản lý khi không còn sở hữu xe. |
| **UC-11** | Đặt lịch hẹn | Must | Khách hàng tạo mới dữ liệu lịch hẹn dịch vụ trực tuyến vào hệ thống, chọn phương tiện, dịch vụ và thời gian mong muốn. |
| **UC-12** | Xem lịch hẹn | Must | Khách hàng tra cứu, tìm kiếm và xem chi tiết trạng thái của các lịch hẹn đã đăng ký với trung tâm. |
| **UC-13** | Dời lịch hẹn | Must | Khách hàng chỉnh sửa và cập nhật lại thời gian hẹn mới khi có sự thay đổi lịch trình cá nhân trước giờ tiếp nhận. |
| **UC-14** | Hủy lịch hẹn | Must | Khách hàng thực hiện hủy bản ghi lịch hẹn trên hệ thống kèm lý do hủy khi không còn nhu cầu mang xe đến xưởng. |
| **UC-15** | Theo dõi tiến độ sửa chữa | Must | Khách hàng xem trạng thái tổng quát của xe đang được xử lý theo thời gian thực: bước thực hiện, tiến độ công việc và ảnh minh chứng. |
| **UC-16** | Xem hóa đơn | Must | Khách hàng xem hóa đơn của phiếu công việc để biết chi tiết từng dòng phí, số tiền cần thanh toán theo chính sách không thuế đầu ra và trạng thái thanh toán. |
| **UC-38** | Xem báo giá | Must | Cố vấn dịch vụ hoặc khách hàng xem chi tiết báo giá đã tạo, bao gồm các hạng mục dịch vụ, nhân công, phụ tùng và tổng chi phí sau chiết khấu. |
| **UC-80** | Xem lịch sử sửa chữa | Must | Khách hàng tra cứu Sổ bảo dưỡng điện tử và toàn bộ lịch sử sửa chữa của các xe thuộc sở hữu; xem chi tiết 4 phần và tải Biên bản bàn giao xe hoặc Hóa đơn dạng PDF. |

### 2.3.3. Nhân viên quầy dịch vụ

_Bảng 2-3: Danh sách Use Case – Nhân viên quầy dịch vụ_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-17** | Đặt lịch hẹn | Must | Nhân viên quầy dịch vụ tạo mới dữ liệu lịch hẹn vào hệ thống để lưu trữ và quản lý thay cho khách hàng liên hệ qua điện thoại. |
| **UC-18** | Xem lịch hẹn | Must | Nhân viên quầy dịch vụ tra cứu, tìm kiếm và xem danh sách lịch hẹn trong ngày để chủ động kế hoạch tiếp đón khách. |
| **UC-19** | Dời lịch hẹn | Must | Nhân viên quầy dịch vụ chỉnh sửa và cập nhật lại thông tin thời gian hẹn theo yêu cầu điều chỉnh của khách hàng. |
| **UC-20** | Hủy lịch hẹn | Must | Nhân viên quầy dịch vụ hủy bản ghi lịch hẹn và ghi nhận lý do hủy khi khách hàng báo hủy hoặc không đến xưởng. |
| **UC-21** | Tiếp nhận xe | Must | Nhân viên quầy đánh dấu khách có hẹn đã đến, hoặc tạo phiếu tiếp nhận cho khách vãng lai / xe cứu hộ đưa vào hàng đợi tiếp nhận. |
| **UC-22** | Thêm hồ sơ khách hàng | Must | Nhân viên quầy dịch vụ tạo mới dữ liệu hồ sơ khách hàng vào hệ thống khi khách lần đầu đến xưởng làm dịch vụ. |
| **UC-23** | Xem hồ sơ khách hàng | Must | Nhân viên quầy tra cứu, tìm kiếm khách hàng theo số điện thoại, email hoặc họ tên để hỗ trợ thông tin nhanh chóng. |
| **UC-24** | Cập nhật hồ sơ khách hàng | Must | Nhân viên quầy dịch vụ chỉnh sửa và cập nhật lại thông tin cá nhân của khách hàng khi có thay đổi liên lạc. |
| **UC-25** | Xóa hồ sơ khách hàng | Must | Nhân viên quầy dịch vụ thực hiện xóa hoặc vô hiệu hóa bản ghi hồ sơ khách hàng không còn hoạt động. |
| **UC-26** | Xem phiếu công việc | Must | Nhân viên quầy tra cứu trạng thái tổng quát của phiếu công việc để giải đáp thắc mắc cho khách hàng hoặc chuẩn bị thanh toán. |
| **UC-27** | Xử lý hóa đơn | Must | Sau khi nhận yêu cầu thanh toán từ Cố vấn, nhân viên quầy kiểm tra dòng phí, lập hóa đơn nháp và phát hành hóa đơn chính thức. |
| **UC-28** | Xử lý thanh toán | Must | Nhân viên quầy ghi nhận khoản thanh toán của khách hàng (tiền mặt/thẻ hoặc mã VietQR); thanh toán đủ tự động xác nhận hoàn tất quyết toán tài chính. |

### 2.3.4. Cố vấn dịch vụ

_Bảng 2-4: Danh sách Use Case – Cố vấn dịch vụ_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-29** | Tạo phiếu công việc | Must | Cố vấn dịch vụ xem danh sách xe trong hàng đợi tiếp nhận và tạo phiếu công việc – hồ sơ trung tâm quản lý toàn bộ quá trình dịch vụ của xe. |
| **UC-30** | Ghi nhận tình trạng xe | Must | Cố vấn ghi nhận tình trạng xe tại thời điểm tiếp nhận: số km đồng hồ, mức nhiên liệu, yêu cầu ban đầu, đồ đạc trên xe và bộ ảnh hiện trạng. |
| **UC-31** | Thêm hạng mục dịch vụ | Must | Cố vấn thêm mới các hạng mục dịch vụ (sửa chữa, bảo dưỡng, chăm sóc xe) vào Phiếu công việc theo thỏa thuận với khách hàng. |
| **UC-32** | Xóa hạng mục dịch vụ | Must | Cố vấn xóa hạng mục dịch vụ khỏi Phiếu công việc khi khách thay đổi ý định và dịch vụ chưa bắt đầu thi công. |
| **UC-33** | Kiểm tra xe | Must | Cố vấn mở giao diện sơ đồ 2D mô phỏng xe, chọn loại dấu hiệu hư hỏng (móp, xước, rỉ sét...) và nhấp vị trí để đánh dấu, ghi nhận vết lỗi kèm ảnh chụp. |
| **UC-34** | Lên kế hoạch công việc | Must | Cố vấn tạo các đầu công việc cần làm: sinh từ mẫu dịch vụ, tạo từ vết lỗi phát hiện được, tạo thủ công hoặc áp dụng đề xuất AI. |
| **UC-35** | Khai báo nhân công | Must | Cố vấn khai báo các dòng nhân công cho từng công việc: chọn loại công việc, số giờ định mức dự kiến và chỉ định kỹ thuật viên phụ trách. |
| **UC-36** | Khai báo phụ tùng | Must | Cố vấn khai báo danh sách phụ tùng và vật tư dự kiến cần dùng cho từng công việc (kèm gợi ý AI), số lượng kế hoạch và tra cứu tồn kho thực tế. |
| **UC-37** | Tạo báo giá | Must | Cố vấn dịch vụ tạo báo giá từ các hạng mục dịch vụ, nhân công và phụ tùng đã lên kế hoạch, áp dụng chính sách không thuế đầu ra. |
| **UC-39** | Cập nhật báo giá | Must | Cố vấn dịch vụ điều chỉnh chiết khấu (tiền mặt hoặc %), lý do giảm giá, ghi chú và cập nhật các dòng chi phí trên báo giá nháp. |
| **UC-40** | Duyệt báo giá | Must | Cố vấn gửi báo giá cho khách và ghi nhận kết quả phê duyệt hoặc từ chối; khi duyệt thành công, hệ thống cố định đơn giá và tự động giữ chỗ kho. |
| **UC-41** | Hủy báo giá | Must | Cố vấn dịch vụ hủy bỏ một báo giá nháp đang chờ nếu phát hiện sai sót trước khi duyệt, đưa phiếu về trạng thái **Đang lập kế hoạch**. |
| **UC-42** | Kiểm định chất lượng | Must | Sau khi kỹ thuật viên hoàn thành các công việc, cố vấn (hoặc kiểm định viên) thực hiện nghiệm thu chất lượng theo danh mục tiêu chí chuẩn: Đạt chuyển thanh toán, Không đạt tạo công việc sửa lại. |
| **UC-43** | Bàn giao xe | Must | Cố vấn (hoặc Quầy dịch vụ/Quản trị viên) kiểm tra điều kiện bàn giao, ký biên bản bàn giao xuất xưởng (hoặc xuất trả xe sớm); hệ thống tự động đóng hồ sơ khi đủ điều kiện hoặc Cố vấn đóng thủ công. |

### 2.3.5. Quản lý dịch vụ

_Bảng 2-5: Danh sách Use Case – Quản lý dịch vụ_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-44** | Theo dõi hoạt động xưởng | Must | Quản lý xem Bảng điều hành (3 chỉ số KPI cốt lõi, biểu đồ doanh thu/cơ cấu lệnh xe, thanh tiến độ 8 giai đoạn, cảnh báo quá hạn) và mở xem chi tiết Phiếu công việc ở chế độ chỉ đọc. |
| **UC-45** | Thêm danh mục phụ tùng | Must | Quản lý dịch vụ tạo mới danh mục phụ tùng vào hệ thống làm dữ liệu phân loại vật tư kho. |
| **UC-46** | Xem danh mục phụ tùng | Must | Quản lý dịch vụ tra cứu, tìm kiếm và xem chi tiết danh mục phụ tùng đã có trong hệ thống. |
| **UC-47** | Cập nhật danh mục phụ tùng | Must | Quản lý dịch vụ chỉnh sửa và cập nhật lại thông tin của danh mục phụ tùng hiện có trong hệ thống. |
| **UC-48** | Xóa danh mục phụ tùng | Must | Quản lý dịch vụ thực hiện xóa hoặc vô hiệu hóa danh mục phụ tùng khỏi hệ thống khi không còn sử dụng. |
| **UC-49** | Thêm phụ tùng | Must | Quản lý tạo mới mã phụ tùng thực tế theo từng hãng xe vào hệ thống để theo dõi tồn kho và định giá bán. |
| **UC-50** | Xem phụ tùng | Must | Quản lý tra cứu, tìm kiếm và xem chi tiết thông số, giá bán niêm yết, số lượng tồn kho thực tế và lịch sử Thẻ kho của các mã phụ tùng. |
| **UC-51** | Cập nhật phụ tùng | Must | Quản lý chỉnh sửa thông tin của mã phụ tùng hiện có (giá bán, mức tồn kho cảnh báo tối thiểu, vị trí lưu kho). |
| **UC-52** | Ngừng kinh doanh phụ tùng | Must | Quản lý thay đổi trạng thái hoạt động của mã phụ tùng (**Ngừng hoạt động** hoặc kích hoạt lại **Đang hoạt động** khi có nguồn cung). |
| **UC-53** | Nhập kho | Must | Quản lý lập/lưu nháp/ghi sổ hoặc hủy phiếu nhập kho từ nhà cung cấp (hỗ trợ VAT đầu vào và cảnh báo giá vốn lớn hơn hoặc bằng giá bán); tự động tính lại giá vốn bình quân di động. |
| **UC-54** | Xem báo cáo vận hành | Must | Quản lý xem và xuất báo cáo (Excel, PDF, CSV, JSON) trên 5 phân hệ: **Tổng quan**, **Tài chính**, **Điều hành xưởng**, **Tồn kho** và **Bảo hành**. |
| **UC-88** | Thêm nhà cung cấp | Must | Quản lý dịch vụ (hoặc Quản trị viên) tạo mới thông tin nhà cung cấp phụ tùng vào hệ thống (mã nhà cung cấp tự sinh hoặc nhập tay, mã số thuế không trùng lặp, người liên hệ, địa chỉ). |
| **UC-89** | Xem nhà cung cấp | Must | Quản lý dịch vụ (hoặc Quản trị viên) tra cứu, tìm kiếm, lọc trạng thái hợp tác và xem thống kê số phiếu nhập, tổng giá trị đã nhập của từng nhà cung cấp. |
| **UC-90** | Cập nhật nhà cung cấp | Must | Quản lý dịch vụ (hoặc Quản trị viên) chỉnh sửa thông tin liên hệ, mã nhà cung cấp, mã số thuế hoặc địa chỉ của nhà cung cấp hiện có. |
| **UC-91** | Xóa nhà cung cấp | Must | Quản lý dịch vụ (hoặc Quản trị viên) xóa vĩnh viễn nhà cung cấp chưa phát sinh phiếu nhập kho hoặc chuyển trạng thái **Ngừng hợp tác** / **Đang hợp tác** để bảo toàn lịch sử đối soát. |

### 2.3.6. Quản trị viên

_Bảng 2-6: Danh sách Use Case – Quản trị viên_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-55** | Thêm tài khoản | Must | Quản trị viên tạo mới tài khoản đăng nhập cho nhân viên nội bộ, thiết lập vai trò và trạng thái kích hoạt. |
| **UC-56** | Xem tài khoản | Must | Quản trị viên tra cứu, tìm kiếm và xem chi tiết thông tin, quyền hạn của các tài khoản người dùng trong hệ thống. |
| **UC-57** | Cập nhật tài khoản | Must | Quản trị viên chỉnh sửa thông tin tài khoản, gán lại vai trò hoặc đặt lại mật khẩu tạm thời cho nhân viên. |
| **UC-58** | Khóa tài khoản | Must | Quản trị viên thực hiện khóa (chấm dứt phiên làm việc) hoặc mở khóa tài khoản người dùng khỏi hệ thống khi nhân viên nghỉ việc; chặn khóa tài khoản Quản trị viên. |
| **UC-59** | Thêm nhân viên | Must | Quản trị viên tạo mới hồ sơ nhân sự kỹ thuật vào hệ thống để quản lý phân công công việc. |
| **UC-60** | Xem nhân viên | Must | Quản trị viên tra cứu, tìm kiếm và xem chi tiết hồ sơ nhân sự, chức danh và nhóm kỹ năng kỹ thuật. |
| **UC-61** | Cập nhật nhân viên | Must | Quản trị viên chỉnh sửa thông tin nhân viên, cập nhật kỹ năng chuyên môn hoặc thông tin công tác. |
| **UC-62** | Vô hiệu hóa nhân viên | Must | Quản trị viên thực hiện vô hiệu hóa hoặc kích hoạt lại hồ sơ nhân viên khỏi hệ thống khi chấm dứt hợp đồng lao động. |
| **UC-63** | Thêm dịch vụ | Must | Quản trị viên tạo mới dịch vụ vào hệ thống, thiết lập mô hình tính giá và quy định nghiệm thu chất lượng. |
| **UC-64** | Xem dịch vụ | Must | Quản trị viên tra cứu, tìm kiếm và xem chi tiết thông tin cấu hình của các dịch vụ trong hệ thống. |
| **UC-65** | Cập nhật dịch vụ | Must | Quản trị viên chỉnh sửa nội dung dịch vụ, điều chỉnh mô hình tính giá hoặc chính sách bảo hành mặc định. |
| **UC-66** | Xóa dịch vụ | Must | Quản trị viên vô hiệu hóa gói dịch vụ không còn cung cấp khỏi hệ thống. |
| **UC-67** | Thêm danh mục dịch vụ | Must | Quản trị viên tạo mới nhóm danh mục dịch vụ (Sửa chữa, Bảo dưỡng, Chăm sóc xe...) để phân loại gói dịch vụ. |
| **UC-68** | Xem danh mục dịch vụ | Must | Quản trị viên tra cứu, xem danh sách các nhóm danh mục dịch vụ hiện có trong hệ thống. |
| **UC-69** | Cập nhật danh mục dịch vụ | Must | Quản trị viên chỉnh sửa tên, mô tả hoặc thứ tự hiển thị của nhóm danh mục dịch vụ. |
| **UC-70** | Xóa danh mục dịch vụ | Must | Quản trị viên vô hiệu hóa nhóm danh mục dịch vụ khi không còn sử dụng. |
| **UC-71** | Thêm loại công việc | Must | Quản trị viên tạo mới loại công việc kỹ thuật (tên loại công việc duy nhất và mô tả) để phục vụ phân loại đầu việc và phân công chuyên môn trong xưởng. |
| **UC-72** | Xem loại công việc | Must | Quản trị viên tra cứu, tìm kiếm và xem danh sách chi tiết các loại công việc kỹ thuật hiện có trong hệ thống. |
| **UC-73** | Cập nhật loại công việc | Must | Quản trị viên chỉnh sửa tên, mô tả hoặc trạng thái hoạt động của loại công việc kỹ thuật. |
| **UC-74** | Xóa loại công việc | Must | Quản trị viên chuyển trạng thái **Ngừng hoạt động** hoặc xóa vĩnh viễn loại công việc kỹ thuật chưa được tham chiếu. |
| **UC-75** | Thêm danh mục dùng chung | Must | Quản trị viên tạo mới các giá trị trong 5 nhóm danh mục dùng chung (đơn vị tính, hãng phụ tùng, lý do hủy hẹn, lý do điều chỉnh kho, điều khoản). |
| **UC-76** | Xem danh mục dùng chung | Must | Quản trị viên tra cứu, lọc theo nhóm và xem chi tiết danh sách các giá trị danh mục dùng chung toàn hệ thống. |
| **UC-77** | Cập nhật danh mục dùng chung | Must | Quản trị viên chỉnh sửa tên, mô tả hoặc trạng thái của các giá trị danh mục dùng chung. |
| **UC-78** | Xóa danh mục dùng chung | Must | Quản trị viên vô hiệu hóa hoặc xóa vĩnh viễn các giá trị danh mục dùng chung chưa phát sinh tham chiếu. |

### 2.3.7. Hệ thống tự động

_Bảng 2-7: Danh sách Use Case – Hệ thống tự động_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-79** | Gửi email nhắc hẹn tự động | Must | Hệ thống tự động kích hoạt tiến trình nền theo chu kỳ định kỳ (mỗi giờ một lần), quét các lịch hẹn sắp diễn ra trong vòng 24 giờ tới và tự động gửi email thông báo nhắc nhở kèm chi tiết thời gian, địa điểm và thông tin xe cho khách hàng. |

### 2.3.8. Phân hệ Quản lý Bảo hành

_Bảng 2-8: Danh sách Use Case – Phân hệ Quản lý Bảo hành_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-81** | Tra cứu thông tin bảo hành | Must | Khách hàng tra cứu danh sách các dịch vụ và phụ tùng có thu phí đã sử dụng trên các phương tiện của mình để kiểm tra thời hạn bảo hành còn hiệu lực (tính theo tháng, 2 trạng thái **Còn hạn** / **Quá hạn**, lọc theo trạng thái/loại hạng mục). |
| **UC-82** | Đặt lịch hẹn bảo hành | Must | Khách hàng chủ động tạo lịch hẹn trực tuyến mang xe đến trung tâm để kiểm tra và khắc phục sự cố bảo hành đối với các dịch vụ hoặc phụ tùng còn trong thời hạn cam kết. |
| **UC-83** | Tiếp nhận bảo hành | Must | Nhân viên quầy dịch vụ tiếp nhận phương tiện mang đến xưởng theo diện bảo hành, đối chiếu điều kiện bảo hành theo tháng với phiếu dịch vụ gốc và chuyển tiếp hồ sơ sang hàng đợi của Cố vấn dịch vụ. |
| **UC-84** | Tạo phiếu công việc bảo hành | Must | Cố vấn dịch vụ lập phiếu công việc chuyên biệt cho xe bảo hành; thẩm định tình trạng xe, gắn cờ bảo hành cho các hạng mục công việc và phụ tùng thay thế để áp dụng chính sách miễn phí 100% (đơn giá 0 đồng), tạo báo giá 0 đồng và chuyển sang điều phối thi công. |
| **UC-85** | Xử lý hóa đơn bảo hành | Must | Nhân viên quầy dịch vụ hoặc thu ngân lập và phát hành hóa đơn 0 đồng cho phiếu công việc bảo hành; hệ thống tự động xác nhận hoàn tất quyết toán tài chính để xe đủ điều kiện làm thủ tục bàn giao xuất xưởng. |
| **UC-86** | Xem báo cáo bảo hành | Must | Quản lý dịch vụ (hoặc Quản trị viên) theo dõi các chỉ số thống kê tài chính và kỹ thuật mật về hoạt động bảo hành: tỷ lệ xe bảo hành trên tổng lượt phục vụ, tổng chi phí vốn phụ tùng bảo hành xuất kho (tính theo giá vốn bình quân di động), danh sách phụ tùng lỗi lặp lại và nhà cung cấp bồi hoàn. |

### 2.3.9. Trợ lý AI Chatbot

_Bảng 2-8b: Danh sách Use Case – Trợ lý AI Chatbot_

| **UC ID** | **Tên Use Case** | **Mức ưu tiên** | **Mô tả tóm tắt** |
| :---: | :--- | :---: | :--- |
| **UC-87** | Tương tác Trợ lý AI Chatbot | Should | Khách vãng lai và Khách hàng trò chuyện trực tiếp theo thời gian thực với Trợ lý AI trên website để được tư vấn triệu chứng xe, tra cứu bảng giá dịch vụ và tiến độ/lịch hẹn/bảo hành cá nhân (đảm bảo bảo mật đúng chủ sở hữu), kèm các nút hành động nhanh. |

## 2.4. Tiêu chí hoàn thành Tiểu luận

_Bảng 2-9: Tiêu chí nghiệm thu hệ thống_

| **ID** | **Tiêu chí nghiệm thu cốt lõi** |
| :---: | :--- |
| **AC-01** | Trình diễn trọn vẹn luồng nghiệp vụ đầu-cuối thông suốt từ Đặt hẹn / Tiếp nhận xe → Khám xe chẩn đoán → Báo giá & Phê duyệt → Thi công & Nghiệm thu chất lượng → Quyết toán hóa đơn không thuế → Bàn giao xe xuất xưởng → Đóng hồ sơ Phiếu công việc. |
| **AC-02** | Khám xe trực quan trên sơ đồ 2D mô phỏng và ghi nhận vết lỗi phát hiện; liên kết đa chiều linh hoạt giữa Vết lỗi và Công việc (một vết lỗi có thể gắn 1 hoặc nhiều công việc, hoặc không gắn công việc nào). |
| **AC-03** | Duy trì tính toàn vẹn của chuỗi truy vết nghiệp vụ Vết lỗi → Công việc → Phụ tùng: Một công việc liên kết được nhiều phụ tùng/vật tư; theo dõi chính xác số lượng dự kiến, số lượng thực dùng, giá vốn và đơn giá bán. |
| **AC-04** | Tính đúng đơn giá theo 3 mô hình định giá dịch vụ (**Gói cố định**, **Theo kích cỡ xe**, **Nhân công & Phụ tùng**), thực thi nghiêm ngặt chính sách không thuế đầu ra bán cho khách hàng ($\text{Tổng thanh toán} = \text{Tổng trước giảm} - \text{Chiết khấu}$), và cố định đơn giá ngay khi báo giá được duyệt. |
| **AC-05** | Nhập kho (bản nháp/ghi sổ/hủy phiếu, hỗ trợ VAT đầu vào) cập nhật chính xác số lượng tồn thực tế và tự động tính lại giá vốn bình quân di động theo giá mua ròng trước VAT; kiểm soát tự động giữ chỗ/xuất/hoàn trả phụ tùng gắn theo công việc khi Cố vấn điều phối Phiếu công việc. |
| **AC-06** | Hoạt động chính xác của các cổng kiểm soát nghiệp vụ: Cổng tiếp nhận, Cổng báo giá, Cổng thi công, Cổng kiểm định chất lượng, Cổng tài chính, Cổng bàn giao xe (chặn xuất xưởng nếu chưa hoàn thành công việc, chưa đạt kiểm định hoặc chưa thanh toán xong), và Cổng đóng hồ sơ (do Cố vấn dịch vụ hoặc tự động đóng ngay sau bàn giao; Quản lý dịch vụ chỉ xem Phiếu công việc ở chế độ chỉ đọc). |
| **AC-07** | Triển khai hoàn chỉnh Phân hệ Quản lý Bảo hành: Tra cứu hạn bảo hành theo tháng (**Còn hạn** / **Quá hạn**), Tiếp nhận bảo hành, Lập phiếu công việc bảo hành 0 đồng, Phát hành hóa đơn 0 đồng và Báo cáo chi phí vốn bảo hành mật. |
| **AC-08** | Cung cấp Sổ bảo dưỡng điện tử 4 phần, tra cứu lịch sử sửa chữa và hỗ trợ trích xuất, tải xuống Biên bản bàn giao xe và Hóa đơn dưới định dạng tệp PDF chuẩn. |
| **AC-09** | Tích hợp thành công các tiến trình chạy định kỳ: gửi email nhắc hẹn trước 24 giờ, đồng bộ trạng thái bảo trì theo thời gian thực và dọn dẹp nhật ký hệ thống hàng ngày, cùng Trợ lý AI tư vấn khách hàng & Gợi ý công việc/phụ tùng. |
| **AC-10** | Hệ thống vượt qua bộ kiểm thử tự động bao phủ các quy tắc trọng yếu: tính giá không thuế đầu ra, liên kết vết lỗi–công việc, tồn kho không âm, phân quyền theo vai trò/chế độ chỉ đọc của Quản lý và cơ chế chốt chặn Bàn giao/Đóng hồ sơ. |

# KẾT LUẬN

Tài liệu này xác lập khung yêu cầu nghiệp vụ và hệ thống nền tảng hoàn chỉnh, thống nhất cho toàn bộ đề tài Nghiên cứu xây dựng Hệ thống Quản lý Trung tâm Dịch vụ Kỹ thuật Ô tô.

Trong phạm vi Tiểu luận chuyên ngành, hệ thống đã hiện thực hóa thành công một giải pháp hoàn chỉnh đầu-cuối, giải quyết triệt để bài toán kết nối dữ liệu liên phòng ban thông qua hồ sơ trung tâm Phiếu công việc và chuỗi truy vết Vết lỗi → Công việc → Phụ tùng → Kiểm định chất lượng → Bàn giao xe. Hệ thống chuẩn hóa cơ chế tài chính với chính sách không thuế đầu ra cốt lõi, tích hợp các chốt chặn kiểm soát vận hành an toàn và mở rộng phân hệ Quản lý Bảo hành khép kín nhằm bảo vệ tối đa quyền lợi khách hàng và kiểm soát chi phí của doanh nghiệp.

Các yêu cầu chức năng mở rộng nâng cao không nằm trong phạm vi hiện tại sẽ tiếp tục được kế thừa, hoàn thiện và phát triển chuyên sâu trong giai đoạn Khóa luận tốt nghiệp tiếp theo.
