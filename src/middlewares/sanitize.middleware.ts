import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/api-error.js";
function hasDangerousKey(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(hasDangerousKey);
  return Object.entries(value as Record<string, unknown>).some(
    ([key, child]) =>
      key.startsWith("$") || key.includes(".") || hasDangerousKey(child),
  );
}
export function rejectNoSqlOperators(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (hasDangerousKey(req.body) || hasDangerousKey(req.query))
    return next(
      new ApiError(400, "INVALID_INPUT", "MongoDB operators are not allowed"),
    );
  next();
}
