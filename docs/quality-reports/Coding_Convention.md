# TÀI LIỆU QUY CHUẨN LẬP TRÌNH (CODING CONVENTION)

| Thông tin chung | Chi tiết |
| :--- | :--- |
| **Tên dự án** | Car Service Center — Xây dựng website hỗ trợ điều hành dịch vụ và kiểm soát chất lượng tại trung tâm bảo dưỡng sửa chữa ô tô |
| **Nhóm thực hiện** | Nhóm 47 — Trác Ngọc Đăng Khoa (23110243), Nguyễn Thành Tin (23110340) |
| **Giảng viên hướng dẫn** | TS. Lê Văn Vinh |
| **Thời điểm đối chiếu** | 05/12/2026 |
| **Phiên bản mã nguồn (Git)** | Nhánh `feat/manager` — Commit `24479528` (`244795282b03b619a86fb184d6423a03ebb10eca`) |
| **Phạm vi áp dụng** | Toàn bộ mã nguồn Backend (`src/backend`), Frontend Monorepo (`src/frontend`) và Hạ tầng IaC (`infra`) |

---

## 1. Giới thiệu và mục đích

Tài liệu **Quy chuẩn lập trình (Coding Convention)** mô tả thống nhất các quy tắc viết mã, tổ chức thư mục, thiết kế API, xử lý lỗi, bảo mật và quy trình Git đang được áp dụng thực tế trong dự án **Car Service Center**. Mục đích của tài liệu là:
- Bảo đảm tính nhất quán, dễ đọc và dễ bảo trì giữa các thành viên phát triển trên cả hai tầng Backend và Frontend.
- Giảm thiểu lỗi lập trình thường gặp thông qua kiểm tra tĩnh tự động (ESLint, TypeScript `strict`).
- Phân tách rõ giữa **quy chuẩn đã áp dụng thực tế** và **khuyến nghị cải thiện** đối với những điểm mã nguồn hiện tại chưa đồng bộ hoàn toàn.

---

## 2. Phạm vi áp dụng

Quy chuẩn áp dụng cho toàn bộ mã nguồn trong repository `car-service-center-web`:
- **Backend (`src/backend`):** REST API, Socket.IO, Prisma Schema, Background Cron Jobs và Unit/Integration Tests.
- **Frontend (`src/frontend`):** Hai ứng dụng Next.js (`apps/customer-web`, `apps/internal-web`), thư viện dùng chung (`packages/shared/ui`, `packages/shared/lib`) và kiểm thử E2E (`e2e`).
- **Hạ tầng (`infra`):** Các Stack AWS CDK v2 viết bằng TypeScript.

---

## 3. Công nghệ và ngôn ngữ lập trình

**Bảng 3.1: Ngăn xếp công nghệ cốt lõi của dự án**

| Tầng hệ thống | Công nghệ & Phiên bản chính (theo `package.json`) |
| :--- | :--- |
| **Ngôn ngữ chính** | TypeScript `5.9.3` (`strict: true` trên toàn bộ `tsconfig.json`) |
| **Backend (`src/backend`)** | Node.js `20+`, Express `5.2.1`, Prisma ORM `5.22.0` (MySQL 8), Redis (`ioredis` `6.0.0`), Joi `18.2.9`, JWT + `bcrypt`, Socket.IO `4.8.3`, Winston `3.19.0`, Helmet `8.3.0`, Vitest `5.0.3` |
| **Frontend (`src/frontend`)** | Next.js `16.4.6` (App Router), React `19.2.8`, Tailwind CSS `v4`, Redux Toolkit `2.12.0`, Axios `1.20.0`, Socket.IO Client `4.8.4`, Playwright `1.64.1` |
| **Hạ tầng & CI/CD** | AWS CDK v2 (`infra/`), Docker Compose, Nginx, GitHub Actions (`ci.yml`, `cd.yml`, `rollback.yml`) |

---

## 4. Quy tắc đặt tên (Naming Conventions)

**Bảng 4.1: Quy tắc đặt tên chuẩn theo từng thành phần mã nguồn**

| Thành phần | Quy tắc | Áp dụng | Ví dụ thực tế trong dự án |
| :--- | :--- | :--- | :--- |
| **Variables & Parameters** | `camelCase`; biến boolean bắt đầu bằng `is`, `has`, `should`, `can` | Backend & Frontend | `workOrderId`, `isOriginAllowed`, `shouldLogForbidden` |
| **Functions & Methods** | `camelCase`, bắt đầu bằng động từ mô tả hành động | Backend & Frontend | `getWorkOrderById`, `completeHandover`, `verifyAccessToken` |
| **Custom React Hooks** | `camelCase`, bắt buộc tiền tố `use` | Frontend | `useMonitoringPoll`, `useNotificationSocket` |
| **Classes** | `PascalCase`, hậu tố theo vai trò (`Controller`, `Service`, `Error`, `Stack`) | Backend & Infra | `AiJobController`, `AiJobPlannerService`, `AiDomainError`, `DnsStack` |
| **React Components** | `PascalCase` (danh từ cụ thể theo miền nghiệp vụ) | Frontend | `CustomerBookingModal`, `DashboardActionTable`, `CustomerAiChatWidget` |
| **Interfaces & Types** | `PascalCase`, không dùng tiền tố `I` (ngoại trừ vài trường hợp cũ) | Backend & Frontend | `ApiResponse<T>`, `JwtPayload`, `DnsStackProps` |
| **Constants** | `UPPER_SNAKE_CASE` cho hằng số cấp module/cấu hình | Backend & Frontend | `USER_AUTH_CACHE_TTL_SECONDS`, `FORBIDDEN_DEDUP_MS`, `EMAIL_REGEX` |
| **Prisma Models & Enums** | Model/Enum: `PascalCase`; cột CSDL: `snake_case`; giá trị Enum: `UPPER_SNAKE_CASE` | Backend (`schema.prisma`) | `WorkOrder`, `AppointmentStatus.CONFIRMED`, `license_plate`, `created_at` |
| **Files (Backend)** | `kebab-case` kèm hậu tố vai trò (`.routes.ts`, `.controller.ts`, `.service.ts`, `.dto.ts`, `.middleware.ts`, `.util.ts`, `.job.ts`, `.spec.ts`) | Backend | `work-order.routes.ts`, `auth.middleware.ts`, `appointment-reminder.job.ts` |
| **Files (Frontend)** | Route Next.js: `page.tsx`, `layout.tsx`, `loading.tsx`; Component: `PascalCase.tsx`; Hook/Lib/API: `camelCase.ts` hoặc `kebab-case.ts` | Frontend | `CustomerBookingModal.tsx`, `useMonitoringPoll.ts`, `system-config.api.ts` |
| **Folders** | `kebab-case` (Route Groups Next.js dùng `(group-name)`) | Toàn dự án | `(admin)/service-categories/`, `src/middlewares/`, `packages/shared/` |

**Ví dụ Đúng (`✓`) và Sai (`✗`):**
```typescript
// ✓ Đúng: đặt tên rõ ràng theo vai trò và ngữ nghĩa
const USER_AUTH_CACHE_TTL_SECONDS = 60;
const isActiveCustomer = user.is_active && roles.includes('CUSTOMER');
async function getWorkOrderById(workOrderId: number): Promise<WorkOrderDetail> { ... }

// ✗ Sai: viết tắt khó hiểu, trộn snake_case ở biến TypeScript hoặc thiếu động từ
const ttl = 60;
const active_flag = true;
async function workOrder(id: any) { ... }
```

---

## 5. Quy chuẩn định dạng mã nguồn (Code Formatting)

Qua khảo sát trực tiếp `123.596` dòng mã (`evidence/loc-and-style-summary.json`) và tệp cấu hình hiện có:

| Hạng mục | Quy chuẩn khuyến nghị & Thực tế trong dự án | Hiện trạng đo được |
| :--- | :--- | :--- |
| **Indentation** | Thụt lề **2 dấu cách (2 spaces)**, không dùng ký tự Tab | 2 spaces chiếm ưu thế (`18.186` dòng thụt cấp 1 là 2 spaces), tuy nhiên vẫn còn một số tệp trộn 4 spaces |
| **Spacing** | Có 1 khoảng trắng sau từ khóa (`if (`, `for (`), quanh toán tử (`a + b`) và sau dấu phẩy | Tuân thủ tốt ở đa số tệp |
| **Semicolons** | Sử dụng dấu chấm phẩy `;` ở cuối câu lệnh (đặc biệt ở Backend và TypeScript thuần) | Áp dụng rộng rãi tại Backend; một số tệp JSX/TSX chưa đồng nhất |
| **Quotes** | Dấu **nháy đơn `'...'`** trong mã TypeScript/JS; dấu **nháy kép `"..."`** cho thuộc tính JSX (`className="..."`) | 49.216 nháy đơn / 32.005 nháy kép (chủ yếu ở JSX và `eslint.config.mjs` Frontend) |
| **Line Length** | Khuyến nghị tối đa **100–120 ký tự/dòng** để dễ review trên Pull Request | Có `7.204` dòng vượt 100 ký tự và `3.919` dòng vượt 120 ký tự (chủ yếu chuỗi Tailwind CSS dài) |

> **Ghi nhận thực tế & Khuyến nghị:** Backend có cài sẵn `prettier` (`^3.9.6`) trong `devDependencies`, nhưng toàn repository **chưa có tệp `.prettierrc` chung** và chưa chạy `prettier --check` trong CI. Khuyến nghị bổ sung `.prettierrc` thống nhất ở thư mục gốc (`tabWidth: 2`, `semi: true`, `singleQuote: true`, `printWidth: 100`, `trailingComma: "es5"`).

---

## 6. Quy chuẩn tổ chức thư mục và module

### 6.1. Backend (`src/backend/src`) — Kiến trúc phân lớp (Layered Architecture)
- `routes/`: Định nghĩa endpoint, gắn middleware xác thực (`authenticate`), phân quyền (`authorize` / `requirePermissions`), `idempotencyGuard` và gọi controller. **Không chứa logic nghiệp vụ.**
- `controllers/`: Trích xuất tham số từ `req`, gọi `service`, chuẩn hóa phản hồi JSON theo chuẩn envelope.
- `services/`: Chứa toàn bộ quy tắc nghiệp vụ, transaction Prisma (`prisma.$transaction`), state-machine gates (Check-in, Quotation, Execution, QC, Financial, Release, Closure).
- `dtos/`: Schema kiểm tra dữ liệu đầu vào (Joi / TypeScript types).
- `middlewares/`: Xác thực JWT/Cookie, RBAC, bảo trì, request-context, rate-limit, idempotency.
- `utils/` & `constants/`: Tiện ích dùng chung (Prisma client, Redis cache, JWT, email, AI failover, CORS) và hằng số.
- `jobs/`: Tác vụ nền `node-cron` (`appointment-reminder.job.ts`, `audit-retention.job.ts`, `maintenance-scheduler.job.ts`).
- `socket/`: Quản lý kết nối thời gian thực Socket.IO.

### 6.2. Frontend (`src/frontend`) — npm Workspaces Monorepo
- `apps/customer-web/src/`: Cổng Khách hàng (App Router phân nhóm `(public)`, `(auth)`, `(customer)`), tách `components/`, `lib/api/`, `hooks/`, `store/`.
- `apps/internal-web/src/`: Cổng Nội bộ (App Router phân nhóm theo vai trò `(admin)`, `(manager)`, `(advisor)`, `(staff)`, `(auth)`).
- `packages/shared/ui` & `packages/shared/lib`: Chứa thành phần giao diện và tiện ích dùng chung giữa hai cổng. *(Khuyến nghị di chuyển các component bị sao chép như `AddressAutocompleteInput.tsx` vào đây để giảm trùng lặp).*

---

## 7. Quy chuẩn viết Functions và Components

### 7.1. Quy chuẩn viết Functions (Backend & Shared)
- Ưu tiên **Early Return (Guard Clauses)** để giảm độ sâu lồng nhau (`if (!userId) { return ...; }`).
- Luôn khai báo rõ kiểu tham số và kiểu trả về (`Promise<void>`, `Promise<T>`) theo chế độ `strict: true`.
- Các thao tác ghi dữ liệu liên quan nhiều bảng (duyệt báo giá & giữ chỗ kho, xuất/nhập kho, thanh toán & giải tỏa tài chính) bắt buộc bọc trong `prisma.$transaction`.
- **Hạn chế sử dụng `any`** (quy tắc `@typescript-eslint/no-explicit-any`). Hiện dự án còn 1.020 cảnh báo `any` — khuyến nghị chuẩn hóa dần sang `unknown` kết hợp type guard hoặc kiểu sinh từ Prisma.

### 7.2. Quy chuẩn viết React Components & Hooks (Frontend)
- Tách biệt rõ **Server Components** (mặc định của Next.js App Router) và **Client Components** (chỉ gắn `'use client'` khi dùng state, effect, event handler hoặc browser API).
- Tuân thủ nghiêm ngặt quy tắc React 19 Hooks:
  - Không cập nhật `ref.current` trực tiếp trong quá trình render (`react-hooks/refs`).
  - Hạn chế gọi `setState` đồng bộ trong `useEffect` (`react-hooks/set-state-in-effect`); khai báo đủ mảng dependency (`react-hooks/exhaustive-deps`).
- Mọi màn hình tải dữ liệu bất đồng bộ cần xử lý đủ **4 trạng thái giao diện**: Đang tải (Loading), Trống dữ liệu (Empty), Lỗi (Error) và Có dữ liệu (Data).

**Ví dụ Đúng (`✓`) và Sai (`✗`) về React Ref trong Hook:**
```tsx
// ✓ Đúng: cập nhật ref bên trong useEffect
const fetcherRef = useRef(fetcher);
useEffect(() => {
  fetcherRef.current = fetcher;
}, [fetcher]);

// ✗ Sai: ghi ref.current trực tiếp trong thân render (vi phạm react-hooks/refs)
const fetcherRef = useRef(fetcher);
fetcherRef.current = fetcher;
```

---

## 8. Quy chuẩn xử lý Exceptions và Errors

- Sử dụng lớp lỗi miền nghiệp vụ tường minh (ví dụ `AiDomainError` có `statusCode`, `errorCode`, `details`) để tách bạch lỗi nghiệp vụ (`400`/`403`/`404`/`409`/`422`) với lỗi hệ thống không mong muốn (`500`).
- Ghi nhận log có cấu trúc bằng **Winston** (`logger.error`) kèm `traceId` (`X-Request-Id`); **tuyệt đối không trả stack trace hoặc câu lệnh SQL gốc về phía client**.
- Không để khối `catch` rỗng trừ khi có chủ đích fallback (ESLint quy định `'no-empty': ['error', { allowEmptyCatch: true }]`).

**Ví dụ Đúng (`✓`) và Sai (`✗`):**
```typescript
// ✓ Đúng: phân biệt lỗi nghiệp vụ và lỗi hệ thống, ghi log kèm traceId
try {
  const result = await aiService.generateJobSuggestions(workOrderId, targetServiceId, traceId);
  sendSuccess(res, result, 'Đề xuất công việc bằng AI thành công');
} catch (err) {
  if (err instanceof AiDomainError) {
    sendError(res, err.statusCode, err.errorCode, err.message, err.details);
    return;
  }
  logger.error('[AiJobController.getSuggestions] Unexpected error', {
    traceId,
    error: err instanceof Error ? err.message : String(err),
  });
  sendError(res, 500, 'AI_INTERNAL_ERROR', 'Hệ thống đang bận, vui lòng thử lại sau.');
}

// ✗ Sai: trả thẳng lỗi thô hoặc stack trace ra client
catch (err: any) {
  res.status(500).json({ error: err.stack });
}
```

---

## 9. Quy chuẩn viết Comments và Documentation

- **Comment giải thích "Tại sao" (Why), không lặp lại "Làm gì" (What)** của các dòng code hiển nhiên.
- Sử dụng **JSDoc (`/** ... */`)** cho các controller endpoint (ghi rõ HTTP method, route và mã UC liên quan), middleware bảo mật và các hàm tính giá/kho phức tạp.
- Mọi chú thích nghiệp vụ dùng tiếng Việt có dấu rõ ràng hoặc tiếng Anh kỹ thuật nhất quán trong cùng một tệp.

```typescript
/**
 * POST /api/work-orders/:id/apply-ai-jobs
 * Áp dụng danh sách công việc đã được Cố vấn dịch vụ chọn lọc vào phiếu công việc (UC-34).
 */
```

---

## 10. Quy chuẩn thiết kế API và xử lý dữ liệu

Tuân thủ tài liệu chuẩn nội bộ `.agents/rules/API_CONVENTION.md`:
- **Định dạng & Đường dẫn:** JSON UTF-8; khóa JSON dùng `camelCase`, cột Prisma/MySQL dùng `snake_case`, URL dùng `kebab-case` số nhiều (ví dụ `/api/work-orders/:id/handover`).
- **Cấu trúc phản hồi chuẩn (Standard Response Envelope):**
  - Thành công: `{ success: true, code, message, data, meta?, timestamp }`.
  - Thất bại: `{ success: false, code, message, error: { code: 'UPPER_SNAKE_CASE', details? }, timestamp }`.
  - *(Ghi nhận thực tế: Một vài endpoint cũ như `auth.middleware.ts:93` vẫn trả `{ status: 'error', message }` — khuyến nghị đồng bộ hoàn toàn về chuẩn `{ success: false, code, message, error, timestamp }` ở các lần bảo trì tiếp theo).*
- **Mã trạng thái HTTP chuẩn:** `200` (OK), `201` (Created), `400` (Validation), `401` (Unauthorized), `403` (Forbidden), `404` (Not Found), `409` (State Conflict), `422` (Business Gate Failed), `429` (Rate Limit / Lockout), `500` (Internal Error).
- **Idempotency:** Các API tài chính/bàn giao quan trọng (`POST /api/invoices`, `POST /api/invoices/:id/issue`, `POST /api/invoices/:id/payments`, `POST /api/work-orders/:id/handover`, `POST /api/work-orders/:id/apply-ai-jobs`) bắt buộc gắn `idempotencyGuard` tránh xử lý trùng lặp.

---

## 11. Quy chuẩn bảo mật trong lập trình

Các biện pháp bảo mật đã được triển khai thực tế trong mã nguồn:
- **Xác thực & Phiên đăng nhập:** Mật khẩu băm bằng `bcrypt`; tách biệt cookie theo cổng (`customer_jwt` và `staff_jwt`, không dùng chéo giữa cổng khách và cổng nội bộ); hỗ trợ thu hồi phiên bằng Redis blacklist (`bl_jti`, `token_invalid_before`) và khóa tạm brute-force sau 5 lần sai mật khẩu.
- **Phân quyền đa tầng (RBAC & Ownership):** Mọi route bảo vệ đều gắn `authenticate` + `authorize(...)` hoặc `requirePermissions(...)`; dữ liệu của Khách hàng kiểm tra quyền sở hữu `user_id === req.user.id` trước khi trả về.
- **Bảo vệ HTTP & Dữ liệu:** Bật `helmet()`, `Permissions-Policy`, danh sách whitelist `CORS_ORIGINS`, giới hạn kích thước JSON body `1mb`, chống SQL Injection nhờ truy vấn tham số hóa qua Prisma ORM.
- **Bảo mật Webhook & Bí mật:** Xác thực chữ ký/khóa bí mật ở `POST /api/payments/sepay/ipn`; không lưu khóa thật trong mã nguồn (quản lý qua `.env` cục bộ bị `.gitignore` loại trừ và AWS SSM `SecureString` trên cloud).

---

## 12. Quy chuẩn quản lý Git và đặt tên Branch/Commit

### 12.1. Chiến lược nhánh (Branching Strategy)
Qua kiểm tra `git branch -a` và `.github/workflows/cd.yml`:
- `main`: Nhánh sản phẩm ổn định — đẩy mã hoặc gắn tag `v*.*.*` tự động kích hoạt CD triển khai **Production** (`carservice.id.vn`).
- `develop`: Nhánh tích hợp — merge Pull Request tự động triển khai **Staging** (`staging.carservice.id.vn`).
- `feat/<module>`: Nhánh tính năng theo phân hệ/vai trò (ví dụ thực tế: `feat/admin`, `feat/manager`, `feat/sa`, `feat/staff`, `feat/customer`, `feat/deploy-aws`, `feat/enhancement`).

### 12.2. Quy chuẩn thông điệp Commit (Conventional Commits)
- Cấu trúc chuẩn: `<type>(<scope>): <mô tả ngắn gọn>`
- Các `type` đang dùng phổ biến trong dự án: `feat`, `fix`, `refactor`, `chore`, `docs`, `ci`, `perf`, `test`.
- **Ví dụ thực tế từ lịch sử Git:**
  - `fix(backend): replace control-char regexes with stripControlChars helper and clear unused report vars`
  - `chore(security): add .gitleaks.toml allowlist for CI dummy secrets and SSM placeholders`
  - `feat(ai): upgrade AI architecture, chatbot SSE streaming UX, guardrails and advisor UI`
- **Thống kê tuân thủ thực tế:** Trong 50 commit gần nhất tính đến `24479528`, có **37/50 commit (74,0%)** tuân thủ chuẩn Conventional Commits, **12/50 (24,0%)** là commit `Merge pull request`, và chỉ **1/50 (2,0%)** không theo tiền tố chuẩn (tỷ lệ tuân thủ trên các commit thường không phải merge đạt **37/38 ≈ 97,4%**).

---

## 13. Công cụ hỗ trợ kiểm tra và duy trì Coding Convention

**Bảng 13.1: Hệ thống công cụ tự động kiểm soát Coding Convention**

| Công cụ | Vị trí cấu hình | Thời điểm thực thi | Vai trò kiểm soát |
| :--- | :--- | :--- | :--- |
| **ESLint (Backend)** | `src/backend/eslint.config.mjs` | Local (`npm run lint`) & CI Stage 2 | Kiểm tra lỗi cú pháp, biến thừa, `any`, quy tắc TypeScript |
| **ESLint (Frontend)** | `apps/{customer,internal}-web/eslint.config.mjs` | Local (`npm run lint`) & CI Stage 2 | Kiểm tra React Hooks, Next.js Core Web Vitals, TypeScript |
| **TypeScript (`tsc --noEmit`)** | `tsconfig.json` tại từng workspace (`strict: true`) | Local (`npm run typecheck`) & CI Stage 2 | Bảo đảm an toàn kiểu dữ liệu tuyệt đối trước khi build |
| **Prisma Validate** | `src/backend/prisma/schema.prisma` | CI Stage 2 (`npx prisma validate`) | Kiểm tra tính hợp lệ của lược đồ CSDL và quan hệ |
| **Gitleaks + Trivy + npm audit** | `.gitleaks.toml`, `.gitleaksignore`, `.github/workflows/ci.yml` | CI/CD Stage 4 | Chặn lộ secret và lỗ hổng thư viện phụ thuộc |
| **Prettier** *(Khuyến nghị hoàn thiện)* | Đã cài ở `src/backend/package.json`, chưa có `.prettierrc` gốc | Chưa tự động hóa trong CI | Đề xuất bổ sung `.prettierrc` + pre-commit hook để chuẩn hóa 100% thụt lề, dấu nháy và độ dài dòng |

---

## 14. Kết luận và đánh giá

Hệ thống **Car Service Center** đã hình thành nền tảng quy chuẩn lập trình rõ ràng, nhất quán với kiến trúc TypeScript Full-Stack Monorepo (Express 5 + Prisma + Next.js 16 + AWS CDK), được bảo vệ bằng TypeScript `strict: true`, ESLint ở cả 3 ứng dụng chính và pipeline CI 4 chặng trên GitHub Actions. Tỷ lệ tuân thủ Conventional Commits đạt **97,4%** trên các commit phát triển thường. Để nâng chất lượng lên chuẩn sản phẩm doanh nghiệp, nhóm cần bổ sung tệp `.prettierrc` chung, thay thế dần các khai báo `any`, xử lý 1 lỗi `react-hooks/refs` tại `useMonitoringPoll.ts:17` và đồng bộ hoàn toàn các thông báo lỗi middleware cũ về chuẩn `API_CONVENTION.md`.
