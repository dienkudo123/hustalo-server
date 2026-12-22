import type { Request, Response } from "express";
import * as service from "../services/user.service.js";
import { saveUploadedFile } from "../services/storage.service.js";
import type { IdParams } from "../types/common.js";

export async function me(req: Request, res: Response) {
  res.json({ success: true, data: await service.getMe(req.auth!.userId) });
}

export async function getUser(req: Request<IdParams>, res: Response) {
  res.json({ success: true, data: await service.getById(req.params.id) });
}

export async function search(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.searchUsers(
      String(req.query.keyword || ""),
      req.auth!.userId,
    ),
  });
}

export async function update(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.updateProfile(req.auth!.userId, req.body),
  });
}

export async function avatar(req: Request, res: Response) {
  if (!req.file) {
    res.status(400).json({
      success: false,
      error: { code: "FILE_REQUIRED", message: "Avatar file is required" },
    });
    return;
  }

  const uploaded = await saveUploadedFile(req.file);
  res.json({
    success: true,
    data: await service.setAvatar(req.auth!.userId, uploaded.url),
  });
}

export async function removeAvatar(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.setAvatar(req.auth!.userId, null),
  });
}
