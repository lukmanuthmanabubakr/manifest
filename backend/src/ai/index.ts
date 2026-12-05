import { geminiProvider } from './geminiProvider.js';
import { InvalidAnswerError } from './errors.js';
import type { ExtractionInput, ExtractionProvider } from './provider.js';

// Swap this line to use another provider.
export const extractionProvider: ExtractionProvider = geminiProvider;

const MAX_RETRIES = 2;

// Asks again when the answer is malformed. Other errors (outages) are left to the queue's retries.
export async function extractWithRetries(
  input: ExtractionInput,
  provider: ExtractionProvider = extractionProvider,
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await provider.extract(input);
    } catch (err) {
      if (!(err instanceof InvalidAnswerError) || attempt > MAX_RETRIES) throw err;
    }
  }
}