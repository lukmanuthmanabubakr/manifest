import { Worker } from "bullmq";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { documentLogger, logger } from "../lib/logger.js";
import { classifyDocument } from "../ai/classify.js";
import { extractWithRetries } from "../ai/index.js";
import { cached, cacheKey } from "../ai/cache.js";
import { InvalidAnswerError } from "../ai/errors.js";
import { setDocumentStatus } from "../services/audit.js";
import { saveExtractedFields } from "../services/extraction.js";
import { suggestShipment } from "../services/suggestion.js";
import { enqueueValidationIfReady } from "../services/validation.js";
import { EXTRACTION_QUEUE, type ExtractionJob } from "./queue.js";

const ACTOR = "system:worker";

export const extractionWorker = new Worker<ExtractionJob>(
  EXTRACTION_QUEUE,
  async (job) => {
    const { documentId, forceType } = job.data;
    const log = documentLogger(documentId);

    const document = await prisma.document.findUniqueOrThrow({
      where: { id: documentId },
      select: {
        filename: true,
        mimeType: true,
        content: true,
        fileHash: true,
        shipmentId: true,
      },
    });
    await setDocumentStatus(documentId, "PROCESSING", ACTOR);
    log.info(
      { jobId: job.id, attempt: job.attemptsMade + 1 },
      "extraction started",
    );

    const file = { mimeType: document.mimeType, data: document.content };

    const classified = await cached(
      document.fileHash,
      cacheKey("classify"),
      () => classifyDocument(file),
    );
    // A person's choice beats the AI's guess.
    const result = forceType
      ? { ...classified.result, type: forceType, confidence: 1, flagged: false }
      : classified.result;
    const classification = {
      type: result.type,
      typeConfidence: result.confidence,
    };
    log.info(
      {
        ...classification,
        flagged: result.flagged,
        cacheHit: classified.hit,
        tokens: classified.hit ? 0 : result.usage?.totalTokenCount,
      },
      "document classified",
    );

    // A file we cannot classify goes to a human instead of being guessed at.
    if (result.type === "UNKNOWN" || result.flagged) {
      await setDocumentStatus(
        documentId,
        "NEEDS_REVIEW",
        ACTOR,
        classification,
      );
      log.warn("document flagged for review");
      return;
    }

    const type = result.type;
    let extracted: {
      result: Awaited<ReturnType<typeof extractWithRetries>>;
      hit: boolean;
    };
    try {
      extracted = await cached(
        document.fileHash,
        cacheKey(`extract:${type}`),
        () => extractWithRetries({ type, file }),
      );
    } catch (err) {
      // Outages are left to the queue's retries. Only malformed answers go to a human.
      if (!(err instanceof InvalidAnswerError)) throw err;
      await setDocumentStatus(documentId, "NEEDS_REVIEW", ACTOR, {
        ...classification,
        errorMessage: "The AI answers kept failing validation",
      });
      log.warn({ err }, "extraction needs a human");
      return;
    }

    const fields = await saveExtractedFields(
      documentId,
      extracted.result.extraction,
    );
    await suggestShipment(documentId);
    log.info(
      {
        fields,
        cacheHit: extracted.hit,
        tokens: extracted.hit ? 0 : extracted.result.usage?.totalTokenCount,
      },
      "fields saved",
    );

    await setDocumentStatus(documentId, "EXTRACTED", ACTOR, classification);
    await enqueueValidationIfReady(document.shipmentId);
    log.info({ jobId: job.id }, "extraction finished");
  },
  { connection: redis, concurrency: 2 },
);

extractionWorker.on("failed", async (job, err) => {
  const log = job ? documentLogger(job.data.documentId) : logger;
  log.error(
    { jobId: job?.id, attempt: job?.attemptsMade, err },
    "extraction attempt failed",
  );

  // Only mark the document failed once every retry has been used.
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    await setDocumentStatus(job.data.documentId, "FAILED", ACTOR, {
      errorMessage: err.message,
    });
    log.error({ jobId: job.id }, "extraction failed for good");
  }
});

