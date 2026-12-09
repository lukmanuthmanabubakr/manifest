import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";

// Everything that happened to a shipment, oldest first.
export async function getAuditTrail(shipmentId: string) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    select: { id: true },
  });
  if (!shipment) throw new AppError(404, "SHIPMENT_NOT_FOUND", "Shipment not found");

  const documents = await prisma.document.findMany({
    where: { shipmentId },
    select: { id: true },
  });

  // Rows can point at the shipment, at one of its documents, or carry its id in details.
  const rows = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entity: "Shipment", entityId: shipmentId },
        { entity: "Document", entityId: { in: documents.map((d) => d.id) } },
        { details: { path: ["shipmentId"], equals: shipmentId } },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  return rows.map((row) => {
    const details = (row.details ?? {}) as Record<string, unknown>;
    return {
      at: row.createdAt,
      actor: row.actor,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      before: details.before ?? null,
      after: details.after ?? null,
      reason: details.reason ?? details.overrideReason ?? null,
      details,
    };
  });
}