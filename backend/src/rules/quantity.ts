import type { FieldRef, Finding, Rule } from './types.js';
import { docOfType, editDistance, lineItems, normText, num } from './values.js';

type Row = Record<string, FieldRef>;

// Finds the line whose description is the same, or within a typo or two of it.
function closestLine(description: string, lines: Row[], maxEdits: number): Row | undefined {
  const target = normText(description);
  let best: Row | undefined;
  let bestDistance = Infinity;
  for (const line of lines) {
    const distance = editDistance(target, normText(line.description.value!));
    if (distance < bestDistance) {
      best = line;
      bestDistance = distance;
    }
  }
  return bestDistance <= maxEdits ? best : undefined;
}

// The packing list counts the physical goods, so the other documents are checked against it.
export const quantityRule: Rule = ({ documents, config }) => {
  const findings: Finding[] = [];
  const severity = config.severity.QUANTITY_MISMATCH;
  const invoice = docOfType(documents, 'COMMERCIAL_INVOICE');
  const packing = docOfType(documents, 'PACKING_LIST');

  if (invoice && packing) {
    const packingLines = lineItems(packing).filter(
      (row) => row.description?.value && num(row.quantity) !== null,
    );
    for (const row of lineItems(invoice)) {
      const description = row.description?.value;
      const invoiced = num(row.quantity);
      if (!description || invoiced === null) continue;

      const match = closestLine(description, packingLines, config.tolerances.nameMaxEdits);
      const packed = match ? num(match.quantity) : null;
      if (!match || packed === null || packed === invoiced) continue;

      findings.push({
        type: 'QUANTITY_MISMATCH',
        severity,
        message: `Quantity mismatch for "${description}": the invoice says ${invoiced} but the packing list says ${packed}`,
        expected: String(packed),
        found: String(invoiced),
        fields: [match.quantity, row.quantity],
      });
    }
  }

  const packingTotal = packing?.fields.totalQuantity;
  const bill = docOfType(documents, 'BILL_OF_LADING')?.fields.totalQuantity;
  if (packingTotal && bill && num(packingTotal) !== null && num(bill) !== null) {
    if (num(packingTotal) !== num(bill)) {
      findings.push({
        type: 'QUANTITY_MISMATCH',
        severity,
        message: `Quantity mismatch: the packing list says ${num(packingTotal)} units but the bill of lading says ${num(bill)}`,
        expected: String(num(packingTotal)),
        found: String(num(bill)),
        fields: [packingTotal, bill],
      });
    }
  }
  return findings;
};