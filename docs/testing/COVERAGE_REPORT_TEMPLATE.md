# BÁO CÁO ĐỘ PHỦ KIỂM THỬ
## HỆ THỐNG QUẢN LÝ TRUNG TÂM DỊCH VỤ Ô TÔ

> **Ngày lập báo cáo:** `2026-12-12`  
> **Phạm vi đánh giá:** Toàn hệ thống gồm **22 yêu cầu chức năng cốt lõi** (`FR-01` → `FR-22`), **09 yêu cầu phi chức năng** (`NFR-01` → `NFR-09`), **90 Use Case nghiệp vụ** (`UC-01` → `UC-90`), nhóm yêu cầu nền tảng (`NFR-SYS`), **10 tiêu chí nghiệm thu hệ thống** (`AC-01` → `AC-10`) và **136 tiêu chí chấp nhận chi tiết**.

---

## 1. Tổng quan độ phủ kiểm thử

| Tiêu chí đánh giá độ phủ | Phạm vi mục tiêu | Kết quả bao phủ | Tỷ lệ phủ |
| :--- | :---: | :---: | :---: |
| Yêu cầu chức năng cốt lõi (`FR-01` → `FR-22`) | `22` yêu cầu | `22 / 22` yêu cầu | **100%** |
| Yêu cầu phi chức năng (`NFR-01` → `NFR-09`) | `09` yêu cầu | `09 / 09` yêu cầu | **100%** |
| Use Case nghiệp vụ & yêu cầu nền tảng (`UC-01..UC-90`, `NFR-SYS`) | `91` mục (`90` UC + `NFR-SYS`) | `91 / 91` mục có cả kiểm thử thủ công & tự động | **100%** |
| Tiêu chí nghiệm thu cấp hệ thống (`AC-01` → `AC-10`) | `10` tiêu chí | `10 / 10` tiêu chí | **100%** |
| Tiêu chí chấp nhận chi tiết (`AC-01.1` → `AC-90.1`, `AC-NFR.1..3`) | `136` tiêu chí | `136 / 136` tiêu chí | **100%** |
| Bộ kịch bản kiểm thử thiết kế & truy vết | `345` Thủ công / `706` Tự động truy vết | Toàn bộ `345` Thủ công & `706 / 913` Tự động được ánh xạ *(còn `207` ca hàm phụ phục vụ Code Coverage)* | **100% ánh xạ** |
| Độ phủ mã nguồn (Backend, Frontend & Hạ tầng) | `3` tầng ứng dụng | Frontend đo `2026-12-12`; Backend & Infra dùng baseline `2026-12-10` *(chưa có `@vitest/coverage-v8`)* | **Đo một phần; xem Mục 4.2** |

---

## 2. Độ phủ theo Yêu cầu và Tiêu chí nghiệm thu

Toàn bộ **22 yêu cầu chức năng cốt lõi** và **09 yêu cầu phi chức năng** được kiểm chứng thông qua **10 tiêu chí nghiệm thu cấp hệ thống** (`AC-01` → `AC-10`) và **136 tiêu chí chấp nhận chi tiết** với sự kết hợp của **345 kịch bản kiểm thử thủ công** (`TC-*`) và **706 kịch bản kiểm thử tự động trọng tâm** (`Nghiệp vụ / Truy vết`, chọn lọc từ tổng **913** ca kiểm thử tự động trên **79** tệp nhằm tách riêng **207** ca hàm phụ nhỏ lẻ cho phần đo độ phủ mã nguồn):

| Mã AC | Nội dung tiêu chí nghiệm thu cốt lõi | Nhóm Use Case liên quan | Số TC Thủ công | Số TC Tự động (Truy vết) | Tỷ lệ phủ |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **AC-01** | Luồng nghiệp vụ đầu cuối từ đặt lịch, tiếp nhận, khám xe, báo giá, thi công, kiểm định, hóa đơn, bàn giao đến đóng hồ sơ | `UC-01..UC-32`, `UC-43`, `UC-55..UC-62` | `192` | `338` | `100%` |
| **AC-02** | Khám xe trực quan trên sơ đồ 2D, ghi nhận điểm lỗi và liên kết đa chiều tới công việc và phụ tùng | `UC-33..UC-36`, `UC-71..UC-74` | `31` | `59` | `100%` |
| **AC-03** | Kiểm soát tồn kho khả dụng (`On-hand - Reserved`), giữ chỗ tự động và chặn xuất âm kho | `UC-36`, `UC-40`, `UC-50` | `20` | `23` | `100%` |
| **AC-04** | Định giá 3 mô hình dịch vụ, chính sách thuế 0% (`Zero-Tax`) và đóng băng đơn giá sau phê duyệt | `UC-27`, `UC-31`, `UC-35`, `UC-37..UC-41`, `UC-63..UC-78` | `69` | `142` | `100%` |
| **AC-05** | Quản lý nhập kho (nháp, ghi sổ, hủy), tính giá vốn bình quân di động, xuất/hoàn trả phụ tùng và quản lý nhà cung cấp | `UC-36`, `UC-45..UC-54`, `UC-87..UC-90` | `48` | `94` | `100%` |
| **AC-06** | Hoạt động của các cổng kiểm soát quy trình (tiếp nhận, báo giá, thi công, kiểm định, tài chính, bàn giao, đóng hồ sơ) | `UC-11`, `UC-15`, `UC-21`, `UC-27..UC-30`, `UC-32`, `UC-34`, `UC-40..UC-44` | `115` | `218` | `100%` |
| **AC-07** | Quản lý bảo hành theo tháng (`Còn hạn` / `Quá hạn`), đặt lịch/tiếp nhận và phiếu/hóa đơn bảo hành 0 đồng hoặc kết hợp tính phí | `UC-81..UC-85` | `16` | `49` | `100%` |
| **AC-08** | Sổ bảo dưỡng điện tử 4 phần, lịch sử sửa chữa trọn đời và xuất chứng từ PDF hóa đơn, biên bản bàn giao | `UC-16`, `UC-27`, `UC-38`, `UC-43`, `UC-80` | `28` | `61` | `100%` |
| **AC-09** | Tiến trình nền gửi email nhắc hẹn trước 24 giờ và Trợ lý AI Chatbot hỗ trợ đa ngữ cảnh | `UC-01`, `UC-79`, `UC-86` | `3` | `52` | `100%` |
| **AC-10** | Bộ kiểm thử tự động đa tầng, nhật ký hệ thống, giám sát sức khỏe và an toàn bảo mật nền tảng | `UC-03`, `UC-34`, `UC-44`, `UC-53`, `UC-55..UC-58`, `UC-86`, `NFR-SYS` | `62` | `181` | `100%` |

> *Ghi chú:* Một Use Case hoặc kịch bản kiểm thử có thể tham gia kiểm chứng đồng thời nhiều tiêu chí nghiệm thu liên hoàn (`AC-01` → `AC-10`), do đó số liệu trên từng dòng `AC` phản ánh tổng liên kết kiểm thử trên mỗi tiêu chí thay vì cộng dồn đơn thuần.

---

## 3. Độ phủ theo Phân hệ và Nhóm Use Case

Trong tổng số **91** mục (`90` Use Case nghiệp vụ từ `UC-01` đến `UC-90` và `NFR-SYS`), tất cả **91/91 mục (100%)** đều được bao phủ đồng thời bởi cả kiểm thử thủ công lẫn kiểm thử tự động trọng tâm (`0` mục thiếu kiểm thử thủ công, `0` mục thiếu kiểm thử tự động):

| STT | Phân hệ / Nhóm nghiệp vụ | Phạm vi UC | Tổng UC | UC có Manual | UC có Auto | Tổng TC Thủ công | Tổng TC Tự động Truy vết (`UT / FE / Infra / API / E2E`) | Tỷ lệ phủ |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | Xác thực và Hồ sơ Khách hàng | `UC-01` → `UC-10`, `UC-80` | `11` | `11` | `11` | `44` | `61` (`27 / 0 / 0 / 17 / 17`) | `100%` |
| 2 | Đặt lịch hẹn và Tiếp nhận xe | `UC-11` → `UC-25`, `UC-79` | `16` | `16` | `16` | `78` | `106` (`37 / 1 / 0 / 53 / 15`) | `100%` |
| 3 | Phiếu công việc, Khám xe 2D, Báo giá, Kiểm định và Bàn giao | `UC-26`, `UC-29` → `UC-43` | `16` | `16` | `16` | `60` | `120` (`85 / 0 / 0 / 25 / 10`) | `100%` |
| 4 | Hóa đơn và Thanh toán | `UC-27`, `UC-28` | `2` | `2` | `2` | `30` | `45` (`23 / 0 / 0 / 20 / 2`) | `100%` |
| 5 | Điều hành xưởng, Kho phụ tùng, Nhà cung cấp và Báo cáo | `UC-44` → `UC-54`, `UC-87` → `UC-90` | `15` | `15` | `15` | `58` | `110` (`51 / 2 / 0 / 35 / 22`) | `100%` |
| 6 | Quản trị hệ thống và Dữ liệu danh mục chủ | `UC-55` → `UC-78` | `24` | `24` | `24` | `56` | `160` (`79 / 0 / 0 / 59 / 22`) | `100%` |
| 7 | Quản lý Bảo hành sau sửa chữa | `UC-81` → `UC-85` | `5` | `5` | `5` | `16` | `49` (`33 / 5 / 0 / 8 / 3`) | `100%` |
| 8 | Trợ lý AI Chatbot | `UC-86` | `1` | `1` | `1` | `1` | `41` (`28 / 0 / 0 / 7 / 6`) | `100%` |
| 9 | Hạ tầng, Giám sát và An ninh nền tảng | `NFR-SYS` | `1` | `1` | `1` | `2` | `24` (`7 / 0 / 6 / 11 / 0`) | `100%` |
| **Tổng** | *(Số lượng kịch bản duy nhất toàn hệ thống)* | **`UC-01..UC-90` + `NFR-SYS`** | **`91`** | **`91`** | **`91`** | **`345`** | **`706` Truy vết / `913` Tổng CI** | **`100%`** |

> *Ghi chú:* Một số ca kiểm thử liên kết chéo nhiều phân hệ (như `AT-E2E-033`, `AT-E2E-034`, `AT-API-133`), do đó hàng **Tổng** phản ánh tổng số lượng kịch bản duy nhất thực tế (**345** ca Thủ công và **706** ca Tự động truy vết trên tổng **913** ca tự động toàn dự án).

---

## 4. Độ phủ mã nguồn và phân tầng kiểm thử tự động

### 4.1. Phân bổ bộ kiểm thử tự động theo cấu trúc mã nguồn

Bộ kiểm thử tự động gồm **79 tệp** với **913 khối kiểm thử** (`it`/`test`), được phân tầng rõ giữa **706 ca `Nghiệp vụ / Truy vết`** *(nằm trên 78 tệp, ánh xạ 100% vào Ma trận Truy vết)* và **207 ca `Hàm phụ / Coverage`** *(giữ lại trong mã nguồn để kiểm tra hàm tiện ích, định dạng, regex, parse log, lặp 404/500 và hồi quy UI phục vụ đo độ phủ mã nguồn)*:

| Tầng kiểm thử | Công cụ | Phạm vi mã nguồn được bao phủ | Số tệp (Truy vết / Tổng) | Truy vết / Hàm phụ | Tổng khối `it`/`test` |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Backend Unit | Vitest | Các lớp nghiệp vụ, bộ kiểm tra dữ liệu đầu vào, tiện ích tính giá, bảo hành, tồn kho, AI, bảo mật và tiến trình nền (`src/backend/src/services/**`, `validators/**`, `utils/**`, `jobs/**`, `middlewares/**`) | `38 / 39` | `370 / 137` | `507` |
| Backend Integration / API | Vitest + Supertest | Các điểm cuối REST API, chuỗi middleware xác thực/phân quyền và tương tác điều khiển (`src/backend/src/routes/**`, `controllers/**`, `middlewares/**`) | `23 / 23` | `229 / 31` | `260` |
| Frontend Unit | Node Test Runner | Các hàm xử lý thuần ở Cổng Khách hàng (`30`) và Cổng Nội bộ (`12`) | `2 / 2` | `8 / 34` | `42` |
| Frontend E2E | Playwright Chromium | Các trang, luồng tương tác và kiểm soát phân quyền giao diện người dùng trên cả Cổng Khách hàng và Cổng Nội bộ | `14 / 14` | `93 / 5` | `98` |
| Infrastructure Unit | Vitest + AWS CDK | Mã nguồn định nghĩa hạ tầng mạng, dữ liệu, lưu trữ ảnh container, máy chủ tính toán, DNS/Email và giám sát vận hành (`infra/lib/**`) | `1 / 1` | `6 / 0` | `6` |
| **Tổng cộng** | | | **`78 / 79`** | **`706 / 207`** | **`913`** |

### 4.2. Chỉ số độ phủ dòng/nhánh mã nguồn (Code Coverage)

Chỉ số bao phủ mã nguồn được thu thập bằng công cụ V8 coverage. Các số liệu Frontend Unit được đo ngày `2026-12-12`; các số liệu Backend và Hạ tầng AWS CDK giữ nguyên baseline đã đo ngày `2026-12-10` (do môi trường Backend chưa cài đặt `@vitest/coverage-v8`).

| Phạm vi mã nguồn | Statements (%) | Branches (%) | Functions (%) | Lines (%) | Ghi chú phạm vi bao phủ |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Backend — Toàn bộ mã nguồn (`src/backend/src/**`)** *(Baseline `2026-12-10`)* | **`63.51%`** | **`51.58%`** | **`63.99%`** | **`65.04%`** | Tổng hợp trên `13,342` statements và `12,400` dòng mã nguồn Backend. |
| ↳ Tầng xử lý nghiệp vụ (`services/**`) | `66.59%` | `55.03%` | `65.69%` | `68.82%` | Bao phủ trọng tâm các luồng nghiệp vụ: phiếu công việc, báo giá Zero-Tax, kho & giá vốn WAC, bảo hành 0đ/MIXED và AI gợi ý. |
| ↳ Tầng định tuyến API (`routes/**`) | `100.00%` | `69.23%` | `100.00%` | `100.00%` | Bao phủ `100%` tệp khai báo route và chuỗi middleware phân quyền. |
| ↳ Tầng điều khiển (`controllers/**`) | `57.51%` | `37.66%` | `66.17%` | `57.77%` | Kiểm chứng hợp đồng API, DTO và mã lỗi HTTP trên toàn bộ nhóm endpoint cốt lõi. |
| ↳ Tầng bảo vệ & middleware (`middlewares/**`) | `80.22%` | `69.30%` | `88.89%` | `80.80%` | Độ phủ cao ở xác thực JWT/blacklist, kiểm soát RBAC, rate-limit và chống trùng lặp idempotency. |
| ↳ Lớp DTO, Repository & Giám sát (`dtos/**`, `repositories/**`, `monitoring/**`) | `63.62%` – `94.20%` | `41.69%` – `57.73%` | `53.17%` – `83.33%` | `65.59%` – `94.03%` | Bao phủ kiểm tra hợp lệ đầu vào (`dtos`: `94.03%` Lines), truy vấn cốt lõi (`repositories`: `75.00%` Lines) và giám sát (`65.59%` Lines). |
| ↳ Lớp tiện ích (`utils/**`) | `52.30%` | `54.33%` | `66.67%` | `52.82%` | Bao phủ mạnh `otp` (`100%`), `pricing` (`100%` Lines), `warranty-context` (`100%` Lines), `sepay` (`96.00%` Lines), `jwt` (`90.62%`). |
| **Frontend — Cổng Khách hàng (Node Unit, `2026-12-12`)** | `—` | **`79.04%`** | **`70.37%`** | **`67.01%`** | Bao gồm shared package; các module `roleRedirect` (`100%`), `aiChatUtils` (`96.92%`), `notificationUtils` (`96.05%`), `customerHelpers` (`81.82%` Lines). |
| **Frontend — Cổng Nội bộ (Node Unit, `2026-12-12`)** | `—` | **`82.08%`** | **`76.92%`** | **`84.11%`** | Đo trên 5 module logic (`notes.ts`, `number-input.ts`, `roleRedirect.ts`, `stockAvailability.ts` đạt `100%` Lines; `validators.ts` `71.51%` Lines). |
| **Hạ tầng AWS CDK (`infra/lib/**`)** *(Baseline `2026-12-10`)* | **`99.79%`** | **`95.00%`** | **`100.00%`** | **`99.79%`** | Bao phủ `497/498` dòng và `19/20` nhánh trên cả `6` stack hạ tầng (Network, Data, Registry/Auth, Compute, DNS, Observability). |

---

## 5. Tổng kết đánh giá độ phủ

- **Về Yêu cầu và Use Case:** Đạt **100% độ phủ thiết kế** trên cả **22 yêu cầu chức năng cốt lõi** (`FR-01` → `FR-22`), **09 yêu cầu phi chức năng** (`NFR-01` → `NFR-09`), **10 tiêu chí nghiệm thu hệ thống** (`AC-01` → `AC-10`) và **136 tiêu chí chấp nhận chi tiết**; bao phủ **91/91 mục (`100%`)** gồm `90` Use Case (`UC-01` → `UC-90`) và `NFR-SYS` bằng **345 kịch bản thủ công** và **706 ca kiểm thử tự động trọng tâm** (cùng **207 ca hàm phụ/kỹ thuật** duy trì cho kiểm thử hồi quy và Code Coverage).
- **Về Mã nguồn:** Độ phủ Node Unit đo ngày `2026-12-12` đạt **67.01% Lines / 79.04% Branches** trên Cổng Khách hàng và **84.11% Lines / 82.08% Branches** trên Cổng Nội bộ; hạ tầng AWS CDK đạt **99.79% Lines** và toàn bộ mã nguồn Backend đạt **65.04% Lines** theo baseline `2026-12-10` (trong đó tầng định tuyến `routes/**` đạt `100%` và tầng bảo vệ `middlewares/**` đạt `80.80%` Lines).
