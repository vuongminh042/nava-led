import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

// Render chặn cổng SMTP 465/587 trên web service free và chặn 25 trên mọi gói,
// nên khi kết nối SMTP bị treo phải fail nhanh thay vì đợi mặc định (~2 phút).
const SMTP_TIMEOUTS = { connection: 10000, greeting: 10000, socket: 20000 };
const EMAIL_API_TIMEOUT_MS = 15000;

function parseAddress(value) {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value || '');
  if (match) return { name: match[1] || undefined, email: match[2] };
  return { name: undefined, email: (value || '').trim() };
}

function getTransporter() {
  if (!env.smtp.host || !env.smtp.user) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
      connectionTimeout: SMTP_TIMEOUTS.connection,
      greetingTimeout: SMTP_TIMEOUTS.greeting,
      socketTimeout: SMTP_TIMEOUTS.socket,
    });
  }
  return transporter;
}

async function postJson(url, headers, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(EMAIL_API_TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const error = new Error(
      `Dịch vụ email trả về lỗi (HTTP ${response.status})${detail ? `: ${detail.slice(0, 300)}` : ''}`
    );
    error.statusCode = 502;
    throw error;
  }

  return response.json().catch(() => ({}));
}

async function sendViaBrevo({ to, subject, html, text }) {
  const sender = parseAddress(env.smtp.from);
  return postJson(
    'https://api.brevo.com/v3/smtp/email',
    { 'api-key': env.emailApi.brevoApiKey, Accept: 'application/json' },
    {
      sender: { email: sender.email, ...(sender.name ? { name: sender.name } : {}) },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }
  );
}

async function sendViaResend({ to, subject, html, text }) {
  return postJson(
    'https://api.resend.com/emails',
    { Authorization: `Bearer ${env.emailApi.resendApiKey}` },
    { from: env.smtp.from, to: [to], subject, html, text }
  );
}

async function sendViaMailjet({ to, subject, html, text }) {
  const sender = parseAddress(env.smtp.from);
  const basicAuth = Buffer.from(
    `${env.emailApi.mailjetApiKey}:${env.emailApi.mailjetApiSecret}`
  ).toString('base64');

  return postJson(
    'https://api.mailjet.com/v3.1/send',
    { Authorization: `Basic ${basicAuth}` },
    {
      Messages: [
        {
          From: { Email: sender.email, ...(sender.name ? { Name: sender.name } : {}) },
          To: [{ Email: to }],
          Subject: subject,
          ...(text ? { TextPart: text } : {}),
          ...(html ? { HTMLPart: html } : {}),
        },
      ],
    }
  );
}

function activeProvider() {
  const { provider, brevoApiKey, resendApiKey, mailjetApiKey, mailjetApiSecret } = env.emailApi;
  // 'smtp' = ép dùng SMTP (hữu ích khi test local bằng Gmail SMTP, dù vẫn còn key API)
  if (provider === 'smtp') return null;
  if (provider === 'brevo') return brevoApiKey ? 'brevo' : null;
  if (provider === 'resend') return resendApiKey ? 'resend' : null;
  if (provider === 'mailjet') return mailjetApiKey && mailjetApiSecret ? 'mailjet' : null;
  if (!provider) {
    if (brevoApiKey) return 'brevo';
    if (resendApiKey) return 'resend';
    if (mailjetApiKey && mailjetApiSecret) return 'mailjet';
  }
  return null;
}

// Trả về tên biến môi trường còn thiếu để báo lỗi rõ ràng thay vì treo/đoán mò
function missingApiKey() {
  const { provider, brevoApiKey, resendApiKey, mailjetApiKey, mailjetApiSecret } = env.emailApi;
  if (provider === 'smtp') return null;
  if (provider === 'brevo' && !brevoApiKey) return 'BREVO_API_KEY';
  if (provider === 'resend' && !resendApiKey) return 'RESEND_API_KEY';
  if (provider === 'mailjet' && (!mailjetApiKey || !mailjetApiSecret)) {
    return 'MAILJET_API_KEY / MAILJET_API_SECRET';
  }
  return null;
}

export function mailerStatus() {
  const provider = activeProvider();
  if (provider) return `provider=${provider} (HTTP API, cổng 443)`;

  const missing = missingApiKey();
  if (missing) return `EMAIL_PROVIDER=${env.emailApi.provider} nhưng thiếu ${missing} — chưa gửi được email`;

  if (env.smtp.host && env.smtp.user) {
    return `SMTP ${env.smtp.host}:${env.smtp.port}${env.isDev ? ' (local)' : ' (cổng 465/587 bị chặn trên Render gói free)'}`;
  }
  if (env.isDev) return 'chế độ dev: nội dung email được in ra log server';
  if (env.emailLogFallback) {
    return 'EMAIL_LOG_FALLBACK=true: nội dung email chỉ ghi vào log server (chế độ thử nghiệm)';
  }
  return 'chưa cấu hình — thiếu BREVO_API_KEY / RESEND_API_KEY';
}

function logMailFallback({ to, subject, text }) {
  const label = env.isDev ? 'MAILER DEV' : 'MAILER LOG FALLBACK';
  console.log(`[${label}] To: ${to} | Subject: ${subject}`);
  if (text) console.log(`[${label}] Body: ${text}`);
  return { skipped: true };
}

const SMTP_BLOCKED_CODES = ['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'EDNS'];

export async function sendMail({ to, subject, html, text }) {
  const provider = activeProvider();
  if (provider === 'brevo') return sendViaBrevo({ to, subject, html, text });
  if (provider === 'resend') return sendViaResend({ to, subject, html, text });
  if (provider === 'mailjet') return sendViaMailjet({ to, subject, html, text });

  // Production: đã chọn nhà cung cấp nhưng thiếu API key -> báo lỗi rõ ràng ngay
  const missing = missingApiKey();
  if (missing && !env.isDev) {
    const error = new Error(
      `Dịch vụ email chưa được cấu hình: thiếu ${missing} cho EMAIL_PROVIDER=${env.emailApi.provider}.`
    );
    error.statusCode = 503;
    throw error;
  }

  // Production + chế độ thử nghiệm: không thử SMTP (Render chặn) mà ghi ngay nội dung mail vào log
  if (!env.isDev && env.emailLogFallback) return logMailFallback({ to, subject, text });

  const tx = getTransporter();
  if (!tx) {
    if (env.isDev) return logMailFallback({ to, subject, text });
    const error = new Error(
      'Dịch vụ email chưa được cấu hình. Hãy đặt BREVO_API_KEY hoặc RESEND_API_KEY (Render chặn cổng SMTP trên gói free).'
    );
    error.statusCode = 503;
    throw error;
  }

  try {
    return await tx.sendMail({ from: env.smtp.from, to, subject, html, text });
  } catch (error) {
    if (env.isDev) {
      console.warn(`[Mailer] SMTP lỗi (${error.code}) — ghi nội dung mail vào log.`);
      return logMailFallback({ to, subject, text });
    }
    if (!env.emailApi.provider && SMTP_BLOCKED_CODES.includes(error.code)) {
      const wrapped = new Error(
        'Không kết nối được máy chủ SMTP. Hãy cấu hình EMAIL_PROVIDER=brevo (BREVO_API_KEY) hoặc resend (RESEND_API_KEY).'
      );
      wrapped.statusCode = 503;
      throw wrapped;
    }
    throw error;
  }
}
