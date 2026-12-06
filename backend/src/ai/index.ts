import { env } from '../config/env.js';
import { geminiProvider } from './geminiProvider.js';
import { InvalidAnswerError } from './errors.js';
import type { AiFile, ExtractionInput, ExtractionProvider } from './provider.js';

// To add another AI, write a provider file and register it here.
const providers: Record<typeof env.AI_PROVIDER, ExtractionProvider> = {
  gemini: geminiProvider,
};
export const extractionProvider: ExtractionProvider = providers[env.AI_PROVIDER];

const MAX_RETRIES = 2;

// Asks again when the answer is malformed. Other errors (outages) are left to the queue's retries.
async function retryWhenInvalid<T>(run: () => Promise<T>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (err) {
      if (!(err instanceof InvalidAnswerError) || attempt > MAX_RETRIES) throw err;
    }
  }
}

export const extractWithRetries = (
  input: ExtractionInput,
  provider: ExtractionProvider = extractionProvider,
) => retryWhenInvalid(() => provider.extract(input));

export const classifyWithRetries = (
  file: AiFile,
  provider: ExtractionProvider = extractionProvider,
) => retryWhenInvalid(() => provider.classify(file));