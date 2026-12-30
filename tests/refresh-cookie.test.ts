import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import * as auth from "../src/services/auth.service.js";

const COOKIE = /^hustalo_rt=([^;]*);/;
const cookieOf = (res: { headers: Record<string, unknown> }) =>
  String((res.headers["set-cookie"] as string[] | undefined)?.[0] ?? "");

beforeEach(() => {
  const tokens = { accessToken: "access", refreshToken: "refresh-new" };
  vi.spyOn(auth, "login").mockResolvedValue({ user: {}, ...tokens } as never);
  vi.spyOn(auth, "register").mockResolvedValue({ user: {}, ...tokens } as never);
  vi.spyOn(auth, "refresh").mockResolvedValue(tokens);
  vi.spyOn(auth, "logout").mockResolvedValue();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("refresh token trong cookie HttpOnly", () => {
  it("đăng nhập và đăng ký đặt cookie, không trả refresh token trong body", async () => {
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "a@b.vn", password: "Secret123" });
    const register = await request(app).post("/api/v1/auth/register").send({
      email: "a@b.vn",
      username: "alice",
      displayName: "Alice",
      password: "Secret123",
    });
    expect([login.status, register.status]).toEqual([200, 201]);
    for (const res of [login, register]) {
      expect(res.body.data).toEqual({ user: {}, accessToken: "access" });
      expect(COOKIE.exec(cookieOf(res))?.[1]).toBe("refresh-new");
      expect(cookieOf(res)).toContain("HttpOnly");
      expect(cookieOf(res)).toContain("SameSite=Strict");
      expect(cookieOf(res)).toContain("Path=/api/v1/auth");
      expect(cookieOf(res)).toContain("Max-Age=");
    }
  });

  it("refresh đọc token từ cookie và xoay cookie", async () => {
    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", "x=1; hustalo_rt=refresh-old");
    expect(res.status).toBe(200);
    expect(auth.refresh).toHaveBeenCalledWith("refresh-old");
    expect(res.body.data).toEqual({ accessToken: "access" });
    expect(COOKIE.exec(cookieOf(res))?.[1]).toBe("refresh-new");
  });

  it("refresh không có cookie → 401, token trong body bị bỏ qua", async () => {
    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: "refresh-old" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_REFRESH_TOKEN");
    expect(auth.refresh).not.toHaveBeenCalled();
  });

  it("đăng xuất xóa phiên ở server và xóa cookie", async () => {
    const res = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", "hustalo_rt=refresh-old");
    expect(res.status).toBe(200);
    expect(auth.logout).toHaveBeenCalledWith("refresh-old");
    expect(COOKIE.exec(cookieOf(res))?.[1]).toBe("");
    expect(cookieOf(res)).toContain("Expires=Thu, 01 Jan 1970");
  });
});
