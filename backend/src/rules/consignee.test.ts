import { describe, expect, it } from 'vitest';
import { consigneeRule } from './consignee.js';
import { ctx, doc } from './testing.js';

const docs = (invoice: string, packing: string, bill: string) => [
  doc('COMMERCIAL_INVOICE', { consigneeName: invoice }),
  doc('PACKING_LIST', { consigneeName: packing }),
  doc('BILL_OF_LADING', { consigneeName: bill }),
];

describe('consigneeRule', () => {
  it('passes when every document has the same name', () => {
    const name = 'Douglas Group Trading GmbH';
    expect(consigneeRule(ctx(docs(name, name, name)))).toEqual([]);
  });

  it('ignores case, spacing and punctuation', () => {
    expect(
      consigneeRule(ctx(docs('Rowe - Ritchie Trading GmbH', 'ROWE RITCHIE TRADING GMBH', 'Rowe-Ritchie Trading GmbH'))),
    ).toEqual([]);
  });

  it('flags a one letter typo as a spelling difference', () => {
    const result = consigneeRule(
      ctx(docs('Douglas Group Trading GmbH', 'Douglas Group Trading GmbH', 'Doulas Group Trading GmbH')),
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      type: 'CONSIGNEE_SPELLING',
      severity: 'MEDIUM',
      expected: 'Douglas Group Trading GmbH',
      found: 'Doulas Group Trading GmbH',
    });
    expect(result[0].message).toMatch(/1 character/);
  });

  it('calls a completely different name different, not a typo', () => {
    const result = consigneeRule(
      ctx(docs('Douglas Group Trading GmbH', 'Douglas Group Trading GmbH', 'Acme Imports Ltd')),
    );
    expect(result).toHaveLength(1);
    expect(result[0].message).toMatch(/different/);
  });

  it('says nothing when only one document names a consignee', () => {
    expect(consigneeRule(ctx([doc('COMMERCIAL_INVOICE', { consigneeName: 'Douglas Group Trading GmbH' })]))).toEqual([]);
  });
});