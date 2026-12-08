import type { FieldRef, Finding, Rule } from './types.js';
import { docOfType, editDistance, normText } from './values.js';

const TYPES = ['COMMERCIAL_INVOICE', 'PACKING_LIST', 'BILL_OF_LADING'] as const;

// The first document that names a consignee is the reference; the others must agree with it.
export const consigneeRule: Rule = ({ documents, config }) => {
  const named = TYPES.map((t) => docOfType(documents, t)?.fields.consigneeName).filter(
    (f): f is FieldRef => !!f && !!f.value,
  );
  const [reference, ...others] = named;
  if (!reference) return [];

  const findings: Finding[] = [];
  for (const other of others) {
    const a = normText(reference.value!);
    const b = normText(other.value!);
    if (a === b) continue;

    const edits = editDistance(a, b);
    const slip = edits <= config.tolerances.nameMaxEdits;
    findings.push({
      type: 'CONSIGNEE_SPELLING',
      severity: config.severity.CONSIGNEE_SPELLING,
      message: slip
        ? `Consignee spelling differs by ${edits} character(s): "${reference.value}" and "${other.value}"`
        : `Consignee names are different: "${reference.value}" and "${other.value}"`,
      expected: reference.value,
      found: other.value,
      fields: [reference, other],
    });
  }
  return findings;
};