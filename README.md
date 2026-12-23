# LuminaLED — Website Bán Đèn LED Fullstack (MERN Stack)

Hệ thống thương mại điện tử bán đèn LED xây dựng bằng **MongoDB + Express.js + React (Vite) + Node.js**, gồm đầy đủ **29 trang chính** (**17 trang khách hàng** + **12 trang quản trị**) + **1 trang 404**.

## Tính năng nổi bật
- **Thông số đèn LED:** Giá · Kích thước · Màu ánh sáng · Công suất.
- **Lưu trữ ảnh bên thứ 3 bằng Cloudinary:** upload nhiều ảnh sản phẩm, logo thương hiệu, logo website và banner trực tiếp lên Cloudinary qua Multer + Cloudinary SDK (`server/src/config/cloudinary.js`).
- **Giao diện Sáng / Tối (Light / Dark mode):** chuyển đổi nhanh trên Header/Admin, tự lưu `localStorage` và theo tùy chọn hệ thống.
- **Thanh toán COD & VietQR:** tự động tạo mã QR chuyển khoản theo đúng số tiền và mã đơn hàng.
- **Giỏ hàng thông minh:** khách vãng lai lưu `localStorage`, tự đồng bộ & gộp vào MongoDB khi đăng nhập.
- **Xác thực & phân quyền JWT:** đăng ký cần xác nhận OTP email, Access Token + Refresh Token (HTTP-only cookie), đăng nhập/đăng xuất, hồ sơ cá nhân, quên và đặt lại mật khẩu.
- **Quản trị Admin đầy đủ:** biểu đồ doanh thu (Recharts), CRUD sản phẩm kèm biến thể, danh mục, thương hiệu, đơn hàng & in hóa đơn, mã giảm giá, khách hàng, đánh giá, cài đặt cửa hàng & banner.

## Cấu hình & Chạy dự án

1. **Cài đặt thư viện** (tại thư mục gốc):
   ```bash
   npm run install:all
   ```

2. **Cấu hình biến môi trường** trong `server/.env` (xem mẫu `server/.env.example`):
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/luminaled
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLOUDINARY_FOLDER=luminaled
   ```
   > Lưu ý: khi chưa điền 3 khóa Cloudinary, các API upload ảnh sẽ trả mã `503` và Admin UI sẽ hiện cảnh báo nhắc cấu hình rõ ràng.
   > Để gửi OTP xác nhận đăng ký và email đặt lại mật khẩu, hãy cấu hình SMTP. Khi chạy development không có SMTP, mã OTP/link đặt lại được hiển thị trong giao diện phát triển.

3. **Tạo dữ liệu mẫu (Seed):**
   ```bash
   npm run seed
   ```

4. **Chạy cả Backend & Frontend:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

## Tài khoản demo sau khi seed
- **Admin (`/admin/login`):** `admin@luminaled.vn` / `Admin@123`
- **Khách hàng (`/login`):** `khachhang@luminaled.vn` / `User@123`

## Mã giảm giá mẫu
- `WELCOME10` — Giảm 10% (tối đa 200.000₫, đơn từ 300.000₫)
- `GIAM50K` — Giảm 50.000₫ (đơn từ 500.000₫)
- `LUXURY15` — Giảm 15% (tối đa 500.000₫, đơn từ 1.500.000₫)
