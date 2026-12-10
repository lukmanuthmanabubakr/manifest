import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";

const READ_ONLY = new Set(["GET", "HEAD", "OPTIONS"]);
const digest = (text: string) => createHash("sha256").update(text).digest();

// Reads are public. Every write needs the API key.
export function requireApiKeyForWrites(req: Request, _res: Response, next: NextFunction) {
  if (READ_ONLY.has(req.method)) return next();

  const expected = process.env.API_KEY;
  if (!expected) {
    return next(new AppError(503, "API_KEY_NOT_CONFIGURED", "Writes are disabled until an API key is set"));
  }
  const given = req.header("x-api-key") ?? "";
  // Hashing first gives both sides the same length, which timingSafeEqual needs.
  if (!timingSafeEqual(digest(given), digest(expected))) {
    return next(new AppError(401, "INVALID_API_KEY", "A valid X-API-Key header is required"));
  }
  next();
}