import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';
import { setDocumentStatus } from './audit.js';
import { extractionQueue } from '../queue/queue.js';

// Re-runs extraction on one document. The earlier result is kept in history.
export async function retryExtraction(documentId: string, reason: string, reviewer: string) {
  const attempt = await prisma.$transaction(async (tx) => {
    const doc = await tx.document.findUnique({
      where: { id: documentId },
      select: {
        status: true,
        type: true,
        fileHash: true,
        shipment: { select: { status: true } },
      },
    });
    if (!doc) throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found');
    if (doc.shipment?.status === 'APPROVED') {
      throw new AppError(409, 'SHIPMENT_LOCKED', 'An approved shipment cannot be changed');
    }
    if (doc.status === 'QUEUED' || doc.status === 'PROCESSING') {
      throw new AppError(409, 'BUSY', 'This document is already being processed');
    }

    const fields = await tx.extractedField.findMany({
      where: { documentId },
      select: { name: true, rawValue: true, value: true, confidence: true, page: true },
    });
    const number = (await tx.extractionHistory.count({ where: { documentId } })) + 1;

    await tx.extractionHistory.create({
      data: {
        documentId,
        attempt: number,
        type: doc.type,
        status: doc.status,
        fields,
        reason,
        reviewer,
      },
    });

    // Without this the worker would hand back the cached (wrong) answer.
    await tx.aiCache.deleteMany({ where: { fileHash: doc.fileHash } });

    await tx.auditLog.create({
      data: {
        entity: 'Document',
        entityId: documentId,
        action: 'EXTRACTION_RETRIED',
        actor: `reviewer:${reviewer}`,
        details: { attempt: number, previousStatus: doc.status, fieldsKept: fields.length, reason },
      },
    });
    return number;
  });

  await setDocumentStatus(documentId, 'QUEUED', `reviewer:${reviewer}`);
  // A fresh job id, because BullMQ ignores a job whose id it has already seen.
  await extractionQueue.add('extract', { documentId }, { jobId: `retry-${documentId}-${attempt}` });
  return { documentId, attempt, status: 'QUEUED' as const };
}