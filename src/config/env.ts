import "dotenv/config";
import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  // Số reverse proxy đứng trước server (Caddy/Nginx = 1). 0 = không tin X-Forwarded-For.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_IMAGE_SIZE_MB: z.coerce.number().positive().default(10),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(25),
  STORAGE_PROVIDER: z.enum(["local", "s3"]).default("local"),
  AWS_REGION: z.string().default("ap-southeast-1"),
  AWS_S3_BUCKET: z.string().default(""),
  AWS_ACCESS_KEY_ID: z.string().default(""),
  AWS_SECRET_ACCESS_KEY: z.string().default(""),
  AWS_PUBLIC_BASE_URL: z.string().default(""),
  TURN_URL: z.string().default("turn:localhost:3478"),
  TURN_SECRET: z.string().default("development-turn-secret"),
  TURN_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  REQUIRE_EMAIL_OTP: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
}).superRefine((v, ctx) => {
  // Production bắt buộc xác thực email; development/test vẫn tùy chọn để chạy được khi chưa có SMTP.
  if (v.NODE_ENV !== "production") return;
  if (!v.REQUIRE_EMAIL_OTP)
    ctx.addIssue({
      code: "custom",
      path: ["REQUIRE_EMAIL_OTP"],
      message: "Must be true in production",
    });
  for (const key of ["SMTP_USER", "SMTP_PASS"] as const)
    if (!v[key].trim())
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: "Required in production to send email OTP",
      });
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables", parsed.error.issues);
  throw new Error("Invalid environment configuration");
}
export const env = parsed.data;
