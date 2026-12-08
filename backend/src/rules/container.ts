import type { Finding, Rule } from './types.js';
import { docOfType } from './values.js';

const TYPES = ['COMMERCIAL_INVOICE', 'PACKING_LIST', 'BILL_OF_LADING'] as const;

// ISO 6346 letter values: A=10, B=12, C=13 ... multiples of 11 are skipped.
function letterValue(ch: string): number {
  let value = 10;
  for (let c = 65; c < ch.charCodeAt(0); c++) {
    value++;
    if (value % 11 === 0) value++;
  }
  return value;
}

export function checkDigit(first10: string): number {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10[i];
    const value = /[A-Z]/.test(ch) ? letterValue(ch) : Number(ch);
    sum += value * 2 ** i;
  }
  return (sum % 11) % 10;
}

export const containerRule: Rule = ({ documents, config }) => {
  const findings: Finding[] = [];

  for (const type of TYPES) {
    const field = docOfType(documents, type)?.fields.containerNumber;
    if (!field?.value) continue;

    const code = field.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const shapeOk = /^[A-Z]{4}\d{7}$/.test(code);
    const correct = shapeOk ? code.slice(0, 10) + checkDigit(code.slice(0, 10)) : null;
    if (correct === code) continue;

    findings.push({
      type: 'INVALID_CONTAINER',
      severity: config.severity.INVALID_CONTAINER,
      message: correct
        ? `Container number ${code} fails the check digit test. It should end in ${correct.slice(-1)}`
        : `Container number ${code} is not in the standard format of 4 letters and 7 digits`,
      expected: correct,
      found: code,
      fields: [field],
    });
  }
  return findings;
};