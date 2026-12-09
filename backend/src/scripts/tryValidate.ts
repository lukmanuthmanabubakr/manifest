import { prisma } from '../lib/prisma.js';
import { enqueueValidationIfReady } from '../services/validation.js';

const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

// Shipment B's documents: the container VJDU854889x.
const fields = await prisma.extractedField.findMany({
  where: { name: 'containerNumber' },
  select: { documentId: true, value: true, rawValue: true },
});
const ids = fields
  .filter((f) => clean(f.value ?? f.rawValue).startsWith('VJDU854889'))
  .map((f) => f.documentId);

const shipment = await prisma.shipment.create({ data: {} });
await prisma.document.updateMany({ where: { id: { in: ids } }, data: { shipmentId: shipment.id } });

console.log('queued:', await enqueueValidationIfReady(shipment.id));
await new Promise((resolve) => setTimeout(resolve, 4000));

const after = await prisma.shipment.findUniqueOrThrow({
  where: { id: shipment.id },
  select: { status: true, discrepancies: { select: { type: true, severity: true } } },
});
console.log('shipment status:', after.status);
console.table(after.discrepancies);

await prisma.document.updateMany({ where: { shipmentId: shipment.id }, data: { shipmentId: null } });
await prisma.shipment.delete({ where: { id: shipment.id } });
await prisma.$disconnect();