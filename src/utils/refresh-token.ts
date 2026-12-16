import { createHash, randomBytes } from "node:crypto";
export const generateRefreshToken = () => randomBytes(48).toString("hex");
export const hashRefreshToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
