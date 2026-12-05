type Kind = 'text' | 'date' | 'money' | 'integer' | 'weight' | 'container' | 'currency';
type Parsed = { value: string | null; ok: boolean };

// The model's score is only a hint, so it is capped. A failed format check caps it lower.
const MODEL_CONFIDENCE_CAP = 0.95;
const FAILED_CHECK_CAP = 0.3;
const LB_TO_KG = 0.45359237;

export const FIELD_KINDS: Record<string, Kind> = {
  invoiceDate: 'date',
  date: 'date',
  unitPrice: 'money',
  amount: 'money',
  totalAmount: 'money',
  quantity: 'integer',
  totalQuantity: 'integer',
  netWeight: 'weight',
  grossWeight: 'weight',
  totalNetWeight: 'weight',
  totalGrossWeight: 'weight',
  containerNumber: 'container',
  currency: 'currency',
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// ISO 6346 letter values skip multiples of 11 (A=10, B=12, ...).
const LETTER_VALUES: Record<string, number> = {};
let nextValue = 10;
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  if (nextValue % 11 === 0) nextValue++;
  LETTER_VALUES[letter] = nextValue++;
}

const roundTo2 = (n: number) => String(Math.round(n * 100) / 100);

function numberFrom(text: string): number | null {
  const match = /^[^\d-]*(-?\d[\d,]*(?:\.\d+)?)\D*$/.exec(text.trim());
  return match ? Number(match[1]!.replace(/,/g, '')) : null;
}

function parseDate(raw: string): Parsed {
  const text = raw.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const named = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(text);
  let y: number, m: number, d: number;
  if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (named) {
    [y, m, d] = [Number(named[3]), MONTHS.indexOf(named[2]!.slice(0, 3).toLowerCase()) + 1, Number(named[1])];
  } else {
    return { value: null, ok: false };
  }
  const check = new Date(Date.UTC(y, m - 1, d));
  const real = m >= 1 && check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d;
  if (!real) return { value: null, ok: false };
  return { value: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ok: true };
}

function parseMoney(raw: string): Parsed {
  const n = numberFrom(raw);
  return n === null ? { value: null, ok: false } : { value: roundTo2(n), ok: true };
}

function parseInteger(raw: string): Parsed {
  const n = numberFrom(raw);
  return n !== null && Number.isInteger(n) ? { value: String(n), ok: true } : { value: null, ok: false };
}

// Always returns kilograms. A weight with no unit is assumed to be kg.
function parseWeight(raw: string): Parsed {
  const n = numberFrom(raw);
  if (n === null) return { value: null, ok: false };
  const isPounds = /\blbs?\b/i.test(raw);
  return { value: roundTo2(isPounds ? n * LB_TO_KG : n), ok: true };
}

function parseContainer(raw: string): Parsed {
  const value = raw.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{4}\d{7}$/.test(value)) return { value, ok: false };
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = value[i]!;
    sum += (i < 4 ? LETTER_VALUES[ch]! : Number(ch)) * 2 ** i;
  }
  return { value, ok: (sum % 11) % 10 === Number(value[10]) };
}

function parseCurrency(raw: string): Parsed {
  const value = raw.trim().toUpperCase();
  return { value, ok: /^[A-Z]{3}$/.test(value) };
}

const PARSERS: Record<Kind, (raw: string) => Parsed> = {
  date: parseDate,
  money: parseMoney,
  integer: parseInteger,
  weight: parseWeight,
  container: parseContainer,
  currency: parseCurrency,
  text: (raw) => ({ value: raw.trim(), ok: true }),
};

export function scoreField(name: string, field: { raw: string | null; confidence: number }) {
  if (field.raw === null || field.raw.trim() === '') {
    return { value: null, confidence: 0, formatOk: true };
  }
  const parsed = PARSERS[FIELD_KINDS[name] ?? 'text'](field.raw);
  const hint = Math.min(field.confidence, MODEL_CONFIDENCE_CAP);
  return {
    value: parsed.value,
    confidence: parsed.ok ? hint : Math.min(hint, FAILED_CHECK_CAP),
    formatOk: parsed.ok,
  };
}