import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";

export async function listShipments(demoOnly = false) {
  const rows = await prisma.shipment.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    where: demoOnly ? { reference: { startsWith: "DEMO-" } } : undefined,
    select: {
      id: true,
      reference: true,
      status: true,
      createdAt: true,
      _count: {
        select: {
          documents: true,
          discrepancies: { where: { status: "OPEN" } },
        },
      },
    },
  });
  return rows.map(({ _count, ...shipment }) => ({
    ...shipment,
    documents: _count.documents,
    openFindings: _count.discrepancies,
  }));
}

export async function getShipment(id: string) {
  const shipment = await prisma.shipment.findUnique({
    where: { id },
    select: {
      id: true,
      reference: true,
      status: true,
      createdAt: true,
      documents: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          filename: true,
          type: true,
          status: true,
          fields: {
            orderBy: { name: "asc" },
            select: { id: true, name: true, value: true, confidence: true },
          },
        },
      },
      discrepancies: {
        orderBy: [{ severity: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          type: true,
          severity: true,
          status: true,
          expected: true,
          found: true,
          explanation: true,
        },
      },
    },
  });
  if (!shipment) throw new AppError(404, "SHIPMENT_NOT_FOUND", "Shipment not found");
  return shipment;
}