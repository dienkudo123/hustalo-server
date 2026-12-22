import { z } from "zod";
export const registerSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).transform(v => v.toLowerCase()),
  password: z.string().min(8).max(64),
  displayName: z.string().trim().min(1).max(50),
  otp: z.string().trim().regex(/^\d{6}$/).optional(),
});
export const sendOtpSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
});
export const verifyOtpSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  code: z.string().trim().regex(/^\d{6}$/),
});
export const loginSchema = z.object({ email: z.string().email().trim().toLowerCase(), password: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(64),
});
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
