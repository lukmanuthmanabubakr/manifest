import { describe, expect, it } from 'vitest';
import { configWith } from './config.js';
import { ctx, doc } from './testing.js';
import { totalRule } from './total.js';

const invoice = (total: string, ...amounts: string[]) =>
  doc('COMMERCIAL_INVOICE', {
    totalAmount: total,
    ...Object.fromEntries(amounts.map((a, i) => [`lines.${i}.amount`, a])),
  });

describe('totalRule', () => {
  it('passes when the lines add up to the total', () => {
    expect(totalRule(ctx([invoice('3000.00', '1000.00', '2000.00')]))).toEqual([]);
  });

  it('does not trip on floating point rounding', () => {
    // 1000.10 + 2000.20 is 3000.3000000000003 in plain floating point maths
    expect(totalRule(ctx([invoice('3000.30', '1000.10', '2000.20')]))).toEqual([]);
  });

  it('flags a total that is 250 too high', () => {
    const result = totalRule(ctx([invoice('3250.00', '1000.00', '2000.00')]));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      type: 'TOTAL_MISMATCH',
      severity: 'HIGH',
      expected: '3000.00',
      found: '3250.00',
    });
  });

  it('allows one cent of difference but not two', () => {
    expect(totalRule(ctx([invoice('3000.01', '1000.00', '2000.00')]))).toEqual([]);
    expect(totalRule(ctx([invoice('3000.02', '1000.00', '2000.00')]))).toHaveLength(1);
  });

  it('says nothing when the invoice has no lines', () => {
    expect(totalRule(ctx([invoice('3000.00')]))).toEqual([]);
  });

  it('follows a per-client tolerance', () => {
    const loose = configWith({ tolerances: { amountCents: 500 } });
    expect(totalRule(ctx([invoice('3003.00', '1000.00', '2000.00')], loose))).toEqual([]);
  });
});