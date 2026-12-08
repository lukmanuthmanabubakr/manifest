import type { FieldRef, Finding, Rule } from './types.js';
import { docOfType, lineItems, num } from './values.js';

// The packing list counts the physical goods, so the other documents are checked against it.
export const quantityRule: Rule = ({ documents, config }) => {
  const packing = docOfType(documents, 'PACKING_LIST')?.fields.totalQuantity;
  const expected = num(packing);
  if (!packing || expected === null) return [];

  const candidates: { source: string; total: number; fields: FieldRef[] }[] = [];

  // The invoice prints no total, so its line quantities are added up.
  const invoice = docOfType(documents, 'COMMERCIAL_INVOICE');
  if (invoice) {
    const quantities = lineItems(invoice)
      .map((row) => row.quantity)
      .filter((f): f is FieldRef => !!f && num(f) !== null);
    if (quantities.length) {
      const total = quantities.reduce((sum, f) => sum + num(f)!, 0);
      candidates.push({ source: 'the invoice line items add up to', total, fields: quantities });
    }
  }

  const bill = docOfType(documents, 'BILL_OF_LADING')?.fields.totalQuantity;
  if (bill && num(bill) !== null) {
    candidates.push({ source: 'the bill of lading says', total: num(bill)!, fields: [bill] });
  }

  const findings: Finding[] = [];
  for (const c of candidates) {
    if (c.total === expected) continue;
    findings.push({
      type: 'QUANTITY_MISMATCH',
      severity: config.severity.QUANTITY_MISMATCH,
      message: `Quantity mismatch: the packing list says ${expected} units but ${c.source} ${c.total}`,
      expected: String(expected),
      found: String(c.total),
      fields: [packing, ...c.fields],
    });
  }
  return findings;
};