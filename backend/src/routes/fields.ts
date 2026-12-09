import { Router } from 'express';
import { z } from 'zod';
import { editField } from '../services/review.js';
import { enqueueValidationIfReady } from '../services/validation.js';
import { reviewerOf } from '../lib/reviewer.js';

export const fieldsRouter = Router();

const idSchema = z.object({ id: z.string().uuid() });
const editSchema = z.object({
  value: z.string().trim().min(1).max(500),
  reason: z.string().trim().min(3).max(500),
});

fieldsRouter.patch('/:id', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { value, reason } = editSchema.parse(req.body);
    const { field, shipmentId } = await editField(id, value, reason, reviewerOf(req));
    // Re-run the rules on the corrected data.
    await enqueueValidationIfReady(shipmentId);
    res.json(field);
  } catch (err) {
    next(err);
  }
});