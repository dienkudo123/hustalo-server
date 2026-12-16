import type { ErrorRequestHandler } from "express";
import multer from "multer";
import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res
      .status(error.statusCode)
      .json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      });
    return;
  }
  if (error instanceof multer.MulterError) {
    res
      .status(400)
      .json({
        success: false,
        error: { code: "UPLOAD_ERROR", message: error.message },
      });
    return;
  }
  if (error instanceof mongoose.Error.CastError) {
    res
      .status(400)
      .json({
        success: false,
        error: { code: "INVALID_ID", message: "Invalid resource id" },
      });
    return;
  }
  if ((error as any)?.code === 11000) {
    res
      .status(409)
      .json({
        success: false,
        error: {
          code: "DUPLICATE_VALUE",
          message: "A unique value already exists",
        },
      });
    return;
  }
  if ((error as Error)?.message === "Executable files are not allowed") {
    res
      .status(400)
      .json({
        success: false,
        error: {
          code: "FILE_TYPE_NOT_ALLOWED",
          message: (error as Error).message,
        },
      });
    return;
  }
  console.error(error);
  res
    .status(500)
    .json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      },
    });
};
