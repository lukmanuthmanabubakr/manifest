const round2 = (n) => Math.round(n * 100) / 100;
const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

// Drops one letter, the way a typo or a bad transcription would.
const misspell = (name) => name.slice(0, 3) + name.slice(4);

// Takes the clean truth and returns one copy per document, with the five
// errors planted in specific documents, plus the answer key.
export function plantErrors(truth) {
  const invoice = structuredClone(truth);
  const packingList = structuredClone(truth);
  const billOfLading = structuredClone(truth);

  billOfLading.totalGrossKg = round2(truth.totalGrossKg * 1.04);

  billOfLading.consignee.name = misspell(truth.consignee.name);

  // Amounts are recomputed so only the quantity disagrees.
  const line = invoice.lines[0];
  line.qty += 10;
  line.amount = round2(line.qty * line.unitPrice);
  const linesTotal = round2(sum(invoice.lines, 'amount'));

  const container = truth.containerNumber;
  const wrongDigit = (Number(container[10]) + 1) % 10;
  billOfLading.containerNumber = container.slice(0, 10) + wrongDigit;

  invoice.totalAmount = round2(linesTotal + 250);

  const errors = [
    {
      id: 1,
      type: 'weight_mismatch',
      documents: ['packing-list', 'bill-of-lading'],
      field: 'grossWeightKg',
      expected: truth.totalGrossKg,
      found: billOfLading.totalGrossKg,
    },
    {
      id: 2,
      type: 'consignee_spelling',
      documents: ['invoice', 'packing-list', 'bill-of-lading'],
      field: 'consignee.name',
      expected: truth.consignee.name,
      found: billOfLading.consignee.name,
    },
    {
      id: 3,
      type: 'quantity_mismatch',
      documents: ['invoice', 'packing-list'],
      field: `lines[0].qty (${truth.lines[0].description})`,
      expected: truth.lines[0].qty,
      found: line.qty,
    },
    {
      id: 4,
      type: 'invalid_container_number',
      documents: ['bill-of-lading'],
      field: 'containerNumber',
      expected: `check digit ${container[10]}`,
      found: billOfLading.containerNumber,
    },
    {
      id: 5,
      type: 'invoice_total_mismatch',
      documents: ['invoice'],
      field: 'totalAmount',
      expected: linesTotal,
      found: invoice.totalAmount,
    },
  ];

  return { docs: { invoice, packingList, billOfLading }, errors };
}