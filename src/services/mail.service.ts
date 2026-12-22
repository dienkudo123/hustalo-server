import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_USER.trim() && env.SMTP_PASS.trim());
}

export async function sendOtpEmail(
  to: string,
  code: string,
  ttlMinutes = 5,
): Promise<{ delivered: boolean }> {
  if (!isSmtpConfigured()) {
    return { delivered: false };
  }
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
  const from = env.SMTP_FROM.trim() || `HUSTALO <${env.SMTP_USER}>`;
  await transporter.sendMail({
    from,
    to,
    subject: `[HUSTALO] Mã xác thực đăng ký: ${code}`,
    text: `Mã xác thực HUSTALO của bạn là: ${code}. Mã có hiệu lực trong ${ttlMinutes} phút.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #0068ff; margin-top: 0;">Xác thực email HUSTALO</h2>
        <p>Mã xác thực (OTP) để hoàn tất đăng ký tài khoản của bạn là:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 16px; background: #f3f6ff; border-radius: 8px; color: #111827;">
          ${code}
        </div>
        <p style="color: #6b7280; font-size: 13px; margin-top: 16px;">
          Mã có hiệu lực trong ${ttlMinutes} phút. Nếu bạn không yêu cầu đăng ký, hãy bỏ qua email này.
        </p>
      </div>
    `,
  });
  return { delivered: true };
}
