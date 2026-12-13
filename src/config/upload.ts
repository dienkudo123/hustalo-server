import multer from "multer";
import { env } from "./env.js";

const storage = multer.memoryStorage();

export const uploadFile = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const forbidden = /\.(exe|bat|cmd|com|scr|msi|sh|ps1)$/i.test(file.originalname);

    if (forbidden) {
      cb(new Error("Executable files are not allowed"));
      return;
    }

    cb(null, true);
  },
});

export const uploadImage = multer({
  storage,
  limits: { fileSize: env.MAX_IMAGE_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, file.mimetype.startsWith("image/"));
  },
});
