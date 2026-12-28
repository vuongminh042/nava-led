# NAVA LED — Website Bán Đèn LED Fullstack (MERN Stack)

Hệ thống thương mại điện tử bán đèn LED xây dựng bằng **MongoDB + Express.js + React (Vite) + Node.js**, gồm đầy đủ **29 trang chính** (**17 trang khách hàng** + **12 trang quản trị**) + **1 trang 404**.

## Tính năng nổi bật
- **Thông số đèn LED:** Giá · Kích thước · Màu ánh sáng · Công suất.
- **Lưu trữ ảnh bên thứ 3 bằng Cloudinary:** upload nhiều ảnh sản phẩm, logo thương hiệu, logo website và banner trực tiếp lên Cloudinary qua Multer + Cloudinary SDK (`server/src/config/cloudinary.js`).
- **Giao diện Sáng / Tối (Light / Dark mode):** chuyển đổi nhanh trên Header/Admin, tự lưu `localStorage` và theo tùy chọn hệ thống.
- **Thanh toán COD & VietQR:** tự động tạo mã QR chuyển khoản theo đúng số tiền và mã đơn hàng.
- **Giỏ hàng thông minh:** khách vãng lai lưu `localStorage`, tự đồng bộ & gộp vào MongoDB khi đăng nhập.
- **Chọn địa danh Việt Nam:** dropdown Tỉnh/Thành phố → Phường/Xã (cơ cấu 2 cấp sau sáp nhập 07/2025, dữ liệu `provinces.open-api.vn` được server cache 24h qua `/api/locations/*`) dùng ở Sổ địa chỉ và trang Thanh toán.
- **Xác thực & phân quyền JWT:** đăng ký tài khoản (không cần xác nhận email) rồi đăng nhập để vào hệ thống, Access Token + Refresh Token (HTTP-only cookie), đăng nhập/đăng xuất, hồ sơ cá nhân, quên và đặt lại mật khẩu. Trang Điều khoản sử dụng & Chính sách bảo mật kèm checkbox đồng ý bắt buộc ở form đăng ký/đăng nhập.
- **Quản trị Admin đầy đủ:** biểu đồ doanh thu (Recharts), CRUD sản phẩm kèm biến thể, danh mục, thương hiệu, đơn hàng & in hóa đơn, mã giảm giá, khách hàng, đánh giá, cài đặt cửa hàng & banner.
- **Toàn hệ thống chạy thời gian thực (Socket.IO):** mọi thao tác ghi (POST/PUT/PATCH/DELETE) thành công đều phát sự kiện `data-changed` kèm danh sách resource liên quan; trang đang mở tự refetch, không cần F5. Ví dụ: khách đăng ký mới → danh sách khách hàng + biểu đồ admin tự cập nhật; khách đặt hàng → admin thấy đơn ngay và khách thấy trạng thái đổi ngay; admin sửa sản phẩm/giá → danh sách, chi tiết, giỏ hàng, tồn kho cập nhật; cài đặt cửa hàng/banner, mã giảm giá, danh mục, thương hiệu, bài viết, đánh giá, giỏ hàng, yêu thích, địa chỉ/hồ sơ khách đều đồng bộ realtime (kể cả giỏ khách vãng lai giữa các tab qua `storage` event).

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
   CLOUDINARY_FOLDER=navaled
   ```
   > Lưu ý: khi chưa điền 3 khóa Cloudinary, các API upload ảnh sẽ trả mã `503` và Admin UI sẽ hiện cảnh báo nhắc cấu hình rõ ràng.
   > Để gửi OTP xác nhận đăng ký và email đặt lại mật khẩu, hãy cấu hình SMTP (local) hoặc email HTTP API. Khi chạy development không có SMTP, mã OTP/link đặt lại được hiển thị trong giao diện phát triển.
   >
   > **Deploy lên Render (gói free):** Render chặn outbound các cổng `465`/`587` (và `25` trên mọi gói) nên SMTP sẽ bị treo tới lúc timeout. Hãy dùng HTTP API (cổng 443), chọn 1 trong 3 nhà cung cấp miễn phí:
   > - `EMAIL_PROVIDER=mailjet` + `MAILJET_API_KEY` + `MAILJET_API_SECRET` — free 6.000 mail/tháng (200/ngày), chỉ cần verify địa chỉ gửi (đang là mặc định trong `render.yaml`).
   > - `EMAIL_PROVIDER=brevo` + `BREVO_API_KEY` — free 300 mail/ngày, tài khoản phải được Brevo duyệt trước khi gửi.
   > - `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` — free 3.000 mail/tháng (100/ngày), cần verify tên miền.
   >
   > Địa chỉ gửi lấy từ `SMTP_FROM="NAVALED <email_đã_verify>"`.
   >
   > **Production (Render):** cần dán `BREVO_API_KEY` vào tab Environment của service (secret). Khi thiếu key, API gửi mail sẽ trả `503` kèm thông báo "thiếu BREVO_API_KEY" và log khởi động in `[Mailer] EMAIL_PROVIDER=brevo nhưng thiếu BREVO_API_KEY`.
   >
   > **Chế độ thử nghiệm (không bắt buộc, chỉ khi chưa có tài khoản Brevo):** đặt `EMAIL_LOG_FALLBACK=true` → nội dung mail (mã OTP, link đặt lại mật khẩu) được ghi vào **Logs** của server (`[MAILER LOG FALLBACK] ...`) thay vì gửi đi. Nhớ tắt khi bán hàng thật.

3. **Chạy cả Backend & Frontend:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

> Dữ liệu mẫu (sản phẩm, danh mục, thương hiệu, banner, mã giảm giá...) đã có sẵn trong cơ sở dữ liệu. Trang quản trị cho phép tự thêm/sửa toàn bộ dữ liệu này, script seed tạo dữ liệu mẫu đã được gỡ bỏ.

## Tài khoản demo
- **Admin (`/admin/login`):** `admin@navaled.vn` / `Admin@123`
- **Khách hàng (`/login`):** `khachhang@navaled.vn` / `User@123`

## Mã giảm giá mẫu
- `WELCOME10` — Giảm 10% (tối đa 200.000₫, đơn từ 300.000₫)
- `GIAM50K` — Giảm 50.000₫ (đơn từ 500.000₫)
- `LUXURY15` — Giảm 15% (tối đa 500.000₫, đơn từ 1.500.000₫)
