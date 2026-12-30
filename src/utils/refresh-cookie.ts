import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";

export const REFRESH_COOKIE = "hustalo_rt";

/** JavaScript của trang không đọc được cookie này; trình duyệt chỉ gửi nó tới /api/v1/auth. */
const options: CookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure: env.NODE_ENV === "production" || env.CLIENT_URL.startsWith("https://"),
  path: "/api/v1/auth",
};

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    ...options,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, options);
}

export function readRefreshCookie(req: Request): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === REFRESH_COOKIE)
      return part.slice(eq + 1).trim() || null;
  }
  return null;
}
