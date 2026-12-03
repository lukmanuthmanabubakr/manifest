import { faker } from '@faker-js/faker';

// ISO 6346 letter values skip multiples of 11 (A=10, B=12, C=13...).
const LETTER_VALUES = {};
let value = 10;
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  if (value % 11 === 0) value++;
  LETTER_VALUES[letter] = value++;
}

// Check digit for the first 10 characters of a container number.
export function checkDigit(first10) {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10[i];
    const n = /[A-Z]/.test(ch) ? LETTER_VALUES[ch] : Number(ch);
    sum += n * 2 ** i;
  }
  return (sum % 11) % 10;
}

// Owner code (3 letters) + "U" + 6 digits + check digit.
function makeContainerNumber() {
  const owner = faker.string.alpha({ length: 3, casing: 'upper' });
  const first10 = `${owner}U${faker.string.numeric(6)}`;
  return `${first10}${checkDigit(first10)}`;
}

const GOODS = [
  { name: 'Roasted cocoa beans', pack: '50kg bags', netKg: 50, price: [40, 55] },
  { name: 'Dried hibiscus flower', pack: '25kg bags', netKg: 25, price: [30, 45] },
  { name: 'Shea butter', pack: '20kg boxes', netKg: 20, price: [55, 70] },
  { name: 'Sesame seeds', pack: '50kg bags', netKg: 50, price: [35, 50] },
  { name: 'Cashew nuts', pack: '25kg bags', netKg: 25, price: [60, 85] },
  { name: 'Dried ginger', pack: '25kg bags', netKg: 25, price: [28, 40] },
];

const DESTINATIONS = [
  { port: 'Hamburg', country: 'Germany' },
  { port: 'Rotterdam', country: 'Netherlands' },
  { port: 'Antwerp', country: 'Belgium' },
  { port: 'Felixstowe', country: 'United Kingdom' },
];

const round2 = (n) => Math.round(n * 100) / 100;
const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

// One shipment's true values. All three documents are built from this.
// The same seed always produces the same data.
export function buildTruth(id, seed) {
  faker.seed(seed);
  const destination = faker.helpers.arrayElement(DESTINATIONS);

  const lines = faker.helpers.arrayElements(GOODS, 3).map((good) => {
    const qty = faker.number.int({ min: 40, max: 300 });
    const unitPrice = round2(faker.number.float({ min: good.price[0], max: good.price[1] }));
    return {
      description: `${good.name}, ${good.pack}`,
      qty,
      unitPrice,
      amount: round2(qty * unitPrice),
      netKg: qty * good.netKg,
      grossKg: round2(qty * (good.netKg + 0.5)), // 0.5kg packaging per unit
    };
  });

  return {
    id,
    invoiceNumber: `CI-2026-${faker.string.numeric(4)}`,
    packingRef: `PL-2026-${faker.string.numeric(4)}`,
    blNumber: `${faker.string.alpha({ length: 4, casing: 'upper' })}${faker.string.numeric(9)}`,
    date: faker.date.between({ from: '2026-10-01', to: '2026-11-30' }).toISOString().slice(0, 10),
    seller: {
      name: `${faker.company.name()} Exports Ltd`,
      address: `${faker.location.streetAddress()}, Lagos, Nigeria`,
    },
    consignee: {
      name: `${faker.company.name()} Trading GmbH`,
      address: `${faker.location.streetAddress()}, ${destination.port}, ${destination.country}`,
    },
    portOfLoading: 'Apapa, Lagos',
    portOfDischarge: destination.port,
    vessel: `MV ${faker.word.adjective({ length: { min: 4, max: 8 } })} ${faker.word.noun({ length: { min: 4, max: 8 } })}`.toUpperCase(),
    containerNumber: makeContainerNumber(),
    currency: 'USD',
    lines,
    totalAmount: round2(sum(lines, 'amount')),
    totalQty: sum(lines, 'qty'),
    totalNetKg: sum(lines, 'netKg'),
    totalGrossKg: round2(sum(lines, 'grossKg')),
  };
}