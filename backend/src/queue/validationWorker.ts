import { Worker } from "bullmq";
import { logger } from "../lib/logger.js";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { checkShipment } from "../services/discrepancies.js";
import { VALIDATION_QUEUE, type ValidationJob } from "./validationQueue.js";
import { polishShipmentExplanations } from "../services/explain.js";

export const validationWorker = new Worker<ValidationJob>(
  VALIDATION_QUEUE,
  async (job) => {
    const { shipmentId } = job.data;
    const log = logger.child({ shipmentId });

    const findings = await checkShipment(shipmentId);
    const open = findings.filter((f) => f.status === "OPEN").length;

    // A shipment with open findings waits for a person. A person's final decision is never overwritten.
    await prisma.shipment.updateMany({
      where: { id: shipmentId, status: { in: ["PENDING", "NEEDS_REVIEW"] } },
      data: { status: open > 0 ? "NEEDS_REVIEW" : "PENDING" },
    });
    await polishShipmentExplanations(shipmentId);
    log.info({ findings: findings.length, open }, "shipment validated");
  },
  { connection: redis, concurrency: 2 },
);

validationWorker.on("failed", (job, err) => {
  logger.error(
    { shipmentId: job?.data.shipmentId, attempt: job?.attemptsMade, err },
    "validation failed",
  );
});
