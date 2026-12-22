import { describe, expect, it } from "vitest";
import { generateOtpCode, hashOtpCode } from "../src/services/auth.service.js";
import {
  sendOtpSchema,
  verifyOtpSchema,
} from "../src/validators/auth.validator.js";

describe("email OTP helpers & validators", () => {
  it("generateOtpCode tạo đúng mã 6 chữ số", () => {
    for (let i = 0; i < 20; i += 1) {
      expect(generateOtpCode()).toMatch(/^\d{6}$/);
    }
  });

  it("hashOtpCode băm nhất quán không phân biệt hoa thường email và khác nhau khi đổi mã", () => {
    const h1 = hashOtpCode("Alice@Gmail.com", "123456");
    const h2 = hashOtpCode("alice@gmail.com", "123456");
    const h3 = hashOtpCode("alice@gmail.com", "654321");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);
  });

  it("sendOtpSchema và verifyOtpSchema kiểm tra đúng định dạng email và mã 6 số", () => {
    expect(sendOtpSchema.safeParse({ email: "user@gmail.com" }).success).toBe(
      true,
    );
    expect(sendOtpSchema.safeParse({ email: "khong-hop-le" }).success).toBe(
      false,
    );
    expect(
      verifyOtpSchema.safeParse({ email: "user@gmail.com", code: "123456" })
        .success,
    ).toBe(true);
    expect(
      verifyOtpSchema.safeParse({ email: "user@gmail.com", code: "12345" })
        .success,
    ).toBe(false);
    expect(
      verifyOtpSchema.safeParse({ email: "user@gmail.com", code: "abcdef" })
        .success,
    ).toBe(false);
  });
});
