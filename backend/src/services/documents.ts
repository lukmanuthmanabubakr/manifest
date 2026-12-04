import { createHash } from 'node:crypto';
import { prisma } from '../lib/prisma.js';

export async function saveDocument(file: Express.Multer.File, shipmentId?: string) {
  const fileHash = createHash('sha256').update(file.buffer).digest('hex');

  return prisma.document.create({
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
}