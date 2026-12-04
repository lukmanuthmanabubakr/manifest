import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({ level: env.NODE_ENV === 'test' ? 'silent' : 'info' });

// Every line from this logger carries the documentId, so one filter shows a document's whole life.
export function documentLogger(documentId: string) {
  return logger.child({ documentId });
}