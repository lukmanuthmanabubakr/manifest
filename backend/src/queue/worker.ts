import { Worker } from 'bullmq';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { logger } from '../lib/logger.js';
import { EXTRACTION_QUEUE, type ExtractionJob } from './queue.js';

export const extractionWorker = new Worker<ExtractionJob>(
  EXTRACTION_QUEUE,
  async (job) => {
    const { documentId } = job.data;
    await prisma.document.update({ where: { id: documentId }, data: { status: 'PROCESSING' } });

    // Day 3: call the AI extraction provider here.
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await prisma.document.update({ where: { id: documentId }, data: { status: 'EXTRACTED' } });
  },
  { connection: redis, concurrency: 2 },
);

extractionWorker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, err }, 'extraction job failed');
});