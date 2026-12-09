import { prisma } from '../lib/prisma.js';
import { validationQueue } from '../queue/validationQueue.js';

const NEEDED = ['COMMERCIAL_INVOICE', 'PACKING_LIST', 'BILL_OF_LADING'] as const;

export async function enqueueValidationIfReady(shipmentId: string | null) {
  if (!shipmentId) return false;

  const docs = await prisma.document.findMany({
    where: { shipmentId, status: 'EXTRACTED' },
    select: { type: true },
    distinct: ['type'],
  });
  const types = new Set(docs.map((d) => d.type));
  if (!NEEDED.every((t) => types.has(t))) return false;

  // One job id per shipment, so two documents finishing together start one run, not two.
  await validationQueue.add('validate', { shipmentId }, { jobId: `validate-${shipmentId}-${Date.now()}` });
  return true;
}