import { classifyWithRetries } from './index.js';
import type { AiFile } from './provider.js';

// Below this the AI is guessing, so a human decides. This rule is ours, not the provider's.
export const CONFIDENCE_THRESHOLD = 0.7;

export async function classifyDocument(file: AiFile) {
  const result = await classifyWithRetries(file);
  const flagged = result.type === 'UNKNOWN' || result.confidence < CONFIDENCE_THRESHOLD;
  return { type: result.type, confidence: result.confidence, flagged, usage: result.usage };
}