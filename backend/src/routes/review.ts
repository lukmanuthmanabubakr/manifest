import { Router } from 'express';
import { z } from 'zod';
import { approveShipment } from '../services/review.js';
import { reviewerOf } from '../lib/reviewer.js';

export const shipmentReviewRouter = Router();

const idSchema = z.object({ id: z.string().uuid() });
const approveSchema = z.object({
  overrideReason: z.string().trim().min(3).max(500).optional(),
});

shipmentReviewRouter.post('/:id/approve', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { overrideReason } = approveSchema.parse(req.body ?? {});
    res.json(await approveShipment(id, reviewerOf(req), overrideReason));
  } catch (err) {
    next(err);
  }
});