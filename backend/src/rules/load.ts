import { prisma } from '../lib/prisma.js';
import type { ShipmentDocument } from './types.js';

// Only extracted, classified documents take part. Anything in review waits for a human.
export async function loadShipmentDocuments(shipmentId: string): Promise<ShipmentDocument[]> {
  const docs = await prisma.document.findMany({
    where: { shipmentId, status: 'EXTRACTED', type: { not: 'UNKNOWN' } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      type: true,
      filename: true,
      fields: { select: { id: true, documentId: true, name: true, value: true, confidence: true } },
    },
  });

  return docs.map((d) => ({
    id: d.id,
    type: d.type as ShipmentDocument['type'],
    filename: d.filename,
    fields: Object.fromEntries(d.fields.map((f) => [f.name, f])),
  }));
}