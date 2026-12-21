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
