import { Router } from 'express';
import { z } from 'zod';
import { createShipment, getShipment, listShipments } from '../services/shipments.js';
import { AppError } from '../lib/errors.js';

export const shipmentsRouter = Router();

const createSchema = z.object({ reference: z.string().trim().min(1).max(100).optional() });
const idSchema = z.object({ id: z.string().uuid() });

shipmentsRouter.post('/', async (req, res, next) => {
  try {
    const { reference } = createSchema.parse(req.body ?? {});
    res.status(201).json(await createShipment(reference));
  } catch (err) {
    next(err);
  }
});

shipmentsRouter.get('/', async (_req, res, next) => {
  try {
    res.json(await listShipments());
  } catch (err) {
    next(err);
  }
});

shipmentsRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const shipment = await getShipment(id);
    if (!shipment) {
      res.status(404).json({ error: 'SHIPMENT_NOT_FOUND' });
      return;
    }
    res.json(shipment);
  } catch (err) {
    next(err);
  }
});