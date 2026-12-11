import { Router } from "express";
import { z } from "zod";
import { createShipment } from "../services/shipments.js";

export const shipmentsRouter = Router();

const createSchema = z.object({
  reference: z.string().trim().min(1).max(100).optional(),
});

// Reads live in routes/review.ts, which is mounted first.
shipmentsRouter.post("/", async (req, res, next) => {
  try {
    const { reference } = createSchema.parse(req.body ?? {});
    res.status(201).json(await createShipment(reference));
  } catch (err) {
    next(err);
  }
});