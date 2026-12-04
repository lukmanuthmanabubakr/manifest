import { prisma } from '../lib/prisma.js';

// Document metadata only, never the file bytes.
const documentSummary = {
  id: true,
  filename: true,
  mimeType: true,
  sizeBytes: true,
  type: true,
  status: true,
  createdAt: true,
} as const;

export function createShipment(reference?: string) {
  return prisma.shipment.create({ data: { reference } });
}

export function listShipments() {
  return prisma.shipment.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { documents: true, discrepancies: true } } },
  });
}

export function getShipment(id: string) {
  return prisma.shipment.findUnique({
    where: { id },
    include: { documents: { select: documentSummary, orderBy: { createdAt: 'asc' } } },
  });
}