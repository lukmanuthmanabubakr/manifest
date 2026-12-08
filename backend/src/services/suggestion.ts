import { prisma } from '../lib/prisma.js';

const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

// Suggests a shipment from documents that share the same container number.
// It only suggests; a person decides whether to attach the document.
export async function suggestShipment(documentId: string) {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      shipmentId: true,
      fields: { where: { name: 'containerNumber' }, select: { value: true, rawValue: true } },
    },
  });
  if (!doc || doc.shipmentId) return null;

  const mine = doc.fields[0];
  const container = clean(mine?.value ?? mine?.rawValue ?? '');
  if (container.length < 10) return null;

  // First 10 characters = owner code + serial. The check digit is left out so one typo still matches.
  const prefix = container.slice(0, 10);
  const matches = await prisma.extractedField.findMany({
    where: {
      name: 'containerNumber',
      documentId: { not: documentId },
      document: { shipmentId: { not: null } },
      OR: [{ value: { startsWith: prefix } }, { rawValue: { startsWith: prefix } }],
    },
    select: { value: true, rawValue: true, document: { select: { shipmentId: true } } },
  });

  const shipmentIds = new Set(matches.map((m) => m.document.shipmentId!));
  // Several shipments sharing one container is ambiguous, so we stay silent.
  if (shipmentIds.size !== 1) return null;

  const [shipmentId] = [...shipmentIds];
  const exact = matches.some((m) => clean(m.value ?? m.rawValue) === container);
  const reason = exact
    ? `Same container number ${container}`
    : `Container number ${container} matches except for the check digit`;

  await prisma.document.update({
    where: { id: documentId },
    data: { suggestedShipmentId: shipmentId, suggestionReason: reason },
  });
  return { shipmentId, reason };
}