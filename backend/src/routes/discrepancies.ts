import { Router } from 'express';
import { z } from 'zod';
import { dismissDiscrepancy } from '../services/review.js';
import { reviewerOf } from '../lib/reviewer.js';

export const discrepanciesRouter = Router();

const idSchema = z.object({ id: z.string().uuid() });
const dismissSchema = z.object({ reason: z.string().trim().min(3).max(500) });

discrepanciesRouter.post('/:id/dismiss', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { reason } = dismissSchema.parse(req.body);
    res.json(await dismissDiscrepancy(id, reason, reviewerOf(req)));
  } catch (err) {
    next(err);
  }
});