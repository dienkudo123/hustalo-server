import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";
export function signAccessToken(userId: string): string {
  return jwt.sign({ type: "access" }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN_SECONDS,
  });
}
export function verifyAccessToken(token: string): string {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (typeof payload === "string") throw new Error("Invalid access token");
  const p = payload as JwtPayload & { type?: string };
  if (p.type !== "access" || !p.sub) throw new Error("Invalid access token");
  return p.sub;
}
