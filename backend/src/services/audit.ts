import { prisma } from '../lib/prisma.js';
import type { DocumentStatus, DocumentType } from '../generated/prisma/enums.js';

type StatusExtra = {
  errorMessage?: string;
  type?: DocumentType;
  typeConfidence?: number;
};

// Changes a document's status and records who, what, when, before and after in one transaction.
export function setDocumentStatus(
  documentId: string,
  to: DocumentStatus,
  actor: string,
  extra: StatusExtra = {},
) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.document.findUniqueOrThrow({
      where: { id: documentId },
      select: { status: true },
    });
    const updated = await tx.document.update({
      where: { id: documentId },
      data: { status: to, ...extra },
      select: { filename: true, status: true },
    });

    // A retry that re-enters the same status is not a state change, so it gets no row.
    if (before.status !== to) {
      await tx.auditLog.create({
        data: {
          entity: 'Document',
          entityId: documentId,
          action: 'STATUS_CHANGED',
          actor,
          details: { before: { status: before.status }, after: { status: to, ...extra } },
        },
      });
    }
    return updated;
  });
}