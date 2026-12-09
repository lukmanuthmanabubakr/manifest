import { Queue } from 'bullmq';
import { redis } from '../lib/redis.js';

export const VALIDATION_QUEUE = 'validation';

export interface ValidationJob {
  shipmentId: string;
}

export const validationQueue = new Queue<ValidationJob>(VALIDATION_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: true, // lets the same shipment be validated again later
    removeOnFail: { count: 1000 },
  },
});