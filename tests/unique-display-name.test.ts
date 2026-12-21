import { describe, expect, it } from "vitest";
import { buildExactIgnoreCaseRegex } from "../src/services/auth.service.js";

describe("buildExactIgnoreCaseRegex", () => {
  it("khớp không phân biệt hoa thường và bỏ khoảng trắng thừa hai đầu", () => {
    const re = buildExactIgnoreCaseRegex("  Nguyễn Văn A  ");
    expect(re.test("nguyễn văn a")).toBe(true);
    expect(re.test("NGUYỄN VĂN A")).toBe(true);
    expect(re.test("Nguyễn Văn A 2")).toBe(false);
    expect(re.test("Anh Nguyễn Văn A")).toBe(false);
  });

  it("escape các ký tự đặc biệt của regex an toàn", () => {
    const re = buildExactIgnoreCaseRegex("user.name+(1)");
    expect(re.test("USER.NAME+(1)")).toBe(true);
    expect(re.test("userXname+(1)")).toBe(false);
  });
});
