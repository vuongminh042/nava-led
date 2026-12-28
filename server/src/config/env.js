import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') !== 'production',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/luminaled',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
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
