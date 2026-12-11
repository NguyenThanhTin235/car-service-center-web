# BÁO CÁO ĐỘ PHỦ KIỂM THỬ
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ

> **Ngày lập báo cáo:** `2026-12-11`  
> **Phạm vi đánh giá:** Toàn hệ thống gồm **21 chức năng cốt lõi**, **09 yêu cầu phi chức năng**, **87 Use Case nghiệp vụ** (`UC-01` → `UC-87`), nhóm yêu cầu nền tảng (`NFR-SYS`) và **10 tiêu chí nghiệm thu hệ thống** (`AC-01` → `AC-10`).

---

## 1. Tổng quan độ phủ kiểm thử

Báo cáo tổng hợp bộ kiểm thử tự động đã được đồng bộ ngày `2026-12-11`: **80 file**, **926 khai báo test có ID**, và **941 lần thực thi** (`797` Backend, `40` Frontend Unit, `6` Infra, `98` Playwright E2E; tất cả pass). Số liệu test thủ công vẫn theo hồ sơ đã ghi nhận trước đó; không được tái tính trong lần này.

| Tiêu chí đánh giá độ phủ | Phạm vi mục tiêu | Kết quả bao phủ | Tỷ lệ phủ |
| :--- | :---: | :---: | :---: |
| Yêu cầu chức năng cốt lõi | `21` chức năng | `21 / 21` chức năng | **100%** |
| Yêu cầu phi chức năng | `09` yêu cầu | `09 / 09` yêu cầu | **100%** |
| Use Case nghiệp vụ và yêu cầu nền tảng | `88` mục (`UC-01..UC-87`, `NFR-SYS`) | `88 / 88` có ít nhất một AT theo ma trận; Manual theo hồ sơ trước đó | **100% AT linkage** |
| Tiêu chí nghiệm thu cấp hệ thống (`AC-01` → `AC-10`) | `10` tiêu chí | `10 / 10` tiêu chí | **100%** |
| Tiêu chí chấp nhận chi tiết (`AC-XX.Y`) | `133` tiêu chí | `133 / 133` tiêu chí | **100%** |
| Thành phần mã nguồn Backend, Frontend & Hạ tầng | `3` tầng ứng dụng | FE Unit đo mới 2026-12-11; Backend/Infra dùng baseline 2026-12-10 do thiếu coverage provider Vitest | **Đo một phần; xem ghi chú** |

---

## 2. Độ phủ theo Yêu cầu và Tiêu chí nghiệm thu

Toàn bộ **21 chức năng cốt lõi** và **09 yêu cầu phi chức năng** được xác định qua **10 tiêu chí nghiệm thu** và **133 tiêu chí chi tiết**. Các tổng số theo AC trong bảng dưới là thống kê từ hồ sơ trước lần đồng bộ 2026-12-11; chúng chưa được tái phân bổ từ 926 test titles và không nên xem là số đo execution mới.

| Mã AC | Nội dung tiêu chí nghiệm thu cốt lõi | Nhóm Use Case liên quan | Số TC Thủ công | Số TC Tự động | Tỷ lệ phủ |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **AC-01** | Luồng nghiệp vụ đầu cuối từ đặt lịch, tiếp nhận, khám xe, báo giá, thi công, kiểm định, hóa đơn, bàn giao đến đóng hồ sơ | `UC-01..UC-32`, `UC-43`, `UC-55..UC-62` | `190` | `399` | `100%` |
| **AC-02** | Khám xe trực quan trên sơ đồ 2D, ghi nhận điểm lỗi và liên kết đa chiều tới công việc và phụ tùng | `UC-33..UC-36`, `UC-71..UC-74` | `31` | `72` | `100%` |
| **AC-03** | Kiểm soát tồn kho khả dụng (`On-hand - Reserved`), giữ chỗ tự động và chặn xuất âm kho | `UC-36`, `UC-40`, `UC-50` | `20` | `25` | `100%` |
| **AC-04** | Định giá 3 mô hình dịch vụ, chính sách thuế 0% (`Zero-Tax`) và đóng băng đơn giá sau phê duyệt | `UC-27`, `UC-31`, `UC-35`, `UC-37..UC-41`, `UC-63..UC-78` | `69` | `173` | `100%` |
| **AC-05** | Quản lý nhập kho (nháp, ghi sổ, hủy), tính giá vốn bình quân di động và xuất/hoàn trả phụ tùng | `UC-36`, `UC-45..UC-54` | `46` | `113` | `100%` |
| **AC-06** | Hoạt động của các cổng kiểm soát quy trình (tiếp nhận, báo giá, thi công, kiểm định, tài chính, bàn giao, đóng hồ sơ) | `UC-11`, `UC-15`, `UC-21`, `UC-27..UC-30`, `UC-32`, `UC-34`, `UC-40..UC-44` | `120` | `266` | `100%` |
| **AC-07** | Quản lý bảo hành theo tháng (`Còn hạn` / `Quá hạn`), phiếu/hóa đơn bảo hành 0 đồng hoặc kết hợp và báo cáo vốn bảo hành | `UC-54`, `UC-81..UC-86` | `23` | `108` | `100%` |
| **AC-08** | Sổ bảo dưỡng điện tử 4 phần, lịch sử sửa chữa trọn đời và xuất chứng từ PDF hóa đơn, biên bản bàn giao | `UC-16`, `UC-27`, `UC-38`, `UC-43`, `UC-80` | `33` | `66` | `100%` |
| **AC-09** | Tiến trình nền gửi email nhắc hẹn trước 24 giờ và Trợ lý AI Chatbot hỗ trợ đa ngữ cảnh | `UC-01`, `UC-79`, `UC-87` | `4` | `99` | `100%` |
| **AC-10** | Bộ kiểm thử tự động đa tầng, nhật ký hệ thống, giám sát sức khỏe và an toàn bảo mật nền tảng | `UC-03`, `UC-34`, `UC-44`, `UC-53`, `UC-55..UC-58`, `UC-87`, `NFR-SYS` | `63` | `311` | `100%` |

---

## 3. Độ phủ theo Phân hệ và Nhóm Use Case

Tất cả **88/88** mục (gồm `87` Use Case từ `UC-01` đến `UC-87` và `NFR-SYS`) đều được bao phủ đồng thời bởi cả kiểm thử thủ công và kiểm thử tự động (`0` Use Case chỉ có thủ công, `0` Use Case chỉ có tự động).

| STT | Phân hệ / Nhóm nghiệp vụ | Phạm vi UC | Tổng UC | UC có Manual | UC có Auto | Tổng TC Thủ công | Tổng TC Tự động (`Unit / FE Unit / Infra / API / E2E`) | Tỷ lệ phủ |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Xác thực và Hồ sơ Khách hàng | `UC-01` → `UC-10`, `UC-80` | `11` | `11` | `11` | `44` | `81` (`42 / 5 / 0 / 16 / 18`) | `100%` |
| 2 | Đặt lịch hẹn và Tiếp nhận xe | `UC-11` → `UC-25`, `UC-79` | `16` | `16` | `16` | `79` | `128` (`43 / 12 / 0 / 58 / 15`) | `100%` |
| 3 | Phiếu công việc, Khám xe 2D, Báo giá, Kiểm định và Bàn giao | `UC-26`, `UC-29` → `UC-43` | `16` | `16` | `16` | `65` | `132` (`94 / 0 / 0 / 24 / 14`) | `100%` |
| 4 | Hóa đơn và Thanh toán | `UC-27`, `UC-28` | `2` | `2` | `2` | `30` | `52` (`24 / 3 / 0 / 22 / 3`) | `100%` |
| 5 | Điều hành xưởng, Kho phụ tùng và Báo cáo | `UC-44` → `UC-54` | `11` | `11` | `11` | `56` | `140` (`74 / 2 / 0 / 37 / 27`) | `100%` |
| 6 | Quản trị hệ thống và Dữ liệu danh mục chủ | `UC-55` → `UC-78` | `24` | `24` | `24` | `57` | `219` (`116 / 0 / 0 / 82 / 21`) | `100%` |
| 7 | Quản lý Bảo hành sau sửa chữa | `UC-81` → `UC-86` | `6` | `6` | `6` | `21` | `67` (`46 / 4 / 0 / 10 / 7`) | `100%` |
| 8 | Trợ lý AI Chatbot | `UC-87` | `1` | `1` | `1` | `1` | `86` (`62 / 9 / 0 / 7 / 8`) | `100%` |
| 9 | Hạ tầng, Giám sát và An ninh nền tảng | `NFR-SYS` | `1` | `1` | `1` | `2` | `46` (`28 / 0 / 6 / 12 / 0`) | `100%` |
| **Tổng** | *(Số lượng khai báo test duy nhất)* | **`UC-01..UC-87` + `NFR-SYS`** | **`88`** | Theo hồ sơ Manual hiện có | **`88`** | **`355` (hồ sơ trước đó)** | **`926` declarations / `941` lần thực thi** | **`100%` có liên kết AT** |

> *Ghi chú:* Số theo từng phân hệ trong các dòng trên là snapshot cũ và có thể tính trùng test dùng chung. Số liệu mới được xác minh là 926 khai báo có ID và 941 lượt thực thi duy nhất; đối chiếu mapping hiện hành trong [`TRACEABILITY_MATRIX.md`](./TRACEABILITY_MATRIX.md).

---

## 4. Độ phủ mã nguồn và phân tầng kiểm thử tự động

### 4.1. Phân bổ bộ kiểm thử theo cấu trúc mã nguồn

Hệ thống kiểm thử tự động được tổ chức theo cấu trúc phân lớp mã nguồn ở cả Backend, Frontend và Hạ tầng triển khai:

| Tầng kiểm thử | Công cụ | Phạm vi mã nguồn được bao phủ | Số tệp kiểm thử | Số khối `it`/`test` | Tổng kịch bản |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Backend Unit | Vitest | Các lớp nghiệp vụ, bộ kiểm tra dữ liệu đầu vào, tiện ích tính giá, bảo hành, tồn kho, AI, bảo mật và tiến trình nền (`src/backend/src/services/**`, `validators/**`, `utils/**`, `jobs/**`, `middlewares/**`) | `40` | `521` | Đã tính trong 797 Backend executions |
| Backend Integration / API | Vitest + Supertest | Các điểm cuối REST API, chuỗi middleware xác thực/phân quyền và tương tác điều khiển (`src/backend/src/routes/**`, `controllers/**`, `middlewares/**`) | `23` | `261` | Đã tính trong 797 Backend executions |
| Frontend Unit | Node Test Runner | Các hàm xử lý thuần ở Cổng Khách hàng và Cổng Nội bộ | `2` | `40` | `40` |
| Frontend E2E | Playwright Chromium | Các trang, luồng tương tác và kiểm soát phân quyền giao diện người dùng trên cả Cổng Khách hàng và Cổng Nội bộ | `14` | `98` | `98` |
| Infrastructure Unit | Vitest + AWS CDK | Mã nguồn định nghĩa hạ tầng mạng, dữ liệu, lưu trữ ảnh container, máy chủ tính toán, DNS/Email và giám sát vận hành (`infra/lib/**`) | `1` | `6` | `6` |
| **Tổng cộng** | | | **`80`** | **`926` khai báo** | **`941` lần thực thi** |

### 4.2. Chỉ số độ phủ dòng/nhánh mã nguồn (Code Coverage)

Chỉ số bao phủ mã nguồn được thu thập bằng công cụ V8 coverage. Lần chạy mới ngày `2026-12-11` đo Frontend Node Unit; Backend coverage chưa đo được vì thiếu `@vitest/coverage-v8` (không cài dependency trong phạm vi công việc). Các giá trị Backend/Infra dưới đây là baseline đã lưu ngày `2026-12-10`, không phải lần chạy mới.

| Phạm vi mã nguồn | Statements (%) | Branches (%) | Functions (%) | Lines (%) | Ghi chú phạm vi bao phủ |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Backend — Toàn bộ mã nguồn (`src/backend/src/**`)** | **`63.51%`** | **`51.58%`** | **`63.99%`** | **`65.04%`** | Tổng hợp trên `13,342` statements và `12,400` dòng mã nguồn Backend. |
| ↳ Tầng xử lý nghiệp vụ (`services/**`) | `66.59%` | `55.03%` | `65.69%` | `68.82%` | Bao phủ trọng tâm các luồng nghiệp vụ: phiếu công việc, báo giá Zero-Tax, kho & giá vốn WAC, bảo hành 0đ/MIXED và AI gợi ý. |
| ↳ Tầng định tuyến API (`routes/**`) | `100.00%` | `69.23%` | `100.00%` | `100.00%` | Bao phủ `100%` tệp khai báo route và chuỗi middleware phân quyền. |
| ↳ Tầng điều khiển (`controllers/**`) | `57.51%` | `37.66%` | `66.17%` | `57.77%` | Kiểm chứng hợp đồng API, DTO và mã lỗi HTTP trên toàn bộ nhóm endpoint cốt lõi. |
| ↳ Tầng bảo vệ & middleware (`middlewares/**`) | `80.22%` | `69.30%` | `88.89%` | `80.80%` | Độ phủ cao ở xác thực JWT/blacklist, kiểm soát RBAC, rate-limit và chống trùng lặp idempotency. |
| ↳ Lớp DTO, Repository & Giám sát (`dtos/**`, `repositories/**`, `monitoring/**`) | `63.62%` – `94.20%` | `41.69%` – `57.73%` | `53.17%` – `83.33%` | `65.59%` – `94.03%` | Bao phủ kiểm tra hợp lệ đầu vào (`dtos`: `94.03%` Lines), truy vấn cốt lõi (`repositories`: `75.00%` Lines) và giám sát (`65.59%` Lines). |
| ↳ Lớp tiện ích (`utils/**`) | `52.30%` | `54.33%` | `66.67%` | `52.82%` | Bao phủ mạnh `otp` (`100%`), `pricing` (`100%` Lines), `warranty-context` (`100%` Lines), `sepay` (`96.00%` Lines), `jwt` (`90.62%`); phần chưa phủ chủ yếu nằm ở mẫu xuất PDF và tạo dữ liệu mẫu. |
| **Frontend — Cổng Khách hàng (Node Unit, 2026-12-11)** | `—` | `82.42%` | `66.67%` | `61.19%` | Tất cả module được Node load, gồm shared package. Customer modules: roleRedirect 100%, aiChatUtils 96.92%, notificationUtils 96.05%, customerHelpers 81.82% Lines. |
| **Frontend — Cổng Nội bộ (`internal-web` Unit, 2026-12-11)** | `—` | `82.08%` | `76.92%` | `84.11%` | Đo trên 5 module nạp bởi Node test runner; `number-input.ts` và `roleRedirect.ts` đạt 100% Lines. |
| **Hạ tầng AWS CDK (`infra/lib/**`)** | **`99.79%`** | **`95.00%`** | **`100.00%`** | **`99.79%`** | Bao phủ `497/498` dòng và `19/20` nhánh trên cả `6` stack hạ tầng (Network, Data, Registry/Auth, Compute, DNS, Observability). |

> *Ghi chú phạm vi đo lường:* Node báo cáo `Lines / Branches / Functions` (không tách `Statements`). Customer aggregate gồm cả shared package; internal aggregate là 5 module test scope. Backend chạy `npx vitest run --coverage` bị dừng với `MISSING DEPENDENCY Cannot find dependency '@vitest/coverage-v8'`; không cài package theo nguyên tắc zero-dependency. Backend (`65.04%` Lines) và Infra (`99.79%` Lines) là baseline ngày `2026-12-10`, cần cập nhật sau khi coverage provider được cài theo quyết định dự án. Playwright có 98 test declarations; chúng không nằm trong Node V8 coverage.

---

## 5. Tổng kết đánh giá độ phủ

- **Về Yêu cầu và Use Case:** Đạt **100% độ phủ thiết kế** trên cả `21` chức năng cốt lõi, `09` yêu cầu phi chức năng, `10` tiêu chí nghiệm thu hệ thống, `133` tiêu chí chấp nhận chi tiết và `88/88` Use Case/nhóm nền tảng với sự kết hợp đầy đủ giữa kiểm thử thủ công (`355` kịch bản chuẩn hóa) và kiểm thử tự động (`926` khai báo `AT-*` / `941` lần thực thi).
- **Về Mã nguồn:** Độ phủ Node Unit đo ngày `2026-12-11` đạt **61.19% Lines** trên `customer-web` (gồm shared package; các module logic thuần `roleRedirect`, `aiChatUtils`, `notificationUtils`, `customerHelpers` đạt `81.82% – 100%` Lines) và **84.11% Lines** trên `internal-web` (trong đó `number-input.ts` và `roleRedirect.ts` đạt `100%` Lines). Chỉ số Backend (**65.04% Lines** / `63.51%` Statements) và hạ tầng AWS CDK (**99.79% Lines**) là baseline đã lưu ngày `2026-12-10` (chưa đo lại Backend vì thiếu `@vitest/coverage-v8`).
