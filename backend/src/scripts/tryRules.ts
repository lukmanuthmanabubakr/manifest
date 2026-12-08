import { prisma } from '../lib/prisma.js';
import { defaultConfig } from '../rules/config.js';
import { runRules } from '../rules/index.js';
import { loadShipmentDocuments } from '../rules/load.js';

const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

const fields = await prisma.extractedField.findMany({
  where: { name: 'containerNumber' },
  select: { documentId: true, value: true, rawValue: true },
});

// Same container (ignoring the check digit) means same shipment.
const groups = new Map<string, Set<string>>();
for (const f of fields) {
  const key = clean(f.value ?? f.rawValue).slice(0, 10);
  if (key.length < 10) continue;
  groups.set(key, (groups.get(key) ?? new Set()).add(f.documentId));
}

for (const [key, ids] of groups) {
  const shipment = await prisma.shipment.create({ data: {} });
  await prisma.document.updateMany({
    where: { id: { in: [...ids] } },
    data: { shipmentId: shipment.id },
  });

  const documents = await loadShipmentDocuments(shipment.id);
  const findings = runRules({ documents, config: defaultConfig });
  console.log(`\n${key}: ${documents.length} documents, ${findings.length} findings`);
  console.table(
    findings.map((f) => ({ type: f.type, severity: f.severity, expected: f.expected, found: f.found })),
  );

  await prisma.document.updateMany({ where: { shipmentId: shipment.id }, data: { shipmentId: null } });
  await prisma.shipment.delete({ where: { id: shipment.id } });
}
await prisma.$disconnect();