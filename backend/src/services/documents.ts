import { createHash } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { extractionQueue } from "../queue/queue.js";
import type { DocumentStatus } from "../generated/prisma/enums.js";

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

  const document = await prisma.document.create({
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

  // Mark as queued before the job exists, so the worker can never be overtaken.
  await prisma.document.update({
    where: { id: document.id },
    data: { status: "QUEUED" },
  });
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

export function listDocuments(status?: DocumentStatus) {
  return prisma.document.findMany({
    where: { status },
    orderBy: { createdAt: "desc" },
    select: documentSummary,
  });
}

export function getDocument(id: string) {
  return prisma.document.findUnique({ where: { id }, select: documentSummary });
}