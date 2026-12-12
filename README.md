# User Address Management (Fullstack: Angular + Node.js/Express + MongoDB Atlas)

Dự án mẫu Fullstack xây dựng chức năng **Quản lý địa chỉ giao hàng của người dùng** chuẩn môn học Angular, với:
- **Database:** MongoDB Atlas + Mongoose (quan hệ 1 User – N Address).
- **Backend:** Node.js + Express + JWT Auth + Validation SĐT Việt Nam.
- **Frontend:** Angular (Standalone Components, Signals, Reactive Forms, `HttpClient` + RxJS `Observable` + `catchError`).

---

## 1. Cấu trúc thư mục

```text
user-address-management/
├── backend/
│   ├── config/db.js                      # Kết nối MongoDB Atlas (tái sử dụng 1 kết nối)
│   ├── middlewares/auth.middleware.js    # Xác thực JWT (gán req.user.id)
│   ├── models/user.model.js              # Schema User
│   ├── models/address.model.js           # Schema Address + validate SĐT VN + index
│   ├── controllers/auth.controller.js    # Register / Login / GetMe
│   ├── controllers/address.controller.js # 5 API CRUD + xử lý nghiệp vụ isDefault
│   ├── routes/auth.route.js              # /api/auth/*
│   ├── routes/address.route.js           # /api/addresses/*
│   ├── tests/address.controller.test.js  # Unit test model & business rules
│   ├── app.js                            # Cấu hình Express app
│   ├── server.js                         # Entry point khởi động server sau khi nối Atlas
│   ├── .env.example                      # Mẫu biến môi trường
│   └── .env                              # Biến môi trường local (không commit)
└── frontend/
    └── src/app/
        ├── interceptors/auth.interceptor.ts         # Tự động đính kèm Bearer token
        ├── models/address.model.ts                  # TypeScript Interfaces
        ├── services/auth.service.ts                 # Đăng nhập / Đăng ký JWT
        ├── services/address.service.ts              # HttpClient + Observable + catchError
        └── components/address-manager/
            ├── address-manager.component.ts         # Logic + Signals + Reactive Forms
            ├── address-manager.component.html       # Khối trên (✓) + Danh sách radio + Form
            ├── address-manager.component.css        # Responsive UI
            └── address-manager.component.spec.ts    # Unit test Component
```

---

## 2. Quy tắc nghiệp vụ cốt lõi (Business Rules)

1. **BR-01 (Tách biệt theo User):** Mọi thao tác đọc/sửa/xóa/đặt mặc định đều truy vấn theo `{ _id, userId }` lấy từ JWT.
2. **BR-02 (Duy nhất 1 mặc định):** Nếu user có địa chỉ thì luôn có đúng 1 địa chỉ `isDefault: true`.
3. **BR-03 (Tự động mặc định đầu tiên):** Địa chỉ đầu tiên của user luôn tự đặt `isDefault: true`.
4. **BR-04 (Tự động reset):** Khi thêm mới `isDefault: true`, cập nhật bật `isDefault: true`, hoặc bấm chọn nhanh radio (`PATCH /:id/default`), các địa chỉ cũ của user tự chuyển về `isDefault: false`.
5. **BR-05 (Kế thừa mặc định):** Xóa địa chỉ đang mặc định mà vẫn còn địa chỉ khác → tự động chọn địa chỉ mới nhất còn lại làm mặc định. Bỏ tích mặc định trên địa chỉ duy nhất → vẫn giữ `isDefault: true`.

---

## 3. Cấu hình MongoDB Atlas

1. Tạo cụm **M0 Free** trên [MongoDB Atlas](https://cloud.mongodb.com/).
2. Vào **Database Access** → tạo Database User (Read and write to any database).
3. Vào **Network Access** → thêm IP hiện tại (hoặc `0.0.0.0/0` để test/demo học tập).
4. Vào **Clusters → Connect → Drivers (Node.js)** → copy Connection String.
5. Mở file `backend/.env` và dán chuỗi thật vào `MONGODB_URI` (nhớ điền tên DB như `user_address_db` trước dấu `?`):

```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/user_address_db?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=your_secret_key_here
CLIENT_ORIGIN=http://localhost:4200
```

---

## 4. Hướng dẫn chạy dự án Local

### Chạy Backend (Port `3000`)
```bash
cd backend
npm install
npm run init-db   # Khởi tạo collection, index và tài khoản mẫu (chỉ chạy chèn khi DB trống)
npm run dev
```
- **Tài khoản mẫu (khi chạy `init-db`):** `demo@example.com` / mật khẩu `123456` (có sẵn 2 địa chỉ mẫu: 1 mặc định, 1 phụ).

Chạy unit test Backend:
```bash
cd backend
npm test
```

### Chạy Frontend Angular (Port `4200`)
Bạn có thể dùng `pnpm` (đã cài sẵn trong thư mục `frontend/`) hoặc `npm`:
```bash
cd frontend
pnpm start
# hoặc: npm start
```
Mở trình duyệt tại `http://localhost:4200` → Đăng ký 1 tài khoản mới → thao tác Thêm / Chọn mặc định / Sửa / Xóa địa chỉ.

Chạy build & unit test Frontend:
```bash
cd frontend
pnpm run build
pnpm exec ng test --watch=false
```

---

## 5. Tích hợp vào dự án Angular có sẵn

1. Copy 3 phần sau vào dự án Angular hiện có của bạn:
   - `frontend/src/app/models/address.model.ts`
   - `frontend/src/app/services/address.service.ts` (đổi `apiUrl` theo Backend của bạn)
   - `frontend/src/app/components/address-manager/`
2. Đăng ký `provideHttpClient(withInterceptors([authInterceptor]))` trong `app.config.ts` (hoặc `HttpClientModule` + `ReactiveFormsModule` trong `AppModule` nếu dùng NgModule).
3. Nhúng vào trang Thanh toán (`checkout.component.html`) để nhận địa chỉ đang chọn:
   ```html
   <app-address-manager (addressSelected)="onSelectShippingAddress($event)"></app-address-manager>
   ```
