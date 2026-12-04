import { Router } from 'express';
import { z } from 'zod';
import { upload } from '../middleware/upload.js';
import { getDocument, listDocuments, saveDocument } from '../services/documents.js';

export const documentsRouter = Router();

const bodySchema = z.object({ shipmentId: z.string().uuid().optional() });
const idSchema = z.object({ id: z.string().uuid() });
const querySchema = z.object({
  status: z.enum(['UPLOADED', 'QUEUED', 'PROCESSING', 'EXTRACTED', 'FAILED']).optional(),
});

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

documentsRouter.get('/', async (req, res, next) => {
  try {
    const { status } = querySchema.parse(req.query);
    res.json(await listDocuments(status));
  } catch (err) {
    next(err);
  }
});

documentsRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const document = await getDocument(id);
    if (!document) {
      res.status(404).json({ error: 'DOCUMENT_NOT_FOUND' });
      return;
    }
    res.json(document);
  } catch (err) {
    next(err);
  }
});