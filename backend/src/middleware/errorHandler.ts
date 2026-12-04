import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { logger } from "../lib/logger.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    res
      .status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400)
      .json({ error: err.code });
    return;
  }
  if (err instanceof Error && err.message === "UNSUPPORTED_FILE_TYPE") {
    res.status(415).json({ error: "UNSUPPORTED_FILE_TYPE" });
    return;
  }
  // Prisma's foreign key error: the shipmentId points to nothing.
  if (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "P2003"
  ) {
    res.status(404).json({ error: "SHIPMENT_NOT_FOUND" });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({ error: "INVALID_INPUT", issues: err.issues });
    return;
  }
  logger.error(err);
  res.status(500).json({ error: "INTERNAL_ERROR" });
};
