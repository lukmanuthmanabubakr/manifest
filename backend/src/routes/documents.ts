import { Router } from 'express';
import { z } from 'zod';
import { upload } from '../middleware/upload.js';
import { saveDocument } from '../services/documents.js';

export const documentsRouter = Router();

const bodySchema = z.object({ shipmentId: z.string().uuid().optional() });

documentsRouter.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'FILE_REQUIRED' });
      return;
    }
    const { shipmentId } = bodySchema.parse(req.body ?? {});
    const document = await saveDocument(req.file, shipmentId);
    res.status(201).json(document);
  } catch (err) {
    next(err);
  }
});