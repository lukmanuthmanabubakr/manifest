import { Worker } from "bullmq";
import { logger } from "../lib/logger.js";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { checkShipment } from "../services/discrepancies.js";
import { VALIDATION_QUEUE, type ValidationJob } from "./validationQueue.js";
import { polishShipmentExplanations } from "../services/explain.js";
import { sendWebhook } from "../lib/webhook.js";

export const validationWorker = new Worker<ValidationJob>(
  VALIDATION_QUEUE,
  async (job) => {
    const { shipmentId } = job.data;
    const log = logger.child({ shipmentId });

    const findings = await checkShipment(shipmentId);
    const open = findings.filter((f) => f.status === "OPEN").length;

    // A shipment with open findings waits for a person. A person's final decision is never overwritten.
    const previous = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      select: { status: true },
    });
    await prisma.shipment.updateMany({
      where: { id: shipmentId, status: { in: ["PENDING", "NEEDS_REVIEW"] } },
      data: { status: open > 0 ? "NEEDS_REVIEW" : "PENDING" },
    });
    await polishShipmentExplanations(shipmentId);
    // Proof that the check really ran, even when it found nothing.
    await prisma.shipment.update({
      where: { id: shipmentId },
      data: { checkedAt: new Date() },
    });

    // Tell the reviewer once, when the shipment first needs review.
    if (open > 0 && previous?.status === "PENDING") {
      const openFindings = findings.filter((f) => f.status === "OPEN");
      await sendWebhook("shipment.needs_review", {
        shipmentId,
        openFindings: open,
        criticalFindings: openFindings.filter((f) => f.severity === "HIGH")
          .length,
        findings: openFindings.map((f) => ({
          type: f.type,
          severity: f.severity,
          expected: f.expected,
          found: f.found,
        })),
      });
    }
    log.info({ findings: findings.length, open }, "shipment validated");
  },
  { connection: redis, concurrency: 1 },
);

validationWorker.on("failed", (job, err) => {
  logger.error(
    { shipmentId: job?.data.shipmentId, attempt: job?.attemptsMade, err },
    "validation failed",
  );
});
