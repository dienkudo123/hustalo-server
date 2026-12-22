import { describe, expect, it } from "vitest";
import { changePasswordSchema } from "../src/validators/auth.validator.js";

describe("changePasswordSchema", () => {
  it("chấp nhận mật khẩu mới hợp lệ từ 8–64 ký tự", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "NewPassword123",
      }).success,
    ).toBe(true);
  });

  it("từ chối mật khẩu hiện tại rỗng hoặc mật khẩu mới quá ngắn", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "",
        newPassword: "NewPassword123",
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "short",
      }).success,
    ).toBe(false);
  });
});
