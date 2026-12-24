import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';

// A person attaches a document to a shipment (or detaches it with null).
// Whether they followed our suggestion is recorded in the audit row.
export async function assignShipment(documentId: string, shipmentId: string | null, actor: string) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.document.findUnique({
      where: { id: documentId },
      select: { shipmentId: true, suggestedShipmentId: true },
    });
    if (!before) throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found');

    if (shipmentId) {
      const shipment = await tx.shipment.findUnique({ where: { id: shipmentId }, select: { id: true } });
      if (!shipment) throw new AppError(404, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
    }

    // Neither the shipment it leaves nor the one it joins may be approved.
    const involved = [before.shipmentId, shipmentId].filter((x): x is string => Boolean(x));
    const locked = await tx.shipment.findFirst({
      where: { id: { in: involved }, status: 'APPROVED' },
      select: { id: true },
    });
    if (locked) throw new AppError(409, 'SHIPMENT_LOCKED', 'An approved shipment cannot be changed');

    const updated = await tx.document.update({
      where: { id: documentId },
      data: { shipmentId, suggestedShipmentId: null, suggestionReason: null },
      select: { id: true, filename: true, shipmentId: true, status: true },
    });

    await tx.auditLog.create({
      data: {
        entity: 'Document',
        entityId: documentId,
        action: 'SHIPMENT_ASSIGNED',
        actor,
        details: {
          before: before.shipmentId,
          after: shipmentId,
          suggested: before.suggestedShipmentId,
          followedSuggestion: shipmentId !== null && shipmentId === before.suggestedShipmentId,
        },
      },
    });
    return updated;
  });
}