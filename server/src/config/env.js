import dotenv from 'dotenv';

dotenv.config();

const LOCAL_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

// CLIENT_URL ở production phải là URL công khai của web (cùng domain với API).
// Nếu bị copy nguyên giá trị localhost từ .env máy dev lên (thường gặp khi điền
// biến môi trường trên Render Dashboard) thì mọi redirect — đăng nhập Google,
// link đặt lại mật khẩu trong email — sẽ trỏ về máy người dùng và báo
// "ERR_CONNECTION_REFUSED". Trên Render, RENDER_EXTERNAL_URL luôn có sẵn nên
// dùng làm phương án dự phòng.
function resolveClientUrl(rawClientUrl, nodeEnv) {
  const urls = (rawClientUrl || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (nodeEnv === 'production') {
    const publicUrls = urls.filter((url) => !LOCAL_URL_RE.test(url));
    if (publicUrls.length !== urls.length) {
      console.error(
        `[env] CLIENT_URL="${rawClientUrl}" chứa địa chỉ localhost trong môi trường production — đã bỏ qua giá trị này.`
      );
    }
    if (publicUrls.length) return publicUrls.join(',');
    const renderUrl = (process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
    if (renderUrl) return renderUrl;
    return urls.join(',');
  }

  return urls.length ? urls.join(',') : 'http://localhost:5173';
}

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isDev: nodeEnv !== 'production',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/luminaled',
  clientUrl: resolveClientUrl(process.env.CLIENT_URL, nodeEnv),
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'luminaled',
  },
  emailApi: {
    // 'brevo' | 'resend' | 'mailjet' (Render gói free chặn cổng SMTP 465/587 nên phải gửi qua HTTP API)
    provider: (process.env.EMAIL_PROVIDER || '').trim().toLowerCase(),
    brevoApiKey: process.env.BREVO_API_KEY || '',
    resendApiKey: process.env.RESEND_API_KEY || '',
    mailjetApiKey: process.env.MAILJET_API_KEY || '',
    mailjetApiSecret: process.env.MAILJET_API_SECRET || '',
  },
  // Chế độ thử nghiệm: khi chưa cấu hình được dịch vụ email, nội dung mail (OTP/link đặt lại)
  // được ghi vào log server thay vì trả lỗi 503. KHÔNG bật khi đã bán hàng thật.
  emailLogFallback: process.env.EMAIL_LOG_FALLBACK === 'true',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'LuminaLED <no-reply@luminaled.vn>',
  },
};
