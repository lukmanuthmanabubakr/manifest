import { Worker } from 'bullmq';
import { redis } from '../lib/redis.js';
import { documentLogger, logger } from '../lib/logger.js';
import { setDocumentStatus } from '../services/audit.js';
import { EXTRACTION_QUEUE, type ExtractionJob } from './queue.js';

const ACTOR = 'system:worker';

export const extractionWorker = new Worker<ExtractionJob>(
  EXTRACTION_QUEUE,
  async (job) => {
    const { documentId } = job.data;
    const log = documentLogger(documentId);

    const document = await setDocumentStatus(documentId, 'PROCESSING', ACTOR);
    log.info({ jobId: job.id, attempt: job.attemptsMade + 1 }, 'extraction started');

    // Test hook so retries can be tried without the AI. Remove on Day 3.
    if (document.filename.startsWith('fail-')) {
      throw new Error('Simulated extraction failure');
    }

    // Day 3: call the AI extraction provider here.
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await setDocumentStatus(documentId, 'EXTRACTED', ACTOR);
    log.info({ jobId: job.id }, 'extraction finished');
  },
  { connection: redis, concurrency: 2 },
);

extractionWorker.on('failed', async (job, err) => {
  const log = job ? documentLogger(job.data.documentId) : logger;
  log.error({ jobId: job?.id, attempt: job?.attemptsMade, err }, 'extraction attempt failed');

  // Only mark the document failed once every retry has been used.
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    await setDocumentStatus(job.data.documentId, 'FAILED', ACTOR, { errorMessage: err.message });
    log.error({ jobId: job.id }, 'extraction failed for good');
  }
});