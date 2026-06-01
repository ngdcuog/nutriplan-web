# NutriPlan Web

NutriPlan Web là frontend React/Vite cho ứng dụng lập kế hoạch ăn uống cá nhân. Web dùng chung backend NutriPlan API, ưu tiên flow:

Register/Login -> Onboarding -> Hôm nay -> Tạo kế hoạch 3 ngày -> Xem món hôm nay -> Xem chi tiết món -> Đổi món/chỉnh khẩu phần -> Đi chợ khi cần.

## Công nghệ

- React
- TypeScript
- Vite
- React Router DOM
- Lucide Icons
- CSS thuần với design tokens

## Cấu hình môi trường

Các biến chính nằm trong `.env` và `.env.example`:

```env
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:5108
VITE_DEMO_USER_ID=09b6ae27-82de-4f66-b782-56783299a20c
VITE_ENABLE_MOCKS=false
```

Ghi chú:

- `VITE_API_BASE_URL=/api` để FE gọi qua Vite proxy.
- `VITE_API_PROXY_TARGET=http://localhost:5108` khớp với profile HTTP mặc định của NutriPlan API.
- `VITE_ENABLE_MOCKS=false` để dùng API thật. Mock chỉ là fallback dev/offline.

## Chạy local

Từ thư mục `nutriplan-web`:

```bash
npm install
npm run dev
```

Mặc định web chạy tại:

```text
http://localhost:5173
```

Backend local nên chạy tại:

```text
http://localhost:5108
```

## Build

```bash
npm run build
```

## Route chính

- `/auth/login`: đăng nhập.
- `/auth/register`: đăng ký.
- `/onboarding`: thiết lập hồ sơ dinh dưỡng.
- `/`: màn Hôm nay.
- `/meal-plan`: tạo/xem/chỉnh thực đơn.
- `/dishes`: danh mục món ăn và recipe detail.
- `/shopping`: danh sách đi chợ.
- `/profile`: hồ sơ sức khỏe.
- `/ai-coach`: AI Coach phụ trợ.

## Nguyên tắc FE

- Không tự tính calories/macro nếu backend đã trả.
- Không tự suy luận thực đơn hôm nay; dùng `/api/today`.
- Không tự xử lý allergy/medical filtering; backend quyết định.
- Shopping List là secondary flow, không phải entry chính.
- Web và mobile dùng cùng API contract.

## Checklist Phase 6

- Build FE phải pass.
- Không còn text mojibake trong `src`.
- Vite proxy gọi được `/api/health`.
- `GET /api/dishes` qua proxy trả dữ liệu thật.
- Mobile responsive có sidebar chuyển thành mobile header/bottom nav.
- Tài liệu mobile nằm ở `docs/mobile`.
