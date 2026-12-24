import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";

// Documents in these states are still being read.
const BUSY = ["UPLOADED", "QUEUED", "PROCESSING"];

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
      documents: {
        select: {
          status: true,
          fields: {
            where: { name: "containerNumber" },
            select: { value: true },
          },
        },
      },
      _count: {
        select: { discrepancies: { where: { status: "OPEN" } } },
      },
    },
  });
  return rows.map(({ documents, _count, ...shipment }) => ({
    ...shipment,
    // First container number any of the papers gave us.
    containerNumber:
      documents.flatMap((d) => d.fields).find((f) => f.value)?.value ?? null,
    documents: documents.length,
    processing: documents.filter((d) => BUSY.includes(d.status)).length,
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
      checkedAt: true,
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
          fields: { select: { id: true, name: true, documentId: true } },
          explanation: true,
        },
      },
    },
  });
  if (!shipment)
    throw new AppError(404, "SHIPMENT_NOT_FOUND", "Shipment not found");
  return shipment;
}
