import multer from 'multer';
import { AppError } from '../lib/errors.js';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
  'message/rfc822',
]);

// Memory storage because the file goes straight into Postgres, not onto a disk.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) return cb(null, true);
    cb(new AppError(415, 'UNSUPPORTED_FILE_TYPE', 'Only PDF, PNG, JPEG, text and email files are accepted'));
  },
});