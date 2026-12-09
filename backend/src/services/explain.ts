import { createHash } from 'node:crypto';
import { cached, cacheKey } from '../ai/cache.js';
import { extractionProvider } from '../ai/index.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';

interface Input {
  draft: string;
  expected: string | null;
  found: string | null;
}

const squash = (s: string) => s.replace(/[,\s]/g, '');

// The AI's wording is used only if it keeps our numbers and adds nothing odd.
function keepsFacts(text: string, { expected, found }: Input) {
  if (text.length > 700 || /https?:|www\./i.test(text)) return false;
  const body = squash(text);
  return [expected, found].every((value) => !value || body.includes(squash(value)));
}

export async function polish(input: Input): Promise<string> {
  try {
    const hash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
    const { result } = await cached(hash, cacheKey('explain'), () => extractionProvider.explain(input));
    return keepsFacts(result.text, input) ? result.text : input.draft;
  } catch (err) {
    // The template is always good enough, so an AI failure never fails the job.
    logger.warn({ err }, 'AI polish failed, using the template');
    return input.draft;
  }
}

export async function polishShipmentExplanations(shipmentId: string) {
  const rows = await prisma.discrepancy.findMany({
    where: { shipmentId, status: 'OPEN' },
    select: { id: true, explanation: true, expected: true, found: true },
  });

  await Promise.all(
    rows.map(async (row) => {
      if (!row.explanation) return;
      const text = await polish({ draft: row.explanation, expected: row.expected, found: row.found });
      if (text !== row.explanation) {
        await prisma.discrepancy.update({ where: { id: row.id }, data: { explanation: text } });
      }
    }),
  );
}