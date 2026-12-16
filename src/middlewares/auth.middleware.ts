import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/api-error.js";
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer "))
    return next(new ApiError(401, "AUTH_REQUIRED", "Authentication required"));
  try {
    req.auth = { userId: verifyAccessToken(header.slice(7)) };
    next();
  } catch {
    next(
      new ApiError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Access token is invalid or expired",
      ),
    );
  }
}
