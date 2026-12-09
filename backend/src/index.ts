import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import './queue/worker.js';
import './queue/validationWorker.js';

app.listen(env.PORT, () => logger.info(`API listening on port ${env.PORT}`));