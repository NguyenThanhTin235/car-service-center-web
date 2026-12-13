# BÁO CÁO PHÂN TÍCH TĨNH MÃ NGUỒN (STATIC CODE ANALYSIS REPORT)

| Thông tin chung | Chi tiết |
| :--- | :--- |
| **Tên dự án** | Car Service Center — Xây dựng website hỗ trợ điều hành dịch vụ và kiểm soát chất lượng tại trung tâm bảo dưỡng sửa chữa ô tô |
| **Nhóm thực hiện** | Nhóm 47 — Trác Ngọc Đăng Khoa (23110243), Nguyễn Thành Tin (23110340) |
| **Giảng viên hướng dẫn** | TS. Lê Văn Vinh |
| **Thời điểm kiểm tra** | 05/12/2026 (22:16 – 22:30 UTC+7) |
| **Phiên bản mã nguồn (Git)** | Nhánh `feat/manager` — Commit `24479528` (`244795282b03b619a86fb184d6423a03ebb10eca`, ngày `2026-12-05 18:27:53 +0700`) |
| **Phạm vi kiểm tra** | Toàn bộ mã nguồn ứng dụng (`src/backend/src`, `src/frontend/apps/customer-web`, `src/frontend/apps/internal-web`, `src/frontend/packages/shared`, `infra/lib`) |

---

## 1. Thông tin chung

### 1.1. Mục đích phân tích
Báo cáo phân tích tĩnh mã nguồn (Static Code Analysis) được thực hiện nhằm đánh giá khách quan chất lượng mã nguồn của hệ thống **Car Service Center** tại thời điểm kiểm tra cuối cùng trước khi bàn giao/bảo vệ đồ án, cụ thể:
- Đo lường mật độ lỗi lint trên 1.000 dòng mã nguồn thực thi (LOC).
- Kiểm tra tính đúng đắn về kiểu dữ liệu tĩnh (TypeScript Strict Typechecking) trên toàn bộ các phân hệ.
- Phát hiện các vấn đề tiềm ẩn về lỗi runtime, code smell, khả năng bảo trì (maintainability) và mức độ trùng lặp mã nguồn (code duplication).
- Đối chiếu trực tiếp kết quả thực tế với các ngưỡng cam kết chất lượng mã nguồn (TC2.4) của đồ án, từ đó đề xuất lộ trình khắc phục minh bạch.

### 1.2. Phạm vi mã nguồn được kiểm tra
Tổng quy mô mã nguồn TypeScript/TSX được khảo sát tại commit `24479528` gồm **531 tệp** trong phạm vi ESLint và **531 tệp** mã nguồn cốt lõi (tổng **123.596 dòng mã thực thi — LOC**, **137.036 dòng tổng** bao gồm dòng trống và chú thích):

**Bảng 1.1: Thống kê quy mô mã nguồn theo phân hệ**

| Phân hệ | Đường dẫn | Số tệp | Tổng số dòng | Dòng trống | Dòng chú thích | Dòng mã thực thi (LOC) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| Backend API | `src/backend/src` | 187 | 48.189 | 4.346 | 2.152 | 41.691 |
| Customer Web | `src/frontend/apps/customer-web/src` | 83 | 20.543 | 1.412 | 189 | 18.942 |
| Internal Web | `src/frontend/apps/internal-web/src` | 253 | 67.398 | 4.574 | 642 | 62.182 |
| Shared Packages | `src/frontend/packages/shared` | 2 | 269 | 33 | 14 | 222 |
| AWS CDK Infra | `infra/lib` | 6 | 637 | 77 | 1 | 559 |
| **Tổng cộng** | **Toàn dự án** | **531** | **137.036** | **10.442** | **2.998** | **123.596** |

*Ghi chú: Riêng phạm vi ESLint quét 531 tệp (gồm 187 tệp Backend, 87 tệp Customer Web và 257 tệp Internal Web bao gồm cả các tệp cấu hình `.mjs`/`.ts` ở thư mục gốc mỗi app), tương ứng **122.815 LOC** mã nguồn ứng dụng.*

### 1.3. Công cụ sử dụng và phiên bản

**Bảng 1.2: Danh mục công cụ phân tích tĩnh và trạng thái khả dụng**

| Công cụ | Phiên bản / Môi trường | Phạm vi áp dụng | Trạng thái thực tế |
| :--- | :--- | :--- | :--- |
| **ESLint (Backend)** | `v10.16.0` (`@eslint/js` `^10.0.1`, `typescript-eslint` `^8.73.0`) | `src/backend/src` | Đã chạy thực tế |
| **ESLint (Frontend)** | `v9.39.5` (`eslint-config-next` `16.4.6`) | `customer-web`, `internal-web` | Đã chạy thực tế |
| **TypeScript Compiler (`tsc`)** | `v5.9.3` (`strict: true`, `--noEmit`) | Backend, Customer Web, Internal Web, Infra | Đã chạy thực tế |
| **Checkstyle** | Không áp dụng | Dự án Java | **Không áp dụng** — Dự án sử dụng 100% TypeScript/Node.js/Next.js, không có mã Java; ESLint đóng vai trò linter tương đương |
| **SonarQube** | Chưa cài đặt máy chủ cục bộ (`sonar-scanner` không có trên PATH, Docker Engine đang tắt) | Toàn dự án | **Chưa chạy được máy chủ SonarQube cục bộ** — Thay thế đo kiểm cục bộ bằng ESLint + `tsc --noEmit` + kịch bản phát hiện khối mã trùng lặp cửa sổ trượt 10 dòng chuẩn hóa (xem Mục 2.2) |

### 1.4. Quy trình thực hiện phân tích
1. Xác nhận trạng thái sạch của phiên bản mã nguồn (`git rev-parse HEAD` = `24479528`) và không sửa đổi bất kỳ tệp mã nguồn nào trong quá trình đo.
2. Chạy `npx eslint src --format json` và `npm run typecheck` tại `src/backend`.
3. Chạy `npx eslint . --format json` và `npx tsc --noEmit` tại `src/frontend/apps/customer-web` và `src/frontend/apps/internal-web`.
4. Chạy `npm run typecheck` tại `infra`.
5. Chạy kịch bản thống kê LOC và phân tích trùng lặp mã nguồn trên toàn bộ 5 phân hệ, lưu toàn bộ đầu ra gốc vào thư mục `docs/quality-reports/evidence/`.

---

## 2. Tiêu chí đánh giá và phương pháp tính chỉ số

### 2.1. Công thức tính số lỗi lint trên 1.000 dòng mã
$$\text{Mật độ lỗi lint (Errors / 1.000 LOC)} = \frac{\text{Tổng số lỗi ESLint mức Error}}{\text{Tổng số dòng mã thực thi (LOC)}} \times 1.000$$

Tương tự, mật độ cảnh báo được tính theo công thức:
$$\text{Mật độ cảnh báo (Warnings / 1.000 LOC)} = \frac{\text{Tổng số cảnh báo ESLint mức Warning}}{\text{Tổng số dòng mã thực thi (LOC)}} \times 1.000$$

Trong đó, **LOC (Lines of Code)** là số dòng mã thực thi không bao gồm dòng trống và dòng chú thích (`//`, `/* ... */`). Toàn bộ tệp JSON đầu ra của ESLint được tổng hợp tự động để đảm bảo độ chính xác tuyệt đối.

### 2.2. Giải thích giới hạn công cụ và phương án thay thế cho SonarQube & Checkstyle
- **Đối với Checkstyle:** Checkstyle là công cụ kiểm tra chuẩn mã nguồn dành riêng cho ngôn ngữ Java. Do hệ thống **Car Service Center** được phát triển hoàn toàn bằng TypeScript (Express 5 + Next.js 16 + AWS CDK), công cụ tương đương được cấu hình chính thức trong cả môi trường phát triển lẫn GitHub Actions CI/CD (`.github/workflows/ci.yml`, Stage 2) là **ESLint** kết hợp **TypeScript Compiler (`tsc --noEmit`)**.
- **Đối với SonarQube:** Tại thời điểm kiểm tra trên máy cục bộ (05/12/2026), môi trường không có máy chủ SonarQube/SonarCloud đang hoạt động và dịch vụ Docker Desktop không khởi chạy. Để đảm bảo báo cáo có số liệu đo kiểm thực tế thay vì bỏ trống hoặc ước đoán:
  1. **Chỉ số Blocker/Critical:** Được kiểm chứng gián tiếp qua **ESLint mức Error** (lỗi nghiêm trọng gây sai hành vi runtime/React Hooks) và **TypeScript Strict Typecheck (`tsc --noEmit`)** (lỗi biên dịch/kiểu dữ liệu). Kết quả thực tế ghi nhận rõ giới hạn chưa quét qua SonarQube Server.
  2. **Chỉ số Tỷ lệ mã trùng lặp (Duplication):** Được đo trực tiếp trên toàn bộ **123.596 LOC** bằng thuật toán phát hiện khối trùng lặp cửa sổ trượt (**10 dòng mã chuẩn hóa liên tiếp**, loại trừ `import`, dấu ngoặc đơn lẻ, dòng trống và chú thích — tương đồng nguyên lý Copy-Paste Detector của SonarQube).

---

## 3. Bảng tổng hợp kết quả phân tích tĩnh

**Bảng 3.1: Kết quả phân tích tĩnh mã nguồn ở lần build cuối**

| Metric | Công cụ | Cam kết | Kết quả |
|---|---|---|---|
| Số lỗi lint trên 1000 dòng mã | Checkstyle, ESLint | 0 | **0,008** lỗi Error / 1.000 LOC (tổng **1 lỗi Error** trên 122.815 LOC; riêng Backend: **0**, Customer Web: **0**, Internal Web: **1**; ngoài ra có 1.329 cảnh báo Warning ≈ 10,821 / 1.000 LOC). *(Checkstyle không áp dụng cho TypeScript)* |
| Số issue mức Blocker/Critical | SonarQube | 0 | **Chưa đo trực tiếp bằng SonarQube** *(không có SonarQube Server cục bộ)*. Đo thay thế bằng TypeScript Strict (`tsc --noEmit`): **0 lỗi** trên cả 4 phân hệ; ESLint mức Error: **1 lỗi** (`react-hooks/refs` tại `internal-web`) |
| Tỷ lệ mã trùng lặp | SonarQube | ≤ 3% | **6,78%** (`8.378 / 123.596` LOC — đo bằng thuật toán phát hiện khối trùng lặp 10 dòng chuẩn hóa thay thế SonarQube cục bộ; **chưa đạt ngưỡng ≤ 3%**) |

---

## 4. Phân tích chi tiết kết quả theo từng phân hệ

### 4.1. Kết quả ESLint và TypeScript Typecheck

**Bảng 4.1: Chi tiết kết quả ESLint và TypeScript (`tsc --noEmit`) theo phân hệ**

| Phân hệ | Số tệp quét | LOC | Lỗi `tsc` | Lỗi ESLint (Error) | Error / 1.000 LOC | Cảnh báo ESLint (Warning) | Warning / 1.000 LOC | Trạng thái |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| Backend (`src/backend/src`) | 187 | 41.691 | 0 | **0** | 0,000 | 610 | 14,631 | Đạt Error = 0 |
| Customer Web (`customer-web`) | 87 | 18.942 | 0 | **0** | 0,000 | 118 | 6,230 | Đạt Error = 0 |
| Internal Web (`internal-web`) | 257 | 62.182 | 0 | **1** | 0,016 | 601 | 9,665 | Còn 1 lỗi Error |
| AWS CDK (`infra`) | 6 | 559 | 0 | *(không cấu hình ESLint)* | — | — | — | Đạt `tsc` = 0 |
| **Tổng phạm vi ESLint** | **531** | **122.815** | **0** | **1** | **0,008** | **1.329** | **10,821** | **Cần xử lý 1 Error** |

#### Chi tiết lỗi ESLint mức Error duy nhất được phát hiện
- **Tệp:** `src/frontend/apps/internal-web/src/hooks/useMonitoringPoll.ts` (dòng `17`)
- **Quy tắc vi phạm:** `react-hooks/refs` (`Error: Cannot access refs during render`)
- **Đoạn mã vi phạm:** Gán trực tiếp `fetcherRef.current = fetcher;` trong thân render của custom hook thay vì bên trong `useEffect`.
- **Ảnh hưởng:** Vi phạm quy tắc React 19 Compiler / Hooks purity; có thể gây hành vi không nhất quán khi React thực hiện concurrent rendering.
- **Khuyến nghị xử lý:** Chuyển phép cập nhật `fetcherRef.current = fetcher;` vào `useEffect(() => { fetcherRef.current = fetcher; }, [fetcher]);`.

### 4.2. Phân tích cảnh báo (Code Smells & Maintainability)
Mặc dù toàn dự án chỉ có 1 lỗi mức Error và 0 lỗi biên dịch TypeScript, hệ thống còn **1.329 cảnh báo (Warnings)** phản ánh các nhóm code smell cần cải thiện về độ an toàn kiểu và khả năng bảo trì:

**Bảng 4.2: Top quy tắc cảnh báo (Warning) phổ biến nhất trên toàn dự án**

| Quy tắc ESLint | Backend | Customer Web | Internal Web | Tổng cộng | Tác động chất lượng (Code Smell) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `@typescript-eslint/no-explicit-any` | 567 | 50 | 403 | **1.020** | Làm giảm độ an toàn kiểu tĩnh của TypeScript (chiếm 76,7% tổng cảnh báo) |
| `react-hooks/set-state-in-effect` | — | 37 | 97 | **134** | Gọi `setState` đồng bộ trong `useEffect`, dễ gây thừa chu kỳ render |
| `@typescript-eslint/no-unused-vars` | 23 | 3 | 35 | **61** | Biến/tham số khai báo nhưng không sử dụng (dead code) |
| `react-hooks/exhaustive-deps` | — | 8 | 26 | **34** | Thiếu phụ thuộc trong mảng dependency của Hook, tiềm ẩn stale closure |
| `react/no-unescaped-entities` | — | 8 | 10 | **18** | Ký tự nháy chưa escape trong JSX |
| `react-hooks/immutability` | — | 3 | 11 | **14** | Thay đổi giá trị biến/tham chiếu không bất biến trong render |
| `no-useless-assignment` | 9 | 0 | 0 | **9** | Gán giá trị không bao giờ được đọc lại |
| `@next/next/no-img-element` & `no-location-assign-relative-destination` | — | 7 | 9 | **16** | Chưa tối ưu thẻ `<Image />` của Next.js / điều hướng tương đối |
| Các cảnh báo khác (`prefer-const`, `no-require-imports`, `purity`, `a11y`...) | 11 | 2 | 10 | **23** | Tiểu tiết về phong cách và khả năng tiếp cận |
| **Tổng cộng** | **610** | **118** | **601** | **1.329** | — |

### 4.3. Phân tích tỷ lệ mã trùng lặp (Code Duplication)

**Bảng 4.3: Tỷ lệ mã trùng lặp theo phân hệ (khối ≥ 10 dòng mã chuẩn hóa)**

| Phân hệ | Dòng mã thực thi (LOC) | Dòng trùng lặp | Tỷ lệ trùng lặp (%) | So với cam kết (≤ 3%) |
| :--- | :---: | :---: | :---: | :---: |
| Backend (`src/backend/src`) | 41.691 | 2.536 | 6,08% | Chưa đạt |
| Customer Web (`customer-web`) | 18.942 | 1.618 | 8,54% | Chưa đạt |
| Internal Web (`internal-web`) | 62.182 | 4.206 | 6,76% | Chưa đạt |
| Shared Packages (`packages/shared`) | 222 | 18 | 8,11% | Chưa đạt |
| AWS CDK Infra (`infra/lib`) | 559 | 0 | **0,00%** | Đạt |
| **Tổng toàn dự án** | **123.596** | **8.378** | **6,78%** | **Chưa đạt** |

**Bảng 4.4: Các tệp điểm nóng trùng lặp mã nguồn lớn nhất**

| STT | Đường dẫn tệp | Phân hệ | Số dòng trùng | Tổng LOC | Tỷ lệ (%) | Nguyên nhân chính |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| 1 | `src/backend/src/services/work-order.service.ts` | Backend | 461 | 3.442 | 13,39% | Tệp dịch vụ quá lớn (God Service), lặp lại các khối truy vấn include Prisma và kiểm tra trạng thái |
| 2 | `src/backend/src/services/system-config.service.ts` | Backend | 417 | 1.003 | 41,58% | Lặp cấu trúc đọc/ghi/validate từng khóa cấu hình hệ thống |
| 3 | `src/frontend/apps/internal-web/src/lib/api/system-config.api.ts` | Internal Web | 383 | 484 | 79,13% | Lặp định nghĩa hàm gọi API và kiểu dữ liệu cấu hình |
| 4 | `src/frontend/apps/internal-web/src/components/dashboard/DashboardActionTable.tsx` và `.../advisor/dashboard/DashboardActionTable.tsx` | Internal Web | 198 × 2 | 223 / 219 | 88,79% / 90,41% | Sao chép gần như nguyên vẹn component bảng hành động giữa hai thư mục dashboard |
| 5 | `customer-web/.../AddressAutocompleteInput.tsx` và `internal-web/.../AddressAutocompleteInput.tsx` | Customer & Internal Web | 195 × 2 | 227 / 233 | 85,90% / 83,69% | Sao chép component giữa 2 app thay vì đưa vào `packages/shared/ui` |
| 6 | `customer-web/.../CustomerBookingModal.tsx` & `internal-web/.../CreateAppointmentModal.tsx` | Customer & Internal Web | 195 / 194 | 1.121 / 1.240 | 17,40% / 15,65% | Form đặt lịch lớn lặp lại logic chọn khung giờ và validation |

### 4.4. Đánh giá vấn đề Maintainability khác
- **Tệp quá dài (Large File / God Module):** Một số tệp vượt 1.000 dòng mã (tiêu biểu `work-order.service.ts` với 3.442 LOC, `CreateAppointmentModal.tsx` 1.240 LOC, `CustomerBookingModal.tsx` 1.121 LOC, `(admin)/accounts/page.tsx` 1.090 LOC), làm tăng chi phí bảo trì và dễ phát sinh trùng lặp.
- **Tỷ lệ chú thích (Comment Ratio):** Toàn dự án có 2.998 dòng chú thích trên 123.596 LOC (≈ 2,43%), tập trung tốt ở Backend (5,16%), còn khá mỏng ở Customer Web (1,00%) và Internal Web (1,03%).

---

## 5. Bằng chứng kỹ thuật lưu trữ

Toàn bộ tệp đầu ra gốc từ các lần chạy kiểm tra thực tế được lưu tại thư mục `docs/quality-reports/evidence/`:
- Kết quả ESLint Backend (JSON & Text): `evidence/eslint-backend.json`, `evidence/eslint-backend.txt`
- Kết quả ESLint Customer Web (JSON & Text): `evidence/eslint-customer-web.json`, `evidence/eslint-customer-web.txt`
- Kết quả ESLint Internal Web (JSON & Text): `evidence/eslint-internal-web.json`, `evidence/eslint-internal-web.txt`
- Bảng tổng hợp chỉ số ESLint: `evidence/eslint-summary.json`
- Kết quả TypeScript Typecheck (`tsc --noEmit`): `evidence/tsc-backend.txt`, `evidence/tsc-customer-web.txt`, `evidence/tsc-internal-web.txt`, `evidence/tsc-infra.txt`
- Thống kê LOC & định dạng mã nguồn: `evidence/loc-and-style-summary.json`
- Báo cáo chi tiết khối mã trùng lặp: `evidence/duplication-report.json`

---

## 6. Kết luận và khuyến nghị

### 6.1. Đánh giá tổng quan
- **Điểm mạnh:** Hệ thống đạt **0 lỗi biên dịch TypeScript (`strict: true`)** trên toàn bộ 4 phân hệ (Backend, Customer Web, Internal Web, AWS CDK Infra); Backend và Customer Web đạt **0 lỗi ESLint Error**; quy trình kiểm tra tĩnh đã được tích hợp tự động vào Stage 2 của GitHub Actions CI/CD (`.github/workflows/ci.yml`).
- **Điểm chưa đạt cam kết:**
  1. Còn **1 lỗi ESLint Error** (`react-hooks/refs` tại `internal-web/src/hooks/useMonitoringPoll.ts:17`), khiến mật độ lỗi chung là **0,008 / 1.000 LOC** (chưa đạt tuyệt đối `0`).
  2. Tỷ lệ mã trùng lặp đo cục bộ là **6,78%** (cao hơn ngưỡng cam kết **≤ 3%**).
  3. Chưa chạy quét trực tiếp trên máy chủ **SonarQube/SonarCloud** để lấy báo cáo chính thức về Bugs/Vulnerabilities/Code Smells.

### 6.2. Khuyến nghị khắc phục theo thứ tự ưu tiên
1. **Ưu tiên 1 (Xử lý ngay để đạt 0 lỗi lint):** Di chuyển dòng gán `fetcherRef.current = fetcher` tại `useMonitoringPoll.ts:17` vào trong `useEffect`.
2. **Ưu tiên 2 (Giảm trùng lặp xuống ≤ 3%):** Gộp `AddressAutocompleteInput.tsx` về `src/frontend/packages/shared/ui`, hợp nhất 2 tệp `DashboardActionTable.tsx`, và tách `work-order.service.ts` cùng `system-config.service.ts` theo từng nhóm nghiệp vụ nhỏ.
3. **Ưu tiên 3 (Giảm nợ kỹ thuật `any` và hoàn thiện SonarQube):** Thay thế dần các kiểu `any` (1.020 cảnh báo) bằng DTO/interface chuẩn từ Prisma và kết nối dự án với **SonarCloud** trong `.github/workflows/ci.yml` để tự động xuất chứng nhận Blocker/Critical = 0 và Duplication ≤ 3% ở mỗi Pull Request.
