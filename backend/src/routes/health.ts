import { Router } from 'express';

export const healthRouter = Router();

// Extended later to check Postgres and Redis.
healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});