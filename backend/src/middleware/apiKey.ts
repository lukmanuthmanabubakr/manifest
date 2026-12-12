import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";

const READ_ONLY = new Set(["GET", "HEAD", "OPTIONS"]);
const digest = (text: string) => createHash("sha256").update(text).digest();

// Compare digests so the check takes the same time for any wrong key.
export function hasValidKey(req: Request): boolean {
  const expected = process.env.API_KEY;
  if (!expected) return false;
  return timingSafeEqual(
    digest(req.header("x-api-key") ?? ""),
    digest(expected),
  );
}

export function requireApiKeyForWrites(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (READ_ONLY.has(req.method)) return next();
  if (!process.env.API_KEY) {
    return next(
      new AppError(
        503,
        "API_KEY_NOT_CONFIGURED",
        "Writes are disabled until an API key is set",
      ),
    );
  }
  if (!hasValidKey(req)) {
    return next(
      new AppError(401, "INVALID_API_KEY", "A valid X-API-Key header is required"),
    );
  }
  next();
}