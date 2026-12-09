import { describe, expect, it } from 'vitest';
import { checkDigit, containerRule } from './container.js';
import { ctx, doc } from './testing.js';

const bill = (container: string) => doc('BILL_OF_LADING', { containerNumber: container });

describe('checkDigit', () => {
  it('matches the published ISO 6346 example', () => {
    expect(checkDigit('CSQU305438')).toBe(3);
  });
});

describe('containerRule', () => {
  it('passes valid container numbers', () => {
    expect(containerRule(ctx([bill('XBLU8686161')]))).toEqual([]);
    expect(containerRule(ctx([bill('LVIU4429997')]))).toEqual([]);
  });

  it('ignores spaces, dashes and lower case', () => {
    expect(containerRule(ctx([bill('xblu 868616-1')]))).toEqual([]);
  });

  it('flags a wrong check digit and says what it should be', () => {
    const result = containerRule(ctx([bill('VJDU8548899')]));
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      type: 'INVALID_CONTAINER',
      severity: 'HIGH',
      expected: 'VJDU8548898',
      found: 'VJDU8548899',
    });
  });

  it('flags a number that is not in the standard format', () => {
    const result = containerRule(ctx([bill('ABC123')]));
    expect(result).toHaveLength(1);
    expect(result[0].expected).toBeNull();
    expect(result[0].message).toMatch(/standard format/);
  });

  it('checks every document type that carries a container number', () => {
    const invoice = doc('COMMERCIAL_INVOICE', { containerNumber: 'VJDU8548899' });
    expect(containerRule(ctx([invoice, bill('VJDU8548899')]))).toHaveLength(2);
  });
});