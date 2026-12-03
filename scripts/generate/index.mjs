import { writeFile } from 'node:fs/promises';
import { buildTruth } from './truth.mjs';
import { plantErrors } from './errors.mjs';
import { invoiceHtml, packingListHtml, billOfLadingHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';

async function buildSet(id, seed, { withErrors = false } = {}) {
  const truth = buildTruth(id, seed);
  const { docs, errors } = withErrors
    ? plantErrors(truth)
    : { docs: { invoice: truth, packingList: truth, billOfLading: truth }, errors: [] };
  const dir = `samples/shipment-${id.toLowerCase()}`;

  await renderPdfs([
    { html: invoiceHtml(docs.invoice), out: `${dir}/invoice.pdf` },
    { html: packingListHtml(docs.packingList), out: `${dir}/packing-list.pdf` },
    { html: billOfLadingHtml(docs.billOfLading), out: `${dir}/bill-of-lading.pdf` },
  ]);

  await writeFile(`${dir}/truth.json`, JSON.stringify(truth, null, 2));
  await writeFile(`${dir}/answer-key.json`, JSON.stringify({ shipment: id, errors }, null, 2));
  console.log(`Done: shipment ${id}`);
}

await buildSet('A', 1001);
await buildSet('B', 1002, { withErrors: true });