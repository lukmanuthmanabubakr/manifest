import { Router } from "express";
import { z } from "zod";
import { approveShipment } from "../services/review.js";
import { getAuditTrail } from "../services/auditTrail.js";
import { getShipment, listShipments } from "../services/shipmentViews.js";
import { buildExport, toCsv } from "../services/exportShipment.js";
import { sendWebhook } from "../lib/webhook.js";
import { reviewerOf } from "../lib/reviewer.js";

export const shipmentReviewRouter = Router();

const idSchema = z.object({ id: z.string().uuid() });
const approveSchema = z.object({
  overrideReason: z.string().trim().min(3).max(500).optional(),
});

shipmentReviewRouter.post("/:id/approve", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { overrideReason } = approveSchema.parse(req.body ?? {});
    const reviewer = reviewerOf(req);
    const result = await approveShipment(id, reviewer, overrideReason);
    // Fire and forget: the sender never throws, and approval must not wait for it.
    void sendWebhook("shipment.approved", {
      shipmentId: id,
      approvedBy: reviewer,
      overridden: result.overridden,
      openFindings: result.openFindings,
      exportUrls: {
        json: `/shipments/${id}/export?format=json`,
        csv: `/shipments/${id}/export?format=csv`,
      },
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

shipmentReviewRouter.get("/:id/audit", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    res.json(await getAuditTrail(id));
  } catch (err) {
    next(err);
  }
});

shipmentReviewRouter.get("/:id/export", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { format } = z
      .object({ format: z.enum(["json", "csv"]).default("json") })
      .parse(req.query);
    const data = await buildExport(id);
    if (format === "csv") {
      res.attachment(`shipment-${id}.csv`);
      res.send(toCsv(data));
      return;
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
});


shipmentReviewRouter.get('/', async (_req, res, next) => {
  try {
    res.json(await listShipments(res.locals.demoOnly === true));
  } catch (err) {
    next(err);
  }
});

shipmentReviewRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    res.json(await getShipment(id));
  } catch (err) {
    next(err);
  }
});