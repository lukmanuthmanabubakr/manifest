import { describe, expect, it } from 'vitest';
import { configWith } from './config.js';
import { ctx, doc } from './testing.js';
import { weightRule } from './weight.js';

const packing = (w: string) => doc('PACKING_LIST', { totalGrossWeight: w });
const bill = (w: string) => doc('BILL_OF_LADING', { grossWeight: w });

describe('weightRule', () => {
  it('passes when the weights match', () => {
    expect(weightRule(ctx([packing('9230.5'), bill('9230.5')]))).toEqual([]);
  });

  it('passes inside the default 1% tolerance', () => {
    expect(weightRule(ctx([packing('9230.5'), bill('9250')]))).toEqual([]);
  });

  it('flags a 4% difference', () => {
    const result = weightRule(ctx([packing('9230.5'), bill('9599.72')]));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      type: 'WEIGHT_MISMATCH',
      severity: 'HIGH',
      expected: '9230.5',
      found: '9599.72',
    });
  });

  it('uses a stricter tolerance when a client asks for one', () => {
    const strict = configWith({ tolerances: { weightPercent: 0.1 } });
    expect(weightRule(ctx([packing('9230.5'), bill('9250')], strict))).toHaveLength(1);
  });

  it('says nothing when a weight is missing', () => {
    expect(weightRule(ctx([packing('9230.5')]))).toEqual([]);
  });
});