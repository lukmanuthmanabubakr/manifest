import { prisma } from "../lib/prisma.js";
import { validationQueue } from "../queue/validationQueue.js";

const NEEDED = [
  "COMMERCIAL_INVOICE",
  "PACKING_LIST",
  "BILL_OF_LADING",
] as const;

export async function enqueueValidationIfReady(shipmentId: string | null) {
  if (!shipmentId) return false;

  const docs = await prisma.document.findMany({
    where: { shipmentId, status: "EXTRACTED" },
    select: { type: true },
    distinct: ["type"],
  });
  const types = new Set(docs.map((d) => d.type));
  if (!NEEDED.every((t) => types.has(t))) return false;

  // Two documents finishing together would start two runs. A run that is still
  // waiting reads the latest data anyway, so one is enough.
  const waiting = await validationQueue.getJobs(["waiting"]);
  if (waiting.some((j) => j.data.shipmentId === shipmentId)) return true;

  await validationQueue.add(
    "validate",
    { shipmentId },
    { jobId: `validate-${shipmentId}-${Date.now()}` },
  );
  return true;
}
