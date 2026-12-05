import { Worker } from 'bullmq';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { documentLogger, logger } from '../lib/logger.js';
import { classifyDocument } from '../ai/classify.js';
import { setDocumentStatus } from '../services/audit.js';
import { EXTRACTION_QUEUE, type ExtractionJob } from './queue.js';

const ACTOR = 'system:worker';

export const extractionWorker = new Worker<ExtractionJob>(
  EXTRACTION_QUEUE,
  async (job) => {
    const { documentId } = job.data;
    const log = documentLogger(documentId);

    const document = await prisma.document.findUniqueOrThrow({
      where: { id: documentId },
      select: { filename: true, mimeType: true, content: true },
    });
    await setDocumentStatus(documentId, 'PROCESSING', ACTOR);
    log.info({ jobId: job.id, attempt: job.attemptsMade + 1 }, 'extraction started');

    // Test hook so retries can be tried without the AI. Remove at the end of Day 3.
    if (document.filename.startsWith('fail-')) {
      throw new Error('Simulated extraction failure');
    }

    const result = await classifyDocument({
      mimeType: document.mimeType,
      data: document.content,
    });
    const classification = { type: result.type, typeConfidence: result.confidence };
    log.info(
      { ...classification, flagged: result.flagged, tokens: result.usage?.totalTokenCount },
      'document classified',
    );

    // A file we cannot classify goes to a human instead of being guessed at.
    if (result.flagged) {
      await setDocumentStatus(documentId, 'NEEDS_REVIEW', ACTOR, classification);
      log.warn('document flagged for review');
      return;
    }

    // Next task: extract the fields here.
    await setDocumentStatus(documentId, 'EXTRACTED', ACTOR, classification);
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