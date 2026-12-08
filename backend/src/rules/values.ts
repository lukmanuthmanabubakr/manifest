import type { FieldRef, ShipmentDocument } from './types.js';

export const docOfType = (docs: ShipmentDocument[], type: ShipmentDocument['type']) =>
  docs.find((d) => d.type === type);

export function num(f?: FieldRef): number | null {
  if (!f || f.value == null) return null;
  const n = Number(f.value);
  return Number.isFinite(n) ? n : null;
}

// Money is compared as whole cents, so floating point noise never causes a false alarm.
export const cents = (n: number) => Math.round(n * 100);

// Case, punctuation and spacing are ignored: "Rowe - Ritchie" equals "ROWE RITCHIE".
export const normText = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

// Number of single-character edits between two strings. 1 or 2 means a likely typo.
export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

// Groups "lines.0.quantity", "lines.0.amount", "lines.1.quantity"... into one object per row.
export function lineItems(doc: ShipmentDocument): Record<string, FieldRef>[] {
  const rows = new Map<number, Record<string, FieldRef>>();
  for (const f of Object.values(doc.fields)) {
    const m = /^lines\.(\d+)\.(.+)$/.exec(f.name);
    if (!m) continue;
    const index = Number(m[1]);
    rows.set(index, { ...(rows.get(index) ?? {}), [m[2]]: f });
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}