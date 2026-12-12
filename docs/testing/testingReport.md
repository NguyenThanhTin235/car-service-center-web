# CÀI ĐẶT VÀ KIỂM THỬ

## 1. Kế hoạch kiểm thử

Kế hoạch kiểm thử được xây dựng nhằm định hướng toàn bộ hoạt động đảm bảo chất lượng cho hệ thống **Quản lý Trung tâm Dịch vụ Ô tô (Car Service Center)** trước khi nghiệm thu và bàn giao. Tài liệu xác định rõ phạm vi kiểm thử theo các yêu cầu chức năng và phi chức năng, các loại kiểm thử áp dụng, cấu hình môi trường thực thi (CI và Staging), tiêu chí bắt đầu – kết thúc, phân công vai trò của từng thành viên và phương án quản lý rủi ro.

### 1.1. Phạm vi kiểm thử

Phạm vi kiểm thử được xác định căn cứ vào tài liệu Đặc tả yêu cầu hệ thống và hồ sơ phân tích nghiệp vụ, bao gồm **22 chức năng cốt lõi** và **09 yêu cầu phi chức năng**.

#### 1.1.1. Phạm vi kiểm thử chức năng cốt lõi (22 chức năng)

Hoạt động kiểm thử chức năng nhằm xác minh tính chính xác của toàn bộ quy trình nghiệp vụ khép kín trên cả Cổng Khách hàng và Cổng Nội bộ, được tổng hợp theo 11 nhóm phân hệ tại Bảng 1.

| STT | Phân hệ nghiệp vụ | Vai trò áp dụng | Nội dung kiểm thử trọng tâm |
| :---: | :--- | :--- | :--- |
| 1 | Cổng thông tin công khai | Khách vãng lai | Xem trang chủ, danh mục dịch vụ đang hoạt động, bảng giá tham khảo, quy trình dịch vụ và câu hỏi thường gặp không yêu cầu đăng nhập. |
| 2 | Xác thực và quản lý tài khoản | Tất cả vai trò | Đăng ký tài khoản kèm xác thực mã OTP qua email, đăng nhập phân quyền theo vai trò, khóa tạm thời khi nhập sai mật khẩu nhiều lần, cập nhật hồ sơ cá nhân, đổi hoặc khôi phục mật khẩu qua OTP và màn hình chế độ bảo trì. |
| 3 | Hồ sơ khách hàng, phương tiện và sổ bảo dưỡng | Khách hàng, Nhân viên quầy | Quản lý hồ sơ khách hàng và phương tiện, kiểm tra trùng biển số/số điện thoại, kiểm soát quyền sở hữu dữ liệu, tìm kiếm và xuất tệp Excel tại quầy, tra cứu Sổ bảo dưỡng điện tử và tải chứng từ PDF. |
| 4 | Đặt lịch hẹn, tiếp nhận xe và nhắc hẹn tự động | Khách hàng, Nhân viên quầy, Hệ thống | Đặt, xác nhận, dời hoặc hủy lịch hẹn trực tuyến và tại quầy; kiểm soát khung giờ làm việc và chống đặt trùng; tiếp nhận xe (đặt trước, vãng lai, cứu hộ) vào hàng đợi; tiến trình nền tự động gửi email nhắc hẹn trước 24 giờ. |
| 5 | Trợ lý AI Chatbot hỗ trợ trực tuyến | Khách vãng lai, Khách hàng | Tư vấn triệu chứng xe, bảng giá tham khảo và quy trình dịch vụ; tra cứu thông tin cá nhân hóa theo ngữ cảnh tài khoản đang đăng nhập và hỗ trợ đặt lịch nhanh. |
| 6 | Phiếu công việc, khám xe 2D, lập kế hoạch và báo giá | Cố vấn dịch vụ, Khách hàng | Khởi tạo phiếu công việc, ghi nhận hiện trạng tiếp nhận xe, khám xe đánh dấu hư hỏng trên sơ đồ 2D, lập kế hoạch công việc và khai báo nhân công/phụ tùng (thủ công hoặc AI gợi ý), định giá theo 3 mô hình (gói cố định, theo cỡ xe, công và phụ tùng) với chính sách thuế 0%, lập/chiết khấu/duyệt/từ chối/hủy báo giá và đóng băng đơn giá sau khi duyệt. |
| 7 | Thi công, kiểm định chất lượng và bàn giao xe | Cố vấn dịch vụ, Quản lý dịch vụ | Bắt đầu thi công sau khi duyệt báo giá, xuất kho và nhập trả phụ tùng theo công việc, nghiệm thu chất lượng (Đạt chuyển sang yêu cầu thanh toán; Không đạt tự động tạo công việc sửa lại), kiểm tra điều kiện cổng bàn giao xe, lập biên bản xuất xưởng và đóng hồ sơ vĩnh viễn. |
| 8 | Hóa đơn và thanh toán | Nhân viên quầy, Khách hàng | Lập hóa đơn nháp đối soát thực dùng theo chính sách thuế 0%, áp dụng chiết khấu hợp lệ, phát hành hóa đơn chính thức, ghi nhận thanh toán (tiền mặt, thẻ POS, chuyển khoản VietQR, thanh toán từng phần), hủy hóa đơn chưa thanh toán và xuất bản in PDF. |
| 9 | Quản lý bảo hành sau sửa chữa | Khách hàng, Nhân viên quầy, Cố vấn dịch vụ | Tra cứu thời hạn bảo hành tính theo tháng (Còn hạn / Quá hạn), đặt lịch và tiếp nhận bảo hành đối chiếu phiếu dịch vụ gốc, xử lý phiếu/hóa đơn bảo hành 0 đồng hoặc kết hợp dịch vụ tính phí. |
| 10 | Quản lý kho phụ tùng, điều hành xưởng và báo cáo | Quản lý dịch vụ | Quản lý danh mục phụ tùng, mã phụ tùng theo hãng và nhà cung cấp; lập phiếu nhập kho (lưu nháp, ghi sổ, hủy phiếu) tính giá vốn bình quân di động, theo dõi thẻ kho, điều chỉnh kiểm kê, bảng điều hành xưởng và báo cáo vận hành tổng hợp kèm xuất Excel. |
| 11 | Quản trị hệ thống và dữ liệu danh mục chủ | Quản trị viên | Quản lý tài khoản người dùng, phân quyền theo vai trò và hồ sơ nhân viên; quản lý danh mục dùng chung, nhóm dịch vụ, dịch vụ, loại công việc, tiêu chí kiểm định chất lượng; cấu hình đặt lịch, chế độ bảo trì, nhật ký hệ thống và bảng tổng quan Quản trị. |

_Bảng 1. Phạm vi kiểm thử 22 chức năng cốt lõi của hệ thống_

#### 1.1.2. Phạm vi kiểm thử yêu cầu phi chức năng (09 yêu cầu phi chức năng)

Các yêu cầu phi chức năng được xác định và kiểm chứng bám sát theo danh mục yêu cầu chất lượng hệ thống (Bảng 2).

| STT | Yêu cầu phi chức năng | Nội dung kiểm chứng |
| :---: | :--- | :--- |
| 1 | Tính tiện dụng (Usability) | Giao diện Cổng Khách hàng sử dụng ngôn ngữ trạng thái thân thiện, dễ hiểu, có dòng thời gian trực quan; giao diện nhân viên tối ưu hóa thao tác nghiệp vụ; biểu mẫu nhập liệu có kiểm tra hợp lệ tức thời và thông báo lỗi rõ ràng. |
| 2 | Khả năng đáp ứng (Responsive) | Hệ thống vận hành tương thích trên các trình duyệt hiện đại (Chrome, Edge, Safari); màn hình tiếp nhận xe và nghiệm thu chất lượng hiển thị tối ưu cho máy tính bảng (Tablet) cầm tay tại xưởng. |
| 3 | Bảo mật (Security) | Mật khẩu người dùng được băm bằng thuật toán bcrypt; phân quyền theo vai trò (RBAC) chặt chẽ ở cả tầng API và giao diện; ẩn tuyệt đối giá vốn và ghi chú nội bộ đối với Khách hàng; cô lập dữ liệu cá nhân giữa các tài khoản khách hàng. |
| 4 | Toàn vẹn dữ liệu (Data Integrity) | Sử dụng giao dịch cơ sở dữ liệu (Database Transaction) cho các chuỗi thao tác phức tạp gồm: duyệt báo giá và giữ chỗ kho, xuất/nhập trả kho phụ tùng, thanh toán hóa đơn và xác nhận tài chính, và đóng hồ sơ phiếu công việc. |
| 5 | Khả năng truy vết (Traceability) | Đảm bảo tính liên kết xuyên suốt của chuỗi dữ liệu cốt lõi: Phát hiện hư hỏng → Công việc → Phụ tùng → Kiểm định chất lượng → Báo giá → Hóa đơn → Bàn giao xe → Lịch sử dịch vụ và Bảo hành. |
| 6 | Hiệu năng hệ thống (Performance) | Các bảng dữ liệu danh sách hỗ trợ phân trang, tìm kiếm và lọc theo chỉ mục; thời gian phản hồi trung bình của các API thao tác nghiệp vụ đạt dưới 2,5 giây trong môi trường thử nghiệm. |
| 7 | Khả năng bảo trì (Maintainability) | Mã nguồn được tổ chức theo kiến trúc phân tách rõ ràng theo từng phân hệ nghiệp vụ; tách bạch giữa tầng điều khiển (Controller), tầng xử lý nghiệp vụ (Service) và tầng truy cập dữ liệu (Repository/Prisma). |
| 8 | Độ tin cậy & Kiểm thử (Reliability) | Các quy tắc tính giá (chính sách thuế 0%, 3 mô hình định giá), cân bằng tồn kho phụ tùng không âm và các cổng kiểm soát logic (cổng bàn giao xe, cổng đóng hồ sơ) được bao phủ bởi các bài kiểm thử tự động. |
| 9 | Khả năng triển khai (Deployability) | Hệ thống có khả năng đóng gói và triển khai thông qua container Docker hoặc môi trường Node.js/MySQL chuẩn hóa, cấu hình linh hoạt qua biến môi trường. |

_Bảng 2. Phạm vi kiểm thử 09 yêu cầu phi chức năng_

#### 1.1.3. Các hạng mục ngoài phạm vi kiểm thử

Trong giới hạn của đề tài Tiểu luận chuyên ngành, các nội dung sau không thuộc phạm vi kiểm thử:
- Ứng dụng di động nguyên bản (iOS/Android).
- Thiết bị phần cứng đọc cổng OBD-II/GPS thời gian thực.
- Kiểm thử hiệu năng chịu tải quy mô lớn (Load / Stress Testing).
- Kiểm thử bảo mật xâm nhập chuyên sâu (Penetration Testing).
- Giao dịch tài chính thật trên cổng thanh toán thương mại chính thức (chỉ kiểm thử qua môi trường giả lập / SePay Sandbox).

---

### 1.2. Loại kiểm thử

Dự án áp dụng chuẩn 4 loại kiểm thử theo các tầng kiểm thử phần mềm:

1. **Unit test (Kiểm thử đơn vị):** Kiểm thử độc lập các hàm xử lý nghiệp vụ thuần túy phía máy chủ bằng Vitest (tính giá dịch vụ, giá vốn bình quân di động, xác thực và băm mật khẩu, tạo mã OTP, kiểm duyệt gợi ý AI, xét điều kiện bảo hành theo tháng), các hàm xử lý dữ liệu phía giao diện bằng Node Test Runner và cấu trúc hạ tầng AWS CDK bằng Vitest.
2. **Integration test (Kiểm thử tích hợp):** Kết hợp các phân hệ phía máy chủ bằng Vitest và Supertest để kiểm thử tính toàn vẹn của các RESTful API, xác thực JWT, phân quyền theo vai trò và máy trạng thái phiếu công việc/báo giá/hóa đơn.
3. **System test (Kiểm thử hệ thống):** Kiểm thử toàn bộ hệ thống sau khi tích hợp theo chuỗi nghiệp vụ đầu–cuối Đặt lịch → Tiếp nhận → Khám xe → Báo giá → Thi công → Nghiệm thu QC → Thanh toán → Bàn giao xe → Đóng hồ sơ và Bảo hành (bao gồm kiểm thử tự động trình duyệt Playwright và kiểm thử chức năng thủ công trên Staging).
4. **Usability test (Kiểm thử tính khả dụng):** Xác minh mức độ dễ sử dụng, thông báo lỗi/phản hồi rõ ràng trên biểu mẫu và khả năng hiển thị đáp ứng trên các trình duyệt, đặc biệt đối với màn hình sử dụng trên máy tính bảng tại xưởng.

---

### 1.3. Môi trường kiểm thử

Hệ thống được kiểm thử trên hai môi trường chính đang được dự án triển khai vận hành thực tế là **Môi trường Tích hợp liên tục (CI)** và **Môi trường Tiền sản xuất (Staging)** (Bảng 3).

| Thành phần | Môi trường Tích hợp liên tục (CI) | Môi trường Tiền sản xuất (Staging) |
| --- | --- | --- |
| **Nền tảng & Cơ chế kích hoạt** | GitHub Actions, chạy tự động khi có Pull Request vào nhánh `develop` hoặc `main` (hoặc kích hoạt thủ công). | Triển khai tự động trên hạ tầng AWS khi cập nhật mã nguồn vào nhánh `develop`, có hỗ trợ khôi phục phiên bản cũ (Rollback). |
| **Hạ tầng & Runtime** | Máy ảo `ubuntu-latest`; sử dụng Node.js 20 cho Backend và Node.js 22 cho Frontend cùng hạ tầng AWS CDK. | Máy chủ Amazon EC2 `t3.small` (Amazon Linux 2023, ổ đĩa 30GB GP3); 3 container ứng dụng (Backend, Cổng Khách hàng, Cổng Nội bộ) lưu trên Amazon ECR, vận hành qua Docker Compose sau Nginx Reverse Proxy (HTTPS). |
| **Cơ sở dữ liệu & Bộ nhớ đệm** | Cô lập hoàn toàn trong môi trường kiểm thử: giả lập tầng truy cập dữ liệu (Prisma Client) và Redis trong bộ nhớ, không phụ thuộc CSDL thật hay mạng ngoài. | Amazon RDS MySQL 8.4 (`db.t4g.micro`, cơ sở dữ liệu `car_service_center`), Redis container (`redis:7-alpine`) và Amazon S3 lưu tệp/sao lưu; biến cấu hình quản lý qua AWS SSM. |
| **Quy trình / Điểm truy cập** | Thực thi 4 chặng tự động: (1) Build Backend & Frontend → (2) Kiểm tra tĩnh (lược đồ CSDL, kiểu dữ liệu TypeScript, chuẩn mã nguồn ESLint) → (3) Chạy kiểm thử tự động (Backend Unit/Integration, Frontend Unit, AWS CDK) → (4) Quét bảo mật (npm audit, Trivy, Gitleaks). | - Cổng Khách hàng: `https://staging.carservice.id.vn`<br>- Cổng Nội bộ: `https://staging-ops.carservice.id.vn`<br>- Backend API & kiểm tra sức khỏe: `https://staging-api.carservice.id.vn/health`<br>- Kiểm tra tự động sau triển khai qua HTTPS và Socket.IO smoke test. |
| **Mục đích sử dụng** | Kiểm soát chất lượng mã nguồn, chạy kiểm thử đơn vị/tích hợp/hạ tầng tự động và ngăn lỗi hồi quy trước khi hợp nhất mã nguồn. | Kiểm thử chức năng thủ công, kiểm thử hệ thống đầu–cuối trên dữ liệu MySQL/Redis thực tế, kiểm tra tính khả dụng và nghiệm thu trước khi đưa lên nhánh `main`. |

_Bảng 3. Cấu hình môi trường kiểm thử CI và Staging thực tế của dự án_

---

### 1.4. Tiêu chí bắt đầu và tiêu chí kết thúc

#### 1.4.1. Tiêu chí bắt đầu (Entry Criteria)

Quá trình kiểm thử chính thức được bắt đầu khi thỏa mãn toàn bộ các điều kiện sau:
- Tài liệu Đặc tả yêu cầu, kịch bản nghiệp vụ, bộ tiêu chí chấp nhận và danh mục kịch bản kiểm thử thủ công/tự động đã được xác định và rà soát thống nhất.
- Mã nguồn trên nhánh kiểm thử đã vượt qua chặng Build và kiểm tra phân tích tĩnh trên môi trường CI.
- Môi trường Staging đã được triển khai thành công từ nhánh `develop`; cổng kiểm tra sức khỏe hệ thống phản hồi trạng thái hoạt động ổn định; cơ sở dữ liệu MySQL RDS đã cập nhật lược đồ mới nhất và nạp đủ dữ liệu mẫu phục vụ kiểm thử.
- Hai thành viên đã thống nhất phân công vai trò và có đầy đủ tài khoản phân quyền truy cập các phân hệ trên Staging.

#### 1.4.2. Tiêu chí kết thúc (Exit Criteria)

Chu kỳ kiểm thử được xác nhận hoàn tất và đủ điều kiện nghiệm thu khi đáp ứng đầy đủ các điều kiện sau:
- Hoàn thành thực thi **100%** bộ kịch bản kiểm thử thủ công trong phạm vi kế hoạch và toàn bộ các bộ kiểm thử tự động (Unit test, Integration test, System test E2E và kiểm thử hạ tầng).
- **100%** bài kiểm thử tự động trên CI đạt trạng thái Thành công (Pass), không còn lỗi biên dịch, lỗi kiểu dữ liệu hay cảnh báo rò rỉ thông tin mật nghiêm trọng.
- Tỷ lệ đạt (Pass) của bộ kịch bản kiểm thử chức năng thủ công đạt từ **95% trở lên**; **không còn lỗi mức Nghiêm trọng / Ngăn chặn (Critical / Blocker)** làm gián đoạn luồng nghiệp vụ cốt lõi hoặc gây sai lệch số liệu tài chính, tồn kho và chốt chặn bàn giao xe.
- Toàn bộ **22 chức năng cốt lõi** và **09 yêu cầu phi chức năng** đều được kiểm chứng và ánh xạ đầy đủ trong bảng truy vết kiểm thử.
- Hoàn thiện báo cáo kết quả kiểm thử, thống kê danh sách lỗi tồn đọng (nếu có) và đánh giá độ phủ kiểm thử.

---

### 1.5. Vai trò của từng thành viên

Dự án có **02 thành viên** cùng phối hợp đảm bảo chất lượng hệ thống với sự phân công trách nhiệm rõ ràng giữa mảng kiểm thử thủ công/nghiệp vụ và mảng kiểm thử tự động/hạ tầng (Bảng 4).

| STT | Họ và tên | Vai trò kiểm thử | Trách nhiệm chính |
| :---: | :--- | :--- | :--- |
| 1 | **Trác Ngọc Đăng Khoa** | **Test Lead, Phụ trách Dữ liệu mẫu, Kiểm thử Chức năng Nghiệp vụ & Kiểm thử Thủ công** | - Lập kế hoạch kiểm thử, quản lý tiến độ, rà soát bộ tiêu chí chấp nhận và bảng truy vết kiểm thử.<br>- Chuẩn bị dữ liệu mẫu (Seed Data) bao phủ các trạng thái nghiệp vụ phức tạp phục vụ kiểm thử.<br>- Thiết kế, chuẩn hóa và thực thi toàn bộ kịch bản kiểm thử thủ công (System test & Usability test) trên môi trường Staging theo 9 phân hệ nghiệp vụ.<br>- Ghi nhận lỗi, theo dõi tiến độ khắc phục, thực hiện kiểm thử lại (Re-test), đánh giá tiêu chí kết thúc và tổng hợp báo cáo kết quả kiểm thử. |
| 2 | **Nguyễn Thành Tin** | **Phụ trách Kiểm thử Tự động & Hạ tầng (CI/CD, Staging)** | - Xây dựng, duy trì và vận hành toàn bộ bộ kiểm thử tự động đa tầng (Backend Unit & Integration bằng Vitest/Supertest, Frontend Unit bằng Node Test Runner, E2E bằng Playwright và kiểm thử hạ tầng AWS CDK).<br>- Thực hiện kiểm thử hộp trắng cho các đơn vị xử lý logic nghiệp vụ trọng tâm.<br>- Thiết lập, vận hành và giám sát môi trường CI (GitHub Actions) cùng môi trường Staging trên AWS (EC2, RDS MySQL, Redis, Docker Compose, Nginx, Amazon ECR, SSM), đảm bảo hệ thống triển khai ổn định để phục vụ kiểm thử. |

_Bảng 4. Phân công vai trò kiểm thử của từng thành viên_

---

### 1.6. Rủi ro và các vấn đề

| STT | Rủi ro | Biện pháp giảm thiểu |
| :---: | :--- | :--- |
| 1 | Nhân lực nhóm chỉ có 02 thành viên trong khi số lượng phân hệ và kịch bản nghiệp vụ lớn, dễ gây quá tải khi kiểm thử cuối kỳ. | Tự động hóa các phần logic tính toán, API và kiểm tra tĩnh trên CI để giảm tải kiểm thử hồi quy; phân chia lịch kiểm thử thủ công cuốn chiếu theo từng phân hệ ngay khi tính năng lên Staging. |
| 2 | Thay đổi yêu cầu hoặc chỉnh sửa mã nguồn vào giai đoạn cuối làm sai lệch kịch bản thủ công và làm lỗi bộ kiểm thử tự động. | Chốt sớm phạm vi chức năng; chạy kiểm thử tự động trên CI sau mỗi Pull Request để phát hiện sớm sai lệch và cập nhật đồng bộ kịch bản kiểm thử tương ứng. |
| 3 | Thiếu dữ liệu mẫu trên Staging cho các kịch bản có nhiều trạng thái trung gian phức tạp (bảo hành quá hạn, phiếu chờ kiểm định, nợ hóa đơn từng phần). | Chuẩn bị sẵn kịch bản khởi tạo dữ liệu mẫu đầy đủ tài khoản theo vai trò, danh mục phụ tùng, phương tiện và các phiếu ở nhiều trạng thái khác nhau trước mỗi đợt kiểm thử. |
| 4 | Các phân hệ tài chính (thuế 0%, chiết khấu), kho (giá vốn bình quân di động) và bảo hành có nhiều điều kiện ràng buộc phức tạp, dễ sai lệch số liệu. | Kết hợp kiểm thử tự động (Unit test và Integration test) cho toàn bộ công thức tính toán và cổng kiểm soát trạng thái cùng kiểm thử thủ công chi tiết trên Staging. |
| 5 | Máy chủ Staging dùng chung cấu hình `t3.small` có giới hạn bộ nhớ (2 GB RAM) nên có thể chậm nếu chạy kiểm thử E2E nặng song song với thao tác thủ công. | Chạy Playwright E2E tuần tự hoặc cô lập bằng giả lập API khi phát triển, và điều phối thời điểm chạy kiểm thử nghiệm thu hợp lý trên Staging. |

_Bảng 5. Nhận diện rủi ro và kế hoạch giảm thiểu_

---

## 2. Kết quả thực thi Automated Test (2026-12-12)

| Suite | Kết quả xác minh |
| :--- | :--- |
| Backend Unit + Integration | 780/782 pass (`npm test`; 61/62 file pass, 2 ca pre-existing fail tại `inventory-management.spec.ts` `AT-UT-317`, `AT-UT-318`) |
| Frontend Unit | 42/42 pass (Customer 30, Internal 12) |
| AWS CDK Infra | 6/6 pass (`npm test`) |
| Playwright E2E | 98/98 pass ở lần chạy T4 |
| Test IDs và traceability | 79 file, 913 khai báo `AT-*` duy nhất (gồm `706` ca Nghiệp vụ / Truy vết và `207` ca Hàm phụ / Coverage); 91/91 (`100%`) UC/NFR có cả Automated và Manual TC (`345` TC trong `manual/Test_Cases_V2.xlsx`) |

Coverage Frontend Unit được đo lại ngày `2026-12-12` bằng Node V8 coverage (`customer-web`: `67.01%` Lines; `internal-web`: `84.11%` Lines). Backend coverage giữ nguyên baseline `2026-12-10` do môi trường chưa cài `@vitest/coverage-v8`. Chi tiết tại [`COVERAGE_REPORT_TEMPLATE.md`](./COVERAGE_REPORT_TEMPLATE.md).

## 3. Quy trình kiểm thử

Quy trình kiểm thử của nhóm được thực hiện tuần tự qua 6 bước chuẩn:

1. **Phân tích yêu cầu (Requirement Analysis):** Nghiên cứu tài liệu Đặc tả yêu cầu hệ thống, hồ sơ nghiệp vụ, sơ đồ chuyển đổi trạng thái phiếu công việc và các quy tắc nghiệp vụ để xác định phạm vi **22 chức năng cốt lõi** cùng **09 yêu cầu phi chức năng**.
2. **Lập kế hoạch kiểm thử (Test Planning):** Xác định phạm vi, chuẩn 4 loại kiểm thử áp dụng, cấu hình môi trường CI/Staging, tiêu chí bắt đầu – kết thúc, phân công vai trò của 2 thành viên và đánh giá rủi ro.
3. **Thiết kế kịch bản kiểm thử (Test Case Development):** Rà soát bộ tiêu chí chấp nhận; biên soạn danh mục kịch bản kiểm thử thủ công theo 9 phân hệ; xây dựng bộ kiểm thử tự động (Unit, Integration, System E2E) và lập bảng truy vết giữa nghiệp vụ, tiêu chí chấp nhận và kịch bản kiểm thử.
4. **Thiết lập môi trường kiểm thử (Test Environment Setup):** Kiểm tra hoạt động của quy trình tự động trên môi trường CI; triển khai bản dựng mới nhất từ nhánh `develop` lên môi trường Staging, kiểm tra tình trạng máy chủ API, Cổng Khách hàng, Cổng Nội bộ, kết nối MySQL RDS/Redis và nạp dữ liệu mẫu.
5. **Thực hiện kiểm thử (Test Execution):** Thành viên phụ trách tự động hóa chạy và giám sát bộ kiểm thử trên CI/E2E; thành viên phụ trách kiểm thử thủ công thực thi kịch bản trên môi trường Staging, đối chiếu kết quả thực tế với kết quả mong đợi, ghi nhận lỗi phát sinh, thực hiện kiểm thử lại (Re-test) và kiểm thử hồi quy sau khi khắc phục.
6. **Đóng chu trình kiểm thử (Test Cycle Closure):** Tổng hợp kết quả thực thi kiểm thử thủ công và tự động, đối chiếu **Tiêu chí kết thúc (Exit Criteria)**, hoàn thiện báo cáo kết quả kiểm thử và rút ra bài học kinh nghiệm.
