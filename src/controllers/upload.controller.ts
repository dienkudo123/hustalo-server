import type { Request, Response } from "express";
import { saveUploadedFile } from "../services/storage.service.js";
export async function upload(req: Request, res: Response) {
  if (!req.file)
    return res
      .status(400)
      .json({
        success: false,
        error: { code: "FILE_REQUIRED", message: "File is required" },
      });
  res
    .status(201)
    .json({ success: true, data: await saveUploadedFile(req.file) });
}
