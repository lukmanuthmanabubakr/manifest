import express from 'express';
import cors from "cors";
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { healthRouter } from './routes/health.js';
import { documentsRouter } from './routes/documents.js';
import { fieldsRouter } from './routes/fields.js';
import { discrepanciesRouter } from './routes/discrepancies.js';
import { shipmentReviewRouter } from './routes/review.js';
import { requireApiKeyForWrites } from './middleware/apiKey.js';
import { limitAnonymousReads } from "./middleware/demoScope.js";
import { shipmentsRouter } from './routes/shipments.js';
import { errorHandler } from './middleware/errorHandler.js';
import { openapi } from './docs/openapi.js';

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }));
app.use(helmet());
app.use(express.json());
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.get('/openapi.json', (_req, res) => {
  res.json(openapi);
});
app.use('/health', healthRouter);
app.use(requireApiKeyForWrites);
app.use(limitAnonymousReads);
app.use('/documents', documentsRouter);
app.use('/fields', fieldsRouter);
app.use('/discrepancies', discrepanciesRouter);
app.use('/shipments', shipmentReviewRouter);
app.use('/shipments', shipmentsRouter);
app.use((_req, res) => {
  res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'No such route' } });
});
app.use(errorHandler);