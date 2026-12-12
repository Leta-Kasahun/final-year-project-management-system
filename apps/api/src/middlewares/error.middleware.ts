import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { appConfig } from "../config/index.js";
import { Prisma } from "../generated/prisma/client.js";
import { AppError, NotFoundError } from "../shared/exceptions/index.js";
import { safeDeleteAbsoluteFile } from "../shared/utils/index.js";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (req.file?.path) {
    void safeDeleteAbsoluteFile(req.file.path);
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size must not exceed 10 MB"
        : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE"
          ? "Invalid file upload field or file count"
          : err.message;

    res.status(400).json({
      success: false,
      code: err.code === "LIMIT_FILE_SIZE" ? "FILE_TOO_LARGE" : "UPLOAD_ERROR",
      message,
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.errors !== undefined ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      errors: [err.flatten().fieldErrors],
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        success: false,
        code: "CONFLICT",
        message: "A record with this unique value already exists",
      });
      return;
    }

    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Requested record was not found",
      });
      return;
    }
  }

  if (err instanceof Error && err.name === "TokenExpiredError") {
    res.status(401).json({
      success: false,
      code: "TOKEN_EXPIRED",
      message: "Authentication token has expired",
    });
    return;
  }

  if (err instanceof Error && err.name === "JsonWebTokenError") {
    res.status(401).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "Invalid authentication token",
    });
    return;
  }

  console.error("Unhandled error:", err);

  res.status(500).json({
    success: false,
    code: "INTERNAL_ERROR",
    message: appConfig.isProduction
      ? "Internal server error"
      : err instanceof Error
        ? err.message
        : "Internal server error",
  });
}
