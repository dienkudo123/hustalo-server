import { z } from "zod";
export const registerSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).transform(v => v.toLowerCase()),
  password: z.string().min(8).max(64),
  displayName: z.string().trim().min(1).max(50),
});
export const loginSchema = z.object({ email: z.string().email().trim().toLowerCase(), password: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
