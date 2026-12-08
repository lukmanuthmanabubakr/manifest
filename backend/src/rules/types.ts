import type { DiscrepancyType, DocumentType } from '../generated/prisma/enums.js';
import type { RulesConfig } from './config.js';

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH';

// A single extracted value, as the rules see it.
export interface FieldRef {
  id: string;
  documentId: string;
  name: string; // line items use names like "lines.0.quantity"
  value: string | null; // our cleaned value, never the AI's guess
  confidence: number;
}

export interface ShipmentDocument {
  id: string;
  type: Exclude<DocumentType, 'UNKNOWN'>;
  filename: string;
  fields: Record<string, FieldRef>;
}

// What a rule finds. It maps straight onto a Discrepancy row later.
export interface Finding {
  type: DiscrepancyType;
  severity: Severity;
  message: string;
  expected: string | null;
  found: string | null;
  fields: FieldRef[]; // every field involved, so a reviewer can jump to them
}

// Everything a rule may look at.
export interface RuleContext {
  documents: ShipmentDocument[];
  config: RulesConfig;
}

// A rule is a pure function: no database, no AI, no clock. Same input, same output.
export type Rule = (ctx: RuleContext) => Finding[];