import type { Rule } from './types.js';
import { docOfType, num } from './values.js';

// The packing list is the cargo's own weight; the bill of lading is what the carrier declares.
export const weightRule: Rule = ({ documents, config }) => {
  const packing = docOfType(documents, 'PACKING_LIST')?.fields.totalGrossWeight;
  const bill = docOfType(documents, 'BILL_OF_LADING')?.fields.grossWeight;
  const expected = num(packing);
  const found = num(bill);

  // A missing value is a different problem, handled elsewhere.
  if (!packing || !bill || expected === null || found === null) return [];

  const diffPercent = (Math.abs(expected - found) / expected) * 100;
  if (diffPercent <= config.tolerances.weightPercent) return [];

  return [
    {
      type: 'WEIGHT_MISMATCH',
      severity: config.severity.WEIGHT_MISMATCH,
      message: `Gross weight differs by ${diffPercent.toFixed(1)}%: packing list says ${expected} kg, bill of lading says ${found} kg`,
      expected: String(expected),
      found: String(found),
      fields: [packing, bill],
    },
  ];
};