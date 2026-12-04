import type { RequestHandler } from 'express';
import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../lib/errors.js';

const BINARY_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);
const TEXT_TYPES = new Set(['text/plain', 'message/rfc822']);

function looksLikeText(buf: Buffer): boolean {
  const sample = buf.subarray(0, 8000);
  if (sample.includes(0)) return false;
  try {
    // stream: true tolerates a multibyte character cut at the sample edge
    new TextDecoder('utf-8', { fatal: true }).decode(sample, { stream: true });
    return true;
  } catch {
    return false;
  }
}

export const verifyFile: RequestHandler = async (req, _res, next) => {
  try {
    const file = req.file;
    if (!file) return next(); // the route reports FILE_REQUIRED

    const detected = await fileTypeFromBuffer(file.buffer);
    if (detected) {
      if (!BINARY_TYPES.has(detected.mime)) {
        throw new AppError(415, 'UNSUPPORTED_FILE_TYPE', `Detected ${detected.mime}, which is not accepted`);
      }
      file.mimetype = detected.mime; // store the real type, not the claimed one
    } else if (!TEXT_TYPES.has(file.mimetype) || !looksLikeText(file.buffer)) {
      throw new AppError(415, 'UNSUPPORTED_FILE_TYPE', 'File content does not match an accepted type');
    }
    next();
  } catch (err) {
    next(err);
  }
};