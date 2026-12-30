import { describe, expect, it } from "vitest";
import { envSchema } from "../src/config/env.js";

const base = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/x",
  JWT_ACCESS_SECRET: "0".repeat(32),
};
const smtp = { SMTP_USER: "a@b.vn", SMTP_PASS: "p" };
const problems = (env: Record<string, string>) =>
  (envSchema.safeParse({ ...base, ...env }).error?.issues ?? []).map((i) =>
    i.path.join("."),
  );

describe("OTP email theo môi trường", () => {
  it("production thiếu OTP hoặc SMTP → cấu hình không hợp lệ", () => {
    expect(problems({ NODE_ENV: "production" })).toEqual([
      "REQUIRE_EMAIL_OTP",
      "SMTP_USER",
      "SMTP_PASS",
    ]);
    expect(problems({ NODE_ENV: "production", ...smtp })).toEqual([
      "REQUIRE_EMAIL_OTP",
    ]);
    expect(
      problems({ NODE_ENV: "production", REQUIRE_EMAIL_OTP: "true", ...smtp }),
    ).toEqual([]);
  });

  it("development và test vẫn chạy được khi chưa có SMTP", () => {
    expect(problems({ NODE_ENV: "development" })).toEqual([]);
    expect(problems({ NODE_ENV: "test" })).toEqual([]);
  });
});
