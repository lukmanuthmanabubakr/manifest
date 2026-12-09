import { defaultConfig, type RulesConfig } from './config.js';
import type { ShipmentDocument } from './types.js';

// Builds a document from plain name/value pairs.
export function doc(
  type: ShipmentDocument['type'],
  values: Record<string, string | null>,
): ShipmentDocument {
  return {
    id: type,
    type,
    filename: `${type}.pdf`,
    fields: Object.fromEntries(
      Object.entries(values).map(([name, value]) => [
        name,
        { id: `${type}:${name}`, documentId: type, name, value, confidence: 1 },
      ]),
    ),
  };
}

export const ctx = (documents: ShipmentDocument[], config: RulesConfig = defaultConfig) => ({
  documents,
  config,
});