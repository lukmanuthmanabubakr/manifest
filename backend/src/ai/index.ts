import { geminiProvider } from './geminiProvider.js';
import type { ExtractionProvider } from './provider.js';

// Swap this line to use another provider.
export const extractionProvider: ExtractionProvider = geminiProvider;