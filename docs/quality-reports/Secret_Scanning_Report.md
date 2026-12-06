# BÁO CÁO QUÉT SECRET VÀ THÔNG TIN NHẠY CẢM (SECRET SCANNING REPORT)

| Thông tin chung | Chi tiết |
| :--- | :--- |
| **Tên dự án** | Car Service Center — Xây dựng website hỗ trợ điều hành dịch vụ và kiểm soát chất lượng tại trung tâm bảo dưỡng sửa chữa ô tô |
| **Nhóm thực hiện** | Nhóm 47 — Trác Ngọc Đăng Khoa (23110243), Nguyễn Thành Tin (23110340) |
| **Giảng viên hướng dẫn** | TS. Lê Văn Vinh |
| **Thời điểm kiểm tra** | 05/12/2026 (22:16 – 22:30 UTC+7) |
| **Phiên bản mã nguồn (Git)** | Nhánh `feat/manager` — Commit `24479528` (`244795282b03b619a86fb184d6423a03ebb10eca`, ngày `2026-12-05 18:27:53 +0700`) |
| **Phạm vi kiểm tra** | Toàn bộ tệp đang theo dõi trong Git (`git ls-files`) và rà soát lịch sử Git (`git log --all`) |

---

## 1. Thông tin chung và phương pháp thực hiện

### 1.1. Mục đích kiểm tra
Đánh giá mức độ an toàn bảo mật của repository **Car Service Center** nhằm bảo đảm không có khóa API (API Key), mã truy cập (Access Token), mật khẩu cơ sở dữ liệu (Database Credentials), khóa bí mật JWT/Webhook (SePay/Cloudinary/Gemini/SMTP) hoặc Private Key bị lộ trong mã nguồn hiện tại và rà soát các rủi ro tồn đọng trong lịch sử Git.

### 1.2. Phạm vi quét
Quá trình kiểm tra bao phủ toàn bộ các nhóm tài nguyên trong repository:
- Mã nguồn ứng dụng Backend (`src/backend/src/**`, `src/backend/prisma/**`, `src/backend/tests/**`).
- Mã nguồn ứng dụng Frontend (`src/frontend/apps/customer-web/**`, `src/frontend/apps/internal-web/**`, `src/frontend/packages/shared/**`, `src/frontend/e2e/**`).
- Tệp cấu hình môi trường mẫu (`src/backend/.env.example`) và kiểm tra trạng thái theo dõi tệp `.env` thật trong Git.
- Tệp cấu hình hạ tầng AWS CDK (`infra/**`), Nginx & Docker (`docker-compose.yml`, `deploy/**`), và pipeline CI/CD (`.github/workflows/ci.yml`, `cd.yml`, `rollback.yml`).
- Tệp cấu hình quét secret của dự án (`.gitleaks.toml`, `.gitleaksignore`, `.gitignore`) và lịch sử commit Git (`git log --all`).

### 1.3. Công cụ, phiên bản và giới hạn môi trường cục bộ

**Bảng 1.1: Công cụ quét Secret được cấu hình và thực thi**

| Công cụ / Phương pháp | Phiên bản / Cấu hình | Vai trò & Trạng thái thực tế |
| :--- | :--- | :--- |
| **Gitleaks (CI/CD GitHub Actions)** | `gitleaks/gitleaks-action@v2` kết hợp `.gitleaks.toml` và `.gitleaksignore` (`fetch-depth: 0`) | Đã cấu hình bắt buộc ở **Stage 4 — Security & Dependency Scan** trong `.github/workflows/ci.yml` (dòng 277–281) và `.github/workflows/cd.yml` |
| **Gitleaks CLI (Máy cục bộ)** | Không cài sẵn binary trên PATH; Docker Desktop chưa chạy | **Giới hạn môi trường cục bộ:** Không chạy trực tiếp được lệnh `gitleaks detect` tại máy kiểm tra ngày 05/12/2026 |
| **Bộ quét đối chiếu cục bộ (Gitleaks-equivalent Pattern & Git History Audit)** | Python 3.12 + Git CLI (`git ls-files`, `git log --all`) | **Đã chạy thực tế** ngày 05/12/2026 trên toàn bộ các tệp đang theo dõi trong Git tại HEAD (`24479528`) và rà soát lịch sử commit đối với tệp `.env`, khóa AWS (`AKIA*`), Google/Gemini (`AIza*`), GitHub PAT (`ghp_*`), Private Key, JWT cứng và chuỗi kết nối CSDL |

*Nguyên tắc bảo mật báo cáo: Toàn bộ kết quả quét và tệp bằng chứng đã được làm sạch (sanitized), tuyệt đối không hiển thị bất kỳ giá trị API Key, Password hay Secret thực tế nào.*

---

## 2. Bảng tổng hợp kết quả quét Secret

**Bảng 2.1: Kết quả quét Secret ở lần build cuối**

| Metric | Công cụ | Cam kết | Kết quả |
|---|---|---|---|
| Số secret hoặc khóa API lộ trong repository | Gitleaks | 0 | **0 secret thực tế tại HEAD** (`24479528`: 0 tệp `.env` theo dõi trong Git, 5 cảnh báo đều là False Positive; CI/CD chạy `gitleaks/gitleaks-action@v2` với `.gitleaks.toml` & `.gitleaksignore`). *Lưu ý lịch sử Git: có 2 phát hiện lịch sử đã được xóa khỏi HEAD ở các commit cũ (xem Mục 3.3)* |

---

## 3. Phân tích chi tiết kết quả phát hiện

### 3.1. Kiểm tra tệp cấu hình môi trường (`.env`) tại HEAD
- Tệp `.gitignore` (dòng 4) đã khai báo loại trừ `.env`.
- Kết quả chạy `git ls-files` xác nhận có **0 tệp `.env` thật** (ngoài tệp mẫu `.env.example`) đang được theo dõi trong Git tại commit `24479528`.
- Trên môi trường Production/Staging AWS, toàn bộ biến nhạy cảm được quản lý tập trung bằng **AWS SSM Parameter Store (`SecureString`)** dưới prefix `/car-service/prod/*` và `/car-service/staging/*`, và pipeline GitHub Actions xác thực bằng **GitHub OIDC** (không lưu AWS Access Key/Secret Key tĩnh).

### 3.2. Phân loại 5 cảnh báo False Positive tại HEAD
Quá trình quét toàn bộ tệp đang theo dõi tại HEAD ghi nhận **5 cảnh báo khớp mẫu (pattern match)**. Sau khi kiểm tra thủ công trực tiếp từng dòng mã nguồn, cả **5/5 cảnh báo đều được xác nhận là False Positive (không chứa bí mật thật)**:

**Bảng 3.1: Danh sách các trường hợp False Positive tại HEAD (`24479528`)**

| STT | Vị trí tệp (Dòng) | Loại mẫu khớp | Phân loại | Mức độ rủi ro | Giải thích xác minh | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | `SETUP_GUIDE.md` (dòng 37) | `db-url-with-pass` | False Positive | Không có | Dòng chú thích cú pháp minh họa (`# Định dạng: mysql://USER:PASSWORD@HOST:PORT/DATABASE_NAME`) | Đã xác minh an toàn |
| 2 | `deploy/scripts/seed-ssm.ps1` (dòng 67) | `db-url-with-pass` | False Positive | Không có | Giá trị mẫu giữ chỗ (placeholder) cho môi trường Production (`USER:PASSWORD@RDS_ENDPOINT`) | Đã xác minh an toàn |
| 3 | `deploy/scripts/seed-ssm.ps1` (dòng 108) | `db-url-with-pass` | False Positive | Không có | Giá trị mẫu giữ chỗ (placeholder) cho môi trường Staging (`USER:PASSWORD@RDS_ENDPOINT`) | Đã xác minh an toàn |
| 4 | `src/frontend/apps/internal-web/src/app/(admin)/accounts/page.tsx` (dòng 270) | `generic-secret-assign` | False Positive | Không có | Chuỗi thông báo lỗi giao diện tiếng Việt kiểm tra trường mật khẩu rỗng | Đã xác minh an toàn |
| 5 | `src/frontend/apps/internal-web/src/app/(admin)/accounts/page.tsx` (dòng 272) | `generic-secret-assign` | False Positive | Không có | Chuỗi thông báo lỗi giao diện tiếng Việt kiểm tra độ dài tối thiểu mật khẩu | Đã xác minh an toàn |

### 3.3. Rà soát lịch sử Git và cấu hình miễn trừ Gitleaks (`.gitleaks.toml` & `.gitleaksignore`)
Kiểm tra lịch sử commit (`git log --all`) và hai tệp cấu hình Gitleaks của dự án ghi nhận các mục lịch sử sau:

**Bảng 3.2: Tổng hợp các phát hiện lịch sử Git và quy tắc miễn trừ Gitleaks**

| STT | Commit | Vị trí tệp | Loại phát hiện | Phân loại thực tế | Mức độ rủi ro | Trạng thái xử lý |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | `4d5af20d` (09/09/2026) | `src/backend/.env` | Tệp cấu hình môi trường cục bộ bị commit nhầm lúc khởi tạo khung dự án | Sự cố lịch sử (Historical Exposure) | Trung bình (nếu thông tin cục bộ còn tái sử dụng) | Đã xóa khỏi Git ở commit `a30419b4` (cùng ngày 09/09/2026) và chặn bằng `.gitignore`; chưa viết lại lịch sử Git |
| 2 | `85fb230e` | `SETUP_GUIDE.md` (dòng 40) | `generic-api-key` | Sự cố lịch sử đã gỡ bỏ tại HEAD | Thấp | Đã xóa khỏi HEAD và ghi nhận miễn trừ lịch sử trong `.gitleaksignore` (commit `c9486219`) |
| 3 | `d73e0577` | `src/backend/tests/unit/auth/profile-controller.spec.ts` (dòng 235–236) | `generic-api-key` | False Positive (mật khẩu giả lập dùng trong unit test) | Không có | Đã miễn trừ trong `.gitleaksignore` |
| 4 | `a26ff51c` | `src/backend/tests/unit/ai/ai-system-hardening.spec.ts` (dòng 432, 471) | `generic-api-key` | False Positive (chuỗi khóa giả lập kiểm thử failover AI) | Không có | Đã miễn trừ trong `.gitleaksignore` (commit `97c86b07`) |
| 5 | Toàn repo | `.gitleaks.toml` (allowlist) | `ci_jwt_secret_key_123456789`, `REPLACE_WITH_.*` | False Positive (khóa test CI và placeholder mẫu SSM) | Không có | Đã cấu hình allowlist tường minh trong `.gitleaks.toml` (commit `6cfe4ede`) |

---

## 4. Bằng chứng kỹ thuật lưu trữ

Các bằng chứng đã làm sạch (không chứa dữ liệu bí mật) được lưu tại `docs/quality-reports/evidence/`:
- Kết quả quét tệp đang theo dõi tại HEAD: `evidence/secret-scan-working-tree.json`
- Nhật ký kiểm tra lịch sử Git và commit liên quan `.env` / Gitleaks: `evidence/secret-scan-git-history.txt`
- Cấu hình Gitleaks đang áp dụng trong repository: `.gitleaks.toml`, `.gitleaksignore`, `.github/workflows/ci.yml` (Stage 4)

---

## 5. Kết luận, đánh giá rủi ro và khuyến nghị

### 5.1. Kết luận
- Tại phiên bản mã nguồn hiện tại (`24479528`), hệ thống **đạt chỉ tiêu cam kết 0 secret / khóa API lộ trong repository làm việc (HEAD)**.
- Dự án đã thiết lập quy trình phòng thủ nhiều lớp: loại trừ `.env` trong `.gitignore`, tách biệt toàn bộ bí mật production sang **AWS SSM Parameter Store (`SecureString`)**, dùng **GitHub OIDC** thay vì AWS Access Key tĩnh, và tự động quét **Gitleaks** ở mọi Pull Request/Deploy trên GitHub Actions.

### 5.2. Khuyến nghị tăng cường bảo mật
1. **Xoay vòng khóa cục bộ cũ (nếu có):** Đối với tệp `src/backend/.env` từng xuất hiện trong lịch sử commit `4d5af20d` (09/09/2026), cần bảo đảm mọi thông tin cấu hình trong tệp đó (nếu từng dùng khóa thật) đã được xoay vòng (rotate) và không trùng với môi trường Staging/Production.
2. **Cài đặt `gitleaks` cục bộ / Pre-commit Hook:** Khuyến nghị thành viên nhóm cài đặt `gitleaks` ở máy cá nhân hoặc tích hợp pre-commit hook để chặn lộ secret ngay trước khi tạo commit thay vì chờ đến bước CI trên GitHub Actions.
3. **Đính kèm log chạy Gitleaks từ GitHub Actions:** Khi nộp bản cuối, có thể bổ sung thêm ảnh chụp màn hình bước `Gitleaks Secret Scan` xanh trên tab GitHub Actions của lần build cuối cùng để bổ trợ cho báo cáo kiểm tra cục bộ.
