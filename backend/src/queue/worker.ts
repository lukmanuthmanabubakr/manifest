import { Worker } from 'bullmq';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { logger } from '../lib/logger.js';
import { EXTRACTION_QUEUE, type ExtractionJob } from './queue.js';

export const extractionWorker = new Worker<ExtractionJob>(
  EXTRACTION_QUEUE,
  async (job) => {
    const { documentId } = job.data;
    const document = await prisma.document.update({
      where: { id: documentId },
      data: { status: 'PROCESSING' },
      select: { filename: true },
    });

    // Test hook so retries can be tried without the AI. Remove on Day 3.
    if (document.filename.startsWith('fail-')) {
      throw new Error('Simulated extraction failure');
    }

    // Day 3: call the AI extraction provider here.
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await prisma.document.update({ where: { id: documentId }, data: { status: 'EXTRACTED' } });
  },
  { connection: redis, concurrency: 2 },
);

extractionWorker.on('failed', async (job, err) => {
  logger.error({ jobId: job?.id, attempt: job?.attemptsMade, err }, 'extraction attempt failed');

  // Only mark the document failed once every retry has been used.
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    await prisma.document.update({
      where: { id: job.data.documentId },
      data: { status: 'FAILED', errorMessage: err.message },
    });
  }
});