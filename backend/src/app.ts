import express from 'express';
import helmet from 'helmet';
import { healthRouter } from './routes/health.js';
import { documentsRouter } from './routes/documents.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(helmet());
app.use(express.json());
app.use('/health', healthRouter);
app.use('/documents', documentsRouter);
app.use(errorHandler);