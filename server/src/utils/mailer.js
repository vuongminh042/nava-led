import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!env.smtp.host || !env.smtp.user) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, html, text }) {
  const tx = getTransporter();
  if (!tx) {
    if (!env.isDev) {
      const error = new Error('Dịch vụ email chưa được cấu hình.');
      error.statusCode = 503;
      throw error;
    }
    console.log(`[MAILER DEV] To: ${to} | Subject: ${subject}`);
    if (text) console.log(`[MAILER DEV] Body: ${text}`);
    return { skipped: true };
  }
  return tx.sendMail({ from: env.smtp.from, to, subject, html, text });
}
