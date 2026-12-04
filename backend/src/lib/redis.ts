import { Redis } from 'ioredis';
import { env } from '../config/env.js';

// BullMQ workers require maxRetriesPerRequest to be null.
export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });