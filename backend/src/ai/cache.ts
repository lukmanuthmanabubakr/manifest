import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

// Bump this when a prompt or schema changes, so old answers are never reused.
const PROMPT_VERSION = 'v1';

export const cacheKey = (task: string) => `${env.GEMINI_MODEL}:${task}:${PROMPT_VERSION}`;

// Returns the stored answer for this file and task, or computes it once and stores it.
export async function cached<T>(fileHash: string, key: string, compute: () => Promise<T>) {
  const id = { fileHash_cacheKey: { fileHash, cacheKey: key } };

  const hit = await prisma.aiCache.findUnique({ where: id });
  if (hit) return { result: hit.result as T, hit: true };

  const result = await compute();
  const json = result as Prisma.InputJsonValue;
  await prisma.aiCache.upsert({
    where: id,
    create: { fileHash, cacheKey: key, result: json },
    update: { result: json },
  });
  return { result, hit: false };
}