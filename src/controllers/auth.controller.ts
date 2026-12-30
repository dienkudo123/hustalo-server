import type { Request, Response } from "express";
import * as service from "../services/auth.service.js";
import { ApiError } from "../utils/api-error.js";
import {
  clearRefreshCookie,
  readRefreshCookie,
  setRefreshCookie,
} from "../utils/refresh-cookie.js";

/** Refresh token chỉ đi qua cookie HttpOnly, không nằm trong body. */
function withRefreshCookie<T extends { refreshToken: string }>(
  res: Response,
  { refreshToken, ...data }: T,
) {
  setRefreshCookie(res, refreshToken);
  return data;
}
export async function checkAvailability(req: Request, res: Response) {
  const username =
    typeof req.query.username === "string" ? req.query.username : undefined;
  const displayName =
    typeof req.query.displayName === "string"
      ? req.query.displayName
      : undefined;
  res.json({
    success: true,
    data: await service.checkAvailability({ username, displayName }),
  });
}
export async function sendOtp(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.sendRegisterOtp(req.body.email),
  });
}
export async function verifyOtp(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.verifyRegisterOtp(req.body.email, req.body.code),
  });
}
export async function register(req: Request, res: Response) {
  const data = withRefreshCookie(res, await service.register(req.body));
  res.status(201).json({ success: true, data });
}
export async function login(req: Request, res: Response) {
  const data = withRefreshCookie(res, await service.login(req.body));
  res.json({ success: true, data });
}
export async function refresh(req: Request, res: Response) {
  const token = readRefreshCookie(req);
  if (!token)
    throw new ApiError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh token is invalid or expired",
    );
  const data = withRefreshCookie(res, await service.refresh(token));
  res.json({ success: true, data });
}
export async function logout(req: Request, res: Response) {
  const token = readRefreshCookie(req);
  if (token) await service.logout(token);
  clearRefreshCookie(res);
  res.json({ success: true });
}
export async function changePassword(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.changePassword(
      req.auth!.userId,
      req.body.currentPassword,
      req.body.newPassword,
    ),
  });
}
