import { createHash } from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { extractionQueue } from '../queue/queue.js';
import type { DocumentStatus } from '../generated/prisma/enums.js';

export async function saveDocument(file: Express.Multer.File, shipmentId?: string) {
  const fileHash = createHash('sha256').update(file.buffer).digest('hex');

  const document = await prisma.document.create({
    data: {
      filename: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      fileHash,
      content: new Uint8Array(file.buffer),
      shipmentId,
    },
    // Never send the file bytes back in the response.
    select: {
      id: true,
      filename: true,
      mimeType: true,
      sizeBytes: true,
      fileHash: true,
      type: true,
      status: true,
      shipmentId: true,
      createdAt: true,
    },
  });

  // Mark as queued before the job exists, so the worker can never be overtaken.
  await prisma.document.update({ where: { id: document.id }, data: { status: 'QUEUED' } });
  await extractionQueue.add('extract', { documentId: document.id });

  return { ...document, status: 'QUEUED' as const };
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
    orderBy: { createdAt: 'desc' },
    select: documentSummary,
  });
}

export function getDocument(id: string) {
  return prisma.document.findUnique({ where: { id }, select: documentSummary });
}