# Car Service Center — Frontend Monorepo

Workspace quản lý hai ứng dụng Next.js (App Router) và các gói dùng chung:

- `apps/customer-web` (`http://localhost:3000`): Cổng khách hàng
- `apps/internal-web` (`http://localhost:3001`): Cổng nội bộ (Lễ tân, Cố vấn, Kỹ thuật viên, Quản lý, Admin)
- `packages/shared/ui` (`@car-service-center/ui`): UI primitives & hooks dùng chung
- `packages/shared/lib` (`@car-service-center/lib`): API client (`fetch` + refresh queue), formatters, booking config
- `e2e`: Kiểm thử đầu cuối bằng Playwright

## Lệnh thường dùng (chạy tại `src/frontend`)

```bash
npm run dev          # Chạy song song customer-web & internal-web
npm run build        # Build cả 2 ứng dụng (standalone)
npm run typecheck    # Kiểm tra TypeScript cho cả 2 ứng dụng
npm run lint         # Chạy ESLint cho cả 2 ứng dụng
```
