import type { DocumentType } from '../generated/prisma/enums.js';
import type { Extraction, ExtractableType } from './schemas.js';

export type AiFile = { mimeType: string; data: Uint8Array };
type Usage = Record<string, number> | null;

export interface ExtractionInput {
  type: ExtractableType;
  file: AiFile;
}

export interface ExtractionResult {
  extraction: Extraction;
  usage: Usage;
  provider: string;
  model: string;
}

export interface ClassificationResult {
  type: DocumentType;
  confidence: number;
  usage: Usage;
}

// Any AI that can classify a document and fill our forms can be plugged in here.
export interface ExtractionProvider {
  readonly name: string;
  readonly model: string;
  classify(file: AiFile): Promise<ClassificationResult>;
  extract(input: ExtractionInput): Promise<ExtractionResult>;
}