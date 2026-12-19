import { Queue } from 'bullmq';
import { redis } from '../lib/redis.js';

export const EXTRACTION_QUEUE = 'extraction';

export interface ExtractionJob {
  documentId: string;
  // Set when a person chose the type, so the AI does not guess it again.
  forceType?: 'COMMERCIAL_INVOICE' | 'PACKING_LIST' | 'BILL_OF_LADING';
}

export const extractionQueue = new Queue<ExtractionJob>(EXTRACTION_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 1000 },
  },
});