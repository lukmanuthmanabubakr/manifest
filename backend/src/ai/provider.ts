import type { Extraction, ExtractableType } from './schemas.js';

export interface ExtractionInput {
  type: ExtractableType;
  file: { mimeType: string; data: Uint8Array };
}

export interface ExtractionResult {
  extraction: Extraction;
  usage: Record<string, number> | null;
  provider: string;
  model: string;
}

// Any AI that can fill our form can be plugged in here.
export interface ExtractionProvider {
  readonly name: string;
  extract(input: ExtractionInput): Promise<ExtractionResult>;
}