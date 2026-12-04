import { Queue } from 'bullmq';
import { redis } from '../lib/redis.js';

export const EXTRACTION_QUEUE = 'extraction';

export interface ExtractionJob {
  documentId: string;
}

export const extractionQueue = new Queue<ExtractionJob>(EXTRACTION_QUEUE, { connection: redis });