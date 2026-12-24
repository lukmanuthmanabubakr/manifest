import { createHash } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { extractionQueue } from "../queue/queue.js";
import { setDocumentStatus } from "./audit.js";
import { AppError } from "../lib/errors.js";
import type { DocumentStatus } from "../generated/prisma/enums.js";

const ACTOR = "system:api";

// Never send the file bytes back in a response.
const uploadSelect = {
  id: true,
  filename: true,
  mimeType: true,
  sizeBytes: true,
  fileHash: true,
  type: true,
  status: true,
  shipmentId: true,
  createdAt: true,
} as const;

export async function saveDocument(
  file: Express.Multer.File,
  shipmentId?: string,
) {
  if (shipmentId) {
    const target = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      select: { status: true },
    });
    if (target?.status === "APPROVED") {
      throw new AppError(
        409,
        "SHIPMENT_LOCKED",
        "An approved shipment cannot be changed",
      );
    }
  }

  const fileHash = createHash("sha256").update(file.buffer).digest("hex");

  // Same file in the same shipment is a duplicate. A FAILED one can be retried.
  const existing = await prisma.document.findFirst({
    where: {
      fileHash,
      shipmentId: shipmentId ?? null,
      status: { not: "FAILED" },
    },
    select: uploadSelect,
  });
  if (existing) return { document: existing, duplicate: true };

  // The document and its audit row are saved together or not at all.
  const document = await prisma.$transaction(async (tx) => {
    const created = await tx.document.create({
      data: {
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        fileHash,
        content: new Uint8Array(file.buffer),
        shipmentId,
      },
      select: uploadSelect,
    });
    await tx.auditLog.create({
      data: {
        entity: "Document",
        entityId: created.id,
        action: "DOCUMENT_CREATED",
        actor: ACTOR,
        details: {
          before: null,
          after: { status: "UPLOADED", filename: created.filename, fileHash },
        },
      },
    });
    return created;
  });

  // Mark as queued before the job exists, so the worker can never be overtaken.
  await setDocumentStatus(document.id, "QUEUED", ACTOR);
  await extractionQueue.add("extract", { documentId: document.id });

  return {
    document: { ...document, status: "QUEUED" as const },
    duplicate: false,
  };
}

const documentSummary = {
  id: true,
  filename: true,
  mimeType: true,
  sizeBytes: true,
  type: true,
  status: true,
  errorMessage: true,
  shipmentId: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function listDocuments(status?: DocumentStatus, demoOnly = false) {
  return prisma.document.findMany({
    where: {
      status,
      ...(demoOnly && { shipment: { reference: { startsWith: "DEMO-" } } }),
    },
    orderBy: { createdAt: "desc" },
    select: documentSummary,
  });
}

export function getDocument(id: string) {
  return prisma.document.findUnique({ where: { id }, select: documentSummary });
}
