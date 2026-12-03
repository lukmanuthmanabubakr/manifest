import { writeFile } from 'node:fs/promises';
import { buildTruth } from './truth.mjs';
import { plantErrors } from './errors.mjs';
import { defaultFormat, shipmentCFormats } from './formats.mjs';
import { invoiceHtml, packingListHtml, billOfLadingHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';
import { buildInjectionDoc } from './injection.mjs';

const plainFormats = {
  invoice: defaultFormat,
  packingList: defaultFormat,
  billOfLading: defaultFormat,
};

async function buildSet(id, seed, { withErrors = false, formats = plainFormats } = {}) {
  const truth = buildTruth(id, seed);
  const { docs, errors } = withErrors
    ? plantErrors(truth)
    : { docs: { invoice: truth, packingList: truth, billOfLading: truth }, errors: [] };
  const dir = `samples/shipment-${id.toLowerCase()}`;

  await renderPdfs([
    { html: invoiceHtml(docs.invoice, formats.invoice), out: `${dir}/invoice.pdf` },
    { html: packingListHtml(docs.packingList, formats.packingList), out: `${dir}/packing-list.pdf` },
    { html: billOfLadingHtml(docs.billOfLading, formats.billOfLading), out: `${dir}/bill-of-lading.pdf` },
  ]);

  await writeFile(`${dir}/truth.json`, JSON.stringify(truth, null, 2));
  await writeFile(`${dir}/answer-key.json`, JSON.stringify({ shipment: id, errors }, null, 2));
  console.log(`Done: shipment ${id}`);
}

await buildSet('A', 1001);
await buildSet('B', 1002, { withErrors: true });
await buildSet('C', 1003, { formats: shipmentCFormats });
await buildInjectionDoc();