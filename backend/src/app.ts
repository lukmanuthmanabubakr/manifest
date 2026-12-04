import express from 'express';
import helmet from 'helmet';
import { healthRouter } from './routes/health.js';

export const app = express();

app.use(helmet());
app.use(express.json());
app.use('/health', healthRouter);