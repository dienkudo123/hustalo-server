import type { Request, Response } from "express";
import * as service from "../services/auth.service.js";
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
  res
    .status(201)
    .json({ success: true, data: await service.register(req.body) });
}
export async function login(req: Request, res: Response) {
  res.json({ success: true, data: await service.login(req.body) });
}
export async function refresh(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.refresh(req.body.refreshToken),
  });
}
export async function logout(req: Request, res: Response) {
  await service.logout(req.body.refreshToken);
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
