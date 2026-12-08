import { prisma } from '../lib/prisma.js';
import { suggestShipment } from '../services/suggestion.js';

const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

const fields = await prisma.extractedField.findMany({
  where: { name: 'containerNumber' },
  select: { value: true, rawValue: true, document: { select: { id: true, filename: true } } },
});

// Group documents by owner code + serial (first 10 characters).
const groups = new Map<string, { id: string; filename: string; container: string }[]>();
for (const f of fields) {
  const container = clean(f.value ?? f.rawValue);
  if (container.length < 10) continue;
  const key = container.slice(0, 10);
  groups.set(key, [...(groups.get(key) ?? []), { ...f.document, container }]);
}

const rows = [];
for (const [key, docs] of groups) {
  if (docs.length < 2) continue;
  const shipment = await prisma.shipment.create({ data: {} });
  await prisma.document.update({ where: { id: docs[0].id }, data: { shipmentId: shipment.id } });

  for (const doc of docs.slice(1)) {
    const result = await suggestShipment(doc.id);
    rows.push({
      group: key,
      doc: doc.filename,
      container: doc.container,
      correct: result?.shipmentId === shipment.id,
      reason: result?.reason ?? 'none',
    });
  }

  // Put everything back as it was.
  await prisma.document.updateMany({
    where: { id: { in: docs.map((d) => d.id) } },
    data: { shipmentId: null, suggestedShipmentId: null, suggestionReason: null },
  });
  await prisma.shipment.delete({ where: { id: shipment.id } });
}

console.table(rows);
await prisma.$disconnect();