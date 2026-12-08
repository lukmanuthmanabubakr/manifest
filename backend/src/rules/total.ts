import type { FieldRef, Rule } from './types.js';
import { cents, docOfType, lineItems, num } from './values.js';

export const totalRule: Rule = ({ documents, config }) => {
  const invoice = docOfType(documents, 'COMMERCIAL_INVOICE');
  const printed = invoice?.fields.totalAmount;
  const printedValue = num(printed);
  if (!invoice || !printed || printedValue === null) return [];

  const amounts = lineItems(invoice)
    .map((row) => row.amount)
    .filter((f): f is FieldRef => !!f && num(f) !== null);
  if (!amounts.length) return [];

  const sumCents = amounts.reduce((sum, f) => sum + cents(num(f)!), 0);
  const diff = Math.abs(sumCents - cents(printedValue));
  if (diff <= config.tolerances.amountCents) return [];

  const sum = (sumCents / 100).toFixed(2);
  return [
    {
      type: 'TOTAL_MISMATCH',
      severity: config.severity.TOTAL_MISMATCH,
      message: `Invoice total ${printedValue.toFixed(2)} does not equal the sum of its lines ${sum} (difference ${(diff / 100).toFixed(2)})`,
      expected: sum,
      found: printedValue.toFixed(2),
      fields: [printed, ...amounts],
    },
  ];
};