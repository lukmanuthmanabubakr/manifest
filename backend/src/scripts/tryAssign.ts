import { prisma } from '../lib/prisma.js';

const doc = await prisma.document.findFirstOrThrow({ select: { id: true } });
const shipment = await prisma.shipment.create({ data: {} });

const call = (body: unknown) =>
  fetch(`http://localhost:5902/documents/${doc.id}/shipment`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json() }));

console.log('attach  ', await call({ shipmentId: shipment.id }));
console.log('unknown ', await call({ shipmentId: '00000000-0000-4000-8000-000000000000' }));
console.log('detach  ', await call({ shipmentId: null }));
console.log('bad body', await call({}));

console.table(
  await prisma.auditLog.findMany({
    where: { entityId: doc.id, action: 'SHIPMENT_ASSIGNED' },
    select: { actor: true, details: true },
  }),
);

await prisma.shipment.delete({ where: { id: shipment.id } });
await prisma.$disconnect();