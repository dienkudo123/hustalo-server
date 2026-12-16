import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/api-error.js";
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req.body);
    if (!r.success)
      return next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "Invalid request body",
          r.error.issues,
        ),
      );
    req.body = r.data;
    next();
  };
}
