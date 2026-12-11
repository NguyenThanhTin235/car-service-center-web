# KẾ HOẠCH KIỂM THỬ (TEST PLAN)
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ (CAR SERVICE CENTER)

> **Phiên bản tài liệu:** 1.1  
> **Ngày lập:** 2026-11-10  
> **Cập nhật lần cuối:** 2026-12-11  
> **Trạng thái:** Đã cập nhật khớp đặc tả và mã nguồn hiện tại

---

## MỤC LỤC

1. [Giới thiệu (Introduction)](#1-giới-thiệu-introduction)
   - [1.1 Mục tiêu (Objectives)](#11-mục-tiêu-objectives)
   - [1.2 Thành viên nhóm (Team Members)](#12-thành-viên-nhóm-team-members)
2. [Phạm vi kiểm thử (Scope)](#2-phạm-vi-kiểm-thử-scope)
3. [Giả định và Rủi ro (Assumptions / Risks)](#3-giả-định-và-rủi-ro-assumptions--risks)
   - [3.1 Giả định (Assumptions)](#31-giả-định-assumptions)
   - [3.2 Rủi ro (Risks)](#32-rủi-ro-risks)
4. [Phương pháp Kiểm thử (Test Approach)](#4-phương-pháp-kiểm-thử-test-approach)
   - [4.1 Kiểm thử Thủ công (Manual Testing)](#41-kiểm-thử-thủ-công-manual-testing)
   - [4.2 Kiểm thử Hộp trắng (White-box Testing)](#42-kiểm-thử-hộp-trắng-white-box-testing)
   - [4.3 Kiểm thử Tự động (Automated Testing)](#43-kiểm-thử-tự-động-automated-testing)
5. [Môi trường Kiểm thử (Test Environment)](#5-môi-trường-kiểm-thử-test-environment)
6. [Mốc thời gian và Sản phẩm bàn giao (Milestones / Deliverables)](#6-mốc-thời-gian-và-sản-phẩm-bàn-giao-milestones--deliverables)
   - [6.1 Lịch trình Kiểm thử (Test Schedule)](#61-lịch-trình-kiểm-thử-test-schedule)
   - [6.2 Sản phẩm bàn giao (Deliverables)](#62-sản-phẩm-bàn-giao-deliverables)

---

## 1. GIỚI THIỆU (INTRODUCTION)

### 1.1 Mục tiêu (Objectives)

Dự án **"Hệ thống Quản lý Trung tâm Dịch vụ Ô tô" (Car Service Center)** xây dựng nền tảng phần mềm nhằm số hóa toàn bộ quy trình vận hành tại một trung tâm bảo dưỡng và sửa chữa ô tô. Hệ thống gồm hai cổng giao diện độc lập:

- **Cổng Khách hàng (Customer Web):** Cho phép khách hàng tra cứu thông tin dịch vụ, quản lý phương tiện, đặt lịch hẹn, phê duyệt báo giá, theo dõi tiến độ sửa chữa, tra cứu hóa đơn, sổ bảo hành, sổ bảo dưỡng điện tử và tương tác Trợ lý AI Chatbot trực tuyến.
- **Cổng Nội bộ (Internal Web):** Phục vụ các vai trò nhân sự nội bộ (Nhân viên quầy, Cố vấn dịch vụ, Quản lý dịch vụ, Quản trị viên) điều hành toàn bộ quy trình từ tiếp nhận xe đến bàn giao và đóng hồ sơ, quản lý kho phụ tùng, bảo hành và thống kê báo cáo.

Hệ thống sử dụng **Node.js + Express + Prisma + MySQL** (kèm **Redis** cache) ở phía máy chủ và **Next.js** ở phía giao diện. Hệ thống kiểm thử tự động được xây dựng bằng Vitest kết hợp Supertest (cho kiểm thử đơn vị và tích hợp backend), Node Test Runner (cho kiểm thử đơn vị frontend), Vitest (cho kiểm thử hạ tầng AWS CDK) và Playwright (cho kiểm thử E2E trên trình duyệt), đồng thời tích hợp vào quy trình CI/CD với GitHub Actions.

**Đội ngũ kiểm thử chịu trách nhiệm xác minh hệ thống đáp ứng toàn bộ phạm vi đặc tả gồm 86 Use Case nền tảng trong `Requirement v3.md` cùng `UC-87` (Trợ lý AI Chatbot) trong `UseCase V2.md` (tổng 87 Use Case: `UC-01` đến `UC-87`)**, trải rộng trên 7 tác nhân, bao phủ khép kín vòng đời dịch vụ từ Đặt lịch → Tiếp nhận → Khám xe → Báo giá → Thi công → Kiểm định chất lượng (QC) → Thanh toán → Bàn giao xe → Đóng hồ sơ → Bảo hành sau sửa chữa.

**Mục tiêu trọng tâm** là đảm bảo các luồng nghiệp vụ cốt lõi hoạt động chính xác, kiểm soát chặt chẽ dữ liệu tài chính và tồn kho, không phát sinh lỗi hồi quy, đồng thời thỏa mãn 10 tiêu chí nghiệm thu đề tài (AC-01 đến AC-10):

| Mã TC | Tiêu chí nghiệm thu |
| :---: | :--- |
| **AC-01** | Luồng E2E trọn vẹn: Đặt lịch / Tiếp nhận → Khám xe → Báo giá → Thi công → QC → Quyết toán hóa đơn Zero-Tax → Bàn giao xe → Đóng hồ sơ hoạt động thông suốt. |
| **AC-02** | Khám xe trực quan trên sơ đồ 2D tạo Hạng mục phát hiện (`Finding`); liên kết chính xác giữa `Finding` → Công việc (`Job`) → Phụ tùng/Vật tư (`Part/Material`). |
| **AC-03** | Kiểm soát tồn kho khả dụng: giữ chỗ kho khi duyệt báo giá, không cho phép xuất kho vượt số lượng hiện có (`On-hand ≥ 0`). |
| **AC-04** | Tính toán chính xác theo 3 mô hình định giá (Gói cố định, Theo cỡ xe, Công & Phụ tùng), áp dụng chính sách thuế 0% ($GrandTotal = Subtotal - Discount$) và đóng băng đơn giá khi duyệt báo giá. |
| **AC-05** | Nhập kho (bản nháp / ghi sổ / hủy phiếu) tính đúng giá vốn bình quân di động; xuất và hoàn trả phụ tùng gắn theo từng công việc. |
| **AC-06** | Các điều kiện kiểm soát quy trình (kiểm tra tiếp nhận, báo giá, thi công, kiểm tra chất lượng, thanh toán, bàn giao xe và đóng hồ sơ) hoạt động chính xác. |
| **AC-07** | Phân hệ Bảo hành hoàn chỉnh: tra cứu hạn theo tháng (**Còn hạn** / **Quá hạn**), tiếp nhận bảo hành theo phiếu gốc, phiếu/hóa đơn bảo hành 0đ hoặc kết hợp dịch vụ tính phí và báo cáo chi phí vốn bảo hành mật. |
| **AC-08** | Cung cấp Sổ bảo dưỡng điện tử 4 phần, lịch sử sửa chữa và xuất tải tệp PDF Biên bản bàn giao xe, Hóa đơn dịch vụ. |
| **AC-09** | Tiến trình nền tự động quét lịch hẹn định kỳ mỗi giờ và gửi email nhắc hẹn trước 24 giờ (`UC-79`), kèm Trợ lý AI Chatbot hỗ trợ Khách vãng lai và Khách hàng (`UC-87`). |
| **AC-10** | Bộ kiểm thử tự động (Unit, Integration, Frontend Unit, AWS CDK Infra và Playwright E2E) bao phủ các logic trọng yếu, chạy độc lập và không phát sinh chi phí bên ngoài. |

---

### 1.2 Thành viên nhóm (Team Members)

| **Họ và tên** | **MSSV** | **Vai trò** |
| :--- | :---: | :--- |
| [Tên thành viên 1] | [MSSV] | Developer / Tester |
| [Tên thành viên 2] | [MSSV] | Developer / Tester |
| [Tên thành viên 3] | [MSSV] | Developer / Tester |
| [Tên thành viên 4] | [MSSV] | Developer / Tester |
| [Tên thành viên 5] | [MSSV] | Developer / Tester |

> **Ghi chú:** Điền đầy đủ họ tên và MSSV của từng thành viên trong nhóm vào bảng trên.

---

## 2. PHẠM VI KIỂM THỬ (SCOPE)

Phạm vi kiểm thử bao gồm toàn bộ các chức năng nghiệp vụ được đặc tả trong tài liệu yêu cầu (`Requirement v3.md`) và tài liệu Use Case (`UseCase V2.md`), trải rộng trên **7 tác nhân** và phân hệ mở rộng từ **UC-01 đến UC-87**:

**Khách vãng lai (Guest) – UC-01 đến UC-03, UC-87:**
- Xem trang chủ, danh sách dịch vụ, bảng giá tham khảo, quy trình 8 bước và câu hỏi thường gặp (FAQ).
- Tìm kiếm thông tin dịch vụ và tương tác Trợ lý AI Chatbot tư vấn triệu chứng, bảng giá (`UC-87`).
- Đăng ký tài khoản mới và xác thực OTP qua email.

**Khách hàng (Customer) – UC-04 đến UC-16, UC-80 đến UC-82, UC-87:**
- Đăng nhập, quản lý hồ sơ cá nhân, đổi mật khẩu và khôi phục mật khẩu qua OTP.
- Quản lý phương tiện cá nhân (thêm, sửa, vô hiệu hóa/kích hoạt lại, kiểm tra trùng biển số), xem Sổ bảo dưỡng điện tử 4 phần và tải chứng từ PDF Hóa đơn / Biên bản giao xe (`UC-80`).
- Đặt lịch hẹn dịch vụ, đặt lịch bảo hành, dời lịch hoặc hủy lịch hẹn trực tuyến.
- Theo dõi tiến độ sửa chữa xe theo thời gian thực.
- Xem, phê duyệt hoặc từ chối báo giá sửa chữa.
- Tra cứu lịch sử hóa đơn dịch vụ, theo dõi thời hạn bảo hành theo tháng (**Còn hạn** / **Quá hạn**) của từng hạng mục đã thực hiện và hỏi đáp Trợ lý AI Chatbot theo ngữ cảnh cá nhân (`UC-87`).

**Nhân viên quầy / Lễ tân (Front Desk Staff) – UC-17 đến UC-28, UC-83, UC-85:**
- Quản lý lịch hẹn toàn xưởng (lọc, xác nhận, dời, hủy, tạo lịch hẹn dịch vụ tại quầy).
- Tiếp nhận xe tại quầy (khách hẹn trước, khách vãng lai, xe cứu hộ) và đưa vào hàng đợi tiếp nhận.
- Tiếp nhận xe bảo hành: chọn phiếu sửa chữa gốc có thu phí đã hoàn tất, kiểm tra thời hạn bảo hành theo tháng và đưa vào hàng đợi tiếp nhận diện bảo hành (`UC-83`).
- Tạo mới, cập nhật, vô hiệu hóa/khôi phục và xuất Excel hồ sơ khách hàng và phương tiện ngay tại quầy.
- Lập hóa đơn nháp, áp dụng chiết khấu hợp lệ, phát hành hóa đơn (bao gồm hóa đơn bảo hành 0 đồng tự động quyết toán `UC-85`) và xử lý thanh toán tiền mặt, thẻ POS hoặc chuyển khoản VietQR (SePay).

**Cố vấn dịch vụ (Service Advisor – SA) – UC-29 đến UC-43, UC-84:**
- Khởi tạo phiếu công việc (Work Order) từ phiếu tiếp nhận, kể cả phiếu bảo hành.
- Thực hiện check-in ghi nhận hiện trạng xe, khám xe và đánh dấu hạng mục phát hiện hư hỏng trên sơ đồ 2D.
- Lập kế hoạch công việc (thủ công, từ gói dịch vụ, từ vết lỗi 2D, qua nút AI đề xuất toàn phiếu / theo từng hạng mục, và gợi ý phụ tùng cho công việc) và phân công kỹ thuật viên.
- Lập báo giá chi tiết (gồm báo giá bổ sung, chiết khấu %/VNĐ, hủy báo giá nháp và phiếu bảo hành 0đ hoặc kết hợp dịch vụ tính phí gắn cờ độc lập từng công việc/phụ tùng `UC-84`), gửi khách hàng phê duyệt.
- Giám sát tiến độ thi công, tự động xuất kho và nhập trả phụ tùng thừa theo từng công việc.
- Kiểm định chất lượng sau sửa chữa (Đạt / Lỗi cần làm lại), gửi yêu cầu lập hóa đơn và thực hiện bàn giao xe xuất xưởng khi đủ điều kiện.

**Quản lý dịch vụ (Service Manager) – UC-44 đến UC-54, UC-86:**
- Quản lý danh mục phụ tùng, mã phụ tùng thực tế (kèm số tháng bảo hành) và danh sách nhà cung cấp.
- Lập phiếu nhập kho (lưu bản nháp, xác nhận ghi sổ chính thức, hủy phiếu đã ghi sổ) tính giá vốn bình quân di động và cảnh báo biên lợi nhuận âm; kiểm kê điều chỉnh tồn kho, theo dõi thẻ kho và cảnh báo tồn tối thiểu.
- Kiểm tra điều kiện đóng hồ sơ và thực hiện đóng hồ sơ phiếu công việc vĩnh viễn (**Đã đóng**).
- Theo dõi bảng điều hành xưởng, cảnh báo công việc trễ định mức SLA và xem 5 mục báo cáo vận hành (`Tổng quan`, `Tài chính`, `Điều hành xưởng`, `Tồn kho` hỗ trợ xuất Excel, và `Bảo hành` nội bộ bảo mật `UC-86`).

**Quản trị viên (Administrator) – UC-55 đến UC-78:**
- Quản lý tài khoản, vai trò & ma trận phân quyền RBAC và hồ sơ nhân viên (tạo mới, liên kết tài khoản, gán vai trò, khóa/mở khóa, cấp lại mật khẩu tạm).
- Quản lý dữ liệu chủ: danh mục hệ thống dùng chung, nhóm dịch vụ, dịch vụ (theo 3 chế độ giá và thời hạn bảo hành), loại công việc và mẫu tiêu chí kiểm định QC.
- Thiết lập khung giờ đặt lịch, cấu hình xưởng & chế độ bảo trì hệ thống, theo dõi nhật ký kiểm toán và xem Bảng tổng quan quản trị (`5 thẻ chỉ số`, phân bổ vai trò IAM).

**Hệ thống tự động (System) – UC-79:**
- Tự động quét lịch hẹn hợp lệ định kỳ mỗi giờ và gửi email nhắc lịch trước 24 giờ (`UC-79`), kèm tiến trình nền bảo trì lịch và lưu trữ nhật ký hệ thống.

**Ngoài phạm vi kiểm thử:**
Vì đây là đồ án môn học với giới hạn về thời gian và hạ tầng triển khai, các hạng mục sau không nằm trong phạm vi kiểm thử:
- Ứng dụng di động (Mobile App).
- Tích hợp cổng thanh toán trực tuyến trên môi trường thực tế (Production Payment Gateway).
- Kiểm thử hiệu năng chịu tải quy mô lớn (Load/Stress Testing).
- Kiểm thử bảo mật xâm nhập chuyên sâu (Penetration Testing).

---

## 3. GIẢ ĐỊNH VÀ RỦI RO (ASSUMPTIONS / RISKS)

### 3.1 Giả định (Assumptions)

- Toàn bộ mã nguồn backend và frontend có thể cài đặt và chạy ổn định trên môi trường cục bộ (`localhost`) của các thành viên.
- Cơ sở dữ liệu MySQL (cục bộ hoặc Docker) có thể khởi tạo schema qua Prisma Migrate và nạp dữ liệu mẫu (seed) trước khi thực thi kiểm thử.
- Phạm vi **87 Use Case (UC-01 đến UC-87)** đã được chốt từ tài liệu đặc tả trước khi bước vào thiết kế test case và kiểm thử chính thức.
- Các thành viên trong nhóm có quyền truy cập đầy đủ vào cả Cổng Khách hàng (cổng 3000) và Cổng Nội bộ (cổng 3001).
- Các dịch vụ phụ thuộc bên ngoài (lưu trữ ảnh Cloudinary/S3, gửi email Nodemailer, mô hình AI Gemini, cổng thanh toán SePay) được giả lập (mock) trong bộ kiểm thử tự động để đảm bảo chạy độc lập.
- Máy tính của thành viên đã cài đặt Node.js LTS, Python 3.x và trình duyệt Chrome/Chromium để vận hành cả kiểm thử thủ công lẫn tự động.

---

### 3.2 Rủi ro (Risks)

| **#** | **Rủi ro (Risk)** | **Mức độ** | **Dấu hiệu nhận biết (Trigger)** | **Kế hoạch giảm thiểu (Mitigation Plan)** |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Mở rộng phạm vi (Scope Creep):** Phát sinh thêm yêu cầu mới ngoài đặc tả ban đầu trong giai đoạn lập trình. | **Cao** | Chậm tiến độ hoàn thiện chức năng và thiếu hụt thời gian kiểm thử. | Chốt chặt phạm vi theo tài liệu đặc tả; mọi bổ sung cần được thống nhất trong nhóm trước khi thiết kế kịch bản kiểm thử tương ứng. |
| **2** | **Thay đổi nghiệp vụ vào giai đoạn cuối:** Sửa đổi logic hoặc giao diện khi test case đã viết xong làm sai lệch kịch bản và hỏng bộ test tự động. | **Cao** | Bộ kiểm thử tự động báo lỗi hàng loạt hoặc các bước thao tác trong kịch bản thủ công không còn khớp giao diện. | Hạn chế thay đổi đặc tả ở giai đoạn cuối; cập nhật đồng bộ tài liệu và test case ngay khi có chỉnh sửa, kết hợp chạy kiểm thử hồi quy qua CI/CD. |
| **3** | **Thiếu dữ liệu kiểm thử tiền điều kiện:** Dữ liệu mẫu trong CSDL không đủ bao phủ các trạng thái trung gian của phiếu công việc, hóa đơn hoặc bảo hành. | **Trung bình** | Tester bị tắc ở bước tiền điều kiện, không thực thi được các kịch bản chuyển trạng thái hoặc quá hạn bảo hành. | Thiết kế bộ dữ liệu mẫu (`seed.ts`, `seed-massive.ts`) đầy đủ tài khoản theo từng vai trò, phương tiện, tồn kho và các phiếu ở nhiều trạng thái khác nhau. |
| **4** | **Trễ tiến độ lập trình:** Một số module hoàn thành muộn làm dồn khối lượng kiểm thử về cuối kỳ. | **Trung bình** | Các chức năng chưa sẵn sàng theo lịch trình dự kiến. | Phân bổ thời gian dự phòng hợp lý; áp dụng kiểm thử chéo ngay khi từng chức năng hoàn tất thay vì chờ đợi toàn bộ hệ thống. |
| **5** | **Sai lệch tại các phân hệ tài chính và bảo hành:** Các luồng tính tiền, Moving WAC, cổng bàn giao xe và bảo hành có nhiều điều kiện ràng buộc phức tạp. | **Trung bình** | Sai lệch tổng tiền, âm kho, vượt chốt chặn bàn giao xe hoặc tính sai hạn bảo hành. | Thiết kế bộ test case chuyên biệt cho luồng Hóa đơn/Thanh toán và Bảo hành; kết hợp viết unit test và integration test cho các hàm tính toán, xét thời hạn bảo hành theo tháng và cổng bàn giao xe. |

---

## 4. PHƯƠNG PHÁP KIỂM THỬ (TEST APPROACH)

Dự án được triển khai theo quy trình tuần tự có kiểm soát: phân tích yêu cầu, xây dựng chức năng theo từng phân hệ và tiến hành kiểm thử tổng thể trên cả hai cổng giao diện. Các thành viên trong nhóm thực hiện **kiểm thử chéo (Cross-testing)** đối với các module do thành viên khác phát triển để đảm bảo tính khách quan.

Chiến lược kiểm thử kết hợp 3 phương pháp bổ trợ lẫn nhau:

---

### 4.1 Kiểm thử Thủ công (Manual Testing)

Áp dụng kiểm thử hộp đen (Black-box Testing) mô phỏng thao tác của người dùng cuối trên cả hai cổng giao diện.

**Quy trình thực hiện dự kiến:**
1. Thành viên đóng vai trò từng tác nhân thực tế (Khách vãng lai, Khách hàng, Nhân viên quầy, Cố vấn dịch vụ, Quản lý dịch vụ, Quản trị viên) và thao tác trực tiếp trên trình duyệt.
2. Áp dụng các kỹ thuật thiết kế dữ liệu và kịch bản kiểm thử gồm:
   - **Phân vùng tương đương (Equivalence Partitioning):** Chia miền giá trị đầu vào thành các lớp hợp lệ và không hợp lệ để giảm trùng lặp.
   - **Phân tích giá trị biên (Boundary Value Analysis):** Kiểm tra tại các ngưỡng giới hạn (tồn kho = 0, chiết khấu bằng tổng tiền, ngày hết hạn bảo hành theo tháng).
   - **Chuyển đổi trạng thái (State Transition Testing):** Kiểm tra toàn bộ chuyển tiếp trạng thái của Lịch hẹn, Phiếu tiếp nhận, Phiếu công việc, Báo giá, Hóa đơn và Trạng thái bảo hành (**Còn hạn** / **Quá hạn**).
   - **Bảng quyết định (Decision Table Testing):** Kiểm tra các tổ hợp điều kiện đồng thời (như điều kiện bàn giao xe tại Release Gate hay quy tắc gắn cờ bảo hành độc lập cho công việc và phụ tùng).
   - **Kiểm thử theo Use Case (Use Case Testing):** Ánh xạ trực tiếp từ luồng chính và luồng ngoại lệ của tài liệu Use Case sang các bước kiểm thử.
3. Đối chiếu kết quả thực tế với kết quả mong đợi, ghi nhận trạng thái và lỗi phát sinh vào bảng theo dõi kiểm thử.

**Định hướng phân chia các phân hệ thiết kế kịch bản kiểm thử thủ công:**

Dựa trên danh mục Use Case và luồng nghiệp vụ chính, bộ test case thủ công được quy hoạch thành **9 phân hệ** (tương ứng 9 sheet chi tiết trong tài liệu Excel và 9 tệp Markdown trong `docs/testing/manual/`):

| **STT** | **Phân hệ / Sheet thực tế** | **Phạm vi nghiệp vụ** | **Dải Use Case** |
| :---: | :--- | :--- | :--- |
| 1 | `TC_Auth` | Đăng ký, xác thực OTP, đăng nhập đa vai trò, khóa tạm thời khi sai mật khẩu, đăng xuất, quên mật khẩu và màn hình chế độ bảo trì | UC-02 đến UC-06 |
| 2 | `TC_Profile` | Hồ sơ cá nhân, quản lý phương tiện (biển số, cỡ xe), hỏi đáp Trợ lý AI Chatbot và tạo/tra cứu/xuất Excel/cập nhật/khôi phục hồ sơ khách hàng tại quầy | UC-06 đến UC-10, UC-22 đến UC-25, UC-80, UC-87 |
| 3 | `TC_Admin` | Tài khoản & phân quyền RBAC, hồ sơ nhân viên, danh mục & dịch vụ (kèm bảo hành), loại công việc, danh mục chung, thiết lập đặt lịch, cấu hình bảo trì và nhật ký hệ thống | UC-55 đến UC-78 |
| 4 | `TC_Appointment_Intake` | Xem dịch vụ công khai, đặt/dời/hủy lịch hẹn trực tuyến & tại quầy, ràng buộc khung giờ/ngày nghỉ/công suất, tiếp nhận xe (hẹn trước, vãng lai, cứu hộ), hàng đợi và chuyển giao Cố vấn | UC-01, UC-11 đến UC-14, UC-17 đến UC-21, UC-79 |
| 5 | `TC_Advisor_WorkOrder` | Khởi tạo phiếu công việc, check-in, khám xe 2D, lập kế hoạch và AI gợi ý việc/phụ tùng, báo giá (tạo, chiết khấu, duyệt/từ chối 3 hướng, hủy), thi công & hoàn kho, kiểm tra chất lượng, đề nghị hóa đơn, bàn giao xe & sổ bảo dưỡng | UC-29 đến UC-43, UC-80 |
| 6 | `TC_Manager_Process` | Danh mục & mã phụ tùng (SKU), nhà cung cấp, lưu nháp/ghi sổ/hủy phiếu nhập kho tính Moving WAC, giữ chỗ/xuất/hoàn kho, cảnh báo tồn, thẻ kho, kiểm kê, điều hành xưởng và đóng hồ sơ vĩnh viễn (Closure Gate) | UC-44 đến UC-53 |
| 7 | `TC_Warranty` | Tra cứu hạn bảo hành theo tháng (**Còn hạn** / **Quá hạn**), đặt lịch & tiếp nhận bảo hành theo phiếu gốc, lập phiếu & báo giá 0đ (kèm phiếu kết hợp dịch vụ tính phí), cảnh báo kho, nghiệm thu, hóa đơn 0đ tự quyết toán và chính sách không gia hạn chu kỳ bảo hành miễn phí | UC-81 đến UC-86 |
| 8 | `TC_Billing_Invoice_Process` | Hàng đợi thu ngân, lập hóa đơn nháp đối soát thực dùng, chiết khấu quầy, phát hành chính thức, thanh toán tiền mặt/thẻ POS/VietQR, thanh toán từng phần, hủy hóa đơn và tải PDF | UC-16, UC-26 đến UC-28 |
| 9 | `TC_Dashboard_Report` | Bảng tổng quan của 5 vai trò (Khách hàng, Lễ tân, Cố vấn, Quản lý, Quản trị viên), lọc biểu đồ không chồng chéo và khớp phân trang, cột Hoàn tất, 5 mục Báo cáo vận hành và tải Excel tồn kho | UC-44, UC-54, UC-86 |

---

### 4.2 Kiểm thử Hộp trắng (White-box Testing)

Bên cạnh kiểm thử hộp đen, nhóm dự kiến áp dụng **Kiểm thử Hộp trắng** cho các hàm xử lý logic nghiệp vụ phức tạp tại tầng dịch vụ (Service/Utility Layer) của backend. Với quy mô nhóm 5 thành viên, tối thiểu **10 đơn vị mã nguồn** sẽ được lựa chọn phân tích sâu.

**Các đơn vị nghiệp vụ trọng tâm dự kiến phân tích:**

| **#** | **Đơn vị / Nhóm xử lý** | **Mô tả nghiệp vụ** | **Lý do lựa chọn** |
| :---: | :--- | :--- | :--- |
| 1 | Tính tổng tiền công lao động | Tính chi phí nhân công theo đơn giá và định mức giờ công | Nhiều nhánh điều kiện theo chế độ giá và kích cỡ xe |
| 2 | Tính tổng tiền phụ tùng | Tổng hợp tiền phụ tùng theo số lượng thực dùng và đơn giá | Kiểm tra ràng buộc số lượng, đơn giá không âm |
| 3 | Tính chiết khấu và tổng thanh toán | Áp dụng chiết khấu, chính sách thuế 0% và tính tổng hóa đơn | Ràng buộc biên: chiết khấu không vượt subtotal, tổng ≥ 0 |
| 4 | Kiểm tra chuyển trạng thái phiếu công việc | Xác thực điều kiện chuyển đổi giữa các trạng thái Work Order | Máy trạng thái nhiều nhánh hợp lệ và ngoại lệ |
| 5 | Kiểm tra cổng bàn giao xe (Release Gate) | Xác minh đồng thời điều kiện hoàn thành việc, đạt QC và thanh toán | Tổ hợp nhiều điều kiện quyết định phức tạp |
| 6 | Tính lại giá vốn bình quân di động (Moving WAC) | Cập nhật giá vốn sau mỗi lần nhập kho mới | Công thức tài chính nhạy cảm với trường hợp tồn bằng 0 hoặc nhập mới |
| 7 | Kiểm tra tồn kho khả dụng | Xác định khả năng xuất kho và chặn xuất âm kho | Nhiều điều kiện biên giữa tồn thực tế, giữ chỗ và số xuất |
| 8 | Lọc và chuẩn hóa gợi ý công việc AI | Loại trùng lặp, chuẩn hóa dữ liệu và fallback loại công việc | Nhiều vòng lặp, nhánh xử lý chuỗi và giá trị mặc định |
| 9 | Phê duyệt báo giá và tạo snapshot | Cập nhật trạng thái báo giá, đóng băng đơn giá và kích hoạt thi công | Điều kiện tiên quyết chặt chẽ và nhiều tác vụ cập nhật liên quan |
| 10 | Xét điều kiện bảo hành theo tháng | Đánh giá trạng thái bảo hành (**Còn hạn**, **Quá hạn**) theo loại hình định giá và quy tắc bảo hành 1 lần duy nhất | Nhiều nhánh rẽ theo `pricing_type`, ngày hết hạn và lịch sử bảo hành của phiếu gốc |

**Quy trình thực hiện cho mỗi đơn vị mã nguồn:**
1. **Xây dựng đồ thị dòng điều khiển (Control Flow Graph – CFG):** Biểu diễn các nút và nhánh điều khiển trong hàm.
2. **Tính độ phức tạp Cyclomatic $V(G)$:** Xác định số đường thi hành tuyến tính độc lập cần kiểm thử.
3. **Thiết kế ca kiểm thử theo đường cơ sở:** Đảm bảo mỗi đường thi hành độc lập được bao phủ bởi ít nhất một ca kiểm thử.
4. **Xây dựng đồ thị dòng dữ liệu (Data Flow Graph – DFG):** Theo dõi các điểm định nghĩa (`def`) và sử dụng (`use`) của các biến chính.
5. **Kiểm thử các cặp `def-use`:** Thiết kế dữ liệu kiểm thử nhằm xác minh tính đúng đắn của biến qua các nhánh thực thi.

---

### 4.3 Kiểm thử Tự động (Automated Testing)

**Trạng thái kiểm chứng lần tái cấu trúc (2026-12-11):** 80 file test, 926 khai báo test có ID duy nhất và 941 lần thực thi sau khi mở rộng test dạng `.each(...)`. Lần chạy ghi nhận Backend 797/797, Frontend Unit 40/40, Infra 6/6 và Playwright 98/98; tổng 941/941 pass. Ma trận truy vết và danh mục được đồng bộ bằng `node .agents/scripts/sync-test-docs.mjs --write`; kiểm tra bằng `--check`. Các lệnh này chỉ kiểm tra/tạo tài liệu và không cài package.

Tên test bắt đầu bằng `[AT-<LAYER>-NNN][UC-XX]` hoặc `[AT-<LAYER>-NNN][NFR-SYS]`. Các layer hiện dùng: `UT`, `API`, `FE-CUST`, `FE-INT`, `INFRA`, `E2E`. Mỗi test phải ánh xạ tới nghiệp vụ/nền tảng có căn cứ; không gán UC chỉ để lấp ma trận.

Hệ thống kiểm thử tự động được thiết kế theo **mô hình Kim tự tháp Kiểm thử 3 tầng (Test Pyramid)** nhằm cân bằng giữa tốc độ phản hồi nhanh ở tầng dưới và độ bao phủ trải nghiệm người dùng ở tầng trên:

```mermaid
flowchart TD
    subgraph Pyramid ["KIẾN TRÚC KIM TỰ THÁP KIỂM THỬ TỰ ĐỘNG"]
        E2E["Tầng 3: System / E2E Testing – Playwright (Chromium)\nKiểm thử tự động trên trình duyệt cho Customer Web & Internal Web,\nbao gồm luồng nghiệp vụ chính và hiển thị đáp ứng (responsive)"]
        INT["Tầng 2: Integration Testing – Vitest + Supertest\nKiểm thử các RESTful API endpoints, xác thực JWT, phân quyền RBAC\nvà tính toàn vẹn quy trình nghiệp vụ"]
        UNIT["Tầng 1: Unit Testing – Vitest & Node Test Runner\nKiểm thử độc lập logic nghiệp vụ tầng Service/Utility\nvà các hàm xử lý dữ liệu phía giao diện"]
    end
    UNIT --> INT --> E2E
```

**Danh mục các nhóm nghiệp vụ trọng tâm dự kiến tự động hóa:**

| **Nhóm nghiệp vụ** | **Mục tiêu kiểm thử tự động** | **Tầng áp dụng** |
| :--- | :--- | :--- |
| Xác thực & Phân quyền | Băm mật khẩu, JWT, OTP, khóa đăng nhập sai, ranh giới RBAC và chặn truy cập chéo cổng | Unit, Integration, E2E |
| Lịch hẹn & Tiếp nhận xe | Đặt/dời/hủy lịch, chặn đặt trùng hoặc quá khứ, tiếp nhận hẹn trước/vãng lai/cứu hộ và nhắc hẹn tự động | Unit, Integration, E2E |
| Phiếu công việc, Khám xe & Bàn giao | Máy trạng thái phiếu công việc, kiểm tra check-in 2D, điều kiện bắt đầu thi công, QC Đạt/Không đạt và Release Gate | Unit, Integration, E2E |
| Báo giá & Động cơ tính giá | Ba chế độ tính giá, chính sách thuế 0%, đóng băng snapshot khi duyệt, tạo phiên bản báo giá bổ sung | Unit, Integration |
| Kho phụ tùng & Moving WAC | Tính giá vốn bình quân di động, kiểm tra tồn khả dụng, chặn xuất âm kho và truy vết thẻ kho | Unit, E2E |
| Hóa đơn & Thanh toán | Tạo hóa đơn từ báo giá, giới hạn chiết khấu, thanh toán quầy/SePay, kiểm tra quyền sở hữu hóa đơn | Unit, Integration, E2E |
| Quản lý Bảo hành | Xét hạn bảo hành theo tháng (**Còn hạn** / **Quá hạn**), đặt lịch và tiếp nhận bảo hành, phiếu/hóa đơn 0đ và báo cáo bảo hành | Unit, E2E |
| AI Job Planner & Trợ lý AI Chatbot | Kiểm duyệt kết quả RAG, chống trùng công việc, cơ chế failover/circuit breaker, rate limit, SSE streaming và bảo vệ prompt/anti-IDOR | Unit, Integration, E2E |
| Quản trị, Danh mục & Dashboard | Quản lý tài khoản nhân sự, danh mục chủ (dịch vụ, loại việc, danh mục chung), chỉ số Dashboard đa vai trò, Báo cáo vận hành v2 và giao diện responsive | Unit, Integration, E2E |
| Hạ tầng triển khai (Infrastructure) | Kiểm thử cấu trúc stack AWS CDK trong thư mục `infra/` | Unit (Vitest) |

**Công cụ điều phối thực thi kiểm thử (`scripts/test_runner.py`):**

Dự án chuẩn bị sẵn kịch bản điều phối cho phép chạy toàn bộ hoặc từng tầng kiểm thử riêng lẻ:

```powershell
# Chạy toàn bộ bộ kiểm thử tự động
python scripts/test_runner.py --all

# Chạy toàn bộ kiểm thử Backend (Unit + Integration)
python scripts/test_runner.py --backend

# Chạy riêng Unit Tests của Backend hoặc Frontend
python scripts/test_runner.py --unit
python scripts/test_runner.py --frontend-unit

# Chạy riêng Integration Tests của Backend
python scripts/test_runner.py --integration

# Chạy riêng kiểm thử hạ tầng AWS CDK
python scripts/test_runner.py --infra

# Chạy kiểm thử E2E bằng Playwright (hoặc mở giao diện Playwright UI)
python scripts/test_runner.py --e2e
python scripts/test_runner.py --ui
```

**Chiến lược phân lập môi trường (Hermetic Testing):**
Các bộ kiểm thử tự động được thiết kế để chạy độc lập mà không phụ thuộc kết nối mạng hoặc tài nguyên bên ngoài:
- **Mock Prisma Client:** Giả lập truy vấn cơ sở dữ liệu trong các bài test đơn vị và tích hợp.
- **Mock dịch vụ gửi email & lưu trữ tệp:** Giả lập Nodemailer và Cloudinary/S3 để tránh phát sinh thư hoặc chi phí lưu trữ khi chạy test.
- **Playwright Route Interception:** Chặn và giả lập phản hồi API trong kiểm thử giao diện E2E để kiểm soát dữ liệu trạng thái của màn hình.

**Thiết kế tích hợp liên tục (CI Pipeline – `.github/workflows/ci.yml`):**
Mỗi khi có Pull Request vào nhánh `develop` hoặc `main`, hệ thống tự động thực thi quy trình 4 giai đoạn:

```mermaid
flowchart LR
    A["Pull Request (develop / main)"] --> B["Stage 1: Build\nBackend & Frontend Monorepo"]
    B --> C["Stage 2: Lint & Static Analysis\nPrisma Validate, TypeScript, ESLint"]
    C --> D["Stage 3: Automated Tests\nBackend Vitest & Frontend Unit"]
    D --> E["Stage 4: Security & Dependency Scan\nnpm audit, Trivy, Gitleaks"]
```

---

## 5. MÔI TRƯỜNG KIỂM THỬ (TEST ENVIRONMENT)

Môi trường kiểm thử được thiết lập đồng bộ trên máy tính cục bộ (`localhost`) của các thành viên trong nhóm:

| **Thành phần** | **Chi tiết cấu hình** |
| :--- | :--- |
| **Hệ điều hành** | Windows 10 / Windows 11 (64-bit) |
| **Trình duyệt kiểm thử thủ công** | Google Chrome (phiên bản mới nhất) |
| **Trình duyệt kiểm thử E2E** | Chromium (do Playwright quản lý) |
| **Node.js** | Phiên bản LTS (v20 cho Backend, v22 cho Frontend & Infra) |
| **Python** | v3.8 trở lên (vận hành `scripts/test_runner.py`) |
| **Cơ sở dữ liệu** | MySQL 8.x (cài đặt cục bộ hoặc Docker Container) và Redis (hỗ trợ fallback in-memory cache) |
| **ORM / Migration** | Prisma + Prisma Migrate |
| **Backend Server** | Node.js + Express, cổng **5000** (`src/backend`) |
| **Cổng Khách hàng (Customer Web)** | Next.js, cổng **3000** (`src/frontend/apps/customer-web`) |
| **Cổng Nội bộ (Internal Web)** | Next.js, cổng **3001** (`src/frontend/apps/internal-web`) |
| **Framework kiểm thử tự động** | Vitest + Supertest (Backend), Vitest (Infra CDK), Node Test Runner (Frontend Unit), Playwright (E2E) |
| **Dịch vụ bên ngoài** | Cloudinary/S3, Nodemailer, Gemini AI, SePay (giả lập trong môi trường kiểm thử tự động) |
| **CI/CD** | GitHub Actions |

**Quy trình khởi tạo môi trường kiểm thử cục bộ:**

```powershell
# 1. Khởi tạo schema và nạp dữ liệu mẫu
cd src/backend
npx prisma migrate dev
npx prisma db seed

# 2. Khởi động Backend Server (cổng 5000)
npm run dev

# 3. Khởi động đồng thời cả 2 cổng Frontend (Customer: 3000, Internal: 3001) – terminal mới
cd src/frontend
npm run dev

# 4. Chạy bộ kiểm thử tự động khi cần kiểm tra hồi quy
python scripts/test_runner.py --all
```

---

## 6. MỐC THỜI GIAN VÀ SẢN PHẨM BÀN GIAO (MILESTONES / DELIVERABLES)

### 6.1 Lịch trình Kiểm thử (Test Schedule)

| **Tên công việc (Task Name)** | **Bắt đầu (Start)** | **Kết thúc (Finish)** | **Nỗ lực (Effort)** | **Ghi chú** |
| :--- | :---: | :---: | :---: | :--- |
| **Lập kế hoạch kiểm thử (Test Planning)** | | | | |
| &nbsp;&nbsp;Nghiên cứu tài liệu yêu cầu và Use Case | | | 2 ngày | `Requirement v3.md`, `UseCase V2.md` |
| &nbsp;&nbsp;Xây dựng tài liệu Kế hoạch kiểm thử | | | 2 ngày | Tài liệu `TestPlan.md` |
| **Thiết kế kịch bản kiểm thử thủ công** | | | | Phân công theo 9 phân hệ |
| &nbsp;&nbsp;Thiết kế kịch bản Xác thực & Hồ sơ khách hàng | | | 2 ngày | Nhóm `TC_Auth`, `TC_Profile` |
| &nbsp;&nbsp;Thiết kế kịch bản Lịch hẹn & Tiếp nhận xe | | | 2 ngày | Nhóm `TC_Appointment_Intake` |
| &nbsp;&nbsp;Thiết kế kịch bản Cố vấn & Phiếu công việc | | | 3 ngày | Nhóm `TC_Advisor_WorkOrder` |
| &nbsp;&nbsp;Thiết kế kịch bản Kho & Điều hành xưởng | | | 2 ngày | Nhóm `TC_Manager_Process` |
| &nbsp;&nbsp;Thiết kế kịch bản Hóa đơn, Thanh toán & Bảo hành | | | 3 ngày | Nhóm `TC_Billing_Invoice_Process`, `TC_Warranty` |
| &nbsp;&nbsp;Thiết kế kịch bản Quản trị & Tổng quan/Báo cáo | | | 2 ngày | Nhóm `TC_Admin`, `TC_Dashboard_Report` |
| **Thiết lập môi trường kiểm thử** | | | 1 ngày | Cấu hình CSDL, seed data, kiểm tra kết nối |
| **Xây dựng bộ kiểm thử tự động** | | | | |
| &nbsp;&nbsp;Viết Unit Tests & Integration Tests (Backend) | | | 5 ngày | Vitest + Supertest |
| &nbsp;&nbsp;Viết Unit Tests & E2E Tests (Frontend) | | | 4 ngày | Node Test Runner + Playwright |
| &nbsp;&nbsp;Cấu hình Pipeline CI/CD | | | 2 ngày | Workflow `.github/workflows/ci.yml` |
| **Thực thi kiểm thử chức năng thủ công** | | | 5 ngày | Kiểm thử chéo theo từng vai trò |
| **Kiểm thử hệ thống (System Testing)** | | | 3 ngày | Kiểm tra luồng nghiệp vụ khép kín E2E |
| **Khắc phục lỗi và kiểm thử hồi quy** | | | 4 ngày | Re-test lỗi và chạy lại bộ test tự động |
| **Phân tích hộp trắng (White-box Analysis)** | | | 4 ngày | Phân tích CFG, $V(G)$, DFG cho tối thiểu 10 đơn vị |
| **Tổng hợp và viết báo cáo kiểm thử** | | | 2 ngày | Hoàn thiện báo cáo kết quả kiểm thử |

---

### 6.2 Sản phẩm bàn giao (Deliverables)

| **Sản phẩm bàn giao (Deliverable)** | **Đối tượng nhận** | **Ngày / Cột mốc** |
| :--- | :--- | :---: |
| Tài liệu Kế hoạch kiểm thử (`TestPlan.md`) | Giảng viên hướng dẫn; Nhóm dự án | |
| Bộ kịch bản kiểm thử thủ công theo 9 phân hệ | Nhóm dự án; Giảng viên | |
| Tài liệu phân tích kiểm thử hộp trắng (CFG, $V(G)$, DFG) | Giảng viên hướng dẫn | |
| Mã nguồn bộ kiểm thử tự động (Unit, Integration, Infra, E2E) và cấu hình CI | Nhóm dự án; Giảng viên | |
| Báo cáo danh sách lỗi và kết quả kiểm thử tổng hợp (`testingReport.md`) | Giảng viên hướng dẫn; Hội đồng chấm điểm | |
