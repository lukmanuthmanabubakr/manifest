import express from 'express';
import helmet from 'helmet';
import { healthRouter } from './routes/health.js';
import { documentsRouter } from './routes/documents.js';
import { shipmentsRouter } from './routes/shipments.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(helmet());
app.use(express.json());
app.use('/health', healthRouter);
app.use('/documents', documentsRouter);
app.use('/shipments', shipmentsRouter);
app.use((_req, res) => {
  res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'No such route' } });
});
app.use(errorHandler);