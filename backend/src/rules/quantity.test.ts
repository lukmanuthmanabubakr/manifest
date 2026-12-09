import { describe, expect, it } from 'vitest';
import { quantityRule } from './quantity.js';
import { ctx, doc } from './testing.js';

const invoice = (qty: string, description = 'Cashew nuts, 25kg bags') =>
  doc('COMMERCIAL_INVOICE', { 'lines.0.description': description, 'lines.0.quantity': qty });
const packing = (qty: string, total = qty) =>
  doc('PACKING_LIST', {
    'lines.0.description': 'Cashew nuts, 25kg bags',
    'lines.0.quantity': qty,
    totalQuantity: total,
  });

describe('quantityRule', () => {
  it('passes when lines and totals agree', () => {
    const bill = doc('BILL_OF_LADING', { totalQuantity: '87' });
    expect(quantityRule(ctx([invoice('87'), packing('87'), bill]))).toEqual([]);
  });

  it('flags an invoice line that disagrees with the packing list', () => {
    const result = quantityRule(ctx([invoice('97'), packing('87')]));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ type: 'QUANTITY_MISMATCH', severity: 'HIGH', expected: '87', found: '97' });
    expect(result[0].message).toContain('Cashew nuts');
  });

  it('still matches a line whose description has a small typo', () => {
    const result = quantityRule(ctx([invoice('97', 'Cashew nut, 25kg bags'), packing('87')]));
    expect(result).toHaveLength(1);
  });

  it('ignores an invoice line that has no matching packing line', () => {
    expect(quantityRule(ctx([invoice('50', 'Sesame seeds'), packing('87')]))).toEqual([]);
  });

  it('flags a bill of lading total that disagrees with the packing list', () => {
    const bill = doc('BILL_OF_LADING', { totalQuantity: '421' });
    const result = quantityRule(ctx([doc('PACKING_LIST', { totalQuantity: '411' }), bill]));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ expected: '411', found: '421' });
  });
});