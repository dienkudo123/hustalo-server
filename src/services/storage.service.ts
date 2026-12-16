import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";

function safeName(original: string) {
  const ext = path.extname(original).toLowerCase();
  return `${Date.now()}-${randomUUID()}${ext}`;
}

export async function saveUploadedFile(file: Express.Multer.File) {
  const key = safeName(file.originalname);
  if (env.STORAGE_PROVIDER === "s3") {
    if (
      !env.AWS_S3_BUCKET ||
      !env.AWS_ACCESS_KEY_ID ||
      !env.AWS_SECRET_ACCESS_KEY
    ) {
      throw new ApiError(
        500,
        "S3_NOT_CONFIGURED",
        "AWS S3 storage is not configured",
      );
    }
    const s3 = new S3Client({
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
    });
    await s3.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );
    const base =
      env.AWS_PUBLIC_BASE_URL ||
      `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com`;
    return {
      url: `${base.replace(/\/$/, "")}/${key}`,
      name: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }
  await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(env.UPLOAD_DIR, key), file.buffer);
  return {
    url: `/uploads/${key}`,
    name: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  };
}
