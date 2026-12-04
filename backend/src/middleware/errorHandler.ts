import type { ErrorRequestHandler, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

function send(res: Response, status: number, code: string, message: string, details?: unknown) {
  res.status(status).json({ error: { code, message, details } });
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    send(res, err.status, err.code, err.message, err.details);
    return;
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      send(res, 413, 'FILE_TOO_LARGE', 'File is larger than 10 MB');
    } else {
      send(res, 400, 'UPLOAD_ERROR', err.message);
    }
    return;
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    send(res, 400, 'VALIDATION_ERROR', 'Request validation failed', details);
    return;
  }
  if ((err as { type?: string })?.type === 'entity.parse.failed') {
    send(res, 400, 'INVALID_JSON', 'Request body is not valid JSON');
    return;
  }
  // Prisma foreign key error: shipmentId points to nothing.
  if ((err as { code?: string })?.code === 'P2003') {
    send(res, 404, 'SHIPMENT_NOT_FOUND', 'Shipment does not exist');
    return;
  }
  logger.error(err);
  send(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
};