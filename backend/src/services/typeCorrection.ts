import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";
import { setDocumentStatus } from "./audit.js";
import { extractionQueue } from "../queue/queue.js";

export const CHOOSABLE_TYPES = [
  "COMMERCIAL_INVOICE",
  "PACKING_LIST",
  "BILL_OF_LADING",
] as const;
export type ChoosableType = (typeof CHOOSABLE_TYPES)[number];

// A person says what the document really is, then it is read again as that type.
export async function correctType(
  documentId: string,
  type: ChoosableType,
  reviewer: string,
) {
  const attempt = await prisma.$transaction(async (tx) => {
    const doc = await tx.document.findUnique({
      where: { id: documentId },
      select: { status: true, type: true, shipment: { select: { status: true } } },
    });
    if (!doc) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found");
    if (doc.shipment?.status === "APPROVED") {
      throw new AppError(409, "SHIPMENT_LOCKED", "An approved shipment cannot be changed");
    }
    if (doc.status === "QUEUED" || doc.status === "PROCESSING") {
      throw new AppError(409, "BUSY", "This document is already being processed");
    }
    if (doc.type === type && doc.status === "EXTRACTED") {
      throw new AppError(409, "NO_CHANGE", "The document already has this type");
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
        reason: `Type changed from ${doc.type} to ${type}`,
        reviewer,
      },
    });

    await tx.document.update({ where: { id: documentId }, data: { type } });

    await tx.auditLog.create({
      data: {
        entity: "Document",
        entityId: documentId,
        action: "TYPE_CORRECTED",
        actor: `reviewer:${reviewer}`,
        details: { before: doc.type, after: type, previousStatus: doc.status },
      },
    });
    return number;
  });

  await setDocumentStatus(documentId, "QUEUED", `reviewer:${reviewer}`);
  await extractionQueue.add(
    "extract",
    { documentId, forceType: type },
    { jobId: `type-${documentId}-${attempt}` },
  );
  return { documentId, type, attempt, status: "QUEUED" as const };
}